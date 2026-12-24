import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { authorHash, roomClient, roomEnvironment, roomLimit } from "@/lib/room";

// "My lines": everything this writer posted, newest first, with the feedback they got.
// The key is the writer's personal code (or the older random key), never stored as is.
export async function GET(request: NextRequest) {
  // Limits guessing other people's codes.
  if (!roomLimit("me:" + getClientIp(request), 120)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const me = authorHash(request.nextUrl.searchParams.get("key"));
  if (!me) return NextResponse.json({ error: "bad_key" }, { status: 400 });
  try {
    const db = roomClient();
    const posts = await db
      .from("room_posts")
      .select("id, day, name, body")
      .eq("environment", roomEnvironment())
      .eq("author_hash", me)
      .order("day", { ascending: false })
      .limit(400);
    if (posts.error) throw posts.error;
    const ids = (posts.data ?? []).map((p) => p.id);
    const got = ids.length
      ? await db.from("room_suggestions").select("post_id, name, kind, word_index, word, suggestion, used").in("post_id", ids).eq("hidden", false).order("created_at")
      : { data: [], error: null };
    if (got.error) throw got.error;
    const given = await db.from("room_suggestions").select("id", { count: "exact", head: true }).eq("author_hash", me).neq("kind", "like");
    if (given.error) throw given.error;
    return NextResponse.json(
      {
        found: ids.length > 0 || (given.count ?? 0) > 0,
        name: posts.data?.[0]?.name ?? null,
        days: ids.length,
        edits_given: given.count ?? 0,
        posts: (posts.data ?? []).map((p) => ({
          day: p.day,
          body: p.body,
          likes: (got.data ?? []).filter((s) => s.post_id === p.id && s.kind === "like").length,
          feedback: (got.data ?? []).filter((s) => s.post_id === p.id && s.kind !== "like").map((s) => ({ name: s.name, kind: s.kind ?? "word", i: s.word_index, word: s.word, text: s.suggestion, used: s.used })),
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Room me:", error);
    return NextResponse.json({ error: "load_failed" }, { status: 500 });
  }
}
