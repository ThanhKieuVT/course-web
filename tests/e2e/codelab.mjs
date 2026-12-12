// Kiểm thử trình chạy Python trên web (tab Project). CẦN MẠNG: Pyodide tải từ CDN jsDelivr.
//   node tests/e2e/codelab.mjs
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const PORT = 8767;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SOLUTION = readFileSync(path.join(ROOT, "content/courses/ai/lessons/m06w02-optimizers/project/solution/optimizers.py"), "utf8");
const ATC = (lesson, file, course = "ai-thuc-chien") => readFileSync(path.join(ROOT, `content/courses/${course}/lessons/${lesson}/project/solution/${file}`), "utf8");
let failed = 0;
const ok = (c, n) => { console.log(`${c ? "  ok" : "  FAIL"}: ${n}`); if (!c) failed++; };

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("dialog", (d) => d.accept());
const text = (s) => page.$eval(s, (e) => e.textContent).catch(() => "");
const setEditor = (sel, v) => page.$eval(sel, (el, v) => { el.value = v; el.dispatchEvent(new Event("input")); }, v);
const waitDone = (t = 240000) => page.waitForFunction(() => {
  const s = document.querySelector(".cl-status");
  return s && !s.textContent.startsWith("⏳") && !document.querySelector("[data-act=test]").disabled;
}, { timeout: t });

try {
  await page.goto(`http://127.0.0.1:${PORT}/site/lesson.html?c=ai&id=m06w02-optimizers&tab=project`, { waitUntil: "networkidle0" });
  await page.waitForSelector("[data-act=open]");
  await page.$eval("[data-act=open]", (b) => b.click());
  await page.waitForFunction(() => document.querySelector(".cl-editor")?.value.includes("class GD"));
  ok(true, "mở trình chạy code, nạp file starter");

  const t0 = Date.now();
  await page.$eval("[data-act=test]", (b) => b.click());
  await waitDone();
  console.log(`     (lần đầu tải Python + chạy test: ${((Date.now() - t0) / 1000).toFixed(1)} giây)`);
  ok((await text(".cl-status")).includes("Chưa đạt hết"), `code khung (chưa làm TODO) chưa đạt: ${(await text(".cl-status")).trim()}`);

  await setEditor(".cl-editor", SOLUTION);
  await page.$eval("[data-act=test]", (b) => b.click());
  await waitDone();
  ok((await text(".cl-status")).includes("Đạt hết: 19/19"), `lời giải mẫu đạt 19/19 test: ${(await text(".cl-status")).trim()}`);
  ok((await page.$$(".cl-tests li.pass")).length === 19, "liệt kê đủ 19 test đạt");

  await page.reload({ waitUntil: "networkidle0" });
  await page.$eval("[data-act=open]", (b) => b.click());
  await page.waitForFunction(() => document.querySelector(".cl-editor")?.value.length > 0);
  ok((await page.$eval(".cl-editor", (e) => e.value)).includes("bias_correction") && (await text(".cl-saved")).includes("khôi phục"),
    "tải lại trang vẫn giữ code đang làm");

  await page.$eval(".cl-snippet", (d) => (d.open = true));
  await page.$eval("[data-act=run]", (b) => b.click());
  await waitDone();
  ok((await text("pre.cl-out")).includes("3.25"), `thử nhanh: in ra quỹ đạo GD (${(await text("pre.cl-out")).trim()})`);

  await setEditor(".small-ed", "while True:\n    pass\n");
  const t1 = Date.now();
  await page.$eval("[data-act=run]", (b) => b.click());
  await waitDone();
  ok((await text(".cl-status")).includes("Đã dừng") && Date.now() - t1 < 40000, "vòng lặp vô hạn bị dừng sau 30 giây");

  await setEditor(".small-ed", "print(1/0)\n");
  await page.$eval("[data-act=run]", (b) => b.click());
  await waitDone();
  ok((await text(".cl-status")).includes("lỗi") && (await text("pre.cl-out")).includes("ZeroDivisionError"), "lỗi Python hiện traceback dễ đọc");

  await setEditor(".small-ed", "import js\nprint(hasattr(js, 'localStorage'))\n");
  await page.$eval("[data-act=run]", (b) => b.click());
  await waitDone();
  ok((await text("pre.cl-out")).trim() === "False", "code Python không chạm được localStorage (nơi giữ phiên đăng nhập)");

  // Khoá AI Thực Chiến: mỗi project chạy code khung (chưa đạt) rồi lời giải mẫu (đạt hết)
  const ATC_LABS = [
    ["C1", "c1-ml-metrics", "metrics.py", "def confusion_counts", 26],
    ["B1", "b1-python", "handcode.py", "def top_k_words", 23],
    ["B2", "b2-data", "data.py", "def clean_orders", 14], // cần pandas + sqlite3 trong Pyodide
    ["C3", "c3-rag-agent", "retrieval.py", "def chunk_words", 17],
    ["C0", "c0-classic-ml", "classic.py", "def entropy", 22],
    ["C1b", "c1b-deep-learning", "dlcalc.py", "def conv_output_size", 16],
    ["M06W02-SSL", "m06w02-unsupervised", "unsup.py", "def rotation_batch", 19, "ai"],
  ];
  for (const [code, lesson, file, marker, n, course = "ai-thuc-chien"] of ATC_LABS) {
    await page.goto(`http://127.0.0.1:${PORT}/site/lesson.html?c=${course}&id=${lesson}&tab=project`, { waitUntil: "networkidle0" });
    await page.waitForSelector("[data-act=open]");
    await page.$eval("[data-act=open]", (b) => b.click());
    await page.waitForFunction((m) => document.querySelector(".cl-editor")?.value.includes(m), {}, marker);
    await page.$eval("[data-act=test]", (b) => b.click());
    await waitDone();
    ok((await text(".cl-status")).includes("Chưa đạt hết"), `${code}: code khung chưa đạt: ${(await text(".cl-status")).trim()}`);
    await setEditor(".cl-editor", ATC(lesson, file, course));
    await page.$eval("[data-act=test]", (b) => b.click());
    await waitDone();
    ok((await text(".cl-status")).includes(`Đạt hết: ${n}/${n}`), `${code}: lời giải mẫu đạt ${n}/${n} test: ${(await text(".cl-status")).trim()}`);
  }

  ok(errors.length === 0, `không có lỗi JavaScript${errors.length ? ": " + errors.join(" | ") : ""}`);
} catch (e) {
  failed++;
  console.log("  FAIL:", e.message);
  await page.screenshot({ path: path.join(HERE, "fail-codelab.png") }).catch(() => {});
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `\n${failed} kiểm tra KHÔNG đạt` : "\nTẤT CẢ KIỂM TRA CHẠY CODE ĐỀU ĐẠT");
process.exit(failed ? 1 : 0);
