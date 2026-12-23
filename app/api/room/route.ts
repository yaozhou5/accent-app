import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { authorHash, cleanName, roomClient, roomDay, roomEnvironment, roomLimit } from "@/lib/room";

// GET: today's posts (with suggestions). The caller's key, if sent, marks their own post.
// POST: write or rewrite today's post.
export async function GET(request: NextRequest) {
  const me = authorHash(request.nextUrl.searchParams.get("key"));
  const day = roomDay();
  try {
    const db = roomClient();
    const posts = await db
      .from("room_posts")
      .select("id, name, body, author_hash, created_at")
      .eq("environment", roomEnvironment())
      .eq("day", day)
      .eq("hidden", false)
      .order("created_at", { ascending: true })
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
      name: p.name,
      body: p.body,
      mine: !!me && p.author_hash === me,
      suggestions: (sugg.data ?? [])
        .filter((s) => s.post_id === p.id)
        .map((s) => ({ id: s.id, name: s.name, kind: s.kind ?? "word", i: s.word_index, word: s.word, suggestion: s.suggestion, used: s.used, mine: !!me && s.author_hash === me })),
    }));
    return NextResponse.json({ day, posts: out }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Room GET:", error);
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  if (!roomLimit("post:" + getClientIp(request), 20)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const hash = authorHash(body.key);
  const text = typeof body.text === "string" ? body.text.replace(/\r/g, "").trim() : "";
  if (!hash) return NextResponse.json({ error: "bad_key" }, { status: 400 });
  if (text.length < 3 || text.length > 1200) return NextResponse.json({ error: "length" }, { status: 400 });
  try {
    const db = roomClient();
    const res = await db
      .from("room_posts")
      .upsert(
        { environment: roomEnvironment(), day: roomDay(), author_hash: hash, name: cleanName(body.name), body: text, updated_at: new Date().toISOString() },
        { onConflict: "environment,day,author_hash" }
      )
      .select("id")
      .single();
    if (res.error) throw res.error;
    return NextResponse.json({ ok: true, id: res.data.id });
  } catch (error) {
    console.error("Room POST:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
