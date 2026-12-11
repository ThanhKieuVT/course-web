// Tiện ích dùng chung: tải nội dung, render Markdown + KaTeX, lưu tiến độ, đồ thị khái niệm.
const CONTENT = "../content";

export async function loadJSON(path) {
  const res = await fetch(`${CONTENT}/${path}`);
  if (!res.ok) throw new Error(`Không tải được ${path} (${res.status})`);
  return res.json();
}

export async function loadText(path) {
  const res = await fetch(`${CONTENT}/${path}`);
  if (!res.ok) throw new Error(`Không tải được ${path} (${res.status})`);
  return res.text();
}

// Bảo vệ công thức toán khỏi Markdown parser rồi trả lại cho KaTeX.
// safe: dùng cho nội dung do người dùng nhập (đề kiểm tra): không cho HTML thô,
// không cho thuộc tính on*, không cho link/ảnh có giao thức lạ (javascript:, data:...).
export function renderMarkdown(md, { safe = false } = {}) {
  const store = [];
  const keep = (s) => `@@MATH${store.push(s) - 1}@@`;
  let src = String(md ?? "")
    .replace(/\$\$([\s\S]+?)\$\$/g, (m) => keep(m))
    .replace(/(^|[^\\$])\$([^$\n]+?)\$/g, (m, pre, body) => pre + keep(`$${body}$`));
  if (safe) src = src.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  let html = window.marked.parse(src, { mangle: false, headerIds: false });
  html = html.replace(/@@MATH(\d+)@@/g, (_, i) => escapeHtml(store[+i]));
  if (safe) {
    const t = document.createElement("template");
    t.innerHTML = html;
    t.content.querySelectorAll("*").forEach((el) => [...el.attributes].forEach((a) => {
      if (/^on/i.test(a.name)) el.removeAttribute(a.name);
      if (["href", "src"].includes(a.name) && !/^(https?:|#|[\w./-]+$)/i.test(a.value.trim())) el.removeAttribute(a.name);
    }));
    html = t.innerHTML;
  }
  return html;
}

export function typeset(el) {
  if (!window.renderMathInElement) return;
  window.renderMathInElement(el, {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "$", right: "$", display: false },
    ],
    throwOnError: false,
  });
}

export function md(el, text) {
  el.innerHTML = renderMarkdown(text);
  typeset(el);
}

export function escapeHtml(s) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
}

// ---------- Tiến độ ----------
// Luôn có một bản trong localStorage để giao diện đọc ngay (không chờ mạng):
//   - chưa đăng nhập: khoá "aio-course-progress-v1" (như trước, chỉ trên máy này);
//   - đã đăng nhập: khoá riêng theo tài khoản, được auth.js nạp từ máy chủ khi vào trang.
// Mỗi lần trả lời / làm lại, phát sự kiện để auth.js ghi lên máy chủ (nếu đã đăng nhập).
const GUEST_KEY = "aio-course-progress-v1";
let KEY = GUEST_KEY;
export const progressKey = (courseId, lessonId) => `${courseId}/${lessonId}`;
export function setProgressOwner(userId) { KEY = userId ? `${GUEST_KEY}:${userId}` : GUEST_KEY; }
export function getGuestProgress() {
  try { return JSON.parse(localStorage.getItem(GUEST_KEY)) || {}; } catch { return {}; }
}
export function getProgress() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export function replaceProgress(p) { localStorage.setItem(KEY, JSON.stringify(p)); }
export function saveQuizResult(lessonKey, qid, correct) {
  const p = getProgress();
  p[lessonKey] ??= { quiz: {} };
  p[lessonKey].quiz[qid] = { correct, at: new Date().toISOString() };
  localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new CustomEvent("progress:answer", { detail: { lessonKey, qid, correct } }));
}
function migrateProgress(courseId, lessons) {
  const p = getProgress();
  let changed = false;
  lessons.forEach((l) => {
    if (p[l.id] && !p[progressKey(courseId, l.id)]) { p[progressKey(courseId, l.id)] = p[l.id]; delete p[l.id]; changed = true; }
  });
  if (changed) localStorage.setItem(KEY, JSON.stringify(p));
}
export function resetLessonProgress(lessonKey) {
  const p = getProgress();
  delete p[lessonKey];
  localStorage.setItem(KEY, JSON.stringify(p));
  window.dispatchEvent(new CustomEvent("progress:reset", { detail: { lessonKey } }));
}

// ---------- Đồ thị khái niệm ----------
export const loadCatalog = () => loadJSON("catalog.json");

// Đọc id khoá từ URL (?c=ai); nếu chỉ có một khoá thì dùng luôn khoá đó.
export async function currentCourseId() {
  const c = new URLSearchParams(location.search).get("c");
  if (c) return c;
  const cat = await loadCatalog();
  return cat.courses.length === 1 ? cat.courses[0].id : null;
}

export async function loadCourse(courseId) {
  const catalog = await loadCatalog();
  const meta = catalog.courses.find((c) => c.id === courseId);
  if (!meta) throw new Error(`Không tìm thấy khoá "${courseId ?? ""}"`);
  const [course, graph] = await Promise.all([
    loadJSON(`${meta.path}/course.json`),
    loadJSON(`${meta.path}/concepts.json`).catch(() => ({ concepts: [] })),
  ]);
  // L.path trở thành đường dẫn tính từ content/, ví dụ courses/ai/lessons/m06w02-optimizers
  const lessons = course.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, path: `${meta.path}/${l.path}`, module: m })));
  const byLesson = Object.fromEntries(lessons.map((l) => [l.id, l]));
  graph.concepts.forEach((c) => (c.course = courseId));
  const concepts = Object.fromEntries(graph.concepts.map((c) => [c.id, c]));
  migrateProgress(courseId, lessons);
  return { courseId, meta, catalog, course, lessons, byLesson, concepts, list: graph.concepts };
}

export const lessonUrl = (courseId, lessonId, extra = "") =>
  `lesson.html?c=${encodeURIComponent(courseId)}&id=${encodeURIComponent(lessonId)}${extra}`;

export function conceptLink(c) {
  if (!c.lesson) return null;
  return `${lessonUrl(c.course, c.lesson)}#${c.anchor || ""}`;
}

// ---------- Toàn bộ web: mọi khoá, mọi bài ----------
// Khái niệm có khoá toàn cục "khoá:id" (ví dụ ai:momentum), bài có khoá "khoá/id".
// Trong concepts.json, requires có thể ghi "id" (cùng khoá) hoặc "khoá:id" (khoá khác).
export const conceptKey = (courseId, id) => (id.includes(":") ? id : `${courseId}:${id}`);
export async function loadAll() {
  const catalog = await loadCatalog();
  const courses = await Promise.all(catalog.courses.map((k) => loadCourse(k.id)));
  const lessons = courses.flatMap((C) => C.lessons.map((l) => ({ ...l, course: C.courseId, courseTitle: C.meta.title, key: `${C.courseId}/${l.id}` })));
  const byLesson = Object.fromEntries(lessons.map((l) => [l.key, l]));
  const list = courses.flatMap((C) => C.list.map((c) => ({
    ...c, localId: c.id, id: conceptKey(C.courseId, c.id),
    lessonKey: c.lesson ? `${C.courseId}/${c.lesson}` : null,
    requires: c.requires.map((r) => conceptKey(C.courseId, r)),
  })));
  const concepts = Object.fromEntries(list.map((c) => [c.id, c]));
  return { catalog, courses, lessons, byLesson, list, concepts };
}

// Liên hệ của một bài với mọi bài khác trên web (dùng dữ liệu của loadAll).
export function lessonLinks(lessonKey, { list, concepts, byLesson }) {
  const own = list.filter((c) => c.lessonKey === lessonKey);
  const ownIds = new Set(own.map((c) => c.id));
  const prereq = [...new Set(own.flatMap((c) => c.requires).filter((r) => !ownIds.has(r)))].map((r) => concepts[r]).filter(Boolean);
  const usedBy = list.filter((c) => c.lessonKey !== lessonKey && c.requires.some((r) => ownIds.has(r)));
  const group = (cs) => {
    const m = new Map();
    cs.forEach((c) => { if (c.lessonKey) (m.get(c.lessonKey) || m.set(c.lessonKey, []).get(c.lessonKey)).push(c); });
    return [...m].map(([k, cs2]) => ({ lesson: byLesson[k], concepts: cs2 }));
  };
  return { own, prereq, usedBy, before: group(prereq), after: group(usedBy), foundation: prereq.filter((c) => !c.lessonKey) };
}

// Quan hệ giữa một bài và phần còn lại của khóa học.
export function lessonRelations(lessonId, { list, concepts }) {
  const own = list.filter((c) => c.lesson === lessonId);
  const ownIds = new Set(own.map((c) => c.id));
  const prereq = new Map();
  own.forEach((c) => c.requires.forEach((r) => { if (!ownIds.has(r)) prereq.set(r, concepts[r]); }));
  const usedBy = list.filter((c) => c.lesson !== lessonId && c.requires.some((r) => ownIds.has(r)));
  return { own, prereq: [...prereq.values()], usedBy };
}

// Xếp tầng DAG: level = đường dài nhất từ gốc.
export function layerConcepts(list) {
  const byId = Object.fromEntries(list.map((c) => [c.id, c]));
  const level = {};
  const visit = (id, stack = new Set()) => {
    if (level[id] !== undefined) return level[id];
    if (stack.has(id)) throw new Error(`Đồ thị có chu trình tại ${id}`);
    stack.add(id);
    const reqs = byId[id].requires.filter((r) => byId[r]);
    level[id] = reqs.length ? 1 + Math.max(...reqs.map((r) => visit(r, stack))) : 0;
    stack.delete(id);
    return level[id];
  };
  list.forEach((c) => visit(c.id));
  const layers = [];
  list.forEach((c) => (layers[level[c.id]] ??= []).push(c.id));
  // vài vòng barycenter để giảm cắt cạnh
  const pos = {};
  const setPos = () => layers.forEach((L) => L.forEach((id, i) => (pos[id] = i / Math.max(1, L.length - 1))));
  setPos();
  for (let it = 0; it < 4; it++) {
    for (let k = 1; k < layers.length; k++) {
      const bc = (id) => {
        const r = byId[id].requires.filter((x) => pos[x] !== undefined);
        return r.length ? r.reduce((s, x) => s + pos[x], 0) / r.length : pos[id];
      };
      layers[k].sort((a, b) => bc(a) - bc(b));
      setPos();
    }
  }
  return { layers, level };
}

export function lessonColor(lessonId, lessons) {
  if (!lessonId) return "var(--c-foundation)";
  const i = lessons.findIndex((l) => l.id === lessonId);
  const palette = ["#5c6748", "#8a6a2a", "#a3542e", "#4f7088", "#7a5c86", "#3f6f5f"];
  return palette[i % palette.length];
}
