import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { authorHash, cleanName, roomClient, roomLimit, tokens, wordCore } from "@/lib/room";

// Feedback on someone's post, about the writing only:
// kind "word": suggest a replacement for one word (i = word index).
// kind "note": a short note on the highlighted words i..j (i >= 0) or on the whole post (i = -1).
export async function POST(request: NextRequest) {
  if (!roomLimit("suggest:" + getClientIp(request), 120)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const hash = authorHash(body.key);
  const postId = typeof body.post_id === "string" ? body.post_id : "";
  const kind = body.kind === "note" ? "note" : "word";
  const i = typeof body.i === "number" && Number.isInteger(body.i) ? body.i : -2;
  const jRaw = typeof body.j === "number" && Number.isInteger(body.j) ? body.j : i;
  const j = Math.min(Math.max(jRaw, i), i + 24);
  const text = typeof body.suggestion === "string" ? body.suggestion.replace(/\s+/g, " ").trim() : "";
  if (!hash || !postId || i < -1 || (kind === "word" && i < 0)) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  if (!text) return NextResponse.json({ error: "empty" }, { status: 400 });
  if (kind === "word" && (text.length > 40 || text.split(" ").length > 4)) return NextResponse.json({ error: "too_long" }, { status: 400 });
  if (kind === "note" && text.length > 240) return NextResponse.json({ error: "too_long" }, { status: 400 });
  try {
    const db = roomClient();
    const post = await db.from("room_posts").select("id, body, author_hash").eq("id", postId).eq("hidden", false).maybeSingle();
    if (post.error) throw post.error;
    if (!post.data) return NextResponse.json({ error: "not_found" }, { status: 404 });
    if (post.data.author_hash === hash) return NextResponse.json({ error: "own_post" }, { status: 400 });
    let word = "";
    if (i >= 0) {
      const toks = tokens(post.data.body);
      const tok = toks[i];
      if (!tok) return NextResponse.json({ error: "changed" }, { status: 409 });
      // A note can cover several words: keep the phrase, without punctuation at its ends.
      word = kind === "note" && j > i ? wordCore(toks.slice(i, j + 1).join(" ")) : wordCore(tok);
      if (!word) return NextResponse.json({ error: "changed" }, { status: 409 });
      if (kind === "word" && word.toLowerCase() === text.toLowerCase()) return NextResponse.json({ error: "same" }, { status: 400 });
    }
    if (kind === "word") {
      // One word suggestion per person per word: a new one replaces the old.
      const del = await db.from("room_suggestions").delete().eq("post_id", postId).eq("author_hash", hash).eq("word_index", i).eq("kind", "word");
      if (del.error) throw del.error;
    }
    const res = await db.from("room_suggestions").insert({ post_id: postId, author_hash: hash, name: cleanName(body.name), kind, word_index: i, word, suggestion: text, used: false });
    if (res.error) throw res.error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Room suggest:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
