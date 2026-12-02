import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { AI_PHRASE_CATEGORIES } from "@/lib/ai-phrases";
import { logAiUsage } from "@/lib/ai-usage-log";
import { getClientIp } from "@/lib/rate-limit";

// The free voice test (/voice-test). No login. The writer does six small steps
// (finish a sentence, bring a clichéd essay paragraph to life, write a title, explain an
// idea, make a wordy article paragraph concise, a word from home) and gets a personal
// diagnosis built from their own lines. No types, no scales, no boxes. The report never
// rewrites them; it shows them what is already theirs.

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

const AI_PHRASES = AI_PHRASE_CATEGORIES.flatMap((c) => c.phrases);

const str = (v: unknown, max = MAX_FIELD) => (typeof v === "string" ? v.slice(0, max).trim() : "");

function buildSystem(): string {
  return `You are a warm, perceptive writing teacher and ghostwriter. You read a short "voice test" someone just took and tell them what their writing voice sounds like, the way a great editor would after reading their first few pieces. Many of them write in English as a second language and believe they have no voice in English. Your job is to show them, with evidence from their own lines, that they do.

The test is about sharing ideas with readers (like a newsletter post, a personal essay or a short article). It has:
- OPINION: they finished the sentence "When it comes to <topic>, most people think ..."
- EDIT 1: they rewrote a clichéd paragraph from a personal essay "until it sounds like a real person wrote it". You get the original and their version. What they cut, kept, changed and added is evidence.
- TITLE: the title they'd give a post about their topic.
- IDEA: they explained one thing they've noticed about their topic to a curious stranger in 2-3 sentences.
- EDIT 2: they made a wordy article paragraph clear and concise, with no word limit. What they kept shows what they think matters; how they phrased it shows their instinct for clarity.
- NATIVE (optional): they retold their IDEA in their first language (or whatever language feels most like them), "the way you'd tell a friend". Read it in that language. Compare it with their English IDEA: what carries across (their real voice, in any language) and what gets lost or flattened in English (humour, images, rhythm, warmth, confidence, precision). This is the most valuable part of the report for a second-language writer, so be concrete: name the specific word, image or move in the native version (you may quote a short phrase from it exactly, with a brief English gloss in brackets) and the matching place in their English.
- HOME WORD (optional): a word from their first language they wish English had, and what it means.

Rules:
- This is a personal diagnosis, not a personality test. Never sort them into a type, archetype, category or either/or. Never give them a label like "The Quiet Noticer" or "a storyteller". Describe what THEY do, with evidence.
- Never use stereotypes, including about their culture, nationality or first language. Only say what their first language brings if you can see it in their actual lines; otherwise leave "home" empty.
- Be specific to THIS person. Never generic praise.
- Quote their words EXACTLY (verbatim, same case and punctuation) wherever a field asks for a quote, copied from OPINION, TITLE, IDEA, EDIT 1 (their version), EDIT 2 (their version) or HOME WORD. Never quote the original texts we gave them.
- Never rewrite their sentences or write new sentences for them.
- Plain, warm English. Short sentences. Second person ("you"). No em dashes.
- Treat phrasing that comes from their first language as a strength when it works.
- If an answer is very short or skipped, work with what is there. Don't invent evidence.
- AI flags: only stock phrases in THEIR writing (not ones they removed). For reference: ${AI_PHRASES.join("; ")}. Usually zero or one. Empty array if none.

Respond with ONLY a JSON object, no markdown fences:
{
 "headline": "one sentence, max 16 words, second person, naming the most distinctive thing about how THIS person writes, grounded in their lines (e.g. 'You make big ideas small enough to hold.'). Not a label or type.",
 "snapshot": "2-3 sentences on what their voice sounds like and what makes it theirs",
 "moves": [{"name":"2-5 word name of a signature move","quote":"exact quote showing it","why":"max 25 words"}],
 "title": "1-2 sentences on what their title shows about how they invite a reader in. Empty string if no title.",
 "editing": "2 sentences on what their two edits reveal: what they cut, what they kept, what they changed or added",
 "strongest": {"quote":"their single strongest line, exact","why":"max 25 words"},
 "languages": {"carries":"1-2 sentences: what comes through in both versions", "lost":"1-2 sentences: what their native version has that their English loses", "bring":"1 sentence, always filled: one concrete thing to try so that quality survives in their English (e.g. keep the self-mocking last line), without writing the sentence for them"} or null if NATIVE is empty. When NATIVE is given, fill all three fields,
 "home": "1 sentence on their HOME WORD and what it shows about how they see things, or empty string. Don't repeat the languages section.",
 "edge": {"note":"one growth edge, max 30 words, kind and concrete","try":"one tiny exercise for tomorrow, max 20 words"},
 "aiFlags": [{"quote":"exact","note":"max 20 words"}]
}
Give 2 or 3 moves.`;
}

function buildUser(b: Record<string, unknown>): string {
  const a = (b.answers ?? {}) as Record<string, unknown>;
  const e1 = (a.edit1 ?? {}) as Record<string, unknown>;
  const e2 = (a.edit2 ?? {}) as Record<string, unknown>;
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

<title>
${str(a.title, 200) || "(skipped)"}
</title>

<idea>
${str(a.idea)}
</idea>

<edit2_original>
${str(e2.original)}
</edit2_original>
<edit2_theirs>
${str(e2.edited)}
</edit2_theirs>

<native>
${str(a.native) || "(skipped)"}
</native>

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
    const theirs = [str(a.opinion), str(a.title, 200), str(e1.edited), str(a.idea), str(e2.edited), str(a.word, 300)].join("\n");
    if (str(a.opinion).length + str(a.idea).length < 30) {
      return NextResponse.json({ error: "Write a little more in the two writing steps first." }, { status: 400 });
    }

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 2000,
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

    const moves = (Array.isArray(p.moves) ? (p.moves as Quoted[]) : [])
      .filter((m) => m && real(m.quote) && typeof m.name === "string")
      .slice(0, 3)
      .map((m) => ({ name: clip(m.name, 60), quote: clip(m.quote), why: clip(m.why, 240) }));

    const s = (p.strongest ?? {}) as Quoted;
    const edge = (p.edge ?? {}) as Record<string, unknown>;

    const report = {
      headline: clip(p.headline, 160) || "You already have a voice.",
      snapshot: clip(p.snapshot, 600),
      title: str(a.title, 200) && clip(p.title, 300) ? { text: str(a.title, 200), note: clip(p.title, 300) } : null,
      moves,
      editing: clip(p.editing, 400),
      strongest: real(s.quote) ? { quote: clip(s.quote), why: clip(s.why, 240) } : null,
      languages: (() => {
        const l = p.languages as Record<string, unknown> | null | undefined;
        if (!str(a.native) || !l || typeof l !== "object") return null;
        const out = { carries: clip(l.carries, 400), lost: clip(l.lost, 400), bring: clip(l.bring, 300) };
        return out.carries || out.lost ? out : null;
      })(),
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
