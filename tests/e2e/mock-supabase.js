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
        localStorage.setItem(SK, JSON.stringify({ user: { id, email } }));
        return { data: { session: session(), user: { id } }, error: null };
      },
      async signOut() { localStorage.removeItem(SK); emit("SIGNED_OUT"); return { error: null }; },
      async resetPasswordForEmail() { return { data: {}, error: null }; },
      async updateUser() { return { data: {}, error: null }; },
    },
    from: (t) => new Query(t),
    async rpc(name, args) {
      const db = load();
      if (!uid()) return err("permission denied");
      try { RPC[name](db, args); save(db); return { data: null, error: null }; }
      catch (e) { return err(e.message); }
    },
  };
}
