// Demo mode for the writing room: open /room?demo to see it full of sample writers.
// Nothing here touches the database. It answers the room's /api/room calls in the browser,
// from the sample data below, and forgets everything on reload. For Yao to preview the room
// before her WeChat group joins; the real room (/room without ?demo) never loads this file.

const today = new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Amsterdam" });
const ago = (n) => { const d = new Date(today + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
let seq = 0;
const id = () => "demo-" + ++seq;
const YOU = "you";

// Sample writers and pieces. Words in feedback must match the piece's words at that index.
const posts = [
  { id: id(), a: "lin", name: "Lin", day: today, body: "This morning the canal was so quiet that I could hear the bikes before I saw them. I stood there with my coffee and felt, for the first time, that this city is also mine." },
  { id: id(), a: "marco", name: "Marco", day: today, body: "I have been postponing this email for three days. Not because it is difficult, but because once I send it, the decision is real." },
  { id: id(), a: "aiko", name: "Aiko", day: today, body: "My manager said my presentation was very good. I think she meant it. But in my head I only heard the one slide where I forgot the word \"forecast\"." },
  { id: id(), a: "sofia", name: "Sofia", day: ago(1), body: "Dear landlord,\n\nThe heater in my bedroom is broken since Monday. I would be grateful if someone could come this week, because the nights are getting very cold.\n\nKind regards,\nSofia" },
  { id: id(), a: "wei", name: "Wei", day: ago(1), body: "Learning English as an adult is like moving into a house where all the light switches are in the wrong place. You know where the light is. You just keep hitting the wall." },
  { id: id(), a: "pedro", name: "Pedro", day: ago(2), body: "Today I explained my job to my daughter. She listened, then asked why grown-ups need so many meetings to decide one thing. I did not have a good answer." },
  { id: id(), a: "lin", name: "Lin", day: ago(2), body: "Small win: I ordered at the bakery without switching to English when the lady switched to English first." },
  { id: id(), a: "aiko", name: "Aiko", day: ago(3), body: "I wrote my LinkedIn summary four times today. Every version sounded like someone more confident than me pretending to be me." },
  { id: id(), a: "mei", name: "Mei", day: today, body: "I keep a list of English words I like the sound of. Today I added \"dawdle\". I don't need it for anything. I just like having it." },
  { id: id(), a: YOU, name: "Shay", day: ago(2), body: "The alpacas did not make a sound. They just chewed, and looked at us like we were the strange ones." },
];

// A longer essay from the WeChat group, read from a screenshot Yao shared (writer shown as "Jun" in the demo).
posts.push({ id: id(), a: "jun", name: "Jun", day: today, body: "Will human beings become pets of AGI?\n\nIs it possible for human beings to become pets of AGI in the near or distant future? My answer is positive. The possibility comes from the reasoning that AGI can learn independently. The autonomous learning ability enables AGI to explore and analyze things by setting up models, to have the ability of self-reflection, memorizing and recalling, checking its own state, and finally making judgments. So far, we can say that AGI has a mindset which is similar to the subjectivity of human beings, or in simple terms, a personality, which is not based on life experience but on self-learning through reading. And in the historical documents of human beings, there are great many examples for AGI to learn to love and hate, to control and dominate, to favor and discriminate. As AGI with a human-like personality possesses intelligence far beyond that of human beings, what will happen to humankind? If we don’t need to work, what will we do? To become pets of AGI or be wiped out by AGI, is there a third way out?\n\nAs we know that human civilization is based on a legal system and a moral system, can we expect the ethics and morality system to be developed inside AGI without life experience? Kubrick inspires us to think about the ethics of science in his film 2001: A Space Odyssey. In the film story, HAL 9000 (Heuristically Programmed Algorithmic Computer) killed the three astronauts in hibernation not because it had an ambition to dominate the team. Hal is simply motivated by the task-priority programming, enabling it to reason out that the astronauts will give up the task after they know the real destination of the space odyssey.\n\nSo the governance of AI is the most challenging issue in current society. I hope sincerely that AI and AGI are essentially and eternally the same as the bone rods in the hands of human ancestors ten thousand years ago." });

const sugs = [];
const add = (postIdx, a, name, kind, i, word, text, used = false) => sugs.push({ id: id(), post_id: posts[postIdx].id, a, name, kind, i, word, suggestion: text, used });
add(0, "wei", "Wei", "word", 3, "canal", "gracht");
add(0, "aiko", "Aiko", "note", -1, "", "The last line made me smile. \"Also mine\" is so simple and strong.");
add(0, "marco", "Marco", "note", 15, "saw", "Love this detail, I could hear it too.");
add(0, "pedro", "Pedro", "note", 15, "saw", "Maybe \"spotted\"? It sounds quicker, like the bikes.");
add(1, "sofia", "Sofia", "word", 2, "been", "kept");
add(1, "lin", "Lin", "note", -1, "", "The second sentence is the whole story. Maybe end on \"real\" with no more words? You already did. Perfect.");
add(2, "pedro", "Pedro", "word", 6, "very", "really");
add(2, "lin", "Lin", "note", 25, "forgot", "I know this feeling exactly.");
add(3, "marco", "Marco", "word", 7, "is", "has been");
add(3, "wei", "Wei", "word", 17, "can", "could", true);
add(3, "aiko", "Aiko", "note", -1, "", "Clear and polite. The \"because the nights are getting very cold\" makes it human.");
add(4, "pedro", "Pedro", "note", -1, "", "This metaphor is perfect. I am stealing it for my WhatsApp status.");
add(4, "sofia", "Sofia", "word", 30, "hitting", "walking into");
add(5, "aiko", "Aiko", "note", -1, "", "Your daughter is a better consultant than all of us.");
add(7, "lin", "Lin", "note", 14, "confident", "Maybe that person IS you, on a good day?");
add(9, "lin", "Lin", "word", 6, "sound", "noise");
add(9, "marco", "Marco", "note", -1, "", "\"Like we were the strange ones\" is a great last line.");
// Feedback "you" gave others, for the leaderboard.
add(4, YOU, "Shay", "note", -1, "", "Yes! And sometimes the switch turns on the wrong room.");
add(6, YOU, "Shay", "note", -1, "", "This counts as a big win.");

// Sample likes: post index -> who liked it.
const likes = new Map();
[[0, ["aiko", "wei", "marco", "pedro"]], [1, ["lin", "sofia"]], [2, ["lin", "pedro", "wei"]], [3, ["aiko"]], [4, ["lin", "aiko", "sofia", "pedro", "marco"]], [5, ["aiko", "lin"]], [6, ["wei", "sofia", "marco"]], [7, ["lin"]], [9, ["lin", "marco", "aiko"]]]
  .forEach(([i, who]) => posts[i] && likes.set(posts[i].id, new Set(who)));
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
const tokens = (t) => t.split(/\s+/).filter(Boolean);
const CORE = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u;
const recent = () => posts.filter((p) => p.day >= ago(6)).sort((x, y) => (x.day < y.day ? 1 : x.day > y.day ? -1 : 0));
function weekStart() { const d = new Date(today + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); }
function rank(rows, since) {
  const by = new Map();
  for (const r of rows) { if (since && r.at < since) continue; const e = by.get(r.a) || { name: r.name, n: 0 }; e.n++; by.set(r.a, e); }
  return [...by.entries()].map(([a, e]) => ({ name: e.name, n: e.n, you: a === YOU })).sort((x, y) => y.n - x.n).slice(0, 10);
}

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url, location.href);
  if (!url.pathname.startsWith("/api/room")) return realFetch(input, init);
  const body = init.body && typeof init.body === "string" ? JSON.parse(init.body) : {};
  const p = url.pathname;
  if (p === "/api/room" && (init.method || "GET") === "GET") {
    return json({ day: today, free_left: null, free_total: null, posts: recent().map((x) => ({ id: x.id, day: x.day, name: x.name, body: x.body, mine: x.a === YOU,
      likes: (likes.get(x.id) || new Set()).size, liked: (likes.get(x.id) || new Set()).has(YOU),
      suggestions: sugs.filter((s) => s.post_id === x.id).map((s) => ({ id: s.id, name: s.name, kind: s.kind, i: s.i, word: s.word, suggestion: s.suggestion, used: s.used, mine: s.a === YOU })) })) });
  }
  if (p === "/api/room") {
    if (body.id) { const x = posts.find((q) => q.id === body.id && q.a === YOU); if (!x) return json({ error: "not_yours" }, 403); x.body = body.text; return json({ ok: true, id: x.id }); }
    const x = { id: id(), a: YOU, name: (body.name || "").trim() || "Shay", day: today, body: body.text };
    posts.push(x); return json({ ok: true, id: x.id });
  }
  if (p === "/api/room/suggest") {
    const x = posts.find((q) => q.id === body.post_id); if (!x) return json({ error: "not_found" }, 404);
    const j = Math.max(body.j ?? body.i, body.i);
    const word = body.i >= 0 ? ((tokens(x.body).slice(body.i, (body.kind === "note" ? j : body.i) + 1).join(" ").match(CORE) || [])[2] || "") : "";
    if (body.kind !== "note") { const old = sugs.findIndex((s) => s.post_id === x.id && s.a === YOU && s.i === body.i && s.kind === "word"); if (old >= 0) sugs.splice(old, 1); }
    sugs.push({ id: id(), post_id: x.id, a: YOU, name: (body.name || "").trim() || "Shay", kind: body.kind === "note" ? "note" : "word", i: body.i, word, suggestion: body.suggestion, used: false });
    return json({ ok: true });
  }
  if (p === "/api/room/use") {
    const s = sugs.find((q) => q.id === body.suggestion_id); const x = s && posts.find((q) => q.id === s.post_id);
    if (!x) return json({ error: "not_found" }, 404);
    let i = -1, done = false;
    x.body = x.body.replace(/\S+/g, (tok) => { i++; if (i !== s.i) return tok; const m = tok.match(CORE); if (!m || m[2] !== s.word) return tok; done = true; return m[1] + s.suggestion + m[3]; });
    if (!done) return json({ error: "changed" }, 409);
    s.used = true; return json({ ok: true, body: x.body });
  }
  if (p === "/api/room/me") {
    const mine = posts.filter((x) => x.a === YOU).sort((x, y) => (x.day < y.day ? 1 : -1));
    return json({ found: true, name: "Shay", days: new Set(mine.map((x) => x.day)).size, edits_given: sugs.filter((s) => s.a === YOU).length,
      posts: mine.map((x) => ({ day: x.day, body: x.body, likes: (likes.get(x.id) || new Set()).size, feedback: sugs.filter((s) => s.post_id === x.id).map((s) => ({ name: s.name, kind: s.kind, i: s.i, word: s.word, text: s.suggestion, used: s.used })) })) });
  }
  if (p === "/api/room/board") {
    const seen = new Set();
    const w = posts.filter((x) => { const k = x.a + x.day; if (seen.has(k)) return false; seen.add(k); return true; }).map((x) => ({ a: x.a, name: x.name, at: x.day }));
    const e = sugs.map((s) => ({ a: s.a, name: s.name, at: today }));
    const since = weekStart();
    const flock = new Map();
    const bird = (a, name) => { if (!flock.has(a)) flock.set(a, { name, you: a === YOU, days: new Set(), helped: new Set(), notes: 0, words: 0, taken: 0 }); return flock.get(a); };
    for (const x of posts) if (x.day >= since) bird(x.a, x.name).days.add(x.day);
    for (const s of sugs) { const b = bird(s.a, s.name); if (s.kind === "note") b.notes++; else { b.words++; if (s.used) b.taken++; } b.helped.add(posts.find((x) => x.id === s.post_id).name); }
    const birds = [...flock.values()].map((b) => ({ ...b, days: [...b.days].sort(), helped: [...b.helped].sort() })).sort((x, y) => y.days.length - x.days.length || y.notes + y.words - (x.notes + x.words));
    return json({ week_start: since, flock: birds, week: { writers: rank(w, since), editors: rank(e, since) }, all: { writers: rank(w), editors: rank(e) } });
  }
  if (p === "/api/room/like") {
    const set = likes.get(body.post_id) || new Set(); likes.set(body.post_id, set);
    if (set.has(YOU)) set.delete(YOU); else set.add(YOU);
    return json({ ok: true, liked: set.has(YOU), likes: set.size });
  }
  if (p === "/api/room/unlock") return json({ ok: true });
  // Screenshots, PDFs and links still go to the real reader.
  return realFetch(input, init);
};
