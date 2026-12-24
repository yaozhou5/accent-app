import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { authorHash, cleanName, roomClient, roomLimit } from "@/lib/room";

// Thumbs up on someone's piece; tapping again takes it back.
// Stored as a room_suggestions row with kind "like" (word_index -1), so no new table is needed.
// Likes are not feedback: the room leaves them out of notes, "This week" and the waiting list.
export async function POST(request: NextRequest) {
  if (!roomLimit("like:" + getClientIp(request), 300)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const hash = authorHash(body.key);
  const postId = typeof body.post_id === "string" ? body.post_id : "";
  if (!hash || !postId) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  try {
    const db = roomClient();
    const post = await db.from("room_posts").select("id, author_hash").eq("id", postId).eq("hidden", false).maybeSingle();
    if (post.error) throw post.error;
    if (!post.data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (post.data.author_hash === hash) return NextResponse.json({ error: "own_post" }, { status: 400 });
    const del = await db.from("room_suggestions").delete().eq("post_id", postId).eq("author_hash", hash).eq("kind", "like").select("id");
    if (del.error) throw del.error;
    let liked = false;
    if (!del.data?.length) {
      const ins = await db.from("room_suggestions").insert({ post_id: postId, author_hash: hash, name: cleanName(body.name), kind: "like", word_index: -1, word: "", suggestion: "like", used: false });
      if (ins.error) throw ins.error;
      liked = true;
    }
    const n = await db.from("room_suggestions").select("id", { count: "exact", head: true }).eq("post_id", postId).eq("kind", "like").eq("hidden", false);
    if (n.error) throw n.error;
    return NextResponse.json({ ok: true, liked, likes: n.count ?? 0 });
  } catch (error) {
    console.error("Room like:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
