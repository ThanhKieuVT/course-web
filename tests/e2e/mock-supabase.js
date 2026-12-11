// Supabase GIẢ, chỉ dùng cho kiểm thử giao diện tự động (tests/e2e/run.mjs).
// Giữ dữ liệu trong localStorage và mô phỏng các luật chính của supabase/schema.sql.
// Luật thật đã được kiểm tra riêng trên Postgres bằng supabase/tests/run_local.sh.
const DBK = "mocksb-db", SK = "mocksb-session";
const load = () => JSON.parse(localStorage.getItem(DBK) || "null") || seed();
const save = (db) => localStorage.setItem(DBK, JSON.stringify(db));
const now = () => new Date().toISOString();
function seed() {
  const db = { users: [], profiles: [], user_roles: [], quiz_results: [], lesson_visits: [], role_audit: [] };
  addUser(db, "admin@test.vn", "matkhau123", "Cô Admin", ["student", "admin"]);
  addUser(db, "hv1@test.vn", "matkhau123", "Học viên Một", ["student"]);
  save(db);
  return db;
}
function addUser(db, email, password, name, roles = ["student"]) {
  const id = crypto.randomUUID();
  db.users.push({ id, email, password });
  db.profiles.push({ id, email, display_name: name || null, active_role: "student", created_at: now() });
  roles.forEach((role) => db.user_roles.push({ user_id: id, role, granted_at: now() }));
  return id;
}
const uid = () => JSON.parse(localStorage.getItem(SK) || "null")?.user?.id || null;
const has = (db, r) => db.user_roles.some((x) => x.user_id === uid() && x.role === r);
const staff = (db) => has(db, "teacher") || has(db, "admin");
const VISIBLE = {
  profiles: (db, r) => r.id === uid() || staff(db),
  user_roles: (db, r) => r.user_id === uid() || staff(db),
  quiz_results: (db, r) => r.user_id === uid() || staff(db),
  lesson_visits: (db, r) => r.user_id === uid() || staff(db),
  role_audit: (db) => has(db, "admin"),
};
const err = (message) => ({ data: null, error: { message } });

class Query {
  constructor(table) { this.t = table; this.filters = []; this.op = "select"; }
  select() { return this; }
  eq(k, v) { this.filters.push([k, v]); return this; }
  order(k, o = {}) { this.ord = [k, o.ascending !== false]; return this; }
  range(a, b) { this.rng = [a, b]; return this; }
  limit(n) { this.rng = [0, n - 1]; return this; }
  single() { this.one = true; return this; }
  update(v) { this.op = "update"; this.val = v; return this; }
  delete() { this.op = "delete"; return this; }
  then(ok, bad) { return Promise.resolve(this.run()).then(ok, bad); }
  run() {
    const db = load();
    if (!uid()) return err("permission denied");
    const match = (r) => this.filters.every(([k, v]) => r[k] === v) && VISIBLE[this.t](db, r);
    if (this.op === "select") {
      let rows = db[this.t].filter(match);
      if (this.ord) rows.sort((a, b) => (a[this.ord[0]] < b[this.ord[0]] ? -1 : 1) * (this.ord[1] ? 1 : -1));
      if (this.rng) rows = rows.slice(this.rng[0], this.rng[1] + 1);
      if (this.one) return rows.length === 1 ? { data: rows[0], error: null } : err("not found");
      return { data: rows, error: null };
    }
    if (this.op === "update") {
      if (this.t !== "profiles") return err("permission denied");
      if (Object.keys(this.val).some((k) => !["display_name", "active_role"].includes(k))) return err("permission denied for table profiles");
      const rows = db.profiles.filter((r) => match(r) && r.id === uid());
      if ("active_role" in this.val && !db.user_roles.some((x) => x.user_id === uid() && x.role === this.val.active_role))
        return err(`Bạn không có vai trò "${this.val.active_role}"`);
      rows.forEach((r) => Object.assign(r, this.val));
      save(db);
      return { data: null, error: null };
    }
    if (this.op === "delete") {
      if (this.t !== "quiz_results") return err("permission denied");
      db.quiz_results = db.quiz_results.filter((r) => !(match(r) && r.user_id === uid()));
      save(db);
      return { data: null, error: null };
    }
  }
}

// ---------- Bài kiểm tra (mô phỏng các hàm exam_* trong schema.sql) ----------
const GRACE = 15000;
const isStaff = (db) => staff(db);
const exStatus = (e) => !e.published ? "draft" : e.opens_at && Date.now() < Date.parse(e.opens_at) ? "upcoming"
  : e.closes_at && Date.now() >= Date.parse(e.closes_at) ? "closed" : "open";
function exInit(db) { for (const k of ["exams", "exam_questions", "exam_attempts", "exam_answers"]) db[k] ??= []; }
function exGrade(db, a) {
  if (a.submitted_at) return;
  const qs = db.exam_questions.filter((q) => q.exam_id === a.exam_id);
  let score = 0;
  for (const q of qs) {
    let ans = db.exam_answers.find((x) => x.attempt_id === a.id && x.qid === q.qid);
    if (!ans) db.exam_answers.push((ans = { attempt_id: a.id, qid: q.qid, choice: null, value: null }));
    const sort = (x) => JSON.stringify([...(x || [])].sort((m, n) => m - n));
    ans.correct = q.type === "numeric" ? ans.value != null && Math.abs(ans.value - q.key_value) <= q.key_tolerance + 1e-12
      : ans.choice != null && sort(ans.choice) === sort(q.key_choices);
    if (ans.correct) score += q.points;
  }
  a.submitted_at = a.deadline && Date.now() > Date.parse(a.deadline) ? a.deadline : now();
  a.score = score;
  a.max_score = qs.reduce((t, q) => t + q.points, 0);
}
function exExpire(db, examId, userId) {
  db.exam_attempts.filter((a) => !a.submitted_at && a.deadline && Date.now() > Date.parse(a.deadline) + GRACE
    && (!examId || a.exam_id === examId) && (!userId || a.user_id === userId)).forEach((a) => exGrade(db, a));
}
const EXAM_RPC = {
  exam_list(db, { p_course }) {
    exInit(db); exExpire(db, null, uid());
    return db.exams.filter((e) => e.course_id === p_course && (e.published || isStaff(db))).map((e) => {
      const qs = db.exam_questions.filter((q) => q.exam_id === e.id);
      return { ...e, status: exStatus(e), n_questions: qs.length, max_score: qs.reduce((t, q) => t + q.points, 0),
        attempts: db.exam_attempts.filter((a) => a.exam_id === e.id && a.user_id === uid()).sort((x, y) => x.attempt_no - y.attempt_no)
          .map(({ id, attempt_no, started_at, deadline, submitted_at, score, max_score }) => ({ id, attempt_no, started_at, deadline, submitted_at, score, max_score })) };
    });
  },
  exam_start(db, { p_exam }) {
    exInit(db); exExpire(db, p_exam, uid());
    const e = db.exams.find((x) => x.id === p_exam);
    if (!e || !e.published) throw new Error("Không tìm thấy bài kiểm tra");
    const active = db.exam_attempts.find((a) => a.exam_id === p_exam && a.user_id === uid() && !a.submitted_at);
    if (active) return active.id;
    if (exStatus(e) !== "open") throw new Error("Bài kiểm tra chưa mở hoặc đã đóng");
    const n = db.exam_attempts.filter((a) => a.exam_id === p_exam && a.user_id === uid()).length;
    if (n >= e.max_attempts) throw new Error("Bạn đã dùng hết số lần làm bài");
    const lim = e.time_limit_min ? Date.now() + e.time_limit_min * 60000 : Infinity;
    const end = Math.min(lim, e.closes_at ? Date.parse(e.closes_at) : Infinity);
    const a = { id: crypto.randomUUID(), exam_id: p_exam, user_id: uid(), attempt_no: n + 1, started_at: now(),
      deadline: Number.isFinite(end) ? new Date(end).toISOString() : null, submitted_at: null, score: null, max_score: null };
    db.exam_attempts.push(a);
    return a.id;
  },
  exam_paper(db, { p_attempt }) {
    exInit(db);
    const a = db.exam_attempts.find((x) => x.id === p_attempt);
    if (!a || (a.user_id !== uid() && !isStaff(db))) throw new Error("Không tìm thấy lượt làm bài");
    if (!a.submitted_at && a.deadline && Date.now() > Date.parse(a.deadline) + GRACE) exGrade(db, a);
    const e = db.exams.find((x) => x.id === a.exam_id);
    const review = !!a.submitted_at && (isStaff(db) || e.review_mode === "after_submit"
      || (e.review_mode === "after_close" && e.closes_at && Date.now() >= Date.parse(e.closes_at)));
    return { now: now(), review,
      exam: { id: e.id, title: e.title, description: e.description, course_id: e.course_id, lesson_id: e.lesson_id, review_mode: e.review_mode, closes_at: e.closes_at, time_limit_min: e.time_limit_min },
      attempt: { id: a.id, attempt_no: a.attempt_no, started_at: a.started_at, deadline: a.deadline, submitted_at: a.submitted_at, score: a.score, max_score: a.max_score, mine: a.user_id === uid() },
      questions: db.exam_questions.filter((q) => q.exam_id === a.exam_id).sort((x, y) => x.position - y.position).map((q) => {
        const ans = db.exam_answers.find((x) => x.attempt_id === a.id && x.qid === q.qid) || {};
        const base = { qid: q.qid, type: q.type, prompt: q.prompt, points: q.points, options: q.options, choice: ans.choice ?? null, value: ans.value ?? null };
        return review ? { ...base, correct: ans.correct, key_choices: q.key_choices, key_value: q.key_value, key_tolerance: q.key_tolerance, option_whys: q.option_whys, explanation: q.explanation } : base;
      }) };
  },
  exam_save(db, { p_attempt, p_qid, p_choice, p_value }) {
    exInit(db);
    const a = db.exam_attempts.find((x) => x.id === p_attempt && x.user_id === uid());
    if (!a) throw new Error("Không tìm thấy lượt làm bài");
    if (a.submitted_at) throw new Error("Bài đã nộp, không sửa được nữa");
    if (a.deadline && Date.now() > Date.parse(a.deadline) + GRACE) { exGrade(db, a); throw new Error("Đã hết giờ làm bài"); }
    const q = db.exam_questions.find((x) => x.exam_id === a.exam_id && x.qid === p_qid);
    if (!q) throw new Error("Câu hỏi không tồn tại");
    if (p_choice && p_choice.some((x) => x < 0 || x >= q.options.length)) throw new Error("Lựa chọn không hợp lệ");
    const ans = db.exam_answers.find((x) => x.attempt_id === a.id && x.qid === p_qid);
    if (ans) Object.assign(ans, { choice: p_choice, value: p_value });
    else db.exam_answers.push({ attempt_id: a.id, qid: p_qid, choice: p_choice, value: p_value, correct: null });
  },
  exam_submit(db, { p_attempt }) {
    exInit(db);
    const a = db.exam_attempts.find((x) => x.id === p_attempt && x.user_id === uid());
    if (!a) throw new Error("Không tìm thấy lượt làm bài");
    if (a.submitted_at) throw new Error("Bài này đã nộp rồi");
    exGrade(db, a);
    return { score: a.score, max_score: a.max_score, submitted_at: a.submitted_at };
  },
  exam_upsert(db, { p }) {
    exInit(db);
    if (!isStaff(db)) throw new Error("Chỉ Giáo viên hoặc Quản trị được tạo bài kiểm tra");
    let e = p.id ? db.exams.find((x) => x.id === p.id) : null;
    if (p.id && !e) throw new Error("Không tìm thấy bài kiểm tra");
    const meta = { course_id: p.course_id, lesson_id: p.lesson_id || null, title: p.title, description: p.description || "",
      opens_at: p.opens_at || null, closes_at: p.closes_at || null, time_limit_min: p.time_limit_min ? +p.time_limit_min : null,
      max_attempts: +p.max_attempts || 1, review_mode: p.review_mode || "after_close", published: !!p.published };
    if (!e) db.exams.push((e = { id: crypto.randomUUID(), created_by: uid(), created_at: now(), ...meta }));
    else Object.assign(e, meta);
    if (p.questions) {
      if (db.exam_attempts.some((a) => a.exam_id === e.id)) throw new Error("Đã có học viên làm bài này nên không sửa câu hỏi được nữa. Hãy tạo bài kiểm tra mới.");
      db.exam_questions = db.exam_questions.filter((q) => q.exam_id !== e.id);
      p.questions.forEach((q, i) => db.exam_questions.push({ exam_id: e.id, qid: q.id || `c${i + 1}`, position: i + 1, type: q.type, prompt: q.prompt,
        options: (q.options || []).map((o) => ({ text: o.text })), points: q.points || 1,
        key_choices: q.type === "numeric" ? null : q.options.flatMap((o, k) => (o.correct ? [k] : [])),
        key_value: q.answer ?? null, key_tolerance: q.tolerance || 0, option_whys: (q.options || []).map((o) => o.why || ""), explanation: q.explanation || "" }));
    }
    return e.id;
  },
  exam_admin_get(db, { p_exam }) {
    exInit(db);
    if (!isStaff(db)) throw new Error("Chỉ Giáo viên hoặc Quản trị");
    const e = db.exams.find((x) => x.id === p_exam);
    return { ...e, has_attempts: db.exam_attempts.some((a) => a.exam_id === p_exam),
      questions: db.exam_questions.filter((q) => q.exam_id === p_exam).map((q) => ({ id: q.qid, type: q.type, prompt: q.prompt, points: q.points, explanation: q.explanation,
        ...(q.type === "numeric" ? { answer: q.key_value, tolerance: q.key_tolerance }
          : { options: q.options.map((o, k) => ({ text: o.text, correct: q.key_choices.includes(k), why: q.option_whys[k] })) }) })) };
  },
  exam_results(db, { p_exam }) {
    exInit(db);
    if (!isStaff(db)) throw new Error("Chỉ Giáo viên hoặc Quản trị");
    exExpire(db, p_exam, null);
    return { questions: db.exam_questions.filter((q) => q.exam_id === p_exam).map((q) => ({ qid: q.qid, points: q.points })),
      attempts: db.exam_attempts.filter((a) => a.exam_id === p_exam).map((a) => {
        const pr = db.profiles.find((x) => x.id === a.user_id);
        return { ...a, email: pr.email, display_name: pr.display_name,
          answers: Object.fromEntries(db.exam_answers.filter((x) => x.attempt_id === a.id).map((x) => [x.qid, x.correct])) };
      }) };
  },
  exam_delete(db, { p_exam }) {
    exInit(db);
    if (!has(db, "admin") && !db.exams.some((e) => e.id === p_exam && e.created_by === uid())) throw new Error("Chỉ Quản trị hoặc người tạo bài được xoá");
    db.exams = db.exams.filter((e) => e.id !== p_exam);
  },
};

const RPC = {
  record_answer(db, a) {
    const k = (r) => r.user_id === uid() && r.course_id === a.p_course && r.lesson_id === a.p_lesson && r.question_id === a.p_question;
    const r = db.quiz_results.find(k);
    if (r) Object.assign(r, { correct: a.p_correct, attempts: r.attempts + 1, first_correct_at: r.first_correct_at || (a.p_correct ? now() : null), updated_at: now() });
    else db.quiz_results.push({ user_id: uid(), course_id: a.p_course, lesson_id: a.p_lesson, question_id: a.p_question, correct: a.p_correct, attempts: 1, first_correct_at: a.p_correct ? now() : null, updated_at: now() });
  },
  touch_lesson(db, a) {
    const r = db.lesson_visits.find((x) => x.user_id === uid() && x.course_id === a.p_course && x.lesson_id === a.p_lesson);
    if (r) Object.assign(r, { last_tab: a.p_tab, last_at: now() });
    else db.lesson_visits.push({ user_id: uid(), course_id: a.p_course, lesson_id: a.p_lesson, last_tab: a.p_tab, visits: 1, first_at: now(), last_at: now() });
  },
  set_user_role(db, a) {
    if (!has(db, "admin")) throw new Error("Chỉ admin được gán vai trò");
    const exists = db.user_roles.some((x) => x.user_id === a.target && x.role === a.r);
    if (a.grant_it && !exists) { db.user_roles.push({ user_id: a.target, role: a.r, granted_at: now() }); db.role_audit.push({ actor: uid(), target: a.target, role: a.r, action: "grant", at: now() }); }
    if (!a.grant_it && exists) {
      if (a.r === "admin" && db.user_roles.filter((x) => x.role === "admin").length <= 1) throw new Error("Không thể thu hồi admin cuối cùng");
      if (db.user_roles.filter((x) => x.user_id === a.target).length <= 1) throw new Error("Mỗi người phải còn ít nhất một vai trò");
      db.user_roles = db.user_roles.filter((x) => !(x.user_id === a.target && x.role === a.r));
      db.role_audit.push({ actor: uid(), target: a.target, role: a.r, action: "revoke", at: now() });
      const p = db.profiles.find((x) => x.id === a.target);
      if (p.active_role === a.r) p.active_role = db.user_roles.find((x) => x.user_id === a.target).role;
    }
  },
  ...EXAM_RPC,
};

export function createClient() {
  const listeners = [];
  const emit = (ev) => listeners.forEach((f) => f(ev, null));
  const session = () => JSON.parse(localStorage.getItem(SK) || "null");
  return {
    auth: {
      async getSession() { return { data: { session: session() }, error: null }; },
      onAuthStateChange(f) { listeners.push(f); return { data: { subscription: { unsubscribe() {} } } }; },
      async signInWithPassword({ email, password }) {
        const u = load().users.find((x) => x.email === email && x.password === password);
        if (!u) return err("Invalid login credentials");
        localStorage.setItem(SK, JSON.stringify({ user: { id: u.id, email } }));
        return { data: { session: session() }, error: null };
      },
      async signUp({ email, password, options }) {
        const db = load();
        if (db.users.some((x) => x.email === email)) return err("User already registered");
        const id = addUser(db, email, password, options?.data?.display_name);
        save(db);
        // "mocksb-confirm" = "1": giả lập Supabase đang bật xác nhận email (chưa có phiên ngay).
        if (localStorage.getItem("mocksb-confirm") === "1") return { data: { session: null, user: { id } }, error: null };
        localStorage.setItem(SK, JSON.stringify({ user: { id, email } }));
        return { data: { session: session(), user: { id } }, error: null };
      },
      async resend() { localStorage.setItem("mocksb-resent", String(1 + +(localStorage.getItem("mocksb-resent") || 0))); return { data: {}, error: null }; },
      async signOut() { localStorage.removeItem(SK); emit("SIGNED_OUT"); return { error: null }; },
      async resetPasswordForEmail() { return { data: {}, error: null }; },
      async updateUser() { return { data: {}, error: null }; },
    },
    from: (t) => new Query(t),
    async rpc(name, args) {
      const db = load();
      if (!uid()) return err("permission denied");
      try { const data = RPC[name](db, args); save(db); return { data: data ?? null, error: null }; }
      catch (e) { return err(e.message); }
    },
  };
}
