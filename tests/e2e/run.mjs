// Kiểm thử giao diện đăng nhập / vai trò / lưu tiến độ trên trình duyệt thật (Chrome headless)
// với Supabase GIẢ. Cách chạy: xem tests/e2e/README.md.
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = 8766, BASE = `http://127.0.0.1:${PORT}/site`;
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
let failed = 0;
const ok = (cond, name) => { console.log(`${cond ? "  ok" : "  FAIL"}: ${name}`); if (!cond) failed++; };

const server = spawn("python3", [path.join(HERE, "server.py"), String(PORT)], { stdio: "inherit" });
await new Promise((r) => setTimeout(r, 800));
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
const errors = [];
let page;
async function newTab() {
  if (page) await page.close();
  page = await browser.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
}
await newTab();

// Mỗi trang mở ở một tab mới (dữ liệu localStorage dùng chung giữa các tab): tab headless dùng lâu
// đôi khi không nhận phím/chuột nữa, làm kiểm thử chập chờn.
const go = async (url) => { await newTab(); await page.goto(`${BASE}/${url}`, { waitUntil: "networkidle0" }); await page.waitForSelector(".topbar"); };
const text = (sel) => page.$eval(sel, (e) => e.textContent).catch(() => "");
const db = () => page.evaluate(() => JSON.parse(localStorage.getItem("mocksb-db")));
async function login(email, pw = "matkhau123") {
  await go("login.html");
  await page.type("[name=email]", email);
  await page.type("[name=password]", pw);
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("#submit")]);
  await page.waitForSelector(".user-menu");
}
async function logout() {
  await page.click(".user-menu summary");
  await page.click("#logout");
  // Trang tải lại rồi có thể tự chuyển sang login.html: chờ trạng thái cuối và chờ mạng yên.
  await page.waitForFunction(() => !localStorage.getItem("mocksb-session") && document.querySelector(".login-btn, .auth-card"));
  await page.waitForNetworkIdle({ idleTime: 800 });
}

try {
  // 1. Khách
  await go("index.html");
  await page.waitForSelector(".login-btn");
  ok(true, "khách thấy nút Đăng nhập");
  await go("dashboard.html");
  await page.waitForFunction(() => location.pathname.endsWith("login.html"));
  ok(true, "khách vào bảng điểm bị chuyển sang trang đăng nhập");

  // 1b. Mạng chậm: bấm Đăng nhập khi JS chưa tải xong thì mật khẩu không được lên URL
  await newTab();
  await page.setRequestInterception(true);
  page.on("request", (r) => (r.url().includes("/js/auth.js") ? setTimeout(() => r.continue(), 3000) : r.continue()));
  const loading = page.goto(`${BASE}/login.html`, { waitUntil: "load" }).catch(() => {});
  await page.waitForSelector("#submit");  // nút đã hiện nhưng JS (đang bị giữ 3 giây) chưa chạy
  await page.type("[name=email]", "cham@test.vn");
  await page.type("[name=password]", "matkhau-bi-mat");
  await page.click("#submit");
  await new Promise((r) => setTimeout(r, 1000));
  await loading;
  ok(!page.url().includes("bi-mat") && !page.url().includes("password"), "bấm sớm khi mạng chậm: mật khẩu không lên URL");

  // 1c. Supabase bật xác nhận email: sau khi đăng ký hiện khung "Kiểm tra hộp thư", không đăng nhập ngay
  await go("login.html?mode=signup");
  await page.evaluate(() => localStorage.setItem("mocksb-confirm", "1"));
  await page.type("[name=name]", "Xác Nhận");
  await page.type("[name=email]", "xacnhan@gmail.com");
  await page.type("[name=password]", "matkhau123");
  await page.type("[name=password2]", "matkhau123");
  await page.click("#submit");
  await page.waitForSelector("#check-mail:not([hidden])");
  ok((await text("#cm-email")) === "xacnhan@gmail.com" && (await page.$eval("#auth-form", (f) => f.hidden))
     && !(await page.$eval("#cm-gmail", (a) => a.hidden)) && !(await page.evaluate(() => localStorage.getItem("mocksb-session"))),
     "đăng ký cần xác nhận email: hiện khung Kiểm tra hộp thư kèm email và nút Gmail, chưa đăng nhập");
  await page.click("#cm-resend");
  await page.waitForFunction(() => /Đã gửi lại/.test(document.querySelector("#cm-msg").textContent));
  await page.click("#cm-resend");
  await page.waitForFunction(() => /đợi/.test(document.querySelector("#cm-msg").textContent));
  ok((await page.evaluate(() => localStorage.getItem("mocksb-resent"))) === "1", "gửi lại email xác nhận, bấm liền lần nữa thì bị bắt đợi");
  await page.click("#cm-login");
  ok(!(await page.$eval("#auth-form", (f) => f.hidden)) && (await page.$eval("[name=email]", (i) => i.value)) === "xacnhan@gmail.com"
     && (await text("#submit")) === "Đăng nhập", "nút Đăng nhập quay về form đăng nhập, điền sẵn email");
  await page.evaluate(() => localStorage.removeItem("mocksb-confirm"));
  await go("login.html?confirmed=1");
  ok(/đã được xác nhận/.test(await text("#msg")), "mở link xác nhận: báo email đã xác nhận");

  // 2. Đăng ký học viên mới
  await go("login.html?mode=signup");
  await page.type("[name=name]", "Bé Mèo");
  await page.type("[name=email]", "meo@test.vn");
  await page.type("[name=password]", "abc");
  await page.type("[name=password2]", "abc");
  await page.click("#submit");
  ok((await text("#msg")).includes("ít nhất 8"), "từ chối mật khẩu ngắn");
  await page.$eval("[name=password]", (e) => (e.value = ""));
  await page.$eval("[name=password2]", (e) => (e.value = ""));
  await page.type("[name=password]", "matkhau123");
  await page.type("[name=password2]", "matkhau123");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("#submit")]);
  await page.waitForSelector(".user-menu");
  ok((await text(".user-menu summary")).includes("Bé Mèo"), "đăng ký xong thấy tên trên thanh trên cùng");
  ok((await text(".user-menu summary")).includes("Học viên"), "người mới là Học viên");

  // 3. Làm quiz → lưu lên "máy chủ"
  await go("lesson.html?c=ai&id=m06w02-optimizers&tab=quiz");
  await page.waitForSelector("#quiz .q");
  const q = (await page.evaluate(() => fetch("../content/courses/ai/lessons/m06w02-optimizers/quiz.json").then((r) => r.json()))).questions[0];
  const right = q.options.findIndex((o) => o.correct);
  await page.$eval(`#quiz .q[data-id="${q.id}"] .opts input[value="${right}"]`, (e) => e.click());
  await page.$eval(`#quiz .q[data-id="${q.id}"] [data-act="check"]`, (e) => e.click());
  ok((await text(`#quiz .q[data-id="${q.id}"] .verdict`)).includes("Chính xác"), "chọn đúng đáp án được chấm Chính xác");
  await page.waitForFunction(() => document.querySelector("#sync-status")?.textContent.includes("Đã lưu"));
  let d = await db();
  const me = d.profiles.find((p) => p.email === "meo@test.vn");
  ok(d.quiz_results.some((r) => r.user_id === me.id && r.question_id === q.id && r.correct), "kết quả quiz được ghi vào tài khoản");
  ok(d.lesson_visits.some((v) => v.user_id === me.id && v.lesson_id === "m06w02-optimizers"), "ghi lại lượt học bài");

  // 4. Xoá bản trên máy, tải lại: tiến độ lấy lại từ tài khoản
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("aio-course-progress-v1:")).forEach((k) => localStorage.removeItem(k)));
  await go("lesson.html?c=ai&id=m06w02-optimizers");
  await page.waitForFunction(() => document.querySelector("#quiz-badge")?.textContent.trim() !== "");
  ok((await text("#quiz-badge")).startsWith("1/"), "đăng nhập lại vẫn thấy tiến độ (lấy từ tài khoản)");
  await go("account.html");
  await page.waitForSelector(".panel table");
  ok((await text(".panel table")).includes("1/28 câu đúng"), "trang Tiến độ của tôi hiện đúng số câu");
  await go("admin.html");
  await page.waitForSelector(".error");
  ok((await text(".error")).includes("chỉ dành cho Quản trị"), "học viên không vào được trang phân quyền");
  await logout();

  // 5. Admin gán vai trò Giáo viên
  await login("admin@test.vn");
  await go("admin.html");
  await page.waitForSelector(".error");
  ok((await text(".error")).includes("Chuyển sang Quản trị"), "admin đang dùng vai trò Học viên phải chuyển vai trò trước");
  await page.click(".user-menu summary");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.select("#role-select", "admin")]);
  await go("admin.html");
  await page.waitForSelector("input[data-role]");
  d = await db();
  await page.click(`input[data-user="${me.id}"][data-role="teacher"]`);
  await page.waitForFunction(() => document.querySelector("#msg")?.textContent.includes("Đã gán"));
  d = await db();
  ok(d.user_roles.some((r) => r.user_id === me.id && r.role === "teacher"), "admin gán được vai trò Giáo viên");
  ok((await text(".audit")).includes("gán Giáo viên"), "nhật ký ghi lại việc gán");
  const adminId = d.profiles.find((p) => p.email === "admin@test.vn").id;
  await page.click(`input[data-user="${adminId}"][data-role="admin"]`);
  await page.waitForFunction(() => document.querySelector("#msg")?.className.includes("bad"));
  ok((await text("#msg")).includes("admin cuối cùng"), "không tự thu hồi được admin cuối cùng");
  ok(await page.$eval(`input[data-user="${adminId}"][data-role="admin"]`, (e) => e.checked), "ô admin được tích lại sau khi bị từ chối");
  await logout();

  // 6. Người được gán chuyển vai trò qua lại
  await login("meo@test.vn");
  await page.click(".user-menu summary");
  ok((await page.$$eval("#role-select option", (o) => o.map((x) => x.textContent))).join(",") === "Học viên,Giáo viên", "có 2 vai trò để chọn");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.select("#role-select", "teacher")]);
  ok((await text(".user-menu summary")).includes("Giáo viên"), "chuyển sang Giáo viên");
  await page.click(".user-menu summary");
  ok((await text(".menu-pop")).includes("Bảng điểm lớp"), "menu Giáo viên có Bảng điểm lớp");
  await go("dashboard.html");
  await page.waitForSelector("table.grade");
  ok((await text("table.grade")).includes("Bé Mèo"), "bảng điểm có học viên");
  await page.click("[data-detail]");
  ok((await text("#detail")).includes(q.id), "xem chi tiết từng câu");
  await page.click(".user-menu summary");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.select("#role-select", "student")]);
  await go("dashboard.html");
  await page.waitForSelector(".error");
  ok((await text(".error")).includes("Chuyển sang Giáo viên"), "về vai trò Học viên thì bảng điểm yêu cầu chuyển vai trò");

  // 7. Giáo viên soạn bài kiểm tra
  const EXAM = { questions: [
    { id: "c1", type: "single", points: 2, prompt: "1 + 1 = ?", explanation: "Cộng hai số.",
      options: [{ text: "1", correct: false, why: "thiếu" }, { text: "2", correct: true, why: "đúng" }, { text: "3", correct: false }] },
    { id: "c2", type: "multi", prompt: "Số chẵn?", options: [{ text: "2", correct: true }, { text: "3", correct: false }, { text: "4", correct: true }] },
    { id: "c3", type: "numeric", prompt: "$70 \\cdot 0.8^4$ = ?", answer: 28.672, tolerance: 0.001 },
  ] };
  await go("exam-admin.html");
  await page.waitForSelector(".error");
  ok((await text(".error")).includes("Chuyển sang Giáo viên"), "đang là Học viên thì chưa vào trang soạn bài kiểm tra");
  await page.$eval(".user-menu", (d) => (d.open = true));
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.select("#role-select", "teacher")]);
  await go("exam-admin.html?new=1&c=ai");
  await page.waitForSelector("#qjson");
  await page.type("[name=title]", "Kiểm tra giữa kỳ");
  await page.$eval("[name=time_limit_min]", (e) => (e.value = "10"));
  await page.$eval("[name=review_mode]", (e) => (e.value = "after_submit"));
  await page.$eval("[name=published]", (e) => (e.checked = true));
  await page.$eval("#qjson", (el, v) => { el.value = v; el.dispatchEvent(new Event("input")); }, JSON.stringify(EXAM));
  await page.waitForFunction(() => document.querySelector("#qmsg").textContent.includes("3 câu"));
  ok((await text("#qmsg")).includes("tổng 4 điểm"), "xem trước đề: đếm đúng số câu và tổng điểm");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("#f button[type=submit]")]);
  const examId = new URL(page.url()).searchParams.get("id");
  ok(!!examId, "lưu bài kiểm tra mới");
  await logout();

  // 8. Học viên làm bài
  await login("hv1@test.vn");
  await go("exams.html");
  await page.waitForSelector("[data-start]");
  ok((await text(".exam-card")).includes("Kiểm tra giữa kỳ"), "học viên thấy bài kiểm tra đang mở");
  await Promise.all([page.waitForNavigation({ waitUntil: "networkidle0" }), page.click("[data-start]")]);
  await page.waitForSelector("#qs .q");
  const takingHtml = await page.content();
  ok(!/is-correct|class="why"|Cộng hai số|"correct"/.test(takingHtml), "khi đang làm, trang không chứa đáp án hay lời giải");
  ok(/⏳ Còn (09|10):\d\d/.test(await text("#timer")), `có đồng hồ đếm ngược 10 phút (${await text("#timer")})`);
  await page.click('input[data-qid="c1"][value="1"]');
  await page.click('input[data-qid="c2"][value="0"]');                        // thiếu phương án 4 → sai
  await page.type('input[data-qid="c3"]', "28,672");
  await page.waitForFunction(() => [...document.querySelectorAll("[data-saved]")].every((e) => e.textContent.includes("đã lưu")));
  ok((await text("#progress")).includes("3/3"), "mỗi câu được lưu ngay khi trả lời");
  await go(`exam.html?a=${new URL(page.url()).searchParams.get("a")}`);    // đóng trang mở lại: vẫn còn câu trả lời
  await page.waitForSelector("#qs .q");
  ok(await page.$eval('input[data-qid="c1"][value="1"]', (e) => e.checked) && (await page.$eval('input[data-qid="c3"]', (e) => e.value)) === "28.672",
    "mở lại trang vẫn còn các câu đã trả lời");
  await page.click("#submit");
  await page.waitForSelector(".big-score");
  ok((await text(".big-score")).startsWith("3/4"), "máy chủ chấm: đúng câu 1 (2đ) và câu 3 (1đ), sai câu 2 → 3/4");
  ok((await page.$$(".q.done-bad")).length === 1 && (await text("#qs")).includes("Cộng hai số"), "nộp xong được xem đáp án và lời giải (chế độ xem ngay)");
  await go("exams.html");
  await page.waitForSelector(".exam-card");
  ok((await text(".exam-card")).includes("Lần 1: 3/4") && !(await page.$("[data-start]")), "danh sách ghi điểm, hết lượt thì không có nút làm lại");
  await logout();

  // 9. Giáo viên xem kết quả
  await login("meo@test.vn");
  await go(`exam-admin.html?id=${examId}&view=results`);
  await page.waitForSelector("#tbl");
  ok((await text("#tbl")).includes("Học viên Một") && (await text("#tbl")).includes("3/4"), "giáo viên thấy điểm của học viên");
  await go(`exam-admin.html?id=${examId}`);
  await page.waitForSelector(".warn-box");
  ok(await page.$eval("#qjson", (e) => e.readOnly), "đã có người làm thì khoá phần câu hỏi");

  ok(errors.length === 0, `không có lỗi JavaScript${errors.length ? ": " + errors.join(" | ") : ""}`);
} catch (e) {
  failed++;
  console.log("  FAIL:", e.message, errors.length ? `\n  lỗi JavaScript: ${errors.join(" | ")}` : "");
  await page.screenshot({ path: path.join(HERE, "fail.png") }).catch(() => {});
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `\n${failed} kiểm tra KHÔNG đạt` : "\nTẤT CẢ KIỂM TRA GIAO DIỆN ĐỀU ĐẠT");
process.exit(failed ? 1 : 0);
