/* Discovery Journey, phase one. Plain JavaScript; every word a person brings is shown as text, never as markup. */
(() => {
const CFG = window.DISCOVER_CONFIG || {}, PREVIEW = !!CFG.preview, HEART = !!CFG.heart;
const stewName = () => typeof CFG.stewards === "object" ? CFG.stewards[S.lang] || CFG.stewards.en : CFG.stewards;
const OPEN = PREVIEW || !!(CFG.endpoint && CFG.stewards && CFG.contact);
const SECS = ["who","calls","carry","essence","tending","entrust","offer","nourish","sustain","being","relate","connect","nourishing","next"];
const TYPE = { who:"person", calls:"person", carry:"capability", tending:"initiative", offer:"resource", nourish:"person", relate:"person", connect:"person", nourishing:"person", next:"person", essence:"person", entrust:"person", sustain:"person", being:"person" };
const STEWARDS_ONLY = ["nourishing", "sustain"], isStew = i => STEWARDS_ONLY.includes(i.sec) || !!i.stew;
/* The deeper journey: where each doorway's words rest in the portrait. */
const DIM = { journey: "who", purpose: "calls", gifts: "carry", creations: "tending", abundance: "offer", needs: "nourish", relationships: "connect", being: "being", possibilities: "connect", sustaining: "sustain", adaptive: "entrust", essence: "essence", trusted: "connect" };
const DIM_Q = { "adaptive-1": "being", "adaptive-2": "carry", "adaptive-6": "next" }, QUIET = ["abundance-7", "needs-10"];
const KIND = { community: ["relate", "priorities culture existing needs legit invitation protectedk outcomes"], organization: ["relate", "purpose activities governance relationships capabilities reach reps collab"], initiative: ["tending", "purpose stage participants location evidence needs dependencies resources authority"],
  capability: ["tending", "purpose function context maturity evidence adapt dependencies implementation maintenance resources sharing stewardship availability permissions reciprocity"], resource: ["offer", "description holder availability conditions recipients timing permissions reciprocity"] };
/* Which deeper-journey doorway an item belongs to, wherever it came from. */
/* Eight doorways and a closing. Every answer finds its doorway: by its question, by its kind, or by its facet. */
const LIB = () => window.DISCOVER_LIB[S.lang], DOORS = () => LIB().filter(x => !x.hidden);
const SEC_DOOR = { who: "journey", calls: "purpose", carry: "gifts", essence: "gifts", tending: "creations", offer: "abundance", nourish: "needs", entrust: "needs", relate: "relationships", connect: "possibilities", being: "possibilities", sustain: "closing", nourishing: "closing", next: "closing" };
const KIND_DOOR = { community: "relationships", organization: "relationships", initiative: "creations", capability: "creations", resource: "abundance" }, REL = ["community", "organization", "network", "place"];
const qDoor = q => { const d = window.DISCOVER_LIB.en.find(x => x.q.some(y => y.id === q)); return d ? (d.hidden ? "closing" : d.id) : ""; };
const doorOf = i => i.kind ? KIND_DOOR[i.kind] || "creations" : i.q && qDoor(i.q) ? qDoor(i.q) : i.sec === "connect" && REL.includes(i.type) ? "relationships" : SEC_DOOR[i.sec] || "journey";
const CANON = { journey: "who", purpose: "calls", gifts: "carry", creations: "tending", abundance: "offer", needs: "nourish", relationships: "relate", possibilities: "connect", closing: "nourishing" };
const doorGroups = t => [...DOORS().map(x => [x.id, x.h]), ["closing", t.deep.closing[0]]].map(([g, title]) => [g, title, S.items.filter(i => doorOf(i) === g)]).filter(x => x[2].length);
const qText = q => { for (const d of LIB()) { const x = d.q.find(y => y.id === q); if (x) return x.t; } return ""; };
const BY_TYPE = { person:"who", purpose:"calls", capability:"carry", gift:"carry", skill:"carry", knowledge:"carry", experience:"carry", initiative:"tending", project:"tending", organization:"tending", community:"tending", network:"tending", place:"tending", solution:"tending", resource:"offer", offering:"offer", need:"nourish", possibility:"connect", relationship:"connect" };
const MAX = { file: 900000, items: 150, long: 12000, label: 160, words: 4000 };
const KEY = "discovery-journey-1";
const fresh = lang => ({ lang, view: "welcome", step: 0, me: { name:"", place:"", languages:"", email:"", phone:"", prefers:"" }, items: [], code: "", invite: "", inside: false, dim: "", last: 0, asked: false, conn: null, glance: {}, keep: false, warn: [], sample: false });
let S = load() || fresh((navigator.language || "en").toLowerCase().startsWith("es") ? "es" : "en");
let consent = {}, editing = null, lastGone = null, newDrop = null, busy = false, sentCount = 0;
const T = () => window.DISCOVER[S.lang];
const app = document.getElementById("app");

/* ---------- small tools ---------- */
function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(a || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "value" || k === "checked") e[k] = v;
    else e.setAttribute(k, v === true ? "" : v);
  }
  e.append(...kids.flat(9).filter(x => x != null && x !== false));
  return e;
}
const p = (t, c, id) => h("p", { class: c, id }, t);
const btn = (t, f, c) => h("button", { type: "button", class: c, onclick: f }, t);
const uid = () => "i" + [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, "0")).join("");
const status = h("p", { class: "msg", role: "status", hidden: true });
function say(el, t, bad) { el.textContent = t; el.hidden = !t; el.classList.toggle("bad", !!bad); }
function load() {
  for (const s of ["sessionStorage", "localStorage"]) try {
    const d = JSON.parse(window[s].getItem(KEY)); if (d && Array.isArray(d.items) && window.DISCOVER[d.lang]) return Object.assign(fresh(d.lang), d, s === "localStorage" ? { view: "welcome", step: 0, warn: [] } : {});
  } catch (e) {}
}
function save() {
  if (S.sample) return;
  const d = JSON.stringify(S);
  try { sessionStorage.setItem(KEY, d); } catch (e) {}
  try { S.keep ? localStorage.setItem(KEY, d) : localStorage.removeItem(KEY); } catch (e) {}
}
async function copy(text, el, ok, fail) {
  try { await navigator.clipboard.writeText(text); say(el, ok); }
  catch (e) { say(el, fail || text, !!fail); }
}
async function download(name, text, type) {
  if (window.DISCOVER_SAVE) return window.DISCOVER_SAVE(name, text, type);
  const u = URL.createObjectURL(new Blob([text], { type: type + ";charset=utf-8" })), a = h("a", { href: u, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}
const slug = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase() || "portrait";
const str = (v, n) => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e]/g, "").trim().slice(0, n);
const money = t => /\b(hundred|thousand|million|cien|cientos|mil|millones?|mill[oó]n)\b[^.]{0,25}\b(dollars?|euros?|pesos?|francs?|pounds?|d[oó]lares|quetzales|libras)\b|\b\d[\d.,]*\s?k?\s*(a|per|an|each|al|por|cada)\s+(month|year|hour|day|week|project|mes|año|hora|día|semana|proyecto)\b|[$€£¥]\s?\d|\d\s?[$€£]|\b\d[\d.,]*\s?k?\s?(usd|eur|gbp|cop|mxn|gtq|chf|cad|dollars?|euros?|pesos?|quetzales|d[oó]lares|francs?)\b|\b(usd|eur|gbp|cop|mxn|gtq|chf|cad)\s?\d/i.test(t);
const held = i => !!i.hold || money(i.label + " " + i.words);
/* Everything already in the portrait for one invitation, however it arrived: typed here, added later, or from an AI file. */
const answers = sec => S.items.filter(i => i.sec === sec && !i.q && !i.kind && !["g", "n", "v", "c"].includes(i.src) && i.id !== "next"), answer = sec => answers(sec)[0];
const SEVERAL = ["who", "carry", "tending", "offer", "nourish", "relate", "connect"], needsGate = () => OPEN && !S.inside && !S.code;
function setAnswer(sec, words) {
  let i = answer(sec);
  if (!words.trim()) { if (i) S.items = S.items.filter(x => x !== i); }
  else if (i) i.words = words.slice(0, MAX.words);
  else { i = { id: uid(), sec, type: TYPE[sec], label: "", words: words.slice(0, MAX.words), prov: "participant statement", src: "q", share: false }; S.items.push(i); newDrop = i.id; }
  save();
}

/* ---------- moving between screens ---------- */
function go(view, o = {}) {
  Object.assign(S, { view }, o); if (view === "guided" && !S.sample) S.last = S.step; editing = null; save();
  try { history.pushState({ v: view, s: S.step, d: S.dim, c: S.conn }, ""); } catch (e) {}
  render(true);
}
addEventListener("popstate", e => { if (busy) return; const s = e.state || { v: "welcome", s: 0 }; S.view = s.v; S.step = s.s || 0; S.dim = s.d || ""; S.conn = s.c || null; editing = null; render(true); });
function render(move) {
  if (live) live.r.stop();
  const t = T(), v = VIEWS[S.view] ? S.view : "welcome";
  document.documentElement.lang = t.htmlLang; document.title = t.title;
  say(status, "");
  const body = h("div", { class: "body" }, VIEWS[v](t), status);
  app.replaceChildren(
    PREVIEW ? h("div", { class: "ban" }, t.share.preview) : "",
    v === "welcome" ? h("header", {}, h("img", { class: "dawn", src: "img/dawn-1672.webp", srcset: "img/dawn-960.webp 960w, img/dawn-1672.webp 1672w", sizes: "100vw", width: 1672, height: 941, alt: t.dawn })) : "",
    h("div", { class: "shell" + (v === "welcome" ? " front" : "") },
      h("main", { class: "main" },
        h("div", { class: "top" }, btn(t.home, () => S.sample ? leaveSample("welcome") : go("welcome"), "lnk"),
          h("button", { type: "button", class: "lnk", lang: S.lang === "en" ? "es" : "en", onclick: swap }, t.other)),
        body,
        h("div", { class: "foot" }, v !== "welcome" && !S.sample && S.items.length ? keeper(t) : "", p(t.foot))),
      v === "welcome" ? "" : pool(t, v)));
  newDrop = null;
  if (move) { scrollTo(0, 0); const f = app.querySelector("h1"); if (f) { f.tabIndex = -1; f.focus({ preventScroll: true }); } }
}
function swap() {
  S.lang = S.lang === "en" ? "es" : "en";
  if (S.sample) sample(); else save();
  render(); app.querySelector(".top .lnk:last-child").focus();
}
const keepBox = t => h("label", { class: "chk" }, h("input", { type: "checkbox", checked: S.keep, onchange: e => { S.keep = e.target.checked; S.asked = true; save(); } }), h("span", {}, h("b", {}, t.nav.keep), h("br"), t.nav.keepP));
/* Asked plainly near the beginning, so nobody loses their words by surprise. */
function keepAsk(t) { const k = t.keepAsk, note = h("p", { class: "hint", role: "status" }, S.asked ? (S.keep ? k.yesP : k.noP) : k.none);
  return h("section", { class: "sect noprint" }, h("fieldset", {}, h("legend", {}, k.h), [[true, k.yes, "keepY"], [false, k.no, "keepN"]].map(([v, l, id]) => h("label", { class: "chk" }, h("input", { type: "radio", name: "keep", id, checked: S.asked && S.keep === v, onchange: () => { S.keep = v; S.asked = true; save(); note.textContent = v ? k.yesP : k.noP; } }), h("span", {}, l))), note)); }
function already(t, x) { return x.length ? h("details", { class: "sect" }, h("summary", {}, t.already(x.length)), x.map(i => h("div", { class: "item" }, i.q ? p(qText(i.q), "hint") : "", i.label ? h("h2", { class: "h3" }, i.label) : "", i.words ? p(i.words) : "")), btn(t.alreadyGo, () => go("portrait"), "lnk")) : ""; }
function keeper(t) {
  const ask = h("div", { class: "stack", hidden: true }, p(t.nav.clearQ),
    h("div", { class: "row" }, btn(t.nav.clearY, () => { const l = S.lang; try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) {} const iv = S.invite, ins = S.inside; S = fresh(l); S.invite = iv; S.inside = ins; consent = {}; go("welcome"); }), btn(t.nav.cancel, () => { ask.hidden = true; })));
  return h("div", { class: "stack noprint" },
    keepBox(t),
    btn(t.nav.clear, () => { ask.hidden = false; ask.querySelector("button").focus(); }, "lnk"), ask);
}
const head = (t, lead) => [h("h1", {}, t), lead && p(lead, "lead")];

/* ---------- the pool of Water ---------- */
let flowered = false;
const NS = "http://www.w3.org/2000/svg";
function sv(tag, a, ...k) { const e = document.createElementNS(NS, tag); for (const x in a) e.setAttribute(x, a[x]); e.append(...k); return e; }
/* The flower of the Collective, opening on the Water. */
function flower(svg, x, y, opening) {
  [238, 296, 366, 450, 550].forEach((r, k) => { const c = sv("circle", { cx: x, cy: y, r, fill: "none", stroke: "#e9e7d8", "stroke-width": 2 - k * .25, opacity: .5 - k * .09 }); if (opening) { c.setAttribute("class", "ring"); c.style.animationDelay = 900 + k * 160 + "ms"; } svg.append(c); });
  for (let k = 0; k < 8; k++) { const e = sv("ellipse", { cx: x, cy: y, rx: 190, ry: 97, fill: "none", stroke: ["#9fd0d2", "#d9b563", "#c3b1de"][k % 3], "stroke-width": 2.6, class: opening ? "petal" : "" }); e.style.setProperty("--a", k * 22.5 + "deg"); e.style.transform = "rotate(var(--a))"; e.style.transformOrigin = x + "px " + y + "px"; svg.append(e); }
  svg.append(sv("circle", { cx: x, cy: y, r: 31, fill: "#d9b563" }));
}
const ICONS = { companion: "M12 3l1.8 5.6L19.500 10.500l-5.700 1.900L12 18l-1.800-5.600L4.500 10.500l5.700-1.900zM19 16v5M16.500 18.500h5", guided: "M12 3a9 9 0 100 18 9 9 0 000-18zM15.500 8.500l-2 5-5 2 2-5z", bring: "M12 16V4M7.500 8.500L12 4l4.500 4.500M4 15v5h16v-5",
  back: "M12 21v-7M12 14c-4 0-6-2.500-6-6 3 0 5 1 6 3 1-2 3-3 6-3 0 3.500-2 6-6 6zM12 11c-1.800-2-1.800-5 0-7.500 1.800 2.500 1.800 5.500 0 7.500", extend: "M12 20S4 15 4 9.300A4.300 4.300 0 0112 7a4.300 4.300 0 018 2.300C20 15 12 20 12 20z" };
const icon = v => { const s = sv("svg", { viewBox: "0 0 24 24", width: 30, height: 30, fill: "none", stroke: "currentColor", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true" }); s.append(sv("path", { d: ICONS[v] })); return s; };
const HUES = ["#e9e7d8", "#d9b563", "#c3b1de", "#a9c39a", "#9fd0d2"];
function wrap(s) {
  const out = [""]; for (const w of s.split(/\s+/)) { const l = out[out.length - 1]; if (l && (l + " " + w).length > 15) out.push(w); else out[out.length - 1] = (l + " " + w).trim(); }
  if (out.length > 3) { out.length = 3; out[2] = out[2].slice(0, 13) + "…"; } return out.map(x => x.length > 20 ? x.slice(0, 19) + "…" : x);
}
function pool(t, v) {
  const labelled = v === "portrait" || v === "thanks", W = 700, H = labelled ? 840 : 900;
  /* Named ripples: gift names first, then other named items and short answers such as "Navigator". Stewards-only words never appear. */
  const name = i => i.label || (i.words && i.words.trim().length <= 28 && i.words.trim().split(/\s+/).length <= 3 ? i.words.trim() : "");
  const first = S.items.filter(i => i.sec === "carry" && name(i)), gifts = [...first, ...S.items.filter(i => !first.includes(i) && !isStew(i) && name(i))].slice(0, 9);
  const drops = labelled && gifts.length ? gifts : S.items.slice(0, 16);
  const svg = sv("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: labelled ? "xMidYMid meet" : "xMidYMid slice", "aria-hidden": "true" });
  const bloom = !labelled && (!S.items.length || !["guided", "deep", "dim", "conn", "conns", "share"].includes(v));
  if (bloom) flower(svg, W / 2, H / 2, !flowered), flowered = true;
  const n = drops.length, texts = [];
  const list = bloom ? [] : n ? drops : [{ id: "a" }, { id: "b" }, { id: "c" }];
  list.forEach((d, i) => {
    let x, y, R;
    if (!n) [x, y, R] = [[255, 330, 420], [520, 560, 330], [180, 720, 250]][i];
    else if (labelled) { const cols = n < 3 ? 1 : 2, rows = Math.ceil(n / cols), last = n % cols && i === n - 1; const c = i % cols, r = Math.floor(i / cols);
      x = cols === 1 || last ? W / 2 : (c ? 512 : 188); y = 100 + (r + .5) * (H - 200) / rows + (cols > 1 && !last ? (c ? 34 : -34) : 0); R = Math.min(230, 560 / Math.sqrt(n) + 40); }
    else { const a = i * 2.39996, q = 90 + 78 * Math.sqrt(i); x = W / 2 + Math.cos(a) * q * .85; y = H / 2 + Math.sin(a) * q * 1.1; R = 250 - i * 5; }
    const g = sv("g", { class: "drop" + (d.id === newDrop ? " new" : "") }), rings = 9;
    for (let k = labelled && n ? 4 : 1; k <= rings; k++) { const c = sv("circle", { cx: x, cy: y, r: (R * Math.pow(k / rings, 1.18)).toFixed(1), fill: "none", stroke: HUES[i % 5], "stroke-width": (2.6 - k * .17).toFixed(2), opacity: (.95 - k * .085).toFixed(2) }); c.style.animationDelay = k * 70 + "ms"; g.append(c); }
    svg.append(g);
    if (labelled && name(d)) { const L = wrap(name(d)); texts.push(sv("text", { x, y: y - (L.length - 1) * 17 + 11, "text-anchor": "middle", "font-size": 34 }, ...L.map((s, j) => sv("tspan", { x, dy: j ? 36 : 0 }, s)))); }
  });
  svg.append(...texts);
  const cls = "pool" + (labelled && n ? " tall" : " slim");
  return h("aside", { class: cls }, svg, h("p", { class: "sr" }, labelled && gifts.length ? t.portrait.ripples + ": " + gifts.map(name).join(", ") : bloom ? t.flower : t.pool));
}

/* ---------- reading a file ---------- */
function readRecords(text) {
  const tries = [text]; const re = /```(?:json)?\s*([\s\S]*?)```/gi; let m; while ((m = re.exec(text))) tries.push(m[1]);
  const a = text.indexOf("{"), b = text.lastIndexOf("}"); if (a >= 0 && b > a) tries.push(text.slice(a, b + 1));
  for (const x of tries) for (const y of [x, x.replace(/[\u201c\u201d]/g, '"').replace(/,\s*([}\]])/g, "$1")]) try {
    const d = JSON.parse(y.trim().replace(/^\ufeff/, "")); if (d && typeof d === "object") { const r = Array.isArray(d) ? { records: d } : d; if (Array.isArray(r.records) || r.file === "my-discovery") return r; }
  } catch (e) {}
  return readMarkdown(text);
}
function readMarkdown(text) {
  const out = { records: [], person: {} }; let cur = null, sec = "";
  const names = {}; for (const l of ["en", "es"]) for (const [k, v] of Object.entries(window.DISCOVER[l].sec)) names[v.toLowerCase()] = k;
  const plain = s => s.replace(/\*\*|__|`/g, "").trim();
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim(), hd = line.match(/^(#{1,6})\s+(.+)/), kv = plain(line.replace(/^[-*+]\s+/, "")).match(/^([A-Za-z_ ]{2,24}):\s*(.*)$/);
    if (hd) { const n = plain(hd[2]).replace(/:$/, ""); if (names[n.toLowerCase()]) { sec = names[n.toLowerCase()]; cur = null; } else { cur = { label: n, facet: sec, _d: [] }; out.records.push(cur); } continue; }
    if (!line) continue;
    const k = kv && kv[1].toLowerCase().trim().replace(/ /g, "_");
    if (k && ["preferred_name", "place", "languages"].includes(k)) { out.person[k] = kv[2]; continue; }
    if (cur && k && ["id", "type", "facet", "label", "description", "maturity", "availability", "provenance", "review_date"].includes(k)) { cur[k] = kv[2]; cur._k = 1; continue; }
    if (cur && k === "domains") { cur.domains = kv[2].split(/[;|]/).map(s => s.trim()).filter(Boolean); cur._k = 1; continue; }
    if (cur && k && ["permissions", "audience", "purposes", "ai_analysis", "contact", "reuse", "review_status"].includes(k)) continue;
    if (cur) cur._d.push(plain(line.replace(/^[-*+]\s+/, "")));
    else if (sec) out.records.push({ facet: sec, label: "", description: plain(line.replace(/^[-*+]\s+/, "")), _k: 1, _d: [] });
  }
  out.records = out.records.filter(r => r._k || r.facet).map(r => { if (!r.description) r.description = r._d.join("\n"); return r; }).filter(r => r.description || r._k);
  return out;
}
function takeIn(text, out) {
  const t = T().bring;
  if (text.length > MAX.file) return say(out, t.err.size, true);
  let d; try { d = readRecords(text); } catch (e) { d = { records: [] }; }
  const own = d.file === "my-discovery" && Array.isArray(d.items), src = own ? d.items : (d.records || []);
  const warn = [], ids = new Set(); let cut = false, dup = false;
  const items = src.filter(r => r && typeof r === "object").slice(0, MAX.items).map(r => {
    const type = str(r.type, 40).toLowerCase().replace(/[^a-z_-]/g, "") || "person", f = str(own ? r.sec : r.facet, 20).toLowerCase();
    const label = str(r.label, MAX.label), rawW = r[own ? "words" : "description"], cap = own && r.kind ? MAX.long : MAX.words, words = str(rawW, cap);
    if (str(rawW, 1e6).length > cap || str(r.label, 1e6).length > MAX.label) cut = true;
    let id = str(r.id, 80) || uid(); if (ids.has(id)) { id = uid(); dup = true; } ids.add(id);
    return { id, sec: SECS.includes(f) ? f : BY_TYPE[type] || "who", type, label, words, domains: (Array.isArray(r.domains) ? r.domains : []).slice(0, 12).map(x => str(x, 120)).filter(Boolean),
      maturity: str(r.maturity, 200), availability: str(r.availability, 200), prov: str(own ? r.prov : r.provenance, 120) || "imported file", review_date: str(r.review_date, 40),
      links: (own && Array.isArray(r.links) ? r.links : []).filter(l => l && typeof l === "object").slice(0, 10).map(l => ({ type: str(l.type, 80), target: str(l.target, 80) })),
      ...(own ? { url: /^https:\/\//.test(str(r.url, 300)) ? str(r.url, 300) : "", cat: str(r.cat, 20), how: str(r.how, 20), picks: Array.isArray(r.picks) ? r.picks.filter(Number.isInteger).slice(0, 8) : undefined, note: str(r.note, 400), q: /^[a-z]+-\d+$/.test(r.q) ? r.q : "", stew: r.stew === true || QUIET.includes(r.q), hold: r.hold === true, auth: str(r.auth, 20), rel: str(r.rel, 400), ...(Object.hasOwn(KIND, r.kind) ? { kind: r.kind, fields: Object.fromEntries(KIND[r.kind][1].split(" ").map(k => [k, str((r.fields || {})[k], 900)]).filter(x => x[1])) } : {}) } : {}),
      src: own ? str(r.src, 5) : "file", share: own && r.share === true };
  }).filter(i => i.label || i.words);
  if (!items.length) return say(out, t.err.none, true);
  let left = 0;
  if (!own && Array.isArray(d.relationships)) d.relationships.slice(0, 200).forEach(e => { const a = e && items.find(i => i.id === str(e.source, 80)), b = e && items.find(i => i.id === str(e.target, 80));
    if (a && b && a !== b && !dup && a.links.length < 10) a.links.push({ type: str(e.type || e.relationship_type, 80), target: b.id }); else left++; });
  const who = own ? d.me || {} : d.person || {}, code = own && okCode(d.code) ? clean(d.code) : "";
  const me = { name: str(own ? who.name : who.preferred_name || who.name, 120), place: str(who.place, 200), languages: str(Array.isArray(who.languages) ? who.languages.join(", ") : who.languages, 200), email: own ? str(who.email, 200) : "", phone: own ? str(who.phone, 60) : "", prefers: own ? str(who.prefers, 20) : "" };
  const G = {}; if (own && d.glance && typeof d.glance === "object") for (const k of ["hours", "gift", "comp", "feel", "amount", "cur", "per", "review"]) if (d.glance[k]) G[k] = str(d.glance[k], 40);
  if (src.length > MAX.items) warn.push(t.warn.many); if (dup) warn.push(t.warn.dup); if (cut) warn.push(t.warn.cut);
  const place = add => { const old = S, had = old.items, notes = own && !add ? [] : own ? [t.joined] : [t.found(items.length), ...(left ? [t.warn.rel(left)] : []), add && had.length ? t.joined : t.warn.choose];
    S = fresh(old.lang); Object.assign(S, { keep: old.keep, asked: old.asked, last: old.last, invite: old.invite, inside: old.inside, items: add ? joinItems(had, items) : items, glance: add ? { ...G, ...old.glance } : G, code: old.code && (add || !code) ? old.code : code });
    for (const k in S.me) S.me[k] = add ? old.me[k] || me[k] : me[k] || (own ? "" : old.me[k] || "");
    if (!add) consent = {};
    S.warn = [...notes, ...warn]; go("portrait"); };
  if (!S.items.length || S.sample) return place(false);
  const box = h("div", { class: "edit" }, h("h2", {}, t.join.h), p(t.join.p), h("div", { class: "row" }, btn(t.join.add, () => place(true), "pri"), btn(t.join.fresh, () => place(false))));
  app.querySelectorAll(".body .edit.joinbox").forEach(x => x.remove()); box.classList.add("joinbox"); say(out, ""); out.after(box); box.querySelector("button").focus();
}
/* Brings a newer file into the words already here. The same item is refreshed; everything else stands beside it. */
function joinItems(had, items) {
  const key = i => i.sec + "|" + i.label.trim().toLowerCase(), out = had.map(i => ({ ...i })), used = new Set(out.map(i => i.id)), moved = {};
  items.forEach(n => { const same = out.find(o => (n.q && o.q === n.q) || (n.label.trim() && !n.q && !o.q && key(o) === key(n)) || (o.sec === n.sec && o.label === n.label && o.words === n.words));
    if (same) { moved[n.id] = same.id; const keep = { id: same.id, share: same.share }; Object.assign(same, n, keep, { words: n.words || same.words }); same._new = 1; return; }
    const c = { ...n, _new: 1 }; if (used.has(c.id)) { c.id = uid(); moved[n.id] = c.id; } used.add(c.id); out.push(c); });
  out.forEach(i => { if (i._new && i.links) i.links = i.links.map(l => ({ ...l, target: moved[l.target] || l.target })); delete i._new; });
  return out.slice(0, MAX.items);
}
function readFile(f, out) {
  const t = T().bring; if (!f) return;
  if (!/\.(json|md|markdown|txt)$/i.test(f.name)) return say(out, t.err.type, true);
  if (f.size > MAX.file) return say(out, t.err.size, true);
  f.text().then(x => takeIn(x, out), () => say(out, t.err.none, true));
}
function fileZone(t, out) {
  const inp = h("input", { type: "file", accept: ".json,.md,.markdown,.txt", class: "sr", tabindex: "-1", "aria-hidden": "true", id: "file", onchange: e => { readFile(e.target.files[0], out); e.target.value = ""; } });
  const z = h("div", { class: "zone", ondragover: e => { e.preventDefault(); z.classList.add("over"); }, ondragleave: () => z.classList.remove("over"), ondrop: e => { e.preventDefault(); z.classList.remove("over"); readFile(e.dataTransfer.files[0], out); } },
    btn(t.bring.pick, () => inp.click(), "pri"), h("span", {}, t.bring.drop), h("span", { class: "hint" }, t.bring.formats), inp);
  return z;
}

/* ---------- what people take with them ---------- */
function ownFile() { return JSON.stringify({ file: "my-discovery", schema_version: "discovery-1.0", export_status: "private", saved_at: new Date().toISOString(), lang: S.lang, me: S.me, code: S.code, items: S.items, glance: S.glance }, null, 2); }
function readable() {
  const t = T(), L = [t.portrait.h(S.me.name), ""]; if (S.me.place) L.push(S.me.place, "");
  for (const [, title, x] of doorGroups(t)) { L.push("", title, ""); x.forEach(i => L.push(...[i.label, i.words].filter(Boolean), "")); }
  return L.join("\n");
}
const chosen = () => S.items.filter(i => i.share && !held(i));
function outgoing() {
  const ok = new Set(chosen().map(i => i.id));
  return chosen().map(i => ({ id: i.id, type: i.type, facet: i.sec === "relate" ? "connect" : i.sec, label: i.label || qText(i.q) || T().sec[i.sec], description: i.words, domains: i.domains || [], maturity: i.maturity || null, availability: i.availability || null,
    provenance: i.prov, review_status: "participant_confirmed", permissions: { audience: isStew(i) ? "stewards" : "collective", purposes: ["discovery"], ai_analysis: !!consent.ai, contact: !!consent.contact, reuse: false }, review_date: i.review_date || null, ...(i.url ? { url: i.url } : {}), ...(i.cat ? { category: i.cat } : {}), ...(i.how ? { delivery: i.how } : {}), ...(i.q ? { prompt: i.q } : i.sec === "relate" ? { prompt: i.src === "v" ? "invitation" : "relationships" } : {}), ...(i.auth ? { authority: i.auth } : {}), ...(i.rel ? { participant_relationship: i.rel } : {}),
    ...((i.links || []).some(l => ok.has(l.target)) ? { relationships: i.links.filter(l => ok.has(l.target)).map(l => ({ type: l.type, target: l.target })) } : {}) }));
}
function payload() {
  return { person: { name: S.me.name.trim(), place: S.me.place.trim(), languages: S.me.languages.trim(), ...(consent.contact ? { email: S.me.email.trim(), phone: S.me.phone.trim(), prefers: S.me.prefers } : {}) },
    consent: { store: !!consent.store, adult: !!consent.adult, arcos: consent.arcos, ai: !!consent.ai, contact: !!consent.contact }, records: outgoing() };
}
const ALPHA = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const newCode = () => [...crypto.getRandomValues(new Uint8Array(20))].map(b => ALPHA[b & 31]).join("");
const clean = c => str(c, 60).toUpperCase().replace(/[^0-9A-Z]/g, "").replace(/O/g, "0").replace(/[IL]/g, "1");
const okCode = c => /^[0-9A-HJKMNP-TV-Z]{20}$/.test(clean(c));
const pretty = c => c.replace(/(.{4})(?=.)/g, "$1-");
async function post(d) {
  if (PREVIEW) { await new Promise(r => setTimeout(r, 700)); return { ok: true, valid: true, found: true, count: (d.records || []).length }; }
  const c = new AbortController(), k = setTimeout(() => c.abort(), 45000);
  try { const r = await fetch(CFG.endpoint, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(d), signal: c.signal, credentials: "omit" }); return await r.json(); }
  finally { clearTimeout(k); }
}

/* ---------- the example person ---------- */
let mineBefore = null;
function sample() {
  const d = window.DISCOVER_SAMPLE[S.lang];
  S.me = { name: d.name, place: d.place, languages: d.languages, email: "", phone: "", prefers: "" };
  S.items = d.items.map(([sec, type, label, words], n) => ({ id: "s" + n, sec, type, label, words, prov: "example", src: "x", share: false }));
}
function leaveSample(v) { const l = S.lang; S = mineBefore || fresh(l); S.lang = l; mineBefore = null; go(v); }

/* ---------- screens ---------- */
/* Email, phone and web addresses are checked gently when someone leaves the field. */
const CHECK = { email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), tel: v => /^\+?[0-9][0-9 ().-]{6,22}$/.test(v), url: v => /^https?:\/\/[^\s.]+\.[^\s]{2,}$/i.test(v) };
const fixUrl = v => v && !/^https?:\/\//i.test(v) && /\./.test(v) ? "https://" + v.replace(/^\/+/, "") : v;
const okField = (type, v) => !v || !CHECK[type] || CHECK[type](type === "url" ? fixUrl(v) : v);
const field = (id, label, get, set, hint, type) => { const bad = h("p", { class: "msg bad", id: id + "e", hidden: true }), T = window.DISCOVER[S.lang].bad;
  const inp = h("input", { type: type || "text", id, value: get, autocomplete: type === "email" ? "email" : type === "tel" ? "tel" : "off", inputmode: type === "tel" ? "tel" : null, maxlength: 200, "aria-describedby": [hint ? id + "h" : "", id + "e"].filter(Boolean).join(" "),
    oninput: e => { set(e.target.value); save(); if (!bad.hidden && okField(type, e.target.value.trim())) { bad.hidden = true; inp.removeAttribute("aria-invalid"); } },
    onblur: e => { let v = e.target.value.trim(); if (type === "url" && v) { v = fixUrl(v); if (v !== e.target.value) { e.target.value = v; set(v); save(); } }
      const ok = okField(type, v); bad.hidden = ok; bad.textContent = ok ? "" : T[type === "tel" ? "phone" : type] || ""; ok ? inp.removeAttribute("aria-invalid") : inp.setAttribute("aria-invalid", "true"); } });
  return h("div", {}, h("label", { for: id }, label), hint && h("span", { class: "hint", id: id + "h" }, hint), inp, bad); };
const VIEWS = {
  welcome: t => { const w = t.welcome, shut = needsGate(), going = S.items.length > 0;
    return h("div", { class: "cols" }, h("div", { class: "stack big hello" }, h("h1", {}, h("span", {}, w.to + " "), w.h), h("p", { class: "sub" }, w.sub, h("em", {}, w.tag)), w.p.map(x => p(x, "say")), p(w.come), p(w.choose, "hint")), h("div", { class: "stack" },
      S.items.length ? h("section", { class: "edit" }, h("h2", {}, t.back.hello(S.me.name)), p(t.back.here), h("div", {}, btn(t.nav.toPortrait, () => go("portrait"), "pri"))) : "",
      shut ? gate(t) : h("h2", {}, w.doorsH),
      h("div", { class: "doors" }, w.doors.filter(d => !shut || d[0] === "back").map(([v, a, b]) => h("button", { type: "button", class: "door", onclick: () => v === "guided" ? (going ? go("deep") : go("guided", { step: 0 })) : go(v) }, icon(v), h("b", {}, v === "guided" && going ? w.cont : a), h("span", {}, v === "guided" && going ? w.contP : b)))),
      h("div", { class: "row" }, btn(w.sample, () => { mineBefore = S; S = fresh(S.lang); S.sample = true; sample(); go("portrait"); }, "lnk"), btn(w.mine, () => go("change"), "lnk")),
      p(w.device, "hint"))); },

  back: t => { const out = h("p", { class: "msg", role: "status", hidden: true });
    return [head(t.back.h), S.items.length ? h("section", { class: "stack" }, p(t.back.here), h("div", {}, btn(t.nav.toPortrait, () => go("portrait"), "pri"))) : "",
      h("section", { class: S.items.length ? "sect stack" : "stack" }, p(t.back.p), fileZone(t, out), out), h("div", {}, btn(t.welcome.mine, () => go("change"), "lnk"))]; },

  deep: t => { const d = t.deep, M = t.map, L = DOORS(), first = order7(t);
    const door = (mark, a, b, f) => h("button", { type: "button", class: "door plain", onclick: f }, h("b", {}, a), h("span", {}, b), mark ? h("span", { class: "mark" }, d.here) : "");
    const lib = x => door(doorHas(t, x.id), x.h, x.p, () => go("dim", { dim: x.id }));
    return [head(M.h, HEART ? M.pHeart : M.p), h("section", { class: "stack" }, h("div", { class: "doors" }, first.map(id => lib(L.find(x => x.id === id))), door(doorHas(t, "closing"), ...d.closing, () => go("guided", { step: t.q.length + 1 })))),
      h("div", { class: "row" }, btn(t.nav.back, () => go("welcome")), S.items.length ? btn(t.nav.toPortrait, () => go("portrait"), "pri") : "")]; },

  /* One doorway: its simple question, then, when the heart layer is open, its heart questions. Earlier answers always stay visible here. */
  dim: t => { const D = DOORS().find(x => x.id === S.dim); if (!D) return VIEWS.deep(t);
    const heart = HEART ? D.q.filter(q => q.heart) : [];
    const asks = heart.map((q, k) => { const id = q.id; let it = S.items.find(i => i.q === id);
      const ta = h("textarea", { id: "d" + k, class: "sm", "aria-label": q.t, maxlength: MAX.words, value: it ? it.words : "", oninput: () => { const had = !!it;
        if (!ta.value.trim()) { S.items = S.items.filter(x => x !== it); it = null; }
        else { if (!it) { const sec = DIM_Q[id] || DIM[id.split("-")[0]]; it = { id: uid(), sec, type: TYPE[sec], label: "", words: "", prov: "participant statement", src: "d", q: id, stew: QUIET.includes(id), share: false }; S.items.push(it); newDrop = it.id; } it.words = ta.value; }
        save(); if (had !== !!it) { app.querySelector(".pool").replaceWith(pool(t, "dim")); newDrop = null; } } });
      return h("details", { class: "ask", open: !!it, ontoggle: e => { if (e.target.open && !ta.value && document.activeElement && e.target.contains(document.activeElement)) ta.focus(); } }, h("summary", {}, q.t), q.more ? p(t.deep.more + " " + q.more, "hint") : "", ta, mic(t, ta)); });
    const fq = t.q.findIndex(x => SEC_DOOR[x[0]] === D.id), [sec, q, hint] = t.q[fq], fa = answers(sec), M = t.map;
    const seq = [...order7(t), "closing"], nid = seq[seq.indexOf(D.id) + 1];
    const nextBtn = nid === "closing" ? btn(t.deep.next + ": " + t.close.h, () => go("guided", { step: t.q.length + 1 }), "pri") : btn(t.deep.next + ": " + DOORS().find(x => x.id === nid).h, () => go("dim", { dim: nid }), "pri");
    const shown = new Set(heart.map(x => x.id)), rest = S.items.filter(i => doorOf(i) === D.id && !fa.includes(i) && !shown.has(i.q) && !i.kind && i.src !== "v");
    return [progress(t, fq + 1), h("div", { class: "stack" }, p(D.h, "hint"), h("h1", { id: "qh" }, q), h("p", { id: "qd", class: "hint" }, hint)), askFirst(t, sec, () => {}),
      D.id === "relationships" ? [inviteBox(t), nameBox(t)] : "",
      ["creations", "abundance", "relationships"].includes(D.id) ? connBox(t, D.id) : "",
      already(t, rest),
      h("div", { class: "row" }, btn(t.deep.back, () => go("deep")), nextBtn),
      heart.length ? h("section", { class: "sect stack deeper" }, h("h2", {}, M.deeperH), p(M.deeperP(heart.length), "hint"), h("div", {}, asks)) : ""]; },

  conns: t => { const c = t.conn, mine = S.items.filter(i => i.kind);
    return [head(c.h, c.p), mine.length ? h("section", { class: "stack" }, h("h2", {}, c.yours), h("div", { class: "doors" }, mine.map(i => h("button", { type: "button", class: "door plain", onclick: () => go("conn", { conn: { kind: i.kind, id: i.id } }) }, h("b", {}, i.label || c.kinds[i.kind]), h("span", {}, c.kinds[i.kind]))))) : "",
      h("section", { class: "stack" }, h("h2", {}, c.start), h("div", { class: "doors" }, Object.keys(KIND).map(k => h("button", { type: "button", class: "door plain", onclick: () => go("conn", { conn: { kind: k } }) }, h("b", {}, c.kinds[k]))))),
      h("div", {}, S.from ? btn(t.deep.backTo(DOORS().find(x => x.id === S.from).h), () => go("dim", { dim: S.from })) : btn(t.deep.back, () => go("deep")))]; },

  conn: t => { const c = t.conn, K = S.conn && KIND[S.conn.kind] ? S.conn.kind : null; if (!K) return VIEWS.conns(t);
    let it = S.items.find(i => i.id === S.conn.id); const d = it ? { label: it.label, rel: it.rel || "", auth: it.auth || "", domains: [...(it.domains || [])], fields: { ...(it.fields || {}) } } : { label: "", rel: "", auth: "", domains: [], fields: {} };
    const keys = KIND[K][1].split(" ");
    const sync = () => { const words = keys.filter(k => (d.fields[k] || "").trim()).map(k => c.f[k] + ": " + d.fields[k].trim()).join("\n").slice(0, MAX.long);
      if (!d.label.trim() && !words && !d.rel.trim()) { if (it) S.items = S.items.filter(x => x !== it); it = null; S.conn = { kind: K }; return save(); }
      if (!it) { it = { id: uid(), sec: KIND[K][0], type: K, prov: "participant statement", src: "c", kind: K, share: false }; S.items.push(it); S.conn = { kind: K, id: it.id }; }
      Object.assign(it, { label: d.label.trim() || c.kinds[K], words, rel: d.rel, auth: d.auth, domains: d.domains, fields: { ...d.fields }, maturity: d.fields.maturity || d.fields.stage || "", availability: d.fields.availability || "" }); save(); };
    return [head(c.kinds[K], c.fill), field("cn", c.name, d.label === c.kinds[K] ? "" : d.label, v => { d.label = v; sync(); }), field("cr", c.rel, d.rel, v => { d.rel = v; sync(); }),
      h("fieldset", {}, h("legend", {}, c.auth), c.auths.map(([k, l]) => h("label", { class: "chk" }, h("input", { type: "radio", name: "auth", checked: d.auth === k, onchange: () => { d.auth = k; sync(); } }), h("span", {}, l)))),
      h("div", {}, keys.map(k => h("details", { class: "ask", open: !!d.fields[k] }, h("summary", {}, c.f[k]), c.hints[k] ? p(c.hints[k], "hint") : "", h("textarea", { class: "sm", id: "cf-" + k, "aria-label": c.f[k], maxlength: 900, value: d.fields[k] || "", oninput: e => { d.fields[k] = e.target.value; sync(); } }))),
        h("details", { class: "ask", open: d.domains.length > 0 }, h("summary", {}, c.dom), h("div", { class: "pair" }, window.DISCOVER.en.conn.doms.map((v, n) => h("label", { class: "chk" }, h("input", { type: "checkbox", checked: d.domains.includes(v), onchange: e => { d.domains = e.target.checked ? [...d.domains, v] : d.domains.filter(x => x !== v); sync(); } }), h("span", {}, c.doms[n])))))),
      p(c.saved, "hint"), h("div", { class: "row" }, btn(c.done, () => go("conns"), "pri"), btn(t.nav.toPortrait, () => go("portrait"), "lnk"))]; },

  extend: t => { const c = t.close, words = inviteBox(t); words.querySelector("h2").remove(); words.className = "stack"; return [head(c.heart), words, nameBox(t), h("div", {}, btn(t.nav.back, () => go("welcome")))]; },

  companion: t => { const c = t.companion, box = h("pre", { class: "txt", tabindex: "0" }), note = () => h("p", { class: "msg", role: "status", hidden: true }), out = note();
    let text = ""; fetch(`kit-${S.lang}.txt`).then(r => { if (!r.ok) throw 0; return r.text(); }).then(x => { text = x; box.textContent = x; }).catch(() => say(out, t.share.err.load, true));
    const getKit = async () => { if (!window.DISCOVER_SAVE) return h("a", { href: c.file, download: c.file }).click(); try { window.DISCOVER_SAVE(c.file, await (await fetch(c.file)).blob()); } catch (e) { say(out, t.share.err.load, true); } };
    return [head(c.h, c.p), h("ol", { class: "steps" }, c.steps.map(([a, b]) => h("li", {}, h("div", {}, h("b", {}, a), b)))),
      h("div", { class: "row" }, btn(c.kit, getKit, "pri"), btn(c.copy, () => text && copy(text, out, c.copied, c.copyFail)), btn(c.have, () => go("bring"), "lnk")), out,
      h("h2", {}, c.actH), p(c.actP), c.acts.map(([a, b, m]) => { const o = note(); return h("section", { class: "sect stack" }, h("h3", {}, a), p(b), h("div", { class: "txt", tabindex: "0" }, m), h("div", {}, h("button", { type: "button", "aria-label": c.actCopy + ": " + a, onclick: () => copy(m, o, c.actCopied, c.copyFail) }, c.actCopy)), o); }),
      h("details", {}, h("summary", {}, c.show), box), p(c.privacy, "hint")]; },

  bring: t => { const out = h("p", { class: "msg", role: "status", hidden: true }), ta = h("textarea", { id: "paste", class: "sm", spellcheck: "false" });
    return [head(t.bring.h, t.bring.p), fileZone(t, out), out, h("div", {}, h("label", { for: "paste" }, t.bring.or), ta),
      h("div", {}, btn(t.bring.open, () => ta.value.trim() ? takeIn(ta.value, out) : say(out, t.bring.err.empty, true)))]; },

  guided: t => { const n = S.step, N = t.q.length;
    if (n === 0) return [head(t.arrive.h, t.arrive.p), field("n1", t.arrive.name, S.me.name, v => S.me.name = v), field("n2", t.arrive.place, S.me.place, v => S.me.place = v, t.arrive.placeH), field("n3", t.arrive.langs, S.me.languages, v => S.me.languages = v),
      h("section", { class: "sect stack" }, h("h2", {}, t.arrive.reachH), p(t.arrive.reachP, "hint"), reach(t)),
      keepAsk(t),
      h("div", { class: "row" }, btn(t.nav.back, () => go("welcome")), btn(t.nav.begin, () => go("deep"), "pri"))];
    if (n > N) return closing(t);
    S.dim = SEC_DOOR[t.q[n - 1][0]]; S.view = "dim"; return VIEWS.dim(t); },

  portrait: t => { const P = t.portrait;
    const secs = doorGroups(t);
    return [head(P.h(S.me.name), S.me.place), p(S.sample ? P.sampleP : P.p),
      S.warn.length ? h("div", { class: "msg stack noprint" }, S.warn.map(w => p(w))) : "",
      !S.items.length ? p(P.empty) : "",
      secs.map(([, title, x]) => h("section", { class: "sect" }, h("h2", {}, title), x.map(i => editing === i.id ? editor(t, i) : item(t, i)))),
      lastGone && !S.sample ? h("div", { class: "row noprint" }, h("span", { role: "status" }, P.removed), btn(P.undo, () => { S.items.splice(lastGone[0], 0, lastGone[1]); lastGone = null; save(); render(); }, "lnk")) : "",
      S.sample ? h("div", { class: "row noprint" }, btn(P.start, () => leaveSample("welcome"), "pri")) : [
        editing === "new" ? editor(t, null) : h("div", { class: "noprint" }, btn(P.add, () => { editing = "new"; render(); app.querySelector(".edit select").focus(); })),
        h("section", { class: "sect stack noprint" }, h("h2", {}, t.map.h), p(t.map.p), h("div", {}, btn(t.deep.link, () => go("deep")))),
        S.items.length ? h("section", { class: "sect stack noprint" }, h("h2", {}, P.shareH), p(P.shareP), h("div", {}, btn(P.share, () => go("share"), "pri"))) : "",
        S.items.length && !S.asked ? keepAsk(t) : "",
        S.items.length ? h("section", { class: "sect stack noprint" }, h("h2", {}, P.keepH), h("div", { class: "row" }, btn(P.read, () => download(slug(S.me.name) + "-portrait.txt", readable(), "text/plain")), btn(P.file, () => download(slug(S.me.name) + "-my-discovery.json", ownFile(), "application/json")), PREVIEW ? "" : btn(P.print, () => print())), p(P.fileP, "hint")) : ""]]; },

  share: t => { const s = t.share;
    const stewards = stewName() || (S.lang === "es" ? "[nombres del equipo de custodia]" : "[the stewards’ names]"), contact = CFG.contact || "[email]";
    const cnt = h("p", { class: "hint", role: "status" }), pre = h("pre", { class: "txt", tabindex: "0" }), out = h("p", { class: "msg", role: "alert", hidden: true });
    const refresh = () => { cnt.textContent = s.count(chosen().length, S.items.length); pre.textContent = JSON.stringify(payload(), null, 2); };
    const switches = [];
    /* One row per area of the portrait. Each area can be opened to choose item by item. */
    const list = doorGroups(t).map(([g, title, all]) => {
      all.forEach(i => { if (held(i)) i.share = false; });
      const ok = all.filter(i => !held(i)), stew = ok.length > 0 && ok.every(isStew);
      const gsw = h("button", { type: "button", role: "switch", class: "sw", "aria-label": `${s.ours}: ${title}`, onclick: () => { const v = !ok.every(i => i.share); ok.forEach(i => { i.share = v; }); switches.forEach(f => f()); save(); refresh(); } });
      const gshow = () => { const n = ok.filter(i => i.share).length; gsw.setAttribute("aria-checked", n === 0 ? "false" : n === ok.length ? "true" : "mixed"); gsw.textContent = n === 0 ? s.mine : n === ok.length ? (stew ? s.stew : s.ours) : s.some(n, ok.length); };
      const rows = all.map(i => { const m = held(i), lab = i.label || qText(i.q) || t.sec[i.sec], st = isStew(i);
        const sw = h("button", { type: "button", role: "switch", class: "sw", "aria-label": `${s.ours}: ${lab}`, onclick: () => { i.share = !i.share; switches.forEach(f => f()); save(); refresh(); } });
        const show = () => { sw.setAttribute("aria-checked", String(!!i.share)); sw.textContent = i.share ? (st ? s.stew : s.ours) : s.mine; }; if (!m) switches.push(show); show();
        return h("div", { class: "pick" }, h("div", {}, h("h3", {}, lab), i.words && p(i.words)), m ? h("span", { class: "hint" }, s.mine) : sw, m ? p(s.money, "msg") : ""); });
      switches.push(gshow); gshow();
      const names = all.map(i => i.label || qText(i.q)).filter(Boolean).slice(0, 4).join(" · ");
      return h("section", { class: "group" }, h("div", { class: "pick" }, h("div", {}, h("h2", { class: "h3" }, title), p(s.count2(all.length) + (names ? ": " + names : ""))), ok.length ? gsw : h("span", { class: "hint" }, s.mine)),
        h("details", { class: "each" }, h("summary", {}, s.each), rows)); });
    const setAll = v => { S.items.forEach(i => { if (!held(i)) i.share = v; }); switches.forEach(f => f()); save(); refresh(); };
    const tick = (k, label, after) => h("label", { class: "chk" }, h("input", { type: "checkbox", id: "c-" + k, checked: !!consent[k], onchange: e => { consent[k] = e.target.checked; refresh(); after && after(); } }), h("span", {}, label));
    const cf = h("div", { class: "stack", hidden: consent.contact !== true }, reach(t, () => refresh()));
    const inv = h("input", { type: "text", id: "invite", autocomplete: "off", maxlength: 80, value: S.invite, oninput: e => { S.invite = e.target.value; save(); } });
    const invBox = h("div", { hidden: !OPEN || !!(S.invite.trim() || S.code) }, h("label", { for: "invite" }, s.invite), h("span", { class: "hint" }, s.inviteP), inv);
    const trap = h("input", { type: "text", name: "website", tabindex: "-1", autocomplete: "off" });
    const send = btn(s.send, async () => { if (busy) return;
      const bad = !chosen().length ? ["pick"] : !S.me.name.trim() ? ["name", "sname"] : !consent.store ? ["store", "c-store"] : !consent.adult ? ["adult", "c-adult"] : typeof consent.arcos !== "boolean" ? ["arcos", "arcosY"] : typeof consent.contact !== "boolean" ? ["contactQ", "contactY"] : consent.contact && !S.me.email.trim() && !S.me.phone.trim() ? ["contact", "email"] : consent.contact && !okField("email", S.me.email.trim()) ? ["email", "email"] : consent.contact && !okField("tel", S.me.phone.trim()) ? ["phone", "phone"] : !S.invite.trim() && !S.code ? ["inviteEmpty", "invite"] : null;
      if (bad) { say(out, s.err[bad[0]], true); if (bad[1] === "invite") invBox.hidden = false; if (bad[1]) document.getElementById(bad[1]).focus(); return; }
      busy = true; send.setAttribute("aria-disabled", "true"); send.textContent = s.sending; say(out, "");
      if (!S.code) { S.code = newCode(); save(); }
      let r; try { r = await post({ action: "offer", code: S.code, invite: S.invite, lang: S.lang, website: trap.value, ...payload() }); } catch (e) { r = { ok: false, error: "unsure" }; }
      busy = false; send.removeAttribute("aria-disabled"); send.textContent = s.send;
      if (r && r.ok) { sentCount = chosen().length; S.warn = []; go("thanks"); } else { if (r && r.error === "invite") invBox.hidden = false; say(out, s.err[r && r.error] && r.error !== "contact" ? s.err[r.error] : s.err.other, true); }
    }, "pri");
    refresh();
    return [head(s.h, S.code ? "" : s.p), OPEN ? "" : p(s.soon, "msg"), h("div", { class: "row" }, btn(s.all, () => setAll(true), "lnk"), btn(s.none, () => setAll(false), "lnk"), cnt), h("div", {}, list), p(s.names),
      h("section", { class: "sect stack" }, h("h2", {}, s.youH), field("sname", s.name, S.me.name, v => { S.me.name = v; refresh(); }), field("splace", s.place, S.me.place, v => { S.me.place = v; refresh(); })),
      h("section", { class: "sect stack" }, h("h2", {}, s.yesH), h("div", {}, tick("store", s.store), tick("adult", s.adult)),
        h("fieldset", {}, h("legend", {}, s.arcosQ), p(s.arcosP, "hint"), [[true, s.arcosY, "arcosY"], [false, s.arcosN, "arcosN"]].map(([v, l, id]) => h("label", { class: "chk" }, h("input", { type: "radio", name: "arcos", id, checked: consent.arcos === v, onchange: () => { consent.arcos = v; refresh(); } }), h("span", {}, l)))),
        h("fieldset", {}, h("legend", {}, s.contactQ), [[true, s.contactY, "contactY"], [false, s.contactN, "contactN"]].map(([v, l, id]) => h("label", { class: "chk" }, h("input", { type: "radio", name: "mayc", id, checked: consent.contact === v, onchange: () => { consent.contact = v; cf.hidden = !v; refresh(); } }), h("span", {}, l)))), cf, h("div", {}, tick("ai", s.ai))),
      h("section", { class: "sect stack" }, h("details", {}, h("summary", {}, s.see), pre), h("details", {}, h("summary", {}, s.careH), p(s.who(stewards, contact))), invBox, h("div", { class: "sr", "aria-hidden": "true" }, trap), out,
        OPEN ? h("div", { class: "row" }, send, btn(t.thanks.back, () => go("portrait"))) : h("section", { class: "edit" }, h("h2", {}, s.closedH), p(s.closed), h("div", { class: "row" }, btn(t.portrait.file, () => download(slug(S.me.name) + "-my-discovery.json", ownFile(), "application/json"), "pri"), btn(t.thanks.back, () => go("portrait")))))]; },

  thanks: t => { if (!S.code) return VIEWS.portrait(t); const k = t.thanks, out = h("p", { class: "msg", role: "status", hidden: true });
    return [head(k.h, k.p(sentCount || chosen().length)), h("section", { class: "sect stack" }, h("h2", {}, k.codeH), p(pretty(S.code), "code"), p(k.codeP),
      h("div", { class: "row" }, btn(k.save, () => download(slug(S.me.name) + "-my-discovery.json", ownFile(), "application/json"), "pri"), btn(k.copy, () => copy(pretty(S.code), out, k.copied))), out),
      inviteBox(t), p(k.deeper), h("div", { class: "row" }, btn(k.back, () => go("portrait")), btn(t.deep.link, () => go("deep"), "lnk"))]; },

  change: t => { const c = t.change, out = h("p", { class: "msg", role: "status", hidden: true }), o2 = h("p", { class: "msg", role: "status", hidden: true });
    if (!OPEN) return [head(t.share.closedH, t.share.closed), h("h2", {}, c.open), fileZone(t, out), out];
    const inp = h("input", { type: "text", id: "wcode", autocomplete: "off", value: S.code ? pretty(S.code) : "", maxlength: 60 });
    const ask = h("div", { class: "stack", hidden: true }, p(c.askS), h("div", { class: "row" }, btn(c.sure, async e => { if (busy) return; busy = true; const b = e.target; b.textContent = c.ing; b.setAttribute("aria-disabled", "true");
        const code = clean(inp.value); let r; try { r = await post({ action: "withdraw", code }); } catch (x) { r = null; }
        busy = false; b.textContent = c.sure; b.removeAttribute("aria-disabled"); ask.hidden = true;
        if (r && r.ok) { say(o2, r.found ? c.ok : c.nf, !r.found); if (r.found && S.code === code) { S.code = ""; S.items.forEach(i => i.share = false); save(); } } else say(o2, r && r.error === "busy" ? t.share.err.busy : t.share.err.other, true); }), btn(c.keep, () => { ask.hidden = true; })));
    return [head(c.h), h("details", {}, h("summary", {}, t.share.careH), p(t.share.who(stewName() || (S.lang === "es" ? "[nombres del equipo de custodia]" : "[the stewards’ names]"), CFG.contact || "[email]"))), h("section", { class: "sect stack" }, h("h2", {}, c.updH), p(c.upd), fileZone(t, out), out),
      h("section", { class: "sect stack" }, h("h2", {}, c.wH), p(c.w), h("div", {}, h("label", { for: "wcode" }, c.code), inp), h("div", {}, btn(c.go, () => { if (!okCode(inp.value)) return say(o2, c.bad, true); say(o2, ""); ask.hidden = false; ask.querySelector("button").focus(); })), ask, o2)]; }
};
/* The invitation code, asked at the doorstep. The Sheet's script checks it again when someone shares. */
function gate(t) { const g = t.gate, out = h("p", { class: "msg", role: "alert", hidden: true }), inp = h("input", { type: "text", id: "gate", autocomplete: "off", maxlength: 80, value: S.invite, onkeydown: e => { if (e.key === "Enter") open(); } });
  const enter = () => { S.invite = inp.value.trim(); S.inside = true; save(); render(true); };
  const any = btn(g.anyway, enter); any.hidden = true;
  const b = btn(g.go, () => open(), "pri");
  async function open() { if (busy) return; if (!inp.value.trim()) { say(out, g.empty, true); return inp.focus(); }
    busy = true; b.textContent = g.check; b.setAttribute("aria-disabled", "true"); let r; try { r = await post({ action: "check", invite: inp.value.trim() }); } catch (e) {}
    busy = false; b.textContent = g.go; b.removeAttribute("aria-disabled");
    if (r && r.ok && r.valid) return enter();
    if (r && r.ok) { say(out, g.bad, true); any.hidden = true; inp.focus(); } else { say(out, g.down, true); any.hidden = false; } }
  return h("section", { class: "stack" }, h("div", {}, h("label", { for: "gate" }, g.h), h("span", { class: "hint" }, PREVIEW ? g.hint : g.p), inp), h("div", { class: "row" }, b, any), out); }
function reach(t, after) { const a = t.arrive, set = k => v => { S.me[k] = v; after && after(); };
  return [field("email", a.email, S.me.email, set("email"), null, "email"), field("phone", a.phone, S.me.phone, set("phone"), a.phoneH, "tel"),
    h("fieldset", {}, h("legend", {}, a.pref), h("div", { class: "row" }, a.prefs.map(([k, l]) => h("label", { class: "chk" }, h("input", { type: "radio", name: "pref", id: "pref-" + k, checked: S.me.prefers === k, onchange: () => { set("prefers")(k); save(); } }), h("span", {}, l)))))]; }
/* An invitation to speak about money person to person, with the Fundraising and Resourcing Circle. */
function talk(t, id, sec) { const k = t.talk, has = () => S.items.find(i => i.id === id), no = () => S.items.find(i => i.id === id + "-no");
  const set = v => { S.items = S.items.filter(i => i.id !== id && i.id !== id + "-no"); if (v === true) S.items.push({ id, sec, type: "person", label: k.label, words: k.yesW, prov: "participant statement", src: "n", share: true }); else if (v === false) S.items.push({ id: id + "-no", sec, type: "person", label: k.label, words: k.noW, prov: "participant statement", src: "n", share: false }); save(); };
  return h("fieldset", { class: "talk" }, h("legend", {}, k.q), p(k.p, "hint"), [[true, k.yes, id + "-y"], [false, k.no, id + "-n"]].map(([v, l, i]) => h("label", { class: "chk" }, h("input", { type: "radio", name: id, id: i, checked: v ? !!has() : !!no(), onchange: () => set(v) }), h("span", {}, l)))); }

/* One simple question, with room for several answers, a name, kind, website or timing where they help. */
function askFirst(t, sec, lab) {
    const many = SEVERAL.includes(sec), wrapQ = h("div", { class: "stack" });
    const ripple = () => { const pl = app.querySelector(".pool"); if (pl) pl.replaceWith(pool(t, S.view)); newDrop = null; };
    const SH = t.shape, named = ["carry", "tending", "offer", "nourish"].includes(sec);
    const pick = (id, label, list, val, set) => { const el = h("select", { id, onchange: e => set(e.target.value) }, h("option", { value: "" }, "–"), list.map(([k, l]) => h("option", { value: k }, l))); el.value = val || ""; return h("div", {}, h("label", { for: id }, label), el); };
    const block = i => { const k = wrapQ.children.length + 1; let it = i; const extra = {};
      const sync = () => { const had = !!it, w = ta.value, L = ti ? ti.value.trim() : "", any = w.trim() || L || Object.values(extra).some(Boolean);
        if (!any) { if (it) S.items = S.items.filter(x => x !== it); it = null; }
        else { if (!it) { it = { id: uid(), sec, type: TYPE[sec], label: "", words: "", prov: "participant statement", src: "q", share: false }; S.items.push(it); newDrop = it.id; } it.words = w; it.label = L; Object.assign(it, extra);
          if (sec === "tending" && extra.cat) it.type = { practice: "capability", technology: "solution", other: "initiative" }[extra.cat] || extra.cat; }
        save(); lab(); if (had !== !!it) ripple(); };
      const ti = named || (i && i.label) ? h("input", { type: "text", id: "t" + k, maxlength: MAX.label, autocomplete: "off", value: i ? i.label : "", oninput: () => sync() }) : null;
      const ta = h("textarea", { id: "a" + k, class: k > 1 || named ? "sm" : "", "aria-labelledby": k > 1 ? "qh n" + k : "qh", "aria-describedby": "qd", maxlength: MAX.words, value: i ? i.words : "", oninput: () => sync() });
      const set = key => v => { extra[key] = v; sync(); }; ["cat", "availability", "how", "url"].forEach(key => { if (i && i[key]) extra[key] = i[key]; });
      const more = sec === "tending" ? h("div", { class: "trio" }, pick("y" + k, SH.type, SH.types, extra.cat, set("cat")), field("u" + k, SH.url, extra.url || "", set("url"), null, "url"))
        : sec === "offer" || sec === "nourish" ? h("div", { class: "trio" }, pick("c" + k, SH.cat, SH.cats, extra.cat, set("cat")), pick("w" + k, SH.when, SH.whens, extra.availability, set("availability")), sec === "offer" ? pick("h" + k, SH.how, SH.hows, extra.how, set("how")) : "") : "";
      const el = h("div", { class: k > 1 ? "stack sect" : "stack" }, k > 1 ? h("div", { class: "row" }, h("span", { id: "n" + k, class: "lab" }, t.more.nth(k)), btn(t.more.remove, () => { ta.value = ""; if (ti) ti.value = ""; Object.keys(extra).forEach(x => extra[x] = ""); sync(); render(); }, "lnk")) : "",
        ti && h("div", {}, h("label", { for: "t" + k }, sec === "carry" ? SH.gname : sec === "tending" ? t.more.name : SH.name), ti), ta, mic(t, ta),
        more ? h("details", { class: "ask", open: ["cat", "availability", "how", "url"].some(x => extra[x]) }, h("summary", {}, SH.details), more) : "");
      wrapQ.append(el); return ti || ta; };
    const have = answers(sec); have.length ? have.forEach(block) : block(null);
  lab();
  return [wrapQ, micNote(t), many ? h("div", { class: "row" }, btn(t.more.add, () => block(null).focus()), h("span", { class: "hint" }, t.more.hints[sec] || t.more.hint)) : ""];
}
/* The seven steps of the first walk, so people see where they are heading. */
const order7 = t => t.q.map(x => SEC_DOOR[x[0]]);
const doorHas = (t, id) => S.items.some(i => doorOf(i) === id);
function progress(t, n) { return h("nav", { class: "steps7", "aria-label": t.stepsL }, h("ol", {}, t.steps.map((w, k) => { const has = answers(t.q[k][0]).length > 0;
  return h("li", { class: (k + 1 === n ? "now " : "") + (has ? "done" : "") }, h("button", { type: "button", "aria-current": k + 1 === n ? "step" : null, onclick: () => go("dim", { dim: SEC_DOOR[t.q[k][0]] }) }, h("span", { "aria-hidden": "true" }, has ? "✓" : String(k + 1)), w)); }))); }
function nextBox(t) { const c = { ...t.close, nexts: t.close.nexts.map((l, k) => k === 0 && !HEART ? t.close.nextLater : l) }; let it = S.items.find(i => i.id === "next"); const picks = new Set(it && it.picks || []), note = { v: it && it.note || "" };
  const sync = () => { const words = [...[...picks].sort().map(k => c.nexts[k] + "."), note.v.trim()].filter(Boolean).join(" ");
    if (!words) { S.items = S.items.filter(i => i.id !== "next"); it = null; }
    else { if (!it) { it = { id: "next", sec: "next", type: "person", label: "", prov: "participant statement", src: "q", share: false }; S.items.push(it); } Object.assign(it, { words, picks: [...picks], note: note.v }); } save(); };
  return h("section", { class: "sect stack" }, h("fieldset", {}, h("legend", {}, h("h2", {}, c.next)), p(c.nextP, "hint"), c.nexts.map((l, k) => h("label", { class: "chk" }, h("input", { type: "checkbox", checked: picks.has(k), onchange: e => { e.target.checked ? picks.add(k) : picks.delete(k); sync(); } }), h("span", {}, l)))),
    field("nxn", c.nextNote, note.v, v => { note.v = v; sync(); })); }
/* A microphone beside an answer: the browser turns speech into words, straight into the box. Nothing is recorded. */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition; let live = null;
function mic(t, ta) { if (!SR || PREVIEW) return ""; const M = t.mic, st = h("p", { class: "hint", role: "status" });
  const b = h("button", { type: "button", class: "micb", "aria-pressed": "false", "aria-label": M.start + ": " + (ta.getAttribute("aria-label") || (document.getElementById("qh") || {}).textContent || ""), onclick: () => live && live.b === b ? live.r.stop() : startMic() }, M.start);
  function startMic() { if (live) live.r.stop(); let r; try { r = new SR(); } catch (e) { return say(st, M.err, true); }
    r.lang = S.lang === "es" ? "es-MX" : "en-US"; r.continuous = true; r.interimResults = false; const gap = () => ta.value && !/\s$/.test(ta.value) ? " " : "";
    r.onresult = e => { for (let k = e.resultIndex; k < e.results.length; k++) if (e.results[k].isFinal) { ta.value += gap() + e.results[k][0].transcript.trim(); ta.dispatchEvent(new Event("input", { bubbles: true })); } };
    r.onerror = e => { if (e.error !== "no-speech" && e.error !== "aborted") say(st, M.err, true); };
    r.onend = () => { if (live && live.r === r) live = null; b.textContent = M.start; b.setAttribute("aria-pressed", "false"); b.classList.remove("on"); if (st.textContent === M.on) say(st, ""); };
    try { r.start(); } catch (e) { return say(st, M.err, true); }
    live = { r, b }; b.textContent = M.stop; b.setAttribute("aria-pressed", "true"); b.classList.add("on"); say(st, M.on); }
  return h("div", { class: "row microw" }, b, st); }
const micNote = t => SR && !PREVIEW ? p(t.mic.note, "hint") : "";
function facts(t, i) { const SH = t.shape, f = (list, v) => (list.find(x => x[0] === v) || [])[1], bits = [i.cat && f(i.sec === "tending" ? SH.types : SH.cats, i.cat), f(SH.whens, i.availability), f(SH.hows, i.how)].filter(Boolean), link = /^https:\/\//.test(i.url || "");
  return bits.length || link ? h("p", { class: "hint" }, bits.join(" · "), link ? [bits.length ? " · " : "", h("a", { href: i.url, rel: "noopener noreferrer", target: "_blank" }, i.url.replace(/^https:\/\//, ""))] : "") : ""; }
function inviteBox(t) { const k = S.invite.trim(), base = "https://naluea.earth/discover/", c = t.close, words = c.invite(k ? base + "#" + encodeURIComponent(k) + "\n" + c.codeLine + k : base), out = h("p", { class: "msg", role: "status", hidden: true });
  return h("section", { class: "sect stack" }, h("h2", {}, c.heart), p(c.heartP), h("div", { class: "txt", tabindex: "0" }, words), h("div", {}, btn(c.copy, () => copy(words, out, c.copied))), out); }
function threads(t) {
  const box = h("section", { class: "sect stack" }), draw = foc => { const inp = h("input", { type: "text", id: "thread", maxlength: 60, autocomplete: "off", onkeydown: e => { if (e.key === "Enter") { e.preventDefault(); add(); } } });
    const add = () => { const v = inp.value.trim(); if (!v) return inp.focus(); const i = { id: uid(), sec: "carry", type: "capability", label: v, words: "", prov: "participant statement", src: "t", share: false }; S.items.push(i); newDrop = i.id; save(); again(); };
    box.replaceChildren(h("h2", {}, t.threads.h), p(t.threads.p), h("ul", { class: "tags" }, S.items.filter(i => i.src === "t").map(i => h("li", {}, i.label, h("button", { type: "button", "aria-label": `${t.portrait.remove}: ${i.label}`, onclick: () => { S.items = S.items.filter(x => x !== i); save(); again(); } }, "×")))),
      h("div", {}, h("label", { for: "thread" }, t.threads.label), inp), h("div", {}, btn(t.threads.add, add)));
    if (foc) inp.focus(); }, again = () => { draw(true); app.querySelector(".pool").replaceWith(pool(t, "guided")); newDrop = null; };
  draw(); return box;
}
/* Nourishing our shared creation: two open invitations, the funding pathways if wished, what comes next, and the Circle. */
function freeQ(t, id, sec, label, hint) { const c = t.close, warn = h("p", { class: "msg", role: "status", hidden: true }); let it = S.items.find(i => i.id === id);
  const ta = h("textarea", { id, class: "sm", maxlength: MAX.words, "aria-describedby": id + "h", value: it ? it.words : "", oninput: () => { const w = ta.value;
    if (!w.trim()) { S.items = S.items.filter(i => i !== it); it = null; } else { if (!it) { it = { id, sec, type: "person", label: "", words: "", prov: "participant statement", src: "c", share: false }; S.items.push(it); } it.words = w.slice(0, MAX.words); }
    say(warn, money(w) ? c.moneyNote : ""); save(); } });
  if (it && money(it.words)) say(warn, c.moneyNote);
  return h("section", { class: "sect stack" }, h("label", { for: id, class: "h2" }, label), p(hint, "hint", id + "h"), ta, mic(t, ta), warn); }
function closing(t) { const c = t.close;
  const paths = h("details", { class: "ask", open: c.nours.some((l, n) => S.items.find(i => i.id === "nour-" + n)) }, h("summary", {}, c.paths), p(c.pathsP, "hint"),
    h("div", {}, c.nours.map((l, n) => { const id = "nour-" + n, has = () => S.items.find(i => i.id === id); return h("label", { class: "chk" }, h("input", { type: "checkbox", checked: !!has(), onchange: e => { if (e.target.checked) S.items.push({ id, sec: "nourishing", type: "person", label: "", words: l, prov: "participant statement", src: "n", share: false }); else S.items = S.items.filter(i => i.id !== id); save(); } }), h("span", {}, l)); })));
  return [head(c.h, c.p), freeQ(t, "close-sustain", "sustain", c.sus, c.susP), freeQ(t, "close-fund", "nourishing", c.fund, c.fundP), h("section", { class: "stack" }, paths),
    nextBox(t), h("section", { class: "sect stack" }, talk(t, "nour-talk", "nourishing")), micNote(t),
    h("div", { class: "row" }, btn(t.deep.back, () => go("deep")), btn(t.nav.toPortrait, () => go("portrait"), "pri"))]; }
/* Someone they would love to invite. Only the stewards ever see the name, and the person extends the invitation themselves. */
function nameBox(t) { const c = t.invitee, box = h("section", { class: "sect stack" });
  const draw = foc => { const nm = h("input", { type: "text", id: "inv-n", maxlength: MAX.label, autocomplete: "off" }), why = h("textarea", { id: "inv-w", class: "sm", maxlength: 900 });
    const add = () => { const v = nm.value.trim(); if (!v) return nm.focus(); const i = { id: uid(), sec: "relate", type: "person", label: v, words: why.value.trim(), prov: "participant statement", src: "v", stew: true, share: false }; S.items.push(i); newDrop = i.id; save(); draw(true); const pl = app.querySelector(".pool"); if (pl) pl.replaceWith(pool(t, S.view)); newDrop = null; };
    box.replaceChildren(h("h2", {}, c.h), p(c.p, "hint"), ...S.items.filter(i => i.src === "v").map(i => h("div", { class: "pick" }, h("div", {}, h("h3", {}, i.label), i.words ? p(i.words) : ""), h("button", { type: "button", class: "lnk", "aria-label": `${t.portrait.remove}: ${i.label}`, onclick: () => { S.items = S.items.filter(x => x !== i); save(); draw(true); } }, t.portrait.remove))),
      h("div", {}, h("label", { for: "inv-n" }, c.name), nm), h("div", {}, h("label", { for: "inv-w" }, c.why), why), h("div", {}, btn(c.add, add)));
    if (foc) nm.focus(); };
  draw(); return box; }
/* Connected portraits, offered quietly in the doorways where they belong. */
function connBox(t, door) { const c = t.conn, mine = S.items.filter(i => i.kind && KIND_DOOR[i.kind] === door);
  return h("section", { class: "sect stack" }, h("h2", {}, c.quietH), p(c.quiet[door], "hint"), mine.length ? h("div", { class: "doors" }, mine.map(i => h("button", { type: "button", class: "door plain", onclick: () => go("conn", { from: door, conn: { kind: i.kind, id: i.id } }) }, h("b", {}, i.label || c.kinds[i.kind]), h("span", {}, c.kinds[i.kind])))) : "",
    h("div", {}, btn(c.begin, () => go("conns", { from: door })))); }
function item(t, i) {
  return h("article", { class: "item" }, i.q ? p(qText(i.q), "hint") : "", i.label && h("h3", {}, i.label), i.rel ? p(i.rel, "hint") : "", i.words && p(i.words), facts(t, i), (i.links || []).map(l => { const o = S.items.find(x => x.id === l.target); return o ? p(`${t.portrait.link}: ${o.label || t.sec[o.sec]}${l.type ? " (" + l.type + ")" : ""}`, "hint") : ""; }),
    /^AI/i.test(i.prov) ? p(t.portrait.ai, "hint") : "",
    S.sample ? "" : h("div", { class: "row noprint" }, h("button", { type: "button", class: "lnk", "aria-label": `${t.portrait.edit}: ${i.label || t.sec[i.sec]}`, onclick: () => { if (i.kind) return go("conn", { conn: { kind: i.kind, id: i.id } }); editing = i.id; render(); app.querySelector(".edit input").focus(); } }, t.portrait.edit),
      h("button", { type: "button", class: "lnk", "aria-label": `${t.portrait.remove}: ${i.label || t.sec[i.sec]}`, onclick: () => { lastGone = [S.items.indexOf(i), i]; S.items = S.items.filter(x => x !== i); if (i.src === "g") S.glance = {}; save(); render(); } }, t.portrait.remove)));
}
function editor(t, i) {
  const P = t.portrait, n = i || { sec: "carry", label: "", words: "" }, was = i ? doorOf(i) : "gifts";
  const a = h("input", { type: "text", id: "el", value: n.label, maxlength: MAX.label }), b = h("textarea", { id: "ew", class: "sm", value: n.words, maxlength: MAX.words });
  const c = h("select", { id: "es" }, [...DOORS().map(x => [x.id, x.h]), ["closing", t.deep.closing[0]]].map(([v, l]) => h("option", { value: v }, l))); c.value = was;
  return h("div", { class: "edit noprint" }, h("div", {}, h("label", { for: "es" }, P.where), c), h("div", {}, h("label", { for: "el" }, P.title), a), h("div", {}, h("label", { for: "ew" }, P.words), b),
    h("div", { class: "row" }, btn(P.done, () => { let L = a.value.trim(); const w = b.value.trim(), sec = CANON[c.value];
      if (!i && (L || w)) { const x = { id: uid(), sec, type: TYPE[sec], label: L, words: w, prov: "participant statement", src: "a", share: false }; S.items.push(x); newDrop = x.id; }
      else if (i) { if (c.value !== was) { if (i.q) { L = L || qText(i.q); delete i.q; } i.sec = sec; i.type = TYPE[sec]; i.src = "a"; delete i.kind; } i.label = L; i.words = w; if (!L && !w) S.items = S.items.filter(x => x !== i); }
      lastGone = null; editing = null; save(); render(); }, "pri"), i ? "" : btn(t.nav.back, () => { editing = null; render(); })));
}
if (S.sample) S = fresh(S.lang);
S.me = Object.assign(fresh().me, S.me); if (typeof S.invite !== "string") S.invite = "";
if (PREVIEW && CFG.invite) S.invite = CFG.invite;
if (location.hash.length > 1 && !PREVIEW) { try { S.invite = decodeURIComponent(location.hash.slice(1)).slice(0, 80); } catch (e) {} try { history.replaceState(null, "", location.pathname); } catch (e) {} }
try { history.replaceState({ v: S.view, s: S.step, d: S.dim, c: S.conn }, ""); } catch (e) {}
render();
})();
