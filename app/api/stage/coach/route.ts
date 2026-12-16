import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { AI_PHRASE_CATEGORIES } from "@/lib/ai-phrases";
import { logAiUsage } from "@/lib/ai-usage-log";
import { getClientIp } from "@/lib/rate-limit";

// The stage's writing coach. The writer picks what to work on (goals), presses Check,
// and gets short notes on specific lines. It never rewrites the writer's text.
// The stage has no login, so this is limited per IP and capped in size.

const anthropic = new Anthropic({ maxRetries: 1 });
const MODEL = "claude-sonnet-4-6";
const FEATURE = "stage-coach";
const MAX_CHARS = 4000;
const MAX_ITEMS = 8;

// Own limiter, so coach checks don't use up other features' allowance.
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 30;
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

const GOALS = {
  precise: {
    label: "Precise words",
    brief:
      "Find vague, generic or overused words (e.g. good, nice, thing, very, really, get, a lot) where a more precise word would say more. Offer 2-3 alternative words that fit this exact sentence. Prefer precise and plain over fancy: never suggest a rarer word just to sound sophisticated.",
  },
  show: {
    label: "Show, don't tell",
    brief:
      "Find lines where an abstract word does all the work and nothing concrete is there (e.g. 'I was nervous', 'it was beautiful', 'he was rude', with no image, action or detail around it). A line that already gives a concrete thing (a seagull, a bus stop, cold noodles) IS showing, even if it also names a feeling: leave it alone. Ask one short question, tied to this exact moment, that helps the writer find a detail. Do not write the image for them.",
  },
  noai: {
    label: "No AI phrases",
    brief:
      "Find stock phrases and clichés that make writing sound machine-made or generic (e.g. 'in today's fast-paced world', 'delve into', 'a testament to', 'it's worth noting', 'game changer'). Say what it is and nudge the writer to say the specific thing they mean in their own words. Do not provide a replacement sentence.",
  },
  voice: {
    label: "Keep your voice",
    brief:
      "Find lines that are distinctive and worth keeping: an unusual image, rhythm, turn of phrase or way of seeing, including phrasing that may come from the writer's first language and works. Tell the writer briefly why it works, so they keep it rather than 'correcting' it. Only flag lines that really stand out.",
  },
} as const;
type GoalId = keyof typeof GOALS;

const AI_PHRASES = AI_PHRASE_CATEGORIES.flatMap((c) => c.phrases);

function buildSystem(goals: GoalId[], firstLanguage: string, task: string, starter: string): string {
  const list = goals.map((g) => `- "${g}" (${GOALS[g].label}): ${GOALS[g].brief}`).join("\n");
  return `You are a warm, sharp creative writing teacher coaching someone who writes in English, often as a second language. The writer chose what they want to work on today. Coach ONLY on these goals:
${list}
${goals.includes("noai") ? `\nPhrases that often signal AI-written text, for reference: ${AI_PHRASES.join("; ")}.\n` : ""}${firstLanguage ? `\nThe writer's first language is ${firstLanguage}. Use this only to understand their phrasing, mainly for "Keep your voice".\n` : ""}${task ? `\nThe writer is doing today's exercise from a 30-day writing challenge. ${task}\nCoach in light of the exercise: if a line breaks the level-up rule (e.g. uses a banned word or misses a word limit), point that out under the most relevant goal. Never use the word "twist".\n` : ""}${starter ? `\nThe app gave the writer these opening words as a starter: "${starter}". They are not the writer’s choice: never quote, judge or flag them. Coach only what the writer added.\n` : ""}
Rules:
- Never rewrite the writer's sentences and never write new sentences for them. Your job is to help them see, not to do it for them.
- Every note points at one place in the text. "quote" must be copied EXACTLY from the text (verbatim, same case and punctuation), a few words to one sentence long, so the app can find it.
- "note": at most 25 words, plain English, specific to this line. Explain why, like a teacher would. No praise padding. Don't mention the exercise rules unless the line breaks one.
- "options": only for "precise": 2-3 single words or phrases of at most 3 words. For every other goal, an empty array.
- Be sparing. Flag something only if a good writing teacher would clearly stop there. A short daily line usually needs 0 to 2 notes. If the line works, return no notes: that is a good result, not a failure. Do not invent problems.
- "working": always say, in at most 20 words, the one specific thing that works best in the writing (name the word or detail), like a teacher who read it with pleasure. Be honest and concrete, never generic ("great job", "nice writing").
- Ignore spelling and grammar unless they change the meaning.

Respond with ONLY a JSON object, no markdown fences:
{"working":"...","items":[{"goal":"precise|show|noai|voice","quote":"...","note":"...","options":["..."]}]}`;
}

type Item = { goal: GoalId; quote: string; note: string; options: string[] };

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("Stage coach: ANTHROPIC_API_KEY is not set for this deployment");
    return NextResponse.json({ error: "The coach isn't set up on this link yet (no AI key).", code: "no_key" }, { status: 503 });
  }
  try {
    if (!allow(getClientIp(request))) {
      return NextResponse.json({ error: "You've checked a lot this hour. Try again a bit later." }, { status: 429 });
    }
    const body = await request.json().catch(() => null);
    const text = typeof body?.text === "string" ? body.text : "";
    const goals = (Array.isArray(body?.goals) ? body.goals : []).filter((g: unknown): g is GoalId =>
      typeof g === "string" && g in GOALS
    );
    const firstLanguage = typeof body?.firstLanguage === "string" ? body.firstLanguage.replace(/[^\p{L}\s-]/gu, "").trim().slice(0, 40) : "";

    const task = typeof body?.task === "string" ? body.task.slice(0, 600) : "";
    const starter = typeof body?.starter === "string" ? body.starter.replace(/["`$\\]/g, "").slice(0, 80) : "";
    if (!goals.length) return NextResponse.json({ error: "Switch on at least one thing to work on." }, { status: 400 });
    if (text.trim().length < 20) return NextResponse.json({ error: "Write a little more first." }, { status: 400 });
    if (text.length > MAX_CHARS) return NextResponse.json({ error: `The coach reads up to ${MAX_CHARS} characters at a time.` }, { status: 400 });

    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: buildSystem(goals, firstLanguage, task, starter),
      messages: [{ role: "user", content: `<text>\n${text}\n</text>` }],
    });
    void logAiUsage({ feature: FEATURE, model: MODEL, usage: message.usage });

    const block = message.content.find((c) => c.type === "text");
    if (!block || block.type !== "text") throw new Error("no text block");
    const raw = block.text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("no json");
    const parsed = JSON.parse(match[0]);

    const st = starter.trim();
    const items: Item[] = (Array.isArray(parsed?.items) ? parsed.items : [])
      .filter(
        (i: Record<string, unknown>) =>
          i && typeof i.quote === "string" && typeof i.note === "string" && goals.includes(i.goal as GoalId) && text.includes(i.quote as string) &&
          // Never a note that only quotes the starter we wrote for them.
          !(st && st.includes((i.quote as string).trim()))
      )
      .slice(0, MAX_ITEMS)
      .map((i: Record<string, unknown>) => ({
        goal: i.goal as GoalId,
        quote: (i.quote as string).slice(0, 400),
        note: (i.note as string).slice(0, 400),
        options: i.goal === "precise" && Array.isArray(i.options) ? (i.options as unknown[]).filter((o) => typeof o === "string").slice(0, 3) : [],
      }));

    const working = typeof parsed?.working === "string" ? parsed.working.slice(0, 200) : "";
    return NextResponse.json({ items, working }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Stage coach error:", error);
    // A short, non-secret reason helps diagnose a failing deployment (e.g. authentication_error, not_found_error).
    const code =
      error instanceof Anthropic.APIError
        ? `${error.status ?? ""} ${(error.error as { error?: { type?: string } } | undefined)?.error?.type ?? error.name}`.trim()
        : error instanceof SyntaxError ? "bad_json" : "unknown";
    return NextResponse.json({ error: `The coach couldn't read this just now. Try again. (${code})`, code }, { status: 500 });
  }
}
