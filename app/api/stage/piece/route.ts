import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { logAiUsage } from "@/lib/ai-usage-log";
import { getClientIp } from "@/lib/rate-limit";

// The weekly "full piece" in the coach room. The writer writes a fresh paragraph or short
// essay, or pastes something they already wrote, and gets what a writing teacher gives a
// whole draft: a reader's response, what it's about, a 5-area scorecard, two things that
// worked, one move for the next draft, and (on request) at most three line notes.
// Rubric: "Accent coach rubric" doc (6+1 Traits, UCD and Duke creative writing criteria,
// script coverage). Never rewrites the writer's text.

const anthropic = new Anthropic({ maxRetries: 1 });
const MODEL = "claude-sonnet-4-6";
const FEATURE = "stage-piece";
const MIN_CHARS = 200;
const MAX_CHARS = 8000;

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const hits = new Map<string, { n: number; reset: number }>();
function allow(ip: string): boolean {
  const now = Date.now();
  const e = hits.get(ip);
  if (!e || e.reset < now) { hits.set(ip, { n: 1, reset: now + WINDOW_MS }); return true; }
  if (e.n >= MAX_PER_WINDOW) return false;
  e.n++; return true;
}

const AREAS = ["Clarity", "Language", "Structure", "Voice and people", "Meaning and effect"] as const;

const SYSTEM = `You are a warm, honest creative writing teacher responding to a whole draft: a paragraph, a personal essay or a short piece of nonfiction. Many writers here write in English as a second language. Respond the way a good workshop teacher does: read the whole piece first, respond as a reader, then score it, then suggest ONE move for the next draft. You never rewrite it.

How to respond:
1. As a reader: what stayed with you, where you leaned in, where you drifted. Specific to this piece. Second person ("you"), plain English, short sentences, no em dashes.
2. What it's really about underneath, offered as a question ("Underneath, I think this is about ... Is that it?"). Never a verdict.
3. Score five areas from 1 to 4 (1 Getting started, 2 Developing, 3 Strong, 4 Exceptional). Be honest; most real drafts mix 2s and 3s; give a 4 only when it's truly earned.
   - Clarity: can a reader follow every sentence? Grammar counts ONLY where it blocks meaning.
   - Language: precise, vivid, fresh words and images; stock phrases and clichés lower it.
   - Structure: where it starts and ends, the middle, pacing; what could be cut.
   - Voice and people: sounds like a real person; people on the page are specific, shown through what they do, not stock types.
   - Meaning and effect: what it's about underneath; does it stay with the reader; is it original.
   Each "why" is one or two sentences and points at something specific in the piece.
4. Two things that worked, each quoted EXACTLY from the piece, with a short reason.
5. ONE move for the next draft: a change to the whole piece (where it starts, what it's shaped around, what to cut). Never a sentence fix. Never write sentences for them.
6. Line notes: at most 3, quoted EXACTLY. Put anything that blocks meaning first. Then stock phrases, vague words, or a feeling stated where a moment would show it. Each note at most 25 words, explains why, never gives the replacement.

Second-language rules: never "correct" toward one native norm. Images or phrasings carried from another language that are clear and vivid are strengths: protect them. Ignore typos, capitalisation, missing articles and small grammar slips unless meaning is lost. Never treat plain, careful sentences as "AI writing". Never use stereotypes about the writer or their culture, and never sort the writer into a type or label.

Quotes must be copied EXACTLY from the piece (same case and punctuation), a few words to one sentence long.

Respond with ONLY a JSON object, no markdown fences:
{"reader":{"stayed":"...","leaned":"...","drifted":"..."},"about":"...","scores":[{"area":"Clarity","score":3,"why":"..."},{"area":"Language","score":3,"why":"..."},{"area":"Structure","score":2,"why":"..."},{"area":"Voice and people","score":3,"why":"..."},{"area":"Meaning and effect","score":3,"why":"..."}],"worked":[{"quote":"...","why":"..."},{"quote":"...","why":"..."}],"move":"...","lines":[{"quote":"...","note":"..."}]}`;

const str = (v: unknown, n: number) => (typeof v === "string" ? v.slice(0, n).trim() : "");

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "The coach isn't set up on this link yet.", code: "no_key" }, { status: 503 });
  }
  try {
    if (!allow(getClientIp(request))) {
      return NextResponse.json({ error: "You've sent a lot of pieces this hour. Try again a bit later." }, { status: 429 });
    }
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const text = str(body?.text, MAX_CHARS);
    const prompt = str(body?.prompt, 400);
    const firstLanguage = str(body?.firstLanguage, 40).replace(/[^\p{L}\s-]/gu, "");
    if (text.length < MIN_CHARS) {
      return NextResponse.json({ error: "Write a little more first: about a paragraph." }, { status: 400 });
    }

    const user = `${prompt ? `The writer was responding to this prompt: ${prompt}\n` : "The writer pasted something they already wrote.\n"}${firstLanguage ? `Their first language: ${firstLanguage}.\n` : ""}
<piece>
${text}
</piece>`;

    const message = await anthropic.messages.create({ model: MODEL, max_tokens: 2000, system: SYSTEM, messages: [{ role: "user", content: user }] });
    void logAiUsage({ feature: FEATURE, model: MODEL, usage: message.usage });

    const block = message.content.find((c) => c.type === "text");
    if (!block || block.type !== "text") throw new Error("no text block");
    const match = block.text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("no json");
    const p = JSON.parse(match[0]) as Record<string, unknown>;

    const real = (q: unknown) => typeof q === "string" && q.trim().length > 2 && text.includes(q);
    const r = (p.reader ?? {}) as Record<string, unknown>;
    const scoresIn = Array.isArray(p.scores) ? (p.scores as Record<string, unknown>[]) : [];
    const scores = AREAS.map((area) => {
      const s = scoresIn.find((x) => x && x.area === area) || {};
      const n = Math.round(Number(s.score));
      return { area, score: n >= 1 && n <= 4 ? n : 2, why: str(s.why, 360) };
    });
    const pick = (arr: unknown, max: number, key: "why" | "note") =>
      (Array.isArray(arr) ? (arr as Record<string, unknown>[]) : [])
        .filter((x) => x && real(x.quote))
        .slice(0, max)
        .map((x) => ({ quote: str(x.quote, 400), [key]: str(x[key], 300) }));

    const report = {
      reader: { stayed: str(r.stayed, 500), leaned: str(r.leaned, 500), drifted: str(r.drifted, 500) },
      about: str(p.about, 500),
      scores,
      total: scores.reduce((a, s) => a + s.score, 0),
      worked: pick(p.worked, 2, "why"),
      move: str(p.move, 600),
      lines: pick(p.lines, 3, "note"),
    };
    return NextResponse.json({ report }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Piece coach error:", error);
    const code = error instanceof Anthropic.APIError ? `${error.status ?? ""} ${error.name}`.trim() : error instanceof SyntaxError ? "bad_json" : "unknown";
    return NextResponse.json({ error: `The coach couldn't read your piece just now. Try again. (${code})`, code }, { status: 500 });
  }
}
