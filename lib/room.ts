import { createHash } from "crypto";
import { earlyAccessClient, earlyAccessEnvironment } from "@/lib/newsletter-early-access";

// The writing room (/room). See supabase/migrations/20261223000000_writing_room.sql.
export const roomClient = earlyAccessClient;
export const roomEnvironment = earlyAccessEnvironment;

// Today's date in Amsterdam, so the day turns over at midnight for Yao's group.
export function roomDay(d = new Date()): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Europe/Amsterdam" });
}

// The browser keeps a random key; we only ever store its hash.
export function authorHash(key: unknown): string | null {
  if (typeof key !== "string" || key.length < 8 || key.length > 100) return null;
  return createHash("sha256").update("room:" + key).digest("hex");
}

export function cleanName(name: unknown): string {
  const n = typeof name === "string" ? name.replace(/\s+/g, " ").trim().slice(0, 30) : "";
  return n || "Anonymous writer";
}

// Words are the non-space tokens of a post; punctuation around a word stays put.
// Must match tokens() in public/room/index.html.
export function tokens(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}
const CORE = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;
export function wordCore(token: string): string {
  return (token.match(CORE)?.[2] ?? token);
}
// Replace the word at index (keeping punctuation and the original spacing).
export function replaceWord(text: string, index: number, word: string, next: string): string | null {
  let i = -1;
  let done = false;
  const out = text.replace(/\S+/g, (tok) => {
    i++;
    if (i !== index) return tok;
    const m = tok.match(CORE);
    if (!m || m[2] !== word) return tok;
    done = true;
    return m[1] + next + m[3];
  });
  return done ? out : null;
}

// Simple per-instance limiter with its own budget (lib/rate-limit allows only 10 an hour).
const hits = new Map<string, { n: number; reset: number }>();
export function roomLimit(key: string, max: number): boolean {
  const now = Date.now();
  const e = hits.get(key);
  if (!e || e.reset < now) { hits.set(key, { n: 1, reset: now + 3600_000 }); return true; }
  if (e.n >= max) return false;
  e.n++;
  return true;
}

// Monday of the current week (Amsterdam), for the weekly leaderboard.
export function weekStart(d = new Date()): string {
  const day = new Date(roomDay(d) + "T12:00:00Z");
  const dow = (day.getUTCDay() + 6) % 7; // Monday = 0
  day.setUTCDate(day.getUTCDate() - dow);
  return day.toISOString().slice(0, 10);
}

// Free posts per writer (new pieces, all time; edits and feedback are always free).
// Off during the WeChat beta (Yao, 23 Dec). To switch it on, set ROOM_FREE_POSTS in Vercel,
// e.g. 3; people past it see a "keep me posted" email form (tag "Writing room unlimited").
export function freePosts(): number {
  const n = Number(process.env.ROOM_FREE_POSTS ?? 0);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
}
