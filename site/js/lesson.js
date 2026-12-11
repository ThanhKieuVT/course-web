import { loadCourse, loadAll, currentCourseId, lessonUrl, loadJSON, loadText, md, escapeHtml, lessonLinks, conceptLink, getProgress, progressKey } from "./common.js";
import { mountQuiz } from "./quiz.js";
import { authReady, trackLesson, state } from "./auth.js";
import { mountCodeLab } from "./codelab.js";
import { mountPlayground } from "./playground.js";
import { mountWidget } from "./widgets.js";

const params = new URLSearchParams(location.search);
const lessonId = params.get("id");
const $ = (s) => document.querySelector(s);

function showTab(name) {
  document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== name));
}

function goToAnchor(anchor) {
  showTab("lesson");
  const el = document.getElementById(anchor);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  const target = /^H[23]$/.test(el.tagName) ? el : el.closest("p") || el;
  target.classList.add("flash");
  setTimeout(() => target.classList.remove("flash"), 1600);
}

function conceptChip(c, byLesson, here) {
  const href = conceptLink(c);
  const L = c.lessonKey ? byLesson[c.lessonKey] : null;
  const where = !c.lessonKey ? "kiến thức nền · chưa có bài" : c.lessonKey === here ? "trong bài này" : `${L?.code || ""}${L && L.course !== here.split("/")[0] ? ` · ${L.courseTitle}` : ""}`;
  const inner = `<b>${escapeHtml(c.name)}</b><small>${where}</small>`;
  const tip = escapeHtml(c.summary || "");
  if (!href) return `<span class="cchip foundation" title="${tip}">${inner}</span>`;
  if (c.lessonKey === here) return `<a class="cchip" href="#${c.anchor}" data-goto="${c.anchor}" title="${tip}">${inner}</a>`;
  return `<a class="cchip other" href="${href}" title="${tip}">${inner}</a>`;
}

async function main() {
  await authReady;  // đã đăng nhập thì tiến độ lấy theo tài khoản
  const courseId = await currentCourseId();
  const C = await loadCourse(courseId);
  const pkey = progressKey(courseId, lessonId);
  const L = C.byLesson[lessonId];
  if (!L) { $("main").innerHTML = `<p class="error">Không tìm thấy bài <code>${escapeHtml(lessonId || "")}</code>. <a href="course.html?c=${encodeURIComponent(courseId)}">Về trang khoá</a></p>`; return; }
  document.title = `${L.code} — ${L.title}`;
  $("#crumb").innerHTML = `<a href="index.html">Trang chủ</a> › <a href="course.html?c=${encodeURIComponent(courseId)}">${escapeHtml(C.meta.title)}</a> › ${escapeHtml(L.module.title)} › ${L.code}`;
  $("#title").textContent = L.title;
  $("#subtitle").textContent = L.subtitle || "";
  $("#sources").innerHTML = (L.sources || []).map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  const res = (L.resources || []).filter((r) => r.url);
  const ICON = { summary: "📄", slide: "🖥️", reading: "📘", video: "🎬", code: "💻" };
  if (res.length) {
    $("#resources").hidden = false;
    $("#resources").innerHTML = `<b>Tài liệu của bài:</b> ` + res.map((r) =>
      `<a class="res" href="${escapeHtml(r.url)}" target="_blank" rel="noopener">${ICON[r.type] || "🔗"} ${escapeHtml(r.label)}</a>`).join("");
  }

  const [lessonMd, quiz, projectMd] = await Promise.all([
    loadText(`${L.path}/lesson.md`),
    loadJSON(`${L.path}/quiz.json`).catch(() => null),
    loadText(`${L.path}/project/README.md`).catch(() => null),
  ]);

  // --- Bài học
  const body = $("#lesson-body");
  md(body, lessonMd);
  // ảnh trong lesson.md ghi đường dẫn tương đối tính từ thư mục bài
  body.querySelectorAll("img[src]").forEach((img) => {
    const src = img.getAttribute("src");
    if (!/^(https?:|data:|\/|\.\.\/)/.test(src)) img.src = `../content/${L.path}/${src}`;
  });
  setupLightbox(body);
  body.querySelectorAll(".playground").forEach(mountPlayground);
  body.querySelectorAll(".widget").forEach(mountWidget);
  // <a id="x"></a> đứng riêng trước tiêu đề → chuyển id sang tiêu đề
  body.querySelectorAll("p > a[id]:only-child").forEach((a) => {
    const p = a.parentElement, next = p.nextElementSibling;
    if (p.textContent.trim() === "" && next && /^H[23]$/.test(next.tagName)) { next.id = a.id; p.remove(); }
  });
  const toc = [...body.querySelectorAll("h2, h3")].map((h, i) => {
    if (!h.id) h.id = `muc-${i}`;
    return `<li class="${h.tagName.toLowerCase()}"><a href="#${h.id}" data-goto="${h.id}">${h.textContent}</a></li>`;
  });
  $("#toc").innerHTML = toc.join("");

  // --- Quiz
  const updateBadge = () => {
    const done = getProgress()[pkey]?.quiz || {};
    const ok = quiz ? quiz.questions.filter((q) => done[q.id]?.correct).length : 0;
    $("#quiz-badge").textContent = quiz ? `${ok}/${quiz.questions.length}` : "—";
  };
  if (quiz) mountQuiz($("#quiz"), quiz, { lessonId: pkey, concepts: C.concepts, onProgress: updateBadge });
  else $("#quiz").innerHTML = "<p>Bài này chưa có quiz.</p>";
  updateBadge();

  // --- Project
  if (projectMd) {
    const base = `../content/${L.path}/project/`;
    md($("#project"), projectMd);
    // File cho tải về: khai báo "downloads" trong course.json; không có thì lấy file của trình chạy code.
    const files = L.downloads || (L.codelab ? [L.codelab.edit, ...(L.codelab.support || [])] : []);
    $("#project").insertAdjacentHTML("afterbegin", `
      <div class="callout">${files.length ? `<b>Tải file:</b>
        ${files.map((f) => `<a href="${base}${escapeHtml(f)}" download>${escapeHtml(f)}</a>`).join(" · ")}<br>` : ""}
        <small>Hoặc làm trực tiếp trong repo: <code>content/${L.path}/project/</code></small></div>`);
    if (L.codelab) {
      const box = document.createElement("div");
      $("#project .callout").after(box);
      mountCodeLab(box, { base, config: L.codelab, storageKey: `${state.user?.id || "khach"}:${pkey}` });
    }
  } else $("#project").innerHTML = "<p>Bài này chưa có project.</p>";

  // --- Liên kết kiến thức (semantic): dùng dữ liệu của mọi khoá, mọi bài
  const All = await loadAll();
  const key = `${courseId}/${lessonId}`;
  const rel = lessonLinks(key, All);
  const quizByConcept = {};
  quiz?.questions.forEach((q, i) => (quizByConcept[q.concept] ??= []).push(i + 1));
  const chip = (c) => conceptChip(c, All.byLesson, key);
  const lessonCard = ({ lesson: X, concepts: cs }, dir) => `
    <a class="lcard" href="${lessonUrl(X.course, X.id)}"><span class="code">${escapeHtml(X.code)}</span>
      <b>${escapeHtml(X.title)}</b><small>${escapeHtml(X.courseTitle)}</small>
      <span class="small muted">${dir}: ${cs.map((c) => escapeHtml(c.name)).join(", ")}</span></a>`;
  $("#links").innerHTML = `
    <section><h3>Bài này nằm ở đâu trong toàn bộ chương trình</h3>
      <p class="muted">Tính trên <b>${All.lessons.length} bài</b> của <b>${All.catalog.courses.length} khoá</b> đang có trên web. Thêm bài mới và khai báo <code>requires</code> trong <code>concepts.json</code> thì các liên kết dưới đây tự cập nhật.</p>
      <div class="flow">
        <div><h4>⬅️ Học trước</h4>${rel.before.map((x) => lessonCard(x, "cần")).join("") || ""}
          ${rel.foundation.length ? `<div class="chips">${rel.foundation.map(chip).join("")}</div><p class="small muted">Kiến thức nền chưa có bài riêng trên web.</p>` : ""}
          ${!rel.before.length && !rel.foundation.length ? "<i>Không có</i>" : ""}</div>
        <div class="here"><h4>📍 Bài này</h4><div class="lcard cur"><span class="code">${escapeHtml(L.code)}</span><b>${escapeHtml(L.title)}</b><small>${rel.own.length} khái niệm</small></div></div>
        <div><h4>Học sau ➡️</h4>${rel.after.map((x) => lessonCard(x, "dùng")).join("") || "<i>Chưa có bài nào khác trên web dùng kiến thức của bài này.</i>"}</div>
      </div></section>
    <section><h3>Khái niệm trong bài</h3>
      <table class="ctable"><thead><tr><th>Khái niệm</th><th>Dựa trên</th><th>Câu quiz</th></tr></thead><tbody>
      ${rel.own.map((c) => `<tr><td>${chip(c)}<div class="muted small">${escapeHtml(c.summary)}</div></td>
        <td>${c.requires.map((r) => escapeHtml(All.concepts[r]?.name || r)).join(", ") || "—"}</td>
        <td>${(quizByConcept[c.localId] || []).map((n) => `<a href="#" data-quizq="${n}">Câu ${n}</a>`).join(", ") || "—"}</td></tr>`).join("")}
      </tbody></table></section>
    <p><a class="btn" href="graph.html?view=lessons&focus=${encodeURIComponent(key)}">Bản đồ tất cả bài học →</a>
       <a class="btn soft" href="graph.html?c=${encodeURIComponent(courseId)}&view=concepts&focus=${encodeURIComponent(key)}">Bản đồ khái niệm của khoá</a></p>`;

  // --- Điều hướng
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-goto],[data-quizq]");
    if (!t) return;
    if (t.dataset.tab) { showTab(t.dataset.tab); trackLesson(courseId, lessonId, t.dataset.tab).catch(() => {}); history.replaceState(null, "", lessonUrl(courseId, lessonId, `&tab=${t.dataset.tab}`)); }
    if (t.dataset.goto) { e.preventDefault(); goToAnchor(t.dataset.goto); }
    if (t.dataset.quizq) {
      e.preventDefault(); showTab("quiz");
      document.querySelectorAll("#quiz .q")[+t.dataset.quizq - 1]?.scrollIntoView({ behavior: "smooth" });
    }
  });
  showTab(params.get("tab") || "lesson");
  trackLesson(courseId, lessonId, params.get("tab") || "lesson").catch(() => {});
  if (location.hash) setTimeout(() => goToAnchor(location.hash.slice(1)), 50);
}

// Bấm vào ảnh để xem lớn; Esc hoặc bấm ra ngoài để đóng.
function setupLightbox(root) {
  const box = document.createElement("div");
  box.className = "lightbox"; box.hidden = true;
  box.innerHTML = `<figure><img alt=""><figcaption></figcaption></figure><button type="button" aria-label="Đóng">✕</button>`;
  document.body.append(box);
  const close = () => (box.hidden = true);
  box.addEventListener("click", (e) => { if (e.target === box || e.target.tagName === "BUTTON") close(); });
  document.addEventListener("keydown", (e) => e.key === "Escape" && close());
  root.addEventListener("click", (e) => {
    const img = e.target.closest(".fig img");
    if (!img) return;
    box.querySelector("img").src = img.src;
    box.querySelector("img").alt = img.alt;
    box.querySelector("figcaption").innerHTML = img.closest("figure").querySelector("figcaption")?.innerHTML || "";
    box.hidden = false;
  });
}

main().catch((err) => {
  $("main").innerHTML = `<div class="error"><b>Lỗi:</b> ${escapeHtml(err.message)}<br>
    Hãy mở web qua máy chủ cục bộ (xem README): <code>python3 -m http.server 8000</code> rồi vào <code>http://localhost:8000/site/</code></div>`;
});
