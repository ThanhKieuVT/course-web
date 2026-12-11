// Đăng nhập, vai trò và đồng bộ tiến độ với Supabase.
// Quyền thật sự được kiểm tra trong cơ sở dữ liệu (supabase/schema.sql); phần giao diện ở đây
// chỉ ẩn/hiện cho tiện, không phải lớp bảo mật.
// Nạp tĩnh, KHÔNG dùng top-level await: Safari lỗi "Cannot access uninitialized variable"
// khi module có await được hai script (trang + decor.js) cùng nạp.
import * as CONFIG from "./config.js";
import { setProgressOwner, getProgress, getGuestProgress, replaceProgress } from "./common.js";

const { SUPABASE_URL, SUPABASE_ANON_KEY } = CONFIG;
// Thư viện Supabase để ngay trong repo (site/vendor/), không tải từ CDN, kèm mã băm kiểm tra:
// file bị sửa thì trình duyệt từ chối chạy. Đổi phiên bản: tải file mới và tính lại mã băm
//   openssl dgst -sha384 -binary <file> | openssl base64 -A
// Bản kiểm thử tự động thay bằng bản giả (ES module) qua config.js.
const SDK_FILE = new URL("../vendor/supabase-js-2.120.0.umd.js", import.meta.url).href;
const SDK_HASH = "sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV";
async function loadSdk() {
  if (CONFIG.SUPABASE_SDK) return import(CONFIG.SUPABASE_SDK);
  if (!window.supabase?.createClient) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SDK_FILE; s.integrity = SDK_HASH; s.crossOrigin = "anonymous";
      s.onload = resolve;
      s.onerror = () => reject(new Error("Không tải được thư viện đăng nhập."));
      document.head.append(s);
    });
  }
  return window.supabase;
}
export const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const ROLE_LABEL = { student: "Học viên", teacher: "Giáo viên", admin: "Quản trị" };
const ROLE_ORDER = ["student", "teacher", "admin"];
const PENDING = "aio-course-pending-v1";

export const state = { user: null, profile: null, roles: [] };
let sb = null;

export async function client() {
  if (!configured) throw new Error("Web chưa bật đăng nhập (site/js/config.js đang để trống).");
  if (!sb) {
    const { createClient } = await loadSdk();
    sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  }
  return sb;
}
const must = ({ data, error }) => { if (error) throw new Error(viError(error)); return data; };

// Thông báo lỗi tiếng Việt cho các lỗi hay gặp.
export function viError(e) {
  const m = e?.message || String(e);
  if (/Invalid login credentials/i.test(m)) return "Sai email hoặc mật khẩu.";
  if (/Email not confirmed/i.test(m)) return "Email chưa được xác nhận. Hãy mở thư xác nhận trong hộp thư (kể cả mục Spam).";
  if (/already registered|already been registered/i.test(m)) return "Email này đã có tài khoản. Hãy đăng nhập hoặc dùng \"Quên mật khẩu\".";
  if (/Password should be at least/i.test(m)) return "Mật khẩu quá ngắn (tối thiểu 8 ký tự).";
  if (/rate limit/i.test(m)) return "Thao tác quá nhiều lần, hãy thử lại sau ít phút.";
  if (/Failed to fetch|NetworkError/i.test(m)) return "Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.";
  return m;
}

// ---------- Khởi động: đọc phiên đăng nhập, nạp hồ sơ + tiến độ ----------
export const authReady = init().catch((e) => { console.warn("auth:", e); return state; });

async function init() {
  if (!configured) return state;
  const c = await client();
  const { data: { session } } = await c.auth.getSession();
  if (session?.user) await loadMe(session.user);
  c.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") { setProgressOwner(null); location.reload(); }
  });
  window.addEventListener("progress:answer", (e) => queue({ op: "answer", ...e.detail }));
  window.addEventListener("progress:reset", (e) => queue({ op: "reset", ...e.detail }));
  flush();
  return state;
}

async function loadMe(user) {
  const c = await client();
  state.user = user;
  setProgressOwner(user.id);
  const [profile, roles] = await Promise.all([
    c.from("profiles").select("*").eq("id", user.id).single().then(must),
    c.from("user_roles").select("role").eq("user_id", user.id).then(must),
  ]);
  state.profile = profile;
  state.roles = roles.map((r) => r.role).sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b));
  await pullProgress();
}

// Máy chủ là nguồn đúng: nạp toàn bộ kết quả của mình về bản trên máy.
async function pullProgress() {
  const rows = await fetchAll((c) => c.from("quiz_results").select("course_id,lesson_id,question_id,correct,updated_at").eq("user_id", state.user.id));
  const p = {};
  rows.forEach((r) => {
    const k = `${r.course_id}/${r.lesson_id}`;
    (p[k] ??= { quiz: {} }).quiz[r.question_id] = { correct: r.correct, at: r.updated_at };
  });
  // giữ lại các thao tác chưa kịp gửi
  pending().forEach((t) => {
    if (t.op === "answer") (p[t.lessonKey] ??= { quiz: {} }).quiz[t.qid] = { correct: t.correct, at: t.at };
    if (t.op === "reset") delete p[t.lessonKey];
  });
  replaceProgress(p);
}

// ---------- Hàng đợi ghi lên máy chủ (mất mạng thì gửi lại lần sau) ----------
const pending = () => { try { return JSON.parse(localStorage.getItem(`${PENDING}:${state.user?.id}`)) || []; } catch { return []; } };
const savePending = (list) => localStorage.setItem(`${PENDING}:${state.user?.id}`, JSON.stringify(list));
function queue(task) {
  if (!state.user || task.lessonKey.startsWith("__selftest__")) return;
  savePending([...pending(), { ...task, at: new Date().toISOString() }]);
  flush();
}
let flushing = false;
async function flush() {
  if (!state.user || flushing) return;
  flushing = true;
  try {
    const c = await client();
    let list = pending();
    while (list.length) {
      const t = list[0];
      const [course, ...rest] = t.lessonKey.split("/");
      const lesson = rest.join("/");
      if (t.op === "answer") {
        const { error } = await c.rpc("record_answer", { p_course: course, p_lesson: lesson, p_question: t.qid, p_correct: t.correct });
        if (error) throw error;
      } else {
        const { error } = await c.from("quiz_results").delete().eq("user_id", state.user.id).eq("course_id", course).eq("lesson_id", lesson);
        if (error) throw error;
      }
      list = pending().slice(1);
      savePending(list);
    }
    setSyncStatus("ok");
  } catch (e) {
    setSyncStatus("error", viError(e));
  } finally {
    flushing = false;
  }
}
function setSyncStatus(kind, msg = "") {
  const el = document.getElementById("sync-status");
  if (!el) return;
  el.className = `sync ${kind}`;
  el.textContent = kind === "ok" ? "☁️ Đã lưu" : "⚠️ Chưa lưu được";
  el.title = kind === "ok" ? "Tiến độ đã lưu vào tài khoản" : `${msg}. Web sẽ thử gửi lại khi bạn mở trang lần sau.`;
}

// ---------- Tài khoản ----------
const here = () => location.href.replace(/[^/]*([?#].*)?$/, "");
export async function signUp(email, password, displayName) {
  const c = await client();
  return must(await c.auth.signUp({ email, password, options: { data: { display_name: displayName }, emailRedirectTo: `${here()}login.html?confirmed=1` } }));
}
export async function resendConfirmation(email) {
  const c = await client();
  return must(await c.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${here()}login.html?confirmed=1` } }));
}
export async function signIn(email, password) {
  const c = await client();
  return must(await c.auth.signInWithPassword({ email, password }));
}
export async function signOut() {
  const c = await client();
  await c.auth.signOut();
}
export async function sendPasswordReset(email) {
  const c = await client();
  return must(await c.auth.resetPasswordForEmail(email, { redirectTo: `${here()}login.html?reset=1` }));
}
export async function updatePassword(password) {
  const c = await client();
  return must(await c.auth.updateUser({ password }));
}
export async function onPasswordRecovery(cb) {
  if (!configured) return;
  const c = await client();
  c.auth.onAuthStateChange((event) => event === "PASSWORD_RECOVERY" && cb());
}

// ---------- Hồ sơ và vai trò của mình ----------
export const activeRole = () => state.profile?.active_role || "student";
export const hasRole = (r) => state.roles.includes(r);
export async function setActiveRole(role) {
  const c = await client();
  must(await c.from("profiles").update({ active_role: role }).eq("id", state.user.id));
  state.profile.active_role = role;
}
export async function updateDisplayName(name) {
  const c = await client();
  must(await c.from("profiles").update({ display_name: name.trim() || null }).eq("id", state.user.id));
  state.profile.display_name = name.trim() || null;
}
export async function trackLesson(courseId, lessonId, tab) {
  if (!state.user) return;
  const c = await client();
  await c.rpc("touch_lesson", { p_course: courseId, p_lesson: lessonId, p_tab: tab });
}
export async function myVisits() {
  const c = await client();
  return must(await c.from("lesson_visits").select("*").eq("user_id", state.user.id));
}
// Đưa tiến độ đã làm khi chưa đăng nhập (trên máy này) vào tài khoản.
export async function importGuestProgress() {
  const guest = getGuestProgress(), mine = getProgress();
  let n = 0;
  Object.entries(guest).forEach(([lessonKey, v]) => Object.entries(v.quiz || {}).forEach(([qid, r]) => {
    if (mine[lessonKey]?.quiz?.[qid]) return;
    (mine[lessonKey] ??= { quiz: {} }).quiz[qid] = r;
    savePending([...pending(), { op: "answer", lessonKey, qid, correct: r.correct, at: r.at }]);
    n++;
  }));
  replaceProgress(mine);
  await flush();
  return n;
}

// ---------- Dành cho giáo viên / admin (cơ sở dữ liệu tự chặn nếu không đủ quyền) ----------
async function fetchAll(build) {
  const c = await client();
  const out = [];
  for (let from = 0; ; from += 1000) {
    const rows = must(await build(c).range(from, from + 999));
    out.push(...rows);
    if (rows.length < 1000) return out;
  }
}
export const listProfiles = () => fetchAll((c) => c.from("profiles").select("id,email,display_name,active_role,created_at").order("created_at"));
export const listRoles = () => fetchAll((c) => c.from("user_roles").select("user_id,role,granted_at"));
export const allQuizResults = () => fetchAll((c) => c.from("quiz_results").select("*"));
export const allVisits = () => fetchAll((c) => c.from("lesson_visits").select("*"));
export async function setUserRole(userId, role, grant) {
  const c = await client();
  must(await c.rpc("set_user_role", { target: userId, r: role, grant_it: grant }));
}
export async function roleAudit(limit = 50) {
  const c = await client();
  return must(await c.from("role_audit").select("*").order("at", { ascending: false }).limit(limit));
}
export const displayName = (p) => p?.display_name || p?.email?.split("@")[0] || "";

// ---------- Bài kiểm tra (chấm trên máy chủ; đáp án không bao giờ gửi về trước khi được phép) ----------
async function rpc(name, args) {
  const c = await client();
  return must(await c.rpc(name, args));
}
export const examList = (courseId) => rpc("exam_list", { p_course: courseId });
export const examStart = (examId) => rpc("exam_start", { p_exam: examId });
export const examPaper = (attemptId) => rpc("exam_paper", { p_attempt: attemptId });
export const examSave = (attemptId, qid, choice, value) =>
  rpc("exam_save", { p_attempt: attemptId, p_qid: qid, p_choice: choice, p_value: value });
export const examSubmit = (attemptId) => rpc("exam_submit", { p_attempt: attemptId });
export const examUpsert = (exam) => rpc("exam_upsert", { p: exam });
export const examAdminGet = (examId) => rpc("exam_admin_get", { p_exam: examId });
export const examResults = (examId) => rpc("exam_results", { p_exam: examId });
export const examDelete = (examId) => rpc("exam_delete", { p_exam: examId });
