import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { authorHash, cleanName, roomClient, roomLimit, tokens, wordCore } from "@/lib/room";

// Suggest a different word for one word in someone's post. Words only, no comments.
export async function POST(request: NextRequest) {
  if (!roomLimit("suggest:" + getClientIp(request), 80)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const hash = authorHash(body.key);
  const postId = typeof body.post_id === "string" ? body.post_id : "";
  const i = typeof body.i === "number" ? body.i : -1;
  const suggestion = typeof body.suggestion === "string" ? body.suggestion.replace(/\s+/g, " ").trim() : "";
  if (!hash || !postId || i < 0) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  // A word or a short phrase: never a comment.
  if (!suggestion || suggestion.length > 40 || suggestion.split(" ").length > 4) return NextResponse.json({ error: "too_long" }, { status: 400 });
  try {
    const db = roomClient();
    const post = await db.from("room_posts").select("id, body, author_hash").eq("id", postId).eq("hidden", false).maybeSingle();
    if (post.error) throw post.error;
    if (!post.data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (post.data.author_hash === hash) return NextResponse.json({ error: "own_post" }, { status: 400 });
    const tok = tokens(post.data.body)[i];
    if (!tok) return NextResponse.json({ error: "changed" }, { status: 409 });
    const word = wordCore(tok);
    if (!word || word.toLowerCase() === suggestion.toLowerCase()) return NextResponse.json({ error: "same" }, { status: 400 });
    const res = await db
      .from("room_suggestions")
      .upsert(
        { post_id: postId, author_hash: hash, name: cleanName(body.name), word_index: i, word, suggestion, used: false },
        { onConflict: "post_id,author_hash,word_index" }
      );
    if (res.error) throw res.error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Room suggest:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
