import { NextRequest, NextResponse } from "next/server";
import { authorHash, replaceWord, roomClient } from "@/lib/room";

// The writer takes a suggested word into their own post.
export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "bad_request" }, { status: 400 }); }
  const hash = authorHash(body.key);
  const id = typeof body.suggestion_id === "string" ? body.suggestion_id : "";
  if (!hash || !id) return NextResponse.json({ error: "bad_request" }, { status: 400 });
  try {
    const db = roomClient();
    const s = await db.from("room_suggestions").select("id, post_id, kind, word_index, word, suggestion").eq("id", id).maybeSingle();
    if (s.error) throw s.error;
    if (!s.data || (s.data.kind ?? "word") !== "word") return NextResponse.json({ error: "not_found" }, { status: 404 });
    const post = await db.from("room_posts").select("id, body, author_hash").eq("id", s.data.post_id).maybeSingle();
    if (post.error) throw post.error;
    if (!post.data || post.data.author_hash !== hash) return NextResponse.json({ error: "not_yours" }, { status: 403 });
    const next = replaceWord(post.data.body, s.data.word_index, s.data.word, s.data.suggestion);
    if (next === null) return NextResponse.json({ error: "changed" }, { status: 409 });
    const up = await db.from("room_posts").update({ body: next, updated_at: new Date().toISOString() }).eq("id", post.data.id);
    if (up.error) throw up.error;
    await db.from("room_suggestions").update({ used: true }).eq("id", id);
    return NextResponse.json({ ok: true, body: next });
  } catch (error) {
    console.error("Room use:", error);
    return NextResponse.json({ error: "save_failed" }, { status: 500 });
  }
}
