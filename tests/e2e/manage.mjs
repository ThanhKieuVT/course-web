// Kiểm thử Trang quản trị (site/manage.html) với Supabase GIẢ. Cách chạy: xem tests/e2e/README.md.
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 8781, BASE = `http://127.0.0.1:${PORT}/site`;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let failed = 0;
const ok = (cond, name) => { console.log(`${cond ? "  ok" : "  FAIL"}: ${name}`); if (!cond) failed++; };

const server = spawn("python3", [path.join(HERE, "server.py"), String(PORT)], { stdio: "inherit" });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const errors = [];
let page;
async function go(url) {
  if (page) await page.close();
  page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
  await page.goto(`${BASE}/${url}`, { waitUntil: "networkidle0" });
  await page.waitForSelector(".topbar");
}
const text = (sel) => page.$eval(sel, (e) => e.innerText).catch(() => "");
const statNums = () => page.$$eval(".stat b", (bs) => bs.map((b) => b.textContent.trim()));

async function login(email) {
  await go("login.html");
  await page.waitForFunction(() => document.querySelector("#submit") && !document.querySelector("#auth-form[hidden]"));
  await new Promise((r) => setTimeout(r, 300));
  await page.type("[name=email]", email);
  await page.type("[name=password]", "matkhau123");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("#submit")]);
  await page.waitForSelector(".user-menu");
}
const iso = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString();

try {
  // Dữ liệu mẫu: 4 học viên. hv1 học hôm nay, "Lâu Rồi" học 10 ngày trước, "Chưa Học" đăng ký 5 ngày chưa học.
  await go("index.html");
  await page.evaluate(() => localStorage.clear());
  await go("index.html");
  await page.evaluate(async (d) => {
    await (await import("./js/auth.js")).authReady;
    if (!localStorage.getItem("mocksb-db")) await (await import("/tests/e2e/mock-supabase.js")).createClient().from("profiles").select("*");
    const db = JSON.parse(localStorage.getItem("mocksb-db"));
    const add = (email, name, created) => {
      const id = crypto.randomUUID();
      db.users.push({ id, email, password: "matkhau123" });
      db.profiles.push({ id, email, display_name: name, active_role: "student", created_at: created });
      db.user_roles.push({ user_id: id, role: "student", granted_at: created });
      return id;
    };
    const idle = add("lau@test.vn", "Lâu Rồi", d.ago20), never = add("chua@test.vn", "Chưa Học", d.ago5);
    add("gv@test.vn", "Cô Giáo", d.ago20);
    db.user_roles.push({ user_id: db.profiles.find((p) => p.email === "gv@test.vn").id, role: "teacher", granted_at: d.ago20 });
    const hv1 = db.profiles.find((p) => p.email === "hv1@test.vn").id;
    db.profiles.find((p) => p.email === "admin@test.vn").active_role = "admin";
    db.profiles.find((p) => p.email === "gv@test.vn").active_role = "teacher";
    const L = { course_id: "ai", lesson_id: "m06w02-optimizers" };
    const qr = (user_id, question_id, correct, at, attempts = 1) => db.quiz_results.push({ user_id, ...L, question_id, correct, attempts, first_correct_at: correct ? at : null, updated_at: at });
    qr(hv1, "q01", true, d.now); qr(hv1, "q02", false, d.now, 3);
    qr(idle, "q01", true, d.ago10); qr(idle, "q02", false, d.ago10);
    db.lesson_visits.push({ user_id: hv1, ...L, last_tab: "quiz", visits: 2, first_at: d.ago10, last_at: d.now });
    db.lesson_visits.push({ user_id: idle, ...L, last_tab: "lesson", visits: 1, first_at: d.ago10, last_at: d.ago10 });
    localStorage.setItem("mocksb-db", JSON.stringify(db));
    void never;
  }, { now: iso(0), ago5: iso(5), ago10: iso(10), ago20: iso(20) });

  // 1. Học viên bị chặn
  await login("hv1@test.vn");
  await go("manage.html");
  await page.waitForSelector(".error");
  ok((await text(".error")).includes("dành cho Giáo viên và Quản trị"), "học viên không vào được trang quản trị");
  ok(!(await page.$('a[href="manage.html"]')), "menu học viên không có Trang quản trị");
  await page.$eval("#logout", (b) => b.click());
  await page.waitForFunction(() => !localStorage.getItem("mocksb-session"));

  // 2. Quản trị: tạo một bài kiểm tra đang mở, chưa ai nộp
  await login("admin@test.vn");
  ok(!!(await page.$('a[href="manage.html"]')), "menu Quản trị có Trang quản trị");
  await page.evaluate(async () => {
    const m = await import("./js/auth.js");
    await m.examUpsert({ course_id: "ai", title: "KT thử", published: true, review_mode: "after_submit", max_attempts: 1,
      questions: [{ id: "c1", type: "single", prompt: "1+1?", options: [{ text: "2", correct: true }, { text: "3" }] }] });
  });
  await go("manage.html");
  await page.waitForSelector(".stat-grid");
  ok(JSON.stringify(await statNums()) === JSON.stringify(["5", "1", "50%", "1"]),
    `4 ô số (7 ngày): 5 học viên, 1 đang học, 50% đúng, 1 bài KT mở — thấy ${JSON.stringify(await statNums())}`);
  ok((await text(".stat-grid")).includes("+3 mới"), "đếm người mới đăng ký trong 7 ngày (admin, hv1, Chưa Học)");
  ok((await page.$$(".bar-col")).length === 7, "biểu đồ có 7 cột ngày");
  const last = await page.$$eval(".bar-col", (c) => c.at(-1).dataset.tip);
  ok(/1 người học · 2 câu quiz/.test(last), `cột hôm nay: ${last}`);
  await page.hover(".bar-col:last-child");
  ok(!(await page.$eval("#tip", (t) => t.hidden)), "rê chuột vào cột hiện chú thích");
  const attn = await text(".attn");
  ok(attn.includes("chưa học 7 ngày") && attn.includes("Lâu Rồi"), "cần chú ý: học viên bỏ học 7 ngày");
  ok(attn.includes("chưa học bài nào") && attn.includes("Chưa Học"), "cần chú ý: đăng ký mà chưa học");
  ok(attn.includes("KT thử") && attn.includes("chưa ai nộp"), "cần chú ý: bài kiểm tra mở chưa ai nộp");
  const hard = await page.$$eval(".hard li", (li) => li.map((x) => x.innerText));
  ok(hard[0]?.startsWith("q02") && hard[0].includes("0%") && hard[0].includes("4 lượt"), `câu khó nhất là q02: ${hard[0]}`);
  ok(!!(await page.$('.hard a[href*="tab=quiz"]')), "câu khó có link tới tab Quiz");
  if (process.env.SHOT) { await page.setViewport({ width: 1240, height: 700 }); await page.mouse.move(0, 0); await page.evaluate(() => scrollTo(0, 0)); await page.screenshot({ path: process.env.SHOT }); }
  ok((await text("main")).includes("Thay đổi vai trò gần đây") && !!(await page.$('a[href="admin.html"]')), "Quản trị thấy phần phân quyền");

  // 3. Đổi khoảng thời gian: 30 ngày tính cả người học 10 ngày trước
  await page.click('[data-p="30"]');
  ok((await statNums())[1] === "2" && (await page.$$(".bar-col")).length === 30, "chọn 30 ngày: 2 người học, 30 cột");
  ok(page.url().includes("p=30"), "khoảng thời gian ghi lên địa chỉ trang");

  // 4. Gán vai trò từ danh sách mới đăng ký → admin.html lọc sẵn người đó
  await page.$eval('a[href^="admin.html?q="]', (a) => a.click());
  await page.waitForSelector("#search");
  const visible = await page.$$eval("tbody tr[data-name]", (tr) => tr.filter((t) => !t.hidden).length);
  ok(visible === 1, `admin.html?q= chỉ hiện 1 người (thấy ${visible})`);
  await page.$eval("#logout", (b) => b.click());
  await page.waitForFunction(() => !localStorage.getItem("mocksb-session"));

  // 5. Giáo viên: thấy trang nhưng không có phần phân quyền
  await login("gv@test.vn");
  await go("manage.html");
  await page.waitForSelector(".stat-grid");
  ok(!(await page.$('a[href="admin.html"]')) && !(await text("main")).includes("Thay đổi vai trò"), "Giáo viên không thấy phần phân quyền");
  ok(!(await page.$('a[href^="admin.html?q="]')), "Giáo viên không có nút Gán vai trò");

  ok(errors.length === 0, `không có lỗi JavaScript${errors.length ? ": " + errors.join(" | ") : ""}`);
} catch (e) {
  failed++;
  console.log("  FAIL:", e.message, errors.length ? `\n  lỗi JavaScript: ${errors.join(" | ")}` : "");
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `\n${failed} kiểm tra KHÔNG đạt` : "\nTẤT CẢ KIỂM TRA TRANG QUẢN TRỊ ĐỀU ĐẠT");
process.exit(failed ? 1 : 0);
