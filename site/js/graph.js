import { loadAll, layerConcepts, conceptLink, lessonUrl, escapeHtml } from "./common.js";

// Bản đồ kiến thức.
//   graph.html                 → mọi khoá, mọi bài (mặc định xem theo bài học)
//   graph.html?c=ai            → chỉ một khoá (mặc định xem theo khái niệm)
//   &view=lessons|concepts     → chọn kiểu xem
//   &concept=ai:momentum       → chọn sẵn một khái niệm; &focus=ai/m06w02-optimizers → làm nổi một bài
const NS = "http://www.w3.org/2000/svg";
const PAD = 24;
const PALETTE = ["#5c6748", "#8a6a2a", "#a3542e", "#4f7088", "#7a5c86", "#3f6f5f"];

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
const short = (s, n) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

const q = new URLSearchParams(location.search);
const A = await loadAll();
const scope = q.get("c");
const scopeMeta = scope ? A.catalog.courses.find((k) => k.id === scope) : null;
if (scope && !scopeMeta) throw new Error(`Không tìm thấy khoá "${scope}"`);
const view = q.get("view") || (scope ? "concepts" : "lessons");

// --- phạm vi: một khoá (kèm khái niệm khoá khác mà nó cần) hoặc toàn bộ
let list = A.list;
if (scope) {
  const inScope = new Set(A.list.filter((c) => c.course === scope).map((c) => c.id));
  A.list.filter((c) => inScope.has(c.id)).forEach((c) => c.requires.forEach((r) => inScope.add(r)));
  list = A.list.filter((c) => inScope.has(c.id));
}
const lessons = A.lessons.filter((l) => !scope || l.course === scope);
const colorOf = (lessonKey) => {
  if (!lessonKey) return "var(--c-foundation)";
  const i = A.lessons.findIndex((l) => l.key === lessonKey);
  return PALETTE[i % PALETTE.length];
};

// --- đầu trang
const titleBase = scope ? scopeMeta.title : "Tất cả bài học";
document.title = `Bản đồ kiến thức — ${titleBase}`;
document.getElementById("crumb").innerHTML = `<a href="index.html">Trang chủ</a> › ${scope ? `<a href="course.html?c=${encodeURIComponent(scope)}">${escapeHtml(scopeMeta.title)}</a> › ` : ""}Bản đồ kiến thức`;
document.getElementById("map-title").textContent = scope ? `🕸️ Bản đồ kiến thức · ${scopeMeta.title}` : "🕸️ Bản đồ kiến thức · tất cả bài học";
const base = scope ? `c=${encodeURIComponent(scope)}&` : "";
document.getElementById("views").innerHTML = `
  <a class="${view === "lessons" ? "active" : ""}" href="?${base}view=lessons">📚 Theo bài học</a>
  <a class="${view === "concepts" ? "active" : ""}" href="?${base}view=concepts">🌱 Theo khái niệm</a>
  ${scope ? `<a href="graph.html">🌍 Mọi khoá</a>` : A.catalog.courses.map((k) => `<a href="?c=${encodeURIComponent(k.id)}">${escapeHtml(k.title)}</a>`).join("")}`;
document.getElementById("map-help").textContent = view === "lessons"
  ? "Mỗi ô là một bài học (viền đứt: kiến thức nền chưa có bài trên web). Mũi tên A → B nghĩa là bài B dùng kiến thức của A. Bấm vào một ô để xem cụ thể khái niệm nào nối hai bài."
  : "Mỗi ô là một khái niệm, màu viền theo bài dạy nó. Mũi tên đi từ khái niệm nền tới khái niệm dựa trên nó. Bấm vào một khái niệm để xem chuỗi kiến thức cần có và mở đúng mục trong bài.";

// --- dựng các nút và cạnh cho từng kiểu xem
let nodes, edges, detailOf;
if (view === "lessons") {
  // nút = bài học + kiến thức nền (khái niệm chưa thuộc bài nào) mà các bài cần
  const nodeMap = new Map();
  lessons.forEach((l) => nodeMap.set(l.key, { id: l.key, kind: "lesson", lesson: l, requires: new Set(), via: new Map() }));
  const sourceOf = (c) => (c.lessonKey ? c.lessonKey : `f:${c.id}`);
  list.forEach((c) => {
    if (!c.lessonKey || !nodeMap.has(c.lessonKey)) return;
    const B = nodeMap.get(c.lessonKey);
    c.requires.forEach((r) => {
      const rc = A.concepts[r];
      if (!rc) return;
      const src = sourceOf(rc);
      if (src === B.id) return;
      if (!nodeMap.has(src)) {
        if (rc.lessonKey) nodeMap.set(src, { id: src, kind: "lesson", lesson: A.byLesson[rc.lessonKey], requires: new Set(), via: new Map() });
        else nodeMap.set(src, { id: src, kind: "foundation", concept: rc, requires: new Set(), via: new Map() });
      }
      B.requires.add(src);
      (B.via.get(src) || B.via.set(src, []).get(src)).push([rc, c]);
    });
  });
  nodes = [...nodeMap.values()].map((n) => ({
    ...n, requires: [...n.requires],
    label: n.kind === "lesson" ? `${n.lesson.code} · ${n.lesson.title}` : n.concept.name,
    color: n.kind === "lesson" ? colorOf(n.lesson.key) : "var(--c-foundation)",
    dashed: n.kind === "foundation" || n.lesson?.status === "planned",
    tip: n.kind === "lesson" ? `${n.lesson.courseTitle} — ${n.lesson.title}` : `${n.concept.name}\n${n.concept.summary || ""}`,
  }));
  detailOf = (n, up, down, byId) => {
    const pairList = (pairs) => pairs.map(([a, b]) => `<li><b>${escapeHtml(b.name)}</b> cần <b>${escapeHtml(a.name)}</b></li>`).join("");
    const lessonChip = (id) => {
      const m = byId[id];
      if (m.kind === "foundation") return `<span class="cchip foundation">${escapeHtml(m.label)}<small>kiến thức nền</small></span>`;
      return `<a class="cchip" href="${lessonUrl(m.lesson.course, m.lesson.id)}">${escapeHtml(m.lesson.code)}<small>${escapeHtml(short(m.lesson.title, 34))}</small></a>`;
    };
    const outs = nodes.filter((m) => m.requires.includes(n.id));
    const head = n.kind === "lesson"
      ? `<h2>${escapeHtml(n.lesson.code)} · ${escapeHtml(n.lesson.title)}</h2><p class="muted">${escapeHtml(n.lesson.courseTitle)} · ${escapeHtml(n.lesson.module.title)}</p>
         <p><a class="btn" href="${lessonUrl(n.lesson.course, n.lesson.id)}">Mở bài →</a> <a class="btn soft" href="?c=${encodeURIComponent(n.lesson.course)}&view=concepts&focus=${encodeURIComponent(n.id)}">Xem khái niệm của bài</a></p>`
      : `<h2>${escapeHtml(n.concept.name)}</h2><p class="muted">Kiến thức nền, chưa có bài trên web</p><p>${escapeHtml(n.concept.summary || "")}</p>`;
    return head + `
      <h4>Cần học trước (${up.size})</h4><div class="chips">${[...up].map(lessonChip).join("") || "<i>Không có</i>"}</div>
      ${n.requires.length ? `<details open><summary>Khái niệm nối trực tiếp</summary><ul class="small">${n.requires.map((s) => pairList(n.via.get(s) || [])).join("")}</ul></details>` : ""}
      <h4>Bài dùng lại kiến thức này (${down.size})</h4><div class="chips">${[...down].map(lessonChip).join("") || "<i>Chưa có bài nào khác trên web. Khi thêm bài mới và khai báo <code>requires</code>, mũi tên sẽ tự hiện.</i>"}</div>
      ${outs.length ? `<details><summary>Khái niệm nối trực tiếp</summary><ul class="small">${outs.map((m) => pairList(m.via.get(n.id) || [])).join("")}</ul></details>` : ""}`;
  };
} else {
  nodes = list.map((c) => ({
    ...c, label: c.name, color: colorOf(c.lessonKey), dashed: !c.lessonKey,
    tip: `${c.name}\n${c.summary || ""}`,
  }));
  const ids = new Set(nodes.map((n) => n.id));
  nodes.forEach((n) => (n.requires = n.requires.filter((r) => ids.has(r))));
  const chip = (id) => {
    const c = A.concepts[id], href = conceptLink(c);
    const where = c.lessonKey ? A.byLesson[c.lessonKey]?.code : "nền";
    const label = `${escapeHtml(c.name)} <small>${escapeHtml(where || "")}</small>`;
    return href ? `<a class="cchip" href="${href}">${label}</a>` : `<span class="cchip foundation">${label}</span>`;
  };
  detailOf = (n, up, down) => {
    const L = n.lessonKey ? A.byLesson[n.lessonKey] : null, href = conceptLink(n);
    const order = (s) => [...s].sort((a, b) => level[a] - level[b]);
    return `<h2>${escapeHtml(n.name)}</h2>
      <p class="muted">${L ? `Bài <b>${escapeHtml(L.code)}</b> — ${escapeHtml(L.title)}` : "Kiến thức nền — chưa có bài trên web"}</p>
      <p>${escapeHtml(n.summary || "")}</p>
      ${href ? `<p><a class="btn" href="${href}">Mở mục này trong bài →</a></p>` : ""}
      <h4>Lộ trình cần học trước (${up.size})</h4><div class="chips">${order(up).map(chip).join("") || "<i>Không có</i>"}</div>
      <h4>Khái niệm dựa trên nó (${down.size})</h4><div class="chips">${order(down).map(chip).join("") || "<i>Chưa có</i>"}</div>`;
  };
}

// --- vẽ
const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
const { layers, level } = layerConcepts(nodes);
const children = {};
nodes.forEach((n) => n.requires.forEach((r) => (children[r] ??= []).push(n.id)));
const parentsOf = (id) => byId[id]?.requires || [];
const childrenOf = (id) => children[id] || [];

const NODE_W = view === "lessons" ? 210 : 168, NODE_H = view === "lessons" ? 52 : 40;
const COL_W = NODE_W + 44, ROW_H = NODE_H + 20;
const maxRows = Math.max(1, ...layers.map((l) => l.length));
const svg = document.getElementById("graph");
const W = PAD * 2 + Math.max(1, layers.length) * COL_W, H = PAD * 2 + maxRows * ROW_H;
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
const edgeEls = [];
nodes.forEach((n) => n.requires.forEach((r) => {
  if (!pos[r]) return;
  const a = pos[r], b = pos[n.id];
  const x1 = a.x + NODE_W, y1 = a.y + NODE_H / 2, x2 = b.x, y2 = b.y + NODE_H / 2, mx = (x1 + x2) / 2;
  edgeEls.push({ from: r, to: n.id, path: el("path", { d: `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2 - 2},${y2}`, class: "edge", "marker-end": "url(#arr)" }, edgeLayer) });
}));
const nodeEls = {};
nodes.forEach((n) => {
  const g = el("g", { class: "node", transform: `translate(${pos[n.id].x},${pos[n.id].y})`, tabindex: 0, role: "button", "aria-label": n.label }, nodeLayer);
  el("rect", { width: NODE_W, height: NODE_H, rx: 12, fill: "#fff", stroke: n.color, "stroke-width": 2, "stroke-dasharray": n.dashed ? "5 4" : "" }, g);
  if (view === "lessons" && n.kind === "lesson") {
    el("text", { x: 12, y: 21, class: "ncode", fill: n.color }, g).textContent = n.lesson.code;
    el("text", { x: 12, y: 39 }, g).textContent = short(n.lesson.title, 28);
  } else {
    el("text", { x: NODE_W / 2, y: NODE_H / 2 + 4, "text-anchor": "middle" }, g).textContent = short(n.label, 24);
  }
  el("title", {}, g).textContent = n.tip;
  g.addEventListener("click", () => select(n.id));
  g.addEventListener("keydown", (e) => e.key === "Enter" && select(n.id));
  nodeEls[n.id] = g;
});

const legend = document.getElementById("legend");
legend.innerHTML = lessons.map((l) => `<span><i style="border-color:${colorOf(l.key)}"></i>${escapeHtml(l.code)} · ${escapeHtml(l.title)}</span>`).join("")
  + `<span><i class="dashed"></i>Kiến thức nền (chưa có bài trên web)</span>`;
document.getElementById("stats").textContent = `${A.catalog.courses.length} khoá · ${A.lessons.length} bài · ${A.list.length} khái niệm trên toàn web`;

function select(id) {
  const up = closure(id, parentsOf), down = closure(id, childrenOf);
  Object.entries(nodeEls).forEach(([k, g]) => { g.classList.toggle("dim", k !== id && !up.has(k) && !down.has(k)); g.classList.toggle("sel", k === id); });
  edgeEls.forEach((e) => {
    const on = ((up.has(e.from) || e.from === id) && (up.has(e.to) || e.to === id)) || (down.has(e.to) && (down.has(e.from) || e.from === id));
    e.path.classList.toggle("on", on);
    e.path.classList.toggle("dim", !on);
  });
  document.getElementById("detail").innerHTML = detailOf(byId[id], up, down, byId);
  const p = new URLSearchParams(location.search);
  p.set("view", view); p.set("concept", id); p.delete("focus");
  history.replaceState(null, "", `?${p}`);
}

const want = q.get("concept");
if (want && byId[want]) select(want);
else if (q.get("focus")) {
  const f = q.get("focus");
  if (byId[f]) select(f);
  else {
    const mine = nodes.filter((n) => n.lessonKey === f);
    if (mine[0]) nodeEls[mine[0].id].scrollIntoView({ block: "center", inline: "center" });
    Object.entries(nodeEls).forEach(([k, g]) => g.classList.toggle("dim", byId[k].lessonKey !== f));
  }
}
