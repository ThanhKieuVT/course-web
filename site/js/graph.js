import { loadCourse, currentCourseId, layerConcepts, lessonColor, conceptLink, escapeHtml } from "./common.js";

const NS = "http://www.w3.org/2000/svg";
const COL_W = 200, ROW_H = 58, NODE_W = 168, NODE_H = 40, PAD = 24;

function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
  parent?.appendChild(e);
  return e;
}

function closure(id, next) {
  const seen = new Set();
  const stack = [...next(id)];
  while (stack.length) { const x = stack.pop(); if (!seen.has(x)) { seen.add(x); stack.push(...next(x)); } }
  return seen;
}

const C = await loadCourse(await currentCourseId());
document.title = `Bản đồ kiến thức — ${C.meta.title}`;
document.getElementById("crumb").innerHTML = `<a href="index.html">Trang chủ</a> › <a href="course.html?c=${encodeURIComponent(C.courseId)}">${escapeHtml(C.meta.title)}</a> › Bản đồ kiến thức`;
const { layers, level } = layerConcepts(C.list);
const children = {};
C.list.forEach((c) => c.requires.forEach((r) => (children[r] ??= []).push(c.id)));
const parentsOf = (id) => C.concepts[id]?.requires || [];
const childrenOf = (id) => children[id] || [];

const maxRows = Math.max(...layers.map((l) => l.length));
const svg = document.getElementById("graph");
const W = PAD * 2 + layers.length * COL_W, H = PAD * 2 + maxRows * ROW_H;
svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
svg.setAttribute("width", W);
svg.setAttribute("height", H);
el("defs", {}, svg).innerHTML = `<marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0L10,5L0,10z" fill="#bdb7a8"/></marker>`;

const pos = {};
layers.forEach((L, k) => {
  const offset = ((maxRows - L.length) * ROW_H) / 2;
  L.forEach((id, i) => (pos[id] = { x: PAD + k * COL_W, y: PAD + offset + i * ROW_H }));
});

const edgeLayer = el("g", {}, svg), nodeLayer = el("g", {}, svg);
const edges = [];
C.list.forEach((c) => c.requires.forEach((r) => {
  if (!pos[r]) return;
  const a = pos[r], b = pos[c.id];
  const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2, mx = (x1 + x2) / 2;
  edges.push({ from: r, to: c.id, path: el("path", { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 2},${y2}`, class: "edge", "marker-end": "url(#arr)" }, edgeLayer) });
}));

const nodes = {};
C.list.forEach((c) => {
  const g = el("g", { class: "node", transform: `translate(${pos[c.id].x},${pos[c.id].y})`, tabindex: 0 }, nodeLayer);
  el("rect", { width: NODE_W, height: NODE_H, rx: 12, fill: "#fff", stroke: lessonColor(c.lesson, C.lessons), "stroke-width": 2, "stroke-dasharray": c.lesson ? "" : "5 4" }, g);
  const t = el("text", { x: NODE_W / 2, y: NODE_H / 2 + 4, "text-anchor": "middle" }, g);
  t.textContent = c.name.length > 24 ? c.name.slice(0, 23) + "…" : c.name;
  el("title", {}, g).textContent = `${c.name}\n${c.summary || ""}`;
  g.addEventListener("click", () => select(c.id));
  g.addEventListener("keydown", (e) => e.key === "Enter" && select(c.id));
  nodes[c.id] = g;
});

const legend = document.getElementById("legend");
legend.innerHTML = C.lessons.map((l) => `<span><i style="border-color:${lessonColor(l.id, C.lessons)}"></i>${l.code} · ${escapeHtml(l.title)}</span>`).join("")
  + `<span><i class="dashed"></i>Kiến thức nền (chưa có bài trên web)</span>`;

function chip(id) {
  const c = C.concepts[id];
  const href = conceptLink(c);
  const label = `${escapeHtml(c.name)} <small>${c.lesson ? C.byLesson[c.lesson]?.code : "nền"}</small>`;
  return href ? `<a class="cchip" href="${href}">${label}</a>` : `<span class="cchip foundation">${label}</span>`;
}

function select(id) {
  const up = closure(id, parentsOf), down = closure(id, childrenOf);
  Object.entries(nodes).forEach(([k, g]) => g.classList.toggle("dim", k !== id && !up.has(k) && !down.has(k)));
  Object.entries(nodes).forEach(([k, g]) => g.classList.toggle("sel", k === id));
  edges.forEach((e) => {
    const on = (up.has(e.from) || e.from === id) && (up.has(e.to) || e.to === id) || (down.has(e.to) && (down.has(e.from) || e.from === id));
    e.path.classList.toggle("on", on);
    e.path.classList.toggle("dim", !on);
  });
  const c = C.concepts[id];
  const href = conceptLink(c);
  const order = (s) => [...s].sort((a, b) => level[a] - level[b]);
  document.getElementById("detail").innerHTML = `
    <h2>${escapeHtml(c.name)}</h2>
    <p class="muted">${c.lesson ? `Bài <b>${C.byLesson[c.lesson].code}</b> — ${escapeHtml(C.byLesson[c.lesson].title)}` : "Kiến thức nền — chưa có bài trên web"}</p>
    <p>${escapeHtml(c.summary || "")}</p>
    ${href ? `<p><a class="btn" href="${href}">Mở mục này trong bài →</a></p>` : ""}
    <h4>Lộ trình cần học trước (${up.size})</h4><div class="chips">${order(up).map(chip).join("") || "<i>Không có</i>"}</div>
    <h4>Khái niệm dựa trên nó (${down.size})</h4><div class="chips">${order(down).map(chip).join("") || "<i>Chưa có</i>"}</div>`;
  history.replaceState(null, "", `?concept=${id}`);
}

const q = new URLSearchParams(location.search);
if (q.get("concept") && C.concepts[q.get("concept")]) select(q.get("concept"));
else if (q.get("focus")) {
  const first = C.list.find((c) => c.lesson === q.get("focus"));
  if (first) nodes[first.id].scrollIntoView({ block: "center", inline: "center" });
  Object.entries(nodes).forEach(([k, g]) => g.classList.toggle("dim", C.concepts[k].lesson !== q.get("focus")));
}
