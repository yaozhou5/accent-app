import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { logAiUsage } from "@/lib/ai-usage-log";
import { getClientIp } from "@/lib/rate-limit";

// Precise words, through the writer's first language. The coach flagged a vague word; the writer
// says what they meant in their own language; this explains what that word carries and offers
// a few English words with their shades. It never writes the sentence.

const anthropic = new Anthropic({ maxRetries: 1 });
const MODEL = "claude-sonnet-4-6";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 40;
const hits = new Map<string, { n: number; reset: number }>();
function allow(ip: string): boolean {
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || e.reset < now) {
    hits.set(ip, { n: 1, reset: now + WINDOW_MS });
    return true;
  }
  if (e.n >= MAX_PER_WINDOW) return false;
  e.n++;
  return true;
}

const clean = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "The coach isn't set up on this link yet (no AI key)." }, { status: 503 });
  }
  if (!allow(getClientIp(request))) {
    return NextResponse.json({ error: "You've asked a lot this hour. Try again a bit later." }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const sentence = clean(body?.sentence, 600);
  const quote = clean(body?.quote, 200);
  const native = clean(body?.native, 80);
  const language = clean(body?.language, 40).replace(/[^\p{L}\s-]/gu, "");
  if (!sentence || !quote || !native) return NextResponse.json({ error: "Type the word you'd use first." }, { status: 400 });

  try {
    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 600,
      system: `You help a writer who thinks in ${language || "another language"} find the exact English word. They wrote an English sentence with a vague phrase, then typed what they really meant in their own language.

Do this:
1. "meaning": in one or two short sentences of plain English, say what their word carries (its taste, feeling, nuance), including the literal sense if it helps. Speak to the writer as "you". If the word doesn't seem to be from that language or you aren't sure what they meant, say so kindly and ask what they meant, and give no options.
2. "options": 2 or 3 English words or very short phrases that could replace the vague phrase in this sentence. For each, "shade": a few words on what it keeps and what it loses compared with their word. Closest first. Prefer precise and plain over fancy.

Never write or rewrite the sentence. Never give a full replacement sentence. Respond with ONLY JSON, no markdown:
{"meaning":"...","options":[{"word":"...","shade":"..."}]}`,
      messages: [{ role: "user", content: `<sentence>${sentence}</sentence>\n<vague>${quote}</vague>\n<their_word>${native}</their_word>` }],
    });
    void logAiUsage({ feature: "stage-bridge", model: MODEL, usage: message.usage });
    const block = message.content.find((c) => c.type === "text");
    const raw = block && block.type === "text" ? block.text : "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("no json");
    const parsed = JSON.parse(match[0]);
    const options = (Array.isArray(parsed?.options) ? parsed.options : [])
      .filter((o: Record<string, unknown>) => o && typeof o.word === "string")
      .slice(0, 3)
      .map((o: Record<string, unknown>) => ({ word: String(o.word).slice(0, 60), shade: typeof o.shade === "string" ? o.shade.slice(0, 160) : "" }));
    return NextResponse.json({ meaning: clean(parsed?.meaning, 400), options }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Stage bridge error:", error);
    return NextResponse.json({ error: "The coach couldn't read that just now. Try again." }, { status: 500 });
  }
}
