import { md, renderMarkdown, typeset, escapeHtml, getProgress, saveQuizResult, resetLessonProgress } from "./common.js";

const TYPE_LABEL = { single: "Chọn 1 đáp án", multi: "Chọn nhiều đáp án", numeric: "Nhập số" };

function shuffle(a, seed) {
  // xáo trộn ổn định theo seed để lần tải lại vẫn cùng thứ tự
  let s = seed;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const b = a.map((x, i) => [x, i]);
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}

export function mountQuiz(host, quiz, ctx) {
  const { lessonId, concepts, onProgress } = ctx;
  const levels = [...new Set(quiz.questions.map((q) => q.level))];
  host.innerHTML = `
    <div class="quiz-bar">
      <div><strong>${quiz.questions.length} câu</strong> · có giải thích cho từng phương án · bấm "Ôn lại" để quay về đúng mục trong bài</div>
      <div class="quiz-filter">Lọc:
        <select data-f="level"><option value="">mọi mức độ</option>${levels.map((l) => `<option>${l}</option>`).join("")}</select>
        <select data-f="status"><option value="">tất cả</option><option value="wrong">câu đã làm sai</option><option value="todo">câu chưa làm</option></select>
        <button type="button" data-act="reset" class="ghost">Làm lại từ đầu</button>
      </div>
    </div>
    <div class="quiz-score"></div>
    <ol class="quiz-list"></ol>`;
  const list = host.querySelector(".quiz-list");

  const renderScore = () => {
    const done = getProgress()[lessonId]?.quiz || {};
    const n = quiz.questions.length;
    const ok = quiz.questions.filter((q) => done[q.id]?.correct).length;
    const tried = quiz.questions.filter((q) => done[q.id]).length;
    host.querySelector(".quiz-score").innerHTML = `
      <div class="meter"><span style="width:${(100 * ok) / n}%"></span></div>
      <span>Đúng <b>${ok}/${n}</b> · đã làm ${tried}/${n}</span>`;
    onProgress?.();
  };

  quiz.questions.forEach((q, qi) => {
    const li = document.createElement("li");
    li.className = "q";
    li.dataset.level = q.level;
    li.dataset.id = q.id;
    const c = concepts[q.concept];
    const review = c?.anchor ? `<a class="review" href="#${c.anchor}" data-goto="${c.anchor}">📖 Ôn lại: ${escapeHtml(c.name)}</a>` : "";
    let body = "";
    if (q.type === "numeric") {
      body = `<div class="num"><input type="text" inputmode="decimal" placeholder="Nhập số (dấu chấm hoặc phẩy thập phân)"></div>`;
    } else {
      const inputType = q.type === "multi" ? "checkbox" : "radio";
      body = `<ul class="opts">${shuffle(q.options, qi + 7).map(([o, i]) => `
        <li><label><input type="${inputType}" name="${q.id}" value="${i}"><span class="opt-text">${renderMarkdown(o.text)}</span></label>
        <div class="why" hidden>${renderMarkdown(o.why)}</div></li>`).join("")}</ul>`;
    }
    li.innerHTML = `
      <div class="q-meta"><span class="chip lvl-${q.level.replace(/\s/g, "-")}">${q.level}</span><span class="chip">${TYPE_LABEL[q.type]}</span>${review}</div>
      <div class="q-prompt"></div>
      ${body}
      <div class="q-actions">
        <button type="button" data-act="check">Kiểm tra</button>
        ${q.hint ? `<button type="button" class="ghost" data-act="hint">Gợi ý</button>` : ""}
        <button type="button" class="ghost" data-act="show">Xem lời giải</button>
        <span class="verdict"></span>
      </div>
      ${q.hint ? `<div class="hint" hidden></div>` : ""}
      <div class="explain" hidden></div>`;
    md(li.querySelector(".q-prompt"), q.prompt);
    if (q.hint) md(li.querySelector(".hint"), `**Gợi ý:** ${q.hint}`);
    md(li.querySelector(".explain"), `**Lời giải.** ${q.explanation}`);
    typeset(li);
    list.appendChild(li);

    const verdict = li.querySelector(".verdict");
    // mode: "ok" (làm đúng), "bad" (làm sai: chỉ giải thích lựa chọn sai, chưa lộ đáp án), "all"
    const reveal = (mode) => {
      li.querySelectorAll(".opts li").forEach((row) => {
        const o = q.options[+row.querySelector("input").value];
        const picked = row.querySelector("input").checked;
        row.classList.toggle("is-wrong", picked && !o.correct);
        row.classList.toggle("is-correct", mode !== "bad" && o.correct);
        row.querySelector(".why").hidden = !(mode === "all" || (mode === "ok" && (picked || o.correct)) || (mode === "bad" && picked && !o.correct));
      });
      li.querySelector(".explain").hidden = mode === "bad";
      if (mode === "bad" && q.hint) li.querySelector(".hint").hidden = false;
    };

    li.addEventListener("click", (e) => {
      const act = e.target.dataset.act;
      if (act === "hint") li.querySelector(".hint").hidden = false;
      if (act === "show") { reveal("all"); verdict.textContent = ""; }
      if (act !== "check") return;
      let correct;
      if (q.type === "numeric") {
        const raw = li.querySelector(".num input").value.trim().replace(",", ".");
        const v = Number(raw);
        if (raw === "" || !Number.isFinite(v)) { verdict.textContent = "Hãy nhập một số."; verdict.className = "verdict"; return; }
        correct = Math.abs(v - q.answer) <= (q.tolerance ?? 0) + 1e-12;
        if (!correct) {
          const hintMsg = Math.abs(v - q.answer) <= Math.max(1e-9, Math.abs(q.answer) * 0.02) ? " (rất gần — kiểm tra lại cách làm tròn)" : "";
          verdict.dataset.extra = hintMsg;
        }
      } else {
        const picked = [...li.querySelectorAll("input:checked")].map((x) => +x.value);
        if (!picked.length) { verdict.textContent = "Hãy chọn đáp án."; verdict.className = "verdict"; return; }
        const want = q.options.map((o, i) => (o.correct ? i : -1)).filter((i) => i >= 0);
        correct = picked.length === want.length && picked.every((i) => want.includes(i));
      }
      saveQuizResult(lessonId, q.id, correct);
      li.classList.toggle("done-ok", correct);
      li.classList.toggle("done-bad", !correct);
      verdict.className = `verdict ${correct ? "ok" : "bad"}`;
      verdict.textContent = correct ? "✓ Chính xác!" : `✗ Chưa đúng${verdict.dataset.extra || ""}. Thử lại hoặc bấm “Xem lời giải”.`;
      delete verdict.dataset.extra;
      reveal(correct ? "ok" : "bad");
      renderScore();
    });
  });

  // khôi phục trạng thái đã làm
  const saved = getProgress()[lessonId]?.quiz || {};
  list.querySelectorAll(".q").forEach((li) => {
    const s = saved[li.dataset.id];
    if (s) li.classList.add(s.correct ? "done-ok" : "done-bad");
  });

  host.addEventListener("change", (e) => {
    if (!e.target.dataset.f) return;
    const level = host.querySelector('[data-f="level"]').value;
    const status = host.querySelector('[data-f="status"]').value;
    const done = getProgress()[lessonId]?.quiz || {};
    list.querySelectorAll(".q").forEach((li) => {
      const s = done[li.dataset.id];
      const okStatus = !status || (status === "wrong" && s && !s.correct) || (status === "todo" && !s);
      li.hidden = !((!level || li.dataset.level === level) && okStatus);
    });
  });
  host.querySelector('[data-act="reset"]').addEventListener("click", () => {
    if (!confirm("Xóa kết quả quiz của bài này trên trình duyệt?")) return;
    resetLessonProgress(lessonId);
    mountQuiz(host, quiz, ctx);
  });
  renderScore();
}
