import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/rate-limit";
import { roomLimit } from "@/lib/room";

// Writing room: bring in a post someone already published, from its link.
// Only known hosts are fetched (no arbitrary URLs from the server):
// Substack posts (*.substack.com) read from the page; X posts through X's public embed (oEmbed).
// LinkedIn blocks this, so it gets a friendly "paste or screenshot it" answer.
const UA = "Mozilla/5.0 (compatible; AccentWritingRoom/1.0; +https://www.myaccent.io/room)";

function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&mdash;/g, "—").replace(/&ndash;/g, "–")
    .replace(/&hellip;/g, "…").replace(/&rsquo;/g, "’").replace(/&lsquo;/g, "‘").replace(/&rdquo;/g, "”").replace(/&ldquo;/g, "“")
    .replace(/&amp;/g, "&");
}
function htmlToText(html: string): string {
  return decode(
    html
      .replace(/<(script|style|figure|figcaption|button|svg|form)[\s\S]*?<\/\1>/gi, "")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|h[1-6]|li|blockquote|div|pre)>/gi, "\n\n")
      .replace(/<li[^>]*>/gi, "• ")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function substack(url: URL): Promise<string> {
  const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("fetch " + r.status);
  const html = await r.text();
  const title = decode(html.match(/<meta[^>]+property="og:title"[^>]*content="([^"]*)"/)?.[1] ?? "").trim();
  const start = html.search(/<div class="available-content"|<div class="body markup"/);
  if (start < 0) throw new Error("no body");
  let body = html.slice(start);
  const end = body.search(/<div class="(post-footer|subscription-widget-wrap|paywall)|<\/article>/);
  if (end > 0) body = body.slice(0, end);
  const text = htmlToText(body);
  return (title && !text.startsWith(title) ? title + "\n\n" : "") + text;
}

async function xPost(url: URL): Promise<string> {
  const api = "https://publish.twitter.com/oembed?omit_script=1&url=" + encodeURIComponent(url.toString());
  const r = await fetch(api, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10000) });
  if (!r.ok) throw new Error("oembed " + r.status);
  const d = (await r.json()) as { html?: string };
  const p = d.html?.match(/<p[^>]*>([\s\S]*?)<\/p>/)?.[1];
  if (!p) throw new Error("no text");
  return htmlToText(p);
}

export async function POST(request: NextRequest) {
  if (!roomLimit("link:" + getClientIp(request), 30)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  let url: URL;
  try {
    const body = (await request.json()) as { url?: unknown };
    url = new URL(String(body.url ?? "").trim());
  } catch {
    return NextResponse.json({ error: "bad_url" }, { status: 400 });
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return NextResponse.json({ error: "bad_url" }, { status: 400 });
  url.protocol = "https:";
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  try {
    let text: string;
    if (host === "linkedin.com" || host.endsWith(".linkedin.com") || host === "lnkd.in") return NextResponse.json({ error: "linkedin" }, { status: 422 });
    if (host.endsWith(".substack.com") && /^\/p\//.test(url.pathname)) text = await substack(url);
    else if (["x.com", "twitter.com", "mobile.twitter.com"].includes(host) && /\/status\/\d+/.test(url.pathname)) text = await xPost(url);
    else return NextResponse.json({ error: "unsupported" }, { status: 422 });
    if (!text) return NextResponse.json({ error: "no_text" }, { status: 422 });
    return NextResponse.json({ text: text.slice(0, 10000), cut: text.length > 10000 });
  } catch (error) {
    console.error("Room link:", error);
    return NextResponse.json({ error: "read_failed" }, { status: 502 });
  }
}
