import { NextRequest, NextResponse } from "next/server";
import { authorHash, roomClient, roomEnvironment, weekStart } from "@/lib/room";

// Leaderboard: who wrote on the most days, and who gave the most feedback.
// This week (from Monday, Amsterdam time) and all time. Names are the ones writers picked.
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
    const posts = await db.from("room_posts").select("author_hash, name, day").eq("environment", env).eq("hidden", false).limit(20000);
    if (posts.error) throw posts.error;
    const edits = await db
      .from("room_suggestions")
      .select("author_hash, name, created_at, room_posts!inner(environment)")
      .eq("room_posts.environment", env)
      .eq("hidden", false)
      .limit(50000);
    if (edits.error) throw edits.error;
    // Days written, not pieces: several pieces on one day count once.
    const seen = new Set<string>();
    const p: Row[] = (posts.data ?? [])
      .filter((r) => { const k = r.author_hash + "|" + r.day; if (seen.has(k)) return false; seen.add(k); return true; })
      .map((r) => ({ author_hash: r.author_hash, name: r.name, at: String(r.day) }));
    const e: Row[] = (edits.data ?? []).map((r) => ({ author_hash: r.author_hash, name: r.name, at: String(r.created_at) }));
    const since = weekStart();
    return NextResponse.json(
      { week_start: since, week: { writers: rank(p, me, since), editors: rank(e, me, since) }, all: { writers: rank(p, me), editors: rank(e, me) } },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Room board:", error);
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }
}
