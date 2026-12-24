import { NextRequest, NextResponse } from "next/server";
import { authorHash, roomClient, roomEnvironment, weekStart } from "@/lib/room";

// "This week" in the room: who showed up on which days, and who gave feedback (the flock),
// plus the older ranked lists (week and all time). Names are the ones writers picked.
type Row = { author_hash: string; name: string; at: string };
function rank(rows: Row[], me: string | null, since?: string) {
  const by = new Map<string, { name: string; n: number; at: string }>();
  for (const r of rows) {
    if (since && r.at.slice(0, 10) < since) continue;
    const e = by.get(r.author_hash);
    if (!e) by.set(r.author_hash, { name: r.name, n: 1, at: r.at });
    else { e.n++; if (r.at > e.at) { e.at = r.at; e.name = r.name; } }
  }
  return [...by.entries()]
    .map(([h, e]) => ({ name: e.name, n: e.n, you: h === me }))
    .sort((a, b) => b.n - a.n)
    .slice(0, 10);
}

export async function GET(request: NextRequest) {
  const me = authorHash(request.nextUrl.searchParams.get("key"));
  try {
    const db = roomClient();
    const env = roomEnvironment();
    const posts = await db.from("room_posts").select("author_hash, name, day, created_at").eq("environment", env).eq("hidden", false).limit(20000);
    if (posts.error) throw posts.error;
    const edits = await db
      .from("room_suggestions")
      .select("author_hash, name, kind, used, created_at, room_posts!inner(environment, author_hash, name)")
      .eq("room_posts.environment", env)
      .eq("hidden", false)
      .limit(50000);
    if (edits.error) throw edits.error;
    // Days written, not pieces: several pieces on one day count once.
    const seen = new Set<string>();
    const p: Row[] = (posts.data ?? [])
      .filter((r) => { const k = r.author_hash + "|" + r.day; if (seen.has(k)) return false; seen.add(k); return true; })
      .map((r) => ({ author_hash: r.author_hash, name: r.name, at: String(r.day) }));
    const e: Row[] = (edits.data ?? []).filter((r) => r.kind !== "like").map((r) => ({ author_hash: r.author_hash, name: r.name, at: String(r.created_at) }));
    const since = weekStart();
    // The flock: everyone active this week, with the days they wrote and the feedback they gave.
    type Bird = { name: string; you: boolean; at: string; days: Set<string>; notes: number; words: number; taken: number; helped: Set<string> };
    const flock = new Map<string, Bird>();
    const bird = (h: string, name: string, at: string) => {
      let b = flock.get(h);
      if (!b) { b = { name, you: h === me, at, days: new Set(), notes: 0, words: 0, taken: 0, helped: new Set() }; flock.set(h, b); }
      if (at > b.at) { b.at = at; b.name = name; }
      return b;
    };
    for (const r of posts.data ?? []) if (String(r.day) >= since) bird(r.author_hash, r.name, String(r.created_at)).days.add(String(r.day));
    for (const r of edits.data ?? []) {
      if (r.kind === "like" || String(r.created_at).slice(0, 10) < since) continue;
      const b = bird(r.author_hash, r.name, String(r.created_at));
      if (r.kind === "note") b.notes++; else { b.words++; if (r.used) b.taken++; }
      // Whose writing they gave feedback on: every piece of feedback counts the same.
      const post = (Array.isArray(r.room_posts) ? r.room_posts[0] : r.room_posts) as { name?: string } | null;
      if (post?.name) b.helped.add(post.name);
    }
    const birds = [...flock.values()]
      .map((b) => ({ name: b.name, you: b.you, days: [...b.days].sort(), helped: [...b.helped].sort(), notes: b.notes, words: b.words, taken: b.taken }))
      .sort((a, b) => b.days.length - a.days.length || b.notes + b.words - (a.notes + a.words) || a.name.localeCompare(b.name));
    return NextResponse.json(
      { week_start: since, flock: birds, week: { writers: rank(p, me, since), editors: rank(e, me, since) }, all: { writers: rank(p, me), editors: rank(e, me) } },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Room board:", error);
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }
}
