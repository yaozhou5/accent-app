import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { logAiUsage } from "@/lib/ai-usage-log";
import { getClientIp } from "@/lib/rate-limit";
import { roomLimit } from "@/lib/room";

// Writing room: read the text out of a screenshot, photo or PDF someone dropped in,
// so they don't have to retype it. Transcription only: the model must not edit,
// correct or comment. (Word and text files are read in the browser, not here.)
const anthropic = new Anthropic({ maxRetries: 1 });
const MODEL = "claude-haiku-4-5-20251001";
const FEATURE = "room-extract";
const MAX_BYTES = 4 * 1024 * 1024; // Vercel caps request bodies at about 4.5 MB.
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;
type ImageType = (typeof IMAGE_TYPES)[number];

const SYSTEM = `You transcribe text from a screenshot, photo or PDF so a writer can get feedback on it.
Copy the writing exactly as it appears, in its original language: same words, spelling, grammar and punctuation, even where they look wrong. Never fix, translate, summarise or add anything.
Keep paragraph breaks as blank lines. Leave out things that are not the writing itself: app buttons, menus, timestamps, page numbers, headers and footers, like counts, usernames around the post.
Reply with the text only, with no introduction or comment. If there is no readable writing, reply exactly: NO_TEXT`;

export async function POST(request: NextRequest) {
  if (!roomLimit("extract:" + getClientIp(request), 20)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let file: File | null = null;
  try {
    const form = await request.formData();
    const f = form.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "too_big" }, { status: 413 });
  const isPdf = file.type === "application/pdf";
  const isImage = (IMAGE_TYPES as readonly string[]).includes(file.type);
  if (!isPdf && !isImage) return NextResponse.json({ error: "type" }, { status: 415 });

  const data = Buffer.from(await file.arrayBuffer()).toString("base64");
  try {
    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            isPdf
              ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
              : { type: "image", source: { type: "base64", media_type: file.type as ImageType, data } },
            { type: "text", text: "Transcribe the writing." },
          ],
        },
      ],
    });
    void logAiUsage({ feature: FEATURE, model: MODEL, usage: message.usage });
    const block = message.content.find((c) => c.type === "text");
    const text = block && block.type === "text" ? block.text.trim() : "";
    if (!text || text === "NO_TEXT") return NextResponse.json({ error: "no_text" }, { status: 422 });
    return NextResponse.json({ text: text.slice(0, 10000), cut: text.length > 10000 });
  } catch (error) {
    console.error("Room extract:", error);
    return NextResponse.json({ error: "read_failed" }, { status: 500 });
  }
}
