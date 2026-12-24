import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { authorHash, cleanName, freePosts, roomClient, roomDay, roomEnvironment, roomLimit } from "@/lib/room";

// How many new pieces this writer may still post for free (null = no limit).
async function freeLeft(db: ReturnType<typeof roomClient>, hash: string): Promise<number | null> {
  const limit = freePosts();
  if (!limit) return null;
  const { count, error } = await db.from("room_posts").select("id", { count: "exact", head: true }).eq("environment", roomEnvironment()).eq("author_hash", hash);
  if (error) throw error;
  return Math.max(0, limit - (count ?? 0));
}

const DAYS_SHOWN = 7;
const MAX_LEN = 10000;

// GET: the last 7 days of posts, newest first (with feedback). The caller's key, if sent, marks their own.
// POST: add a piece, or edit your own (send its id). Free writing: no prompt.
export async function GET(request: NextRequest) {
  const me = authorHash(request.nextUrl.searchParams.get("key"));
  const day = roomDay();
  try {
    const db = roomClient();
    const posts = await db
      .from("room_posts")
      .select("id, day, name, body, author_hash, created_at")
      .eq("environment", roomEnvironment())
      .gte("day", since(day))
      .eq("hidden", false)
      .order("created_at", { ascending: false })
      .limit(300);
    if (posts.error) throw posts.error;
    const ids = (posts.data ?? []).map((p) => p.id);
    const sugg = ids.length
      ? await db
          .from("room_suggestions")
          .select("id, post_id, name, kind, word_index, word, suggestion, used, author_hash, created_at")
          .in("post_id", ids)
          .eq("hidden", false)
          .order("created_at", { ascending: true })
      : { data: [], error: null };
    if (sugg.error) throw sugg.error;
    const out = (posts.data ?? []).map((p) => ({
      id: p.id,
      day: p.day,
      name: p.name,
      body: p.body,
      mine: !!me && p.author_hash === me,
      likes: (sugg.data ?? []).filter((s) => s.post_id === p.id && s.kind === "like").length,
      liked: !!me && (sugg.data ?? []).some((s) => s.post_id === p.id && s.kind === "like" && s.author_hash === me),
      suggestions: (sugg.data ?? [])
        .filter((s) => s.post_id === p.id && s.kind !== "like")
        .map((s) => ({ id: s.id, name: s.name, kind: s.kind ?? "word", i: s.word_index, word: s.word, suggestion: s.suggestion, used: s.used, mine: !!me && s.author_hash === me })),
    }));
    const free_left = me ? await freeLeft(db, me) : freePosts() || null;
    return NextResponse.json({ day, posts: out, free_left, free_total: freePosts() || null }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Room GET:", error);
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }
}

function since(day: string): string {
  const d = new Date(day + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() - (DAYS_SHOWN - 1));
  return d.toISOString().slice(0, 10);
}

export async function POST(request: NextRequest) {
  if (!roomLimit("post:" + getClientIp(request), 20)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const hash = authorHash(body.key);
  const text = typeof body.text === "string" ? body.text.replace(/\r/g, "").trim() : "";
  if (!hash) return NextResponse.json({ error: "bad_key" }, { status: 400 });
  if (text.length < 3 || text.length > MAX_LEN) return NextResponse.json({ error: "length" }, { status: 400 });
  const id = typeof body.id === "string" ? body.id : "";
  try {
    const db = roomClient();
    if (id) {
      // Edit your own piece.
      const res = await db
        .from("room_posts")
        .update({ body: text, name: cleanName(body.name), updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("author_hash", hash)
        .select("id")
        .maybeSingle();
      if (res.error) throw res.error;
      if (!res.data) return NextResponse.json({ error: "not_yours" }, { status: 403 });
      return NextResponse.json({ ok: true, id: res.data.id });
    }
    const left = await freeLeft(db, hash);
    if (left === 0) return NextResponse.json({ error: "limit", free_total: freePosts() }, { status: 402 });
    const res = await db
      .from("room_posts")
      .insert({ environment: roomEnvironment(), day: roomDay(), author_hash: hash, name: cleanName(body.name), body: text })
      .select("id")
      .single();
    // Until migration 20261223000002 runs, the database allows one piece per person per day.
    if (res.error?.code === "23505") return NextResponse.json({ error: "one_per_day" }, { status: 409 });
    if (res.error) throw res.error;
    return NextResponse.json({ ok: true, id: res.data.id });
  } catch (error) {
    console.error("Room POST:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
