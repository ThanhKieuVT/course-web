import { loadCourse, currentCourseId, lessonUrl, loadJSON, loadText, md, escapeHtml, lessonRelations, conceptLink, getProgress, progressKey } from "./common.js";
import { mountQuiz } from "./quiz.js";
import { mountPlayground } from "./playground.js";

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
  const where = !c.lesson ? "kiến thức nền · chưa có bài" : c.lesson === here ? "trong bài này" : byLesson[c.lesson]?.code;
  const inner = `<b>${escapeHtml(c.name)}</b><small>${where}</small>`;
  const tip = escapeHtml(c.summary || "");
  if (!href) return `<span class="cchip foundation" title="${tip}">${inner}</span>`;
  if (c.lesson === here) return `<a class="cchip" href="#${c.anchor}" data-goto="${c.anchor}" title="${tip}">${inner}</a>`;
  return `<a class="cchip other" href="${href}" title="${tip}">${inner}</a>`;
}

async function main() {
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

  const [lessonMd, quiz, projectMd] = await Promise.all([
    loadText(`${L.path}/lesson.md`),
    loadJSON(`${L.path}/quiz.json`).catch(() => null),
    loadText(`${L.path}/project/README.md`).catch(() => null),
  ]);

  // --- Bài học
  const body = $("#lesson-body");
  md(body, lessonMd);
  body.querySelectorAll(".playground").forEach(mountPlayground);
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
    $("#project").insertAdjacentHTML("afterbegin", `
      <div class="callout"><b>Tải file:</b>
        <a href="${base}starter/optimizers.py" download>starter/optimizers.py</a> ·
        <a href="${base}tests/test_optimizers.py" download>tests/test_optimizers.py</a> ·
        <a href="${base}experiments.py" download>experiments.py</a>
        <br><small>Hoặc làm trực tiếp trong repo: <code>content/${L.path}/project/</code></small></div>`);
  } else $("#project").innerHTML = "<p>Bài này chưa có project.</p>";

  // --- Liên kết kiến thức (semantic)
  const rel = lessonRelations(lessonId, C);
  const quizByConcept = {};
  quiz?.questions.forEach((q, i) => (quizByConcept[q.concept] ??= []).push(i + 1));
  $("#links").innerHTML = `
    <section><h3>Cần biết trước</h3><p class="muted">Khái niệm mà bài này dựa vào nhưng không dạy trong bài.</p>
      <div class="chips">${rel.prereq.map((c) => conceptChip(c, C.byLesson, lessonId)).join("") || "<i>Không có</i>"}</div></section>
    <section><h3>Khái niệm trong bài</h3>
      <table class="ctable"><thead><tr><th>Khái niệm</th><th>Dựa trên</th><th>Câu quiz</th></tr></thead><tbody>
      ${rel.own.map((c) => `<tr><td>${conceptChip(c, C.byLesson, lessonId)}<div class="muted small">${escapeHtml(c.summary)}</div></td>
        <td>${c.requires.map((r) => escapeHtml(C.concepts[r]?.name || r)).join(", ") || "—"}</td>
        <td>${(quizByConcept[c.id] || []).map((n) => `<a href="#" data-quizq="${n}">Câu ${n}</a>`).join(", ") || "—"}</td></tr>`).join("")}
      </tbody></table></section>
    <section><h3>Bài sau dùng kiến thức này</h3>
      <div class="chips">${rel.usedBy.map((c) => conceptChip(c, C.byLesson, lessonId)).join("") || "<i>Chưa có bài nào khác trên web dùng tới. Khi thêm bài mới và khai báo <code>requires</code> trong <code>concepts.json</code> của khoá, liên kết sẽ tự hiện ở đây.</i>"}</div></section>
    <p><a class="btn" href="graph.html?c=${encodeURIComponent(courseId)}&focus=${encodeURIComponent(lessonId)}">Xem bản đồ kiến thức toàn khoá →</a></p>`;

  // --- Điều hướng
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab],[data-goto],[data-quizq]");
    if (!t) return;
    if (t.dataset.tab) { showTab(t.dataset.tab); history.replaceState(null, "", lessonUrl(courseId, lessonId, `&tab=${t.dataset.tab}`)); }
    if (t.dataset.goto) { e.preventDefault(); goToAnchor(t.dataset.goto); }
    if (t.dataset.quizq) {
      e.preventDefault(); showTab("quiz");
      document.querySelectorAll("#quiz .q")[+t.dataset.quizq - 1]?.scrollIntoView({ behavior: "smooth" });
    }
  });
  showTab(params.get("tab") || "lesson");
  if (location.hash) setTimeout(() => goToAnchor(location.hash.slice(1)), 50);
}

main().catch((err) => {
  $("main").innerHTML = `<div class="error"><b>Lỗi:</b> ${escapeHtml(err.message)}<br>
    Hãy mở web qua máy chủ cục bộ (xem README): <code>python3 -m http.server 8000</code> rồi vào <code>http://localhost:8000/site/</code></div>`;
});
