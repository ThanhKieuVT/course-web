// Trình chạy code ngay trên web cho tab Project: sửa file, chạy bộ test tự chấm, thử nhanh một đoạn code.
// Python chạy trong Web Worker (pyworker.js). Code lưu trong trình duyệt (localStorage) của chính người học.
import { escapeHtml } from "./common.js";

const BOOT_TIMEOUT = 180_000;   // tải Python lần đầu
const RUN_TIMEOUT = 30_000;     // một lần chạy; quá thì dừng (thường là vòng lặp vô hạn)

export function mountCodeLab(host, { base, config, storageKey }) {
  const KEY = `codelab:${storageKey}:${config.edit}`;
  host.innerHTML = `
    <section class="codelab">
      <div class="cl-head"><strong>🐍 Làm project ngay trên web</strong>
        <span class="muted small">Python ${"3.14"} chạy trong trình duyệt của bạn (Pyodide), không cần cài gì. Code được tự lưu trên máy này.</span></div>
      <div class="cl-start"><button type="button" data-act="open">Mở trình chạy code</button>
        <span class="muted small">Lần đầu cần tải khoảng 10–15 MB.</span></div>
      <div class="cl-body" hidden>
        <div class="cl-bar"><code>${escapeHtml(config.edit)}</code>
          <span class="cl-saved muted small"></span>
          <span class="cl-actions">
            <button type="button" data-act="test">▶ Chạy test</button>
            <button type="button" class="ghost" data-act="download">⬇️ Tải file</button>
            <button type="button" class="ghost" data-act="reset">↺ Về code gốc</button>
          </span></div>
        <textarea class="cl-editor" spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" aria-label="Code ${escapeHtml(config.edit)}"></textarea>
        <p class="muted small">Mẹo: <kbd>Tab</kbd> thụt 4 dấu cách · <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>Enter</kbd> để chạy test.</p>
        <div class="cl-result" aria-live="polite"></div>
        <details class="cl-snippet"><summary>🧪 Thử nhanh một đoạn code (dùng file của bạn qua <code>load_student()</code>)</summary>
          <textarea class="cl-editor small-ed" spellcheck="false" wrap="off" aria-label="Đoạn code thử nhanh"></textarea>
          <p><button type="button" class="ghost" data-act="run">▶ Chạy đoạn code</button></p>
        </details>
        <pre class="cl-out" hidden></pre>
      </div>
    </section>`;

  const $ = (s) => host.querySelector(s);
  const editor = $(".cl-editor"), snippet = $(".small-ed"), out = $(".cl-out"), result = $(".cl-result"), saved = $(".cl-saved");
  let original = "", support = {}, worker = null, busy = false, timer = null;

  const status = (html, kind = "") => (result.innerHTML = `<div class="cl-status ${kind}">${html}</div>`);
  const append = (text, err = false) => {
    out.hidden = false;
    const span = document.createElement("span");
    if (err) span.className = "err";
    span.textContent = text;
    out.append(span);
    out.scrollTop = out.scrollHeight;
  };

  async function open() {
    $(".cl-start").innerHTML = `<span class="muted small">Đang tải code…</span>`;
    const fetchText = (p) => fetch(base + p).then((r) => { if (!r.ok) throw new Error(`Không tải được ${p}`); return r.text(); });
    original = await fetchText(config.edit);
    support = Object.fromEntries(await Promise.all((config.support || []).map(async (p) => [p, await fetchText(p)])));
    editor.value = localStorage.getItem(KEY) ?? original;
    snippet.value = config.snippet || "print('xin chào')\n";
    saved.textContent = localStorage.getItem(KEY) != null ? "đã khôi phục bản bạn đang làm" : "";
    $(".cl-start").remove();
    $(".cl-body").hidden = false;
  }

  function newWorker() {
    worker?.terminate();
    worker = new Worker(new URL("./pyworker.js", import.meta.url), { type: "module" });
    worker.booted = false;
  }

  function run(cmd) {
    if (busy) return;
    flushSave();
    busy = true;
    host.querySelectorAll("[data-act=test],[data-act=run]").forEach((b) => (b.disabled = true));
    out.textContent = ""; out.hidden = true;
    if (!worker) newWorker();
    const files = { ...support, [config.edit]: editor.value };
    const limit = worker.booted ? RUN_TIMEOUT : BOOT_TIMEOUT + RUN_TIMEOUT;
    const t0 = performance.now();
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer); busy = false;
        host.querySelectorAll("[data-act=test],[data-act=run]").forEach((b) => (b.disabled = false));
        resolve();
      };
      timer = setTimeout(() => {
        newWorker();   // dừng hẳn code đang chạy
        status(`⏹️ Đã dừng: code chạy quá ${limit / 1000} giây (có thể bị vòng lặp vô hạn). Sửa code rồi chạy lại.`, "bad");
        finish();
      }, limit);
      worker.onmessage = ({ data }) => {
        if (data.type === "status") status(`⏳ ${escapeHtml(data.text)}`);
        if (data.type === "out") append(data.text, data.err);
        if (data.type === "error") { worker.booted = true; status("❌ Code bị lỗi khi chạy:", "bad"); append(data.text, true); finish(); }
        if (data.type === "done") {
          worker.booted = true;
          const secs = ((performance.now() - t0) / 1000).toFixed(1);
          if (cmd === "test") showTests(data.result, secs); else status(`✅ Chạy xong (${secs} giây).`, "ok");
          finish();
        }
      };
      worker.onerror = (e) => { status(`❌ Không chạy được Python: ${escapeHtml(e.message || "lỗi không rõ")}`, "bad"); newWorker(); finish(); };
      worker.postMessage({ cmd, files, edit: config.edit, module: config.module || "solution", tests: config.tests || "tests",
                           packages: config.packages || [], code: cmd === "run" ? snippet.value : "" });
    });
  }

  function showTests(r, secs) {
    const passed = r.run - r.failures - r.errors - r.skipped;
    // "test_x (test_mod.TestCls.test_x) ... ok"; nếu test có docstring thì dòng mô tả nằm giữa
    const lines = [...r.output.matchAll(/^(test\w*) \(([\w.]+)\)(?:\n[^\n]*?)? \.\.\. (ok|FAIL|ERROR|skipped[^\n]*)$/gm)]
      .map(([all, name, dotted, st]) => [all, name, dotted.split(".").slice(-2, -1)[0] || dotted, st]);
    const icon = { ok: "✅", FAIL: "❌", ERROR: "💥" };
    const details = r.output.split(/^={50,}$/m).slice(1).join("\n" + "=".repeat(70));
    result.innerHTML = `
      <div class="cl-status ${r.ok ? "ok" : "bad"}"><b>${r.ok ? "🎉 Đạt hết" : "Chưa đạt hết"}: ${passed}/${r.run} test</b>
        <span class="muted small">(${secs} giây)</span></div>
      <ul class="cl-tests">${lines.map(([, name, cls, st]) => `<li class="${st === "ok" ? "pass" : "fail"}">${icon[st] || "⏭️"} <code>${escapeHtml(cls)}.${escapeHtml(name)}</code></li>`).join("")}</ul>
      ${details ? `<details ${r.ok ? "" : "open"}><summary>Chi tiết lỗi</summary><pre class="cl-out">${escapeHtml(details.trim())}</pre></details>` : ""}`;
  }

  let saveT, dirty = false;
  const flushSave = () => {
    clearTimeout(saveT);
    if (!dirty) return;
    dirty = false;
    localStorage.setItem(KEY, editor.value);
    saved.textContent = "✓ đã lưu trên máy này";
  };
  editor.addEventListener("input", () => { dirty = true; clearTimeout(saveT); saveT = setTimeout(flushSave, 400); });
  window.addEventListener("pagehide", flushSave);   // đóng / tải lại trang ngay sau khi gõ vẫn không mất
  host.querySelectorAll(".cl-editor").forEach((ed) => ed.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      ed.setRangeText("    ", ed.selectionStart, ed.selectionEnd, "end");
      ed.dispatchEvent(new Event("input"));
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(ed === editor ? "test" : "run"); }
  }));
  host.addEventListener("click", async (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "open") open().catch((err) => ($(".cl-start").innerHTML = `<p class="error">${escapeHtml(err.message)}</p>`));
    if (act === "test" || act === "run") run(act);
    if (act === "reset" && confirm("Bỏ code bạn đang làm và quay về file gốc?")) {
      editor.value = original; localStorage.removeItem(KEY); saved.textContent = "đã quay về file gốc";
    }
    if (act === "download") {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([editor.value], { type: "text/x-python" }));
      a.download = config.edit.split("/").pop();
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
  });
}
