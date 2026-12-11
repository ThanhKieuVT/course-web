// Phần giao diện dùng chung cho bài kiểm tra: hiển thị câu hỏi, đồng hồ, định dạng thời gian.
import { renderMarkdown, typeset, escapeHtml } from "./common.js";
const SAFE = { safe: true };   // nội dung đề do giáo viên nhập: không cho HTML thô

export const TYPE_LABEL = { single: "Chọn 1 đáp án", multi: "Chọn nhiều đáp án", numeric: "Nhập số" };
export const REVIEW_LABEL = {
  after_submit: "Xem đáp án ngay sau khi nộp",
  after_close: "Xem đáp án sau khi bài kiểm tra đóng",
  never: "Không cho xem đáp án",
};
export const STATUS_LABEL = { draft: "Bản nháp", upcoming: "Sắp mở", open: "Đang mở", closed: "Đã đóng" };

export const fmtTime = (t) => (t ? new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" }) : "—");
export const fmtScore = (s, m) => (s == null ? "—" : `${+(+s).toFixed(2)}/${+(+m).toFixed(2)}`);

// ISO ↔ giá trị của <input type="datetime-local"> (giờ địa phương)
export function toLocalInput(iso) {
  if (!iso) return "";
  const d = new Date(iso), p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
export const fromLocalInput = (v) => (v ? new Date(v).toISOString() : "");

// Xáo thứ tự phương án theo từng lượt làm (ổn định khi tải lại). Giá trị gửi đi vẫn là chỉ số gốc.
function seeded(str) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0) / 2 ** 32;
}
export function shuffledIndexes(n, seed) {
  const rnd = seeded(seed), idx = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx;
}

// Một câu hỏi. mode: "take" (đang làm) hoặc "review" (đã nộp).
export function questionHtml(q, i, { mode, seed, review }) {
  const order = q.type === "numeric" ? [] : shuffledIndexes(q.options.length, `${seed}:${q.qid}`);
  const chosen = new Set(q.choice || []);
  const keys = new Set(q.key_choices || []);
  const disabled = mode === "take" ? "" : "disabled";
  let body;
  if (q.type === "numeric") {
    body = `<div class="num"><input type="text" inputmode="decimal" data-qid="${escapeHtml(q.qid)}" ${disabled}
      value="${q.value ?? ""}" placeholder="Nhập số (dấu chấm hoặc phẩy thập phân)"></div>`;
    if (review) body += `<p class="key">Đáp án: <b>${q.key_value}</b>${q.key_tolerance ? ` (sai số cho phép ±${q.key_tolerance})` : ""}</p>`;
  } else {
    const inputType = q.type === "multi" ? "checkbox" : "radio";
    body = `<ul class="opts">${order.map((k) => {
      const cls = review ? [keys.has(k) ? "is-correct" : "", chosen.has(k) && !keys.has(k) ? "is-wrong" : ""].join(" ") : "";
      const why = review && q.option_whys?.[k] ? `<div class="why">${renderMarkdown(q.option_whys[k], SAFE)}</div>` : "";
      return `<li class="${cls}"><label><input type="${inputType}" name="q-${escapeHtml(q.qid)}" data-qid="${escapeHtml(q.qid)}" value="${k}"
        ${chosen.has(k) ? "checked" : ""} ${disabled}><span class="opt-text">${renderMarkdown(q.options[k].text, SAFE)}</span></label>${why}</li>`;
    }).join("")}</ul>`;
  }
  const verdict = review ? `<span class="verdict ${q.correct ? "ok" : "bad"}">${q.correct ? "✓ Đúng" : "✗ Sai"}</span>` : "";
  const answered = q.type === "numeric" ? q.value != null : (q.choice || []).length > 0;
  return `<li class="q ${review ? (q.correct ? "done-ok" : "done-bad") : ""}" data-qid="${escapeHtml(q.qid)}">
    <div class="q-meta"><span class="chip">${TYPE_LABEL[q.type]}</span>
      <span class="chip">${+q.points} điểm</span>${verdict}
      ${mode === "take" ? `<span class="saved muted small" data-saved="${escapeHtml(q.qid)}">${answered ? "✓ đã lưu" : ""}</span>` : ""}</div>
    <div class="q-prompt">${renderMarkdown(q.prompt, SAFE)}</div>
    ${body}
    ${review && q.explanation ? `<div class="explain">${renderMarkdown(`**Lời giải.** ${q.explanation}`, SAFE)}</div>` : ""}
  </li>`;
}

export function mountQuestions(host, questions, opts) {
  host.innerHTML = `<ol class="quiz-list exam-list">${questions.map((q, i) => questionHtml(q, i, opts)).join("")}</ol>`;
  typeset(host);
}

// Đồng hồ đếm ngược. offset = giờ máy chủ - giờ máy học viên.
export function countdown(el, deadlineIso, offsetMs, onEnd) {
  if (!deadlineIso) { el.textContent = "Không giới hạn thời gian"; return () => {}; }
  const end = new Date(deadlineIso).getTime();
  let fired = false;
  const tick = () => {
    const left = end - (Date.now() + offsetMs);
    if (left <= 0) {
      el.textContent = "⏰ Hết giờ";
      el.classList.add("late");
      if (!fired) { fired = true; onEnd?.(); }
      return;
    }
    const s = Math.floor(left / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
    el.textContent = `⏳ Còn ${h ? `${h} giờ ` : ""}${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
    el.classList.toggle("late", left < 60000);
  };
  tick();
  const id = setInterval(tick, 1000);
  return () => clearInterval(id);
}

// Ô trong CSV: thêm ' trước ô bắt đầu bằng = + - @ để Excel không chạy như công thức.
export const csvCell = (s) => `"${String(s ?? "").replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
export function downloadText(name, text, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
