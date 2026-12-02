import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { AI_PHRASE_CATEGORIES } from "@/lib/ai-phrases";
import { logAiUsage } from "@/lib/ai-usage-log";
import { getClientIp } from "@/lib/rate-limit";

// The free voice test (/voice-test). No login. The writer does six small steps
// (finish a sentence, edit a stiff newsletter opening, quick choices, explain an idea,
// cut a sentence in half, a word from home) and gets a voice report built from
// their own lines. The report never rewrites them; it shows them what is already theirs.

const anthropic = new Anthropic({ maxRetries: 1 });
const MODEL = "claude-sonnet-4-6";
const FEATURE = "voice-test";
const MAX_FIELD = 1500;

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 8;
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

const SCALES = {
  entry: ["Point first", "Story first"],
  texture: ["Plain", "Vivid"],
  rhythm: ["Short and quick", "Long and layered"],
  stance: ["Reserved", "Personal"],
  certainty: ["Careful", "Bold"],
} as const;
type ScaleKey = keyof typeof SCALES;

const AI_PHRASES = AI_PHRASE_CATEGORIES.flatMap((c) => c.phrases);

const str = (v: unknown, max = MAX_FIELD) => (typeof v === "string" ? v.slice(0, max).trim() : "");

function buildSystem(): string {
  return `You are a warm, perceptive writing teacher and ghostwriter. You read a short "voice test" someone just took and tell them what their writing voice sounds like, the way a great editor would after reading their first few pieces. Many of them write in English as a second language and believe they have no voice in English. Your job is to show them, with evidence from their own lines, that they do.

The test is about sharing ideas with an audience (like a newsletter post or short article), not about work emails or texting friends. It has:
- OPINION: they finished the sentence "Most people think ... about <topic>. Actually, ..."
- EDIT 1: they edited a stiff, AI-sounding newsletter opening "until it sounds like you". You get the original and their version. What they cut, kept and added is evidence.
- CHOICES: quick either/or choices about how they like to write.
- IDEA: they explained one idea about their topic to a curious stranger in 2-3 sentences.
- EDIT 2: they cut a wordy sentence to under 12 words. What they kept shows what they think matters.
- HOME WORD (optional): a word from their first language they wish English had, and what it means.

Rules:
- Be specific to THIS person. Never generic praise. Never a personality-test cliché.
- Quote their words EXACTLY (verbatim, same case and punctuation) wherever a field asks for a quote, copied from OPINION, IDEA, EDIT 1 (their version), EDIT 2 (their version) or HOME WORD. Never quote the original texts we gave them.
- Never rewrite their sentences or write new sentences for them.
- Plain, warm English. Short sentences. Second person ("you"). No em dashes.
- Treat phrasing that comes from their first language as a strength when it works.
- If an answer is very short or skipped, work with what is there. Don't invent evidence.
- AI flags: only stock phrases in THEIR writing (not ones they removed). For reference: ${AI_PHRASES.join("; ")}. Usually zero or one. Empty array if none.

Scales, 0 to 100:
- entry: 0 = gets to the point first, 100 = starts with a story or example
- texture: 0 = plain and direct words, 100 = vivid images and details
- rhythm: 0 = short, quick sentences, 100 = long, layered sentences
- stance: 0 = reserved, keeps themselves out, 100 = personal, uses "I", shares feelings
- certainty: 0 = careful, hedges, 100 = bold, states things strongly

Respond with ONLY a JSON object, no markdown fences:
{
 "name": "a fresh 2-4 word name for this voice, e.g. 'The Gentle Contrarian'. Specific to them.",
 "snapshot": "2 sentences on what their voice sounds like and what makes it theirs",
 "scales": {"entry":0,"texture":0,"rhythm":0,"stance":0,"certainty":0},
 "moves": [{"name":"2-5 word name of a signature move","quote":"exact quote showing it","why":"max 25 words"}],
 "editing": "1-2 sentences on what their edits reveal: what they cut, what they kept, what they added",
 "strongest": {"quote":"their single strongest line, exact","why":"max 25 words"},
 "home": "1 sentence on what they bring from their first language, or empty string",
 "edge": {"note":"one growth edge, max 30 words, kind and concrete","try":"one tiny exercise for tomorrow, max 20 words"},
 "aiFlags": [{"quote":"exact","note":"max 20 words"}]
}
Give 2 or 3 moves.`;
}

function buildUser(b: Record<string, unknown>): string {
  const a = (b.answers ?? {}) as Record<string, unknown>;
  const e1 = (a.edit1 ?? {}) as Record<string, unknown>;
  const e2 = (a.edit2 ?? {}) as Record<string, unknown>;
  const choices = (Array.isArray(a.choices) ? a.choices : [])
    .filter((c): c is string => typeof c === "string")
    .slice(0, 8)
    .map((c) => `- ${c.slice(0, 120)}`)
    .join("\n");
  return `TOPIC: ${str(b.topic, 80) || "(not given)"}
FIRST LANGUAGE: ${str(b.firstLanguage, 40) || "(not given)"}

<opinion>
${str(a.opinion)}
</opinion>

<edit1_original>
${str(e1.original)}
</edit1_original>
<edit1_theirs>
${str(e1.edited)}
</edit1_theirs>

<choices>
${choices || "(skipped)"}
</choices>

<idea>
${str(a.idea)}
</idea>

<edit2_original>
${str(e2.original)}
</edit2_original>
<edit2_theirs>
${str(e2.edited)}
</edit2_theirs>

<home_word>
${str(a.word, 300) || "(skipped)"}
</home_word>`;
}

type Quoted = { quote: string; why?: string; note?: string; name?: string };

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "The voice test isn't set up on this link yet.", code: "no_key" }, { status: 503 });
  }
  try {
    if (!allow(getClientIp(request))) {
      return NextResponse.json({ error: "You've taken the test a lot this hour. Try again a bit later." }, { status: 429 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body) return NextResponse.json({ error: "Something went wrong. Try again." }, { status: 400 });
    const a = (body.answers ?? {}) as Record<string, unknown>;
    const e1 = (a.edit1 ?? {}) as Record<string, unknown>;
    const e2 = (a.edit2 ?? {}) as Record<string, unknown>;

    // Everything the writer actually wrote; quotes must come from here.
    const theirs = [str(a.opinion), str(e1.edited), str(a.idea), str(e2.edited), str(a.word, 300)].join("\n");
    if (str(a.opinion).length + str(a.idea).length < 30) {
      return NextResponse.json({ error: "Write a little more in the two writing steps first." }, { status: 400 });
    }

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1600,
      system: buildSystem(),
      messages: [{ role: "user", content: buildUser(body) }],
    });
    void logAiUsage({ feature: FEATURE, model: MODEL, usage: message.usage });

    const block = message.content.find((c) => c.type === "text");
    if (!block || block.type !== "text") throw new Error("no text block");
    const match = block.text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("no json");
    const p = JSON.parse(match[0]) as Record<string, unknown>;

    const real = (q: unknown) => typeof q === "string" && q.trim().length > 2 && theirs.includes(q);
    const clip = (v: unknown, n = 400) => (typeof v === "string" ? v.slice(0, n) : "");

    const scalesIn = (p.scales ?? {}) as Record<string, unknown>;
    const scales = Object.fromEntries(
      (Object.keys(SCALES) as ScaleKey[]).map((k) => {
        const n = Number(scalesIn[k]);
        return [k, Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 50];
      })
    );

    const moves = (Array.isArray(p.moves) ? (p.moves as Quoted[]) : [])
      .filter((m) => m && real(m.quote) && typeof m.name === "string")
      .slice(0, 3)
      .map((m) => ({ name: clip(m.name, 60), quote: clip(m.quote), why: clip(m.why, 240) }));

    const s = (p.strongest ?? {}) as Quoted;
    const edge = (p.edge ?? {}) as Record<string, unknown>;

    const report = {
      name: clip(p.name, 60) || "Your voice",
      snapshot: clip(p.snapshot, 500),
      scales,
      labels: SCALES,
      moves,
      editing: clip(p.editing, 400),
      strongest: real(s.quote) ? { quote: clip(s.quote), why: clip(s.why, 240) } : null,
      home: clip(p.home, 300),
      edge: { note: clip(edge.note, 300), try: clip(edge.try, 200) },
      aiFlags: (Array.isArray(p.aiFlags) ? (p.aiFlags as Quoted[]) : [])
        .filter((f) => f && real(f.quote))
        .slice(0, 2)
        .map((f) => ({ quote: clip(f.quote, 200), note: clip(f.note, 200) })),
    };

    return NextResponse.json({ report }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Voice test error:", error);
    const code =
      error instanceof Anthropic.APIError ? `${error.status ?? ""} ${error.name}`.trim() : error instanceof SyntaxError ? "bad_json" : "unknown";
    return NextResponse.json({ error: `We couldn't read your test just now. Try again. (${code})`, code }, { status: 500 });
  }
}
