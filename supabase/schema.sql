-- =====================================================================
-- Đăng nhập, phân quyền và lưu tiến độ học cho web bài học.
-- Chạy một lần trong Supabase → SQL Editor (xem docs/HUONG-DAN-DANG-NHAP.md).
-- Chạy lại nhiều lần vẫn an toàn: mọi lệnh đều "if not exists" / "or replace".
--
-- Nguyên tắc: quyền được kiểm tra TRONG CƠ SỞ DỮ LIỆU (Row Level Security),
-- không dựa vào giao diện. Người dùng chỉ đọc/ghi được dữ liệu của chính mình;
-- giáo viên và admin đọc được tiến độ của mọi người; chỉ admin gán được vai trò,
-- và chỉ qua hàm set_user_role (có ghi nhật ký).
-- =====================================================================

-- ---------- Bảng ----------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null,
  display_name text,
  active_role  text not null default 'student',
  created_at   timestamptz not null default now()
);

create table if not exists public.user_roles (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       text not null check (role in ('student', 'teacher', 'admin')),
  granted_by uuid references public.profiles (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- Kết quả mới nhất của từng câu quiz, kèm số lần làm.
create table if not exists public.quiz_results (
  user_id          uuid not null references public.profiles (id) on delete cascade,
  course_id        text not null,
  lesson_id        text not null,
  question_id      text not null,
  correct          boolean not null,
  attempts         integer not null default 1 check (attempts >= 1),
  first_correct_at timestamptz,
  updated_at       timestamptz not null default now(),
  primary key (user_id, course_id, lesson_id, question_id)
);

-- Quá trình học: đã mở bài nào, bao nhiêu lần, lần cuối khi nào, đang ở tab nào.
create table if not exists public.lesson_visits (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  course_id text not null,
  lesson_id text not null,
  last_tab  text,
  visits    integer not null default 1,
  first_at  timestamptz not null default now(),
  last_at   timestamptz not null default now(),
  primary key (user_id, course_id, lesson_id)
);

-- Nhật ký gán/thu hồi vai trò (chỉ thêm, không sửa).
create table if not exists public.role_audit (
  id     bigint generated always as identity primary key,
  actor  uuid references public.profiles (id) on delete set null,
  target uuid references public.profiles (id) on delete set null,
  role   text not null,
  action text not null check (action in ('grant', 'revoke')),
  at     timestamptz not null default now()
);

-- ---------- Hàm kiểm tra vai trò (dùng trong policy) ----------
create or replace function public.has_role(r text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = r);
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role('teacher') or public.has_role('admin');
$$;

-- ---------- Người dùng mới: tạo hồ sơ + vai trò học viên ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''))
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'student')
  on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Vai trò đang dùng phải là vai trò mình có ----------
create or replace function public.check_active_role()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.user_roles where user_id = new.id and role = new.active_role) then
    raise exception 'Bạn không có vai trò "%"', new.active_role using errcode = '42501';
  end if;
  return new;
end $$;

drop trigger if exists profiles_active_role on public.profiles;
create trigger profiles_active_role before update of active_role on public.profiles
  for each row execute function public.check_active_role();

-- ---------- Gán / thu hồi vai trò (chỉ admin) ----------
create or replace function public.set_user_role(target uuid, r text, grant_it boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role('admin') then
    raise exception 'Chỉ admin được gán vai trò' using errcode = '42501';
  end if;
  if r not in ('student', 'teacher', 'admin') then
    raise exception 'Vai trò không hợp lệ: %', r using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = target) then
    raise exception 'Không tìm thấy người dùng' using errcode = 'P0002';
  end if;

  if grant_it then
    insert into public.user_roles (user_id, role, granted_by) values (target, r, auth.uid())
    on conflict do nothing;
    if found then insert into public.role_audit (actor, target, role, action) values (auth.uid(), target, r, 'grant'); end if;
  else
    if r = 'admin' and (select count(*) from public.user_roles where role = 'admin') <= 1
       and exists (select 1 from public.user_roles where user_id = target and role = 'admin') then
      raise exception 'Không thể thu hồi admin cuối cùng' using errcode = '42501';
    end if;
    if (select count(*) from public.user_roles where user_id = target) <= 1
       and exists (select 1 from public.user_roles where user_id = target and role = r) then
      raise exception 'Mỗi người phải còn ít nhất một vai trò' using errcode = '42501';
    end if;
    delete from public.user_roles where user_id = target and role = r;
    if found then
      insert into public.role_audit (actor, target, role, action) values (auth.uid(), target, r, 'revoke');
      -- nếu đang dùng đúng vai trò vừa bị thu hồi thì chuyển về vai trò còn lại
      update public.profiles p set active_role = (
        select role from public.user_roles where user_id = target
        order by case role when 'student' then 0 when 'teacher' then 1 else 2 end limit 1)
      where p.id = target and p.active_role = r;
    end if;
  end if;
end $$;

-- ---------- Chống spam ghi dữ liệu ----------
-- Mỗi người: tối đa p_max lần gọi một loại thao tác trong một phút.
create table if not exists public.rate_limits (
  user_id      uuid not null references public.profiles (id) on delete cascade,
  kind         text not null,
  window_start timestamptz not null,
  n            integer not null,
  primary key (user_id, kind)
);

create or replace function public.write_guard(p_kind text, p_max integer)
returns void language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  insert into public.rate_limits as r (user_id, kind, window_start, n)
  values (auth.uid(), p_kind, date_trunc('minute', now()), 1)
  on conflict (user_id, kind) do update set
    n = case when r.window_start = date_trunc('minute', now()) then r.n + 1 else 1 end,
    window_start = date_trunc('minute', now())
  returning n into v_n;
  if v_n > p_max then raise exception 'rate limit: quá nhiều thao tác, thử lại sau ít phút' using errcode = 'P0001'; end if;
end $$;

-- Mã khoá / bài / câu: chỉ chữ, số, '-', '_', '.'
create or replace function public.valid_code(s text, maxlen integer)
returns boolean language sql immutable as $$
  select s is not null and char_length(s) between 1 and maxlen and s ~ '^[A-Za-z0-9_.-]+$'
$$;

-- ---------- Ghi kết quả quiz và lượt học của chính mình ----------
create or replace function public.record_answer(p_course text, p_lesson text, p_question text, p_correct boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  if not (public.valid_code(p_course, 64) and public.valid_code(p_lesson, 128) and public.valid_code(p_question, 64)) then
    raise exception 'Mã khoá/bài/câu không hợp lệ' using errcode = '22023';
  end if;
  perform public.write_guard('answer', 300);
  if not exists (select 1 from public.quiz_results where user_id = auth.uid() and course_id = p_course
                   and lesson_id = p_lesson and question_id = p_question)
     and (select count(*) from public.quiz_results where user_id = auth.uid()) >= 5000 then
    raise exception 'Đã đạt giới hạn số câu lưu cho một tài khoản' using errcode = 'P0001';
  end if;
  insert into public.quiz_results (user_id, course_id, lesson_id, question_id, correct, first_correct_at)
  values (auth.uid(), p_course, p_lesson, p_question, p_correct, case when p_correct then now() end)
  on conflict (user_id, course_id, lesson_id, question_id) do update set
    correct = excluded.correct,
    attempts = public.quiz_results.attempts + 1,
    first_correct_at = coalesce(public.quiz_results.first_correct_at, excluded.first_correct_at),
    updated_at = now();
end $$;

create or replace function public.touch_lesson(p_course text, p_lesson text, p_tab text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  if not (public.valid_code(p_course, 64) and public.valid_code(p_lesson, 128)) then
    raise exception 'Mã khoá/bài không hợp lệ' using errcode = '22023';
  end if;
  perform public.write_guard('visit', 60);
  if not exists (select 1 from public.lesson_visits where user_id = auth.uid() and course_id = p_course and lesson_id = p_lesson)
     and (select count(*) from public.lesson_visits where user_id = auth.uid()) >= 1000 then
    raise exception 'Đã đạt giới hạn số bài lưu cho một tài khoản' using errcode = 'P0001';
  end if;
  insert into public.lesson_visits (user_id, course_id, lesson_id, last_tab)
  values (auth.uid(), p_course, p_lesson, left(coalesce(p_tab, ''), 32))
  on conflict (user_id, course_id, lesson_id) do update set
    last_tab = excluded.last_tab, last_at = now(),
    visits = public.lesson_visits.visits + case when public.lesson_visits.last_at < now() - interval '30 minutes' then 1 else 0 end;
end $$;

-- ---------- Row Level Security ----------
alter table public.profiles      enable row level security;
alter table public.user_roles    enable row level security;
alter table public.quiz_results  enable row level security;
alter table public.lesson_visits enable row level security;
alter table public.role_audit    enable row level security;
alter table public.rate_limits   enable row level security;  -- không có policy: không ai đọc/ghi trực tiếp

-- Tên hiển thị tối đa 60 ký tự (giao diện cũng giới hạn, nhưng chặn ở đây mới chắc)
do $$ begin
  alter table public.profiles add constraint display_name_len check (char_length(display_name) <= 60);
exception when duplicate_object then null; end $$;

drop policy if exists "profiles: xem của mình hoặc là staff" on public.profiles;
create policy "profiles: xem của mình hoặc là staff" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_staff());
drop policy if exists "profiles: sửa của mình" on public.profiles;
create policy "profiles: sửa của mình" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "roles: xem của mình hoặc là staff" on public.user_roles;
create policy "roles: xem của mình hoặc là staff" on public.user_roles
  for select to authenticated using (user_id = auth.uid() or public.is_staff());

drop policy if exists "quiz: xem của mình hoặc là staff" on public.quiz_results;
create policy "quiz: xem của mình hoặc là staff" on public.quiz_results
  for select to authenticated using (user_id = auth.uid() or public.is_staff());
drop policy if exists "quiz: xoá của mình (làm lại)" on public.quiz_results;
create policy "quiz: xoá của mình (làm lại)" on public.quiz_results
  for delete to authenticated using (user_id = auth.uid());

drop policy if exists "visits: xem của mình hoặc là staff" on public.lesson_visits;
create policy "visits: xem của mình hoặc là staff" on public.lesson_visits
  for select to authenticated using (user_id = auth.uid() or public.is_staff());

drop policy if exists "audit: admin xem" on public.role_audit;
create policy "audit: admin xem" on public.role_audit
  for select to authenticated using (public.has_role('admin'));

-- ---------- Quyền ở mức bảng/cột ----------
-- Khách (anon) không đọc gì. Người đăng nhập chỉ được đọc; ghi đi qua các hàm ở trên,
-- trừ: đổi tên hiển thị / vai trò đang dùng của chính mình, và xoá kết quả quiz của mình.
revoke all on public.profiles, public.user_roles, public.quiz_results, public.lesson_visits, public.role_audit from anon, authenticated;
grant select on public.profiles, public.user_roles, public.quiz_results, public.lesson_visits, public.role_audit to authenticated;
grant update (display_name, active_role) on public.profiles to authenticated;
grant delete on public.quiz_results to authenticated;

revoke all on function public.set_user_role(uuid, text, boolean) from public, anon;
revoke all on function public.record_answer(text, text, text, boolean) from public, anon;
revoke all on function public.touch_lesson(text, text, text) from public, anon;
grant execute on function public.set_user_role(uuid, text, boolean) to authenticated;
grant execute on function public.record_answer(text, text, text, boolean) to authenticated;
grant execute on function public.touch_lesson(text, text, text) to authenticated;
revoke all on public.rate_limits from anon, authenticated;
revoke all on function public.write_guard(text, integer) from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.check_active_role() from public, anon, authenticated;

-- =====================================================================
-- BÀI KIỂM TRA: đáp án chỉ nằm trong cơ sở dữ liệu, chấm điểm trên máy chủ.
-- Học viên/giáo viên KHÔNG đọc/ghi thẳng các bảng dưới đây; mọi thao tác đi qua
-- các hàm exam_* (kiểm tra quyền, thời gian, số lần làm). Không hàm nào trả đáp án
-- cho học viên trước khi họ nộp bài và trước khi giáo viên cho phép xem lại.
-- =====================================================================
create table if not exists public.exams (
  id             uuid primary key default gen_random_uuid(),
  course_id      text not null,
  lesson_id      text,
  title          text not null check (char_length(title) between 1 and 200),
  description    text not null default '' check (char_length(description) <= 5000),
  opens_at       timestamptz,
  closes_at      timestamptz,
  time_limit_min integer check (time_limit_min between 1 and 600),
  max_attempts   integer not null default 1 check (max_attempts between 1 and 20),
  review_mode    text not null default 'after_close' check (review_mode in ('after_submit', 'after_close', 'never')),
  published      boolean not null default false,
  created_by     uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  check (opens_at is null or closes_at is null or opens_at < closes_at)
);

create table if not exists public.exam_questions (
  exam_id       uuid not null references public.exams (id) on delete cascade,
  qid           text not null,
  position      integer not null,
  type          text not null check (type in ('single', 'multi', 'numeric')),
  prompt        text not null check (char_length(prompt) <= 5000),
  options       jsonb not null default '[]'::jsonb,   -- [{"text": "..."}]: phần học viên được thấy
  points        numeric not null default 1 check (points > 0 and points <= 100),
  key_choices   integer[],                            -- ĐÁP ÁN: chỉ số phương án đúng
  key_value     double precision,                     -- ĐÁP ÁN: câu nhập số
  key_tolerance double precision not null default 0 check (key_tolerance >= 0),
  option_whys   jsonb not null default '[]'::jsonb,   -- giải thích từng phương án (chỉ lộ khi xem lại)
  explanation   text not null default '',
  primary key (exam_id, qid)
);

create table if not exists public.exam_attempts (
  id           uuid primary key default gen_random_uuid(),
  exam_id      uuid not null references public.exams (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  attempt_no   integer not null,
  started_at   timestamptz not null default now(),
  deadline     timestamptz,
  submitted_at timestamptz,
  score        numeric,
  max_score    numeric,
  unique (exam_id, user_id, attempt_no)
);

create table if not exists public.exam_answers (
  attempt_id uuid not null references public.exam_attempts (id) on delete cascade,
  qid        text not null,
  choice     integer[],
  value      double precision,
  correct    boolean,
  updated_at timestamptz not null default now(),
  primary key (attempt_id, qid)
);

alter table public.exams          enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts  enable row level security;
alter table public.exam_answers   enable row level security;
revoke all on public.exams, public.exam_questions, public.exam_attempts, public.exam_answers from anon, authenticated;

-- Thời gian nộp muộn được chấp nhận do mạng chậm.
create or replace function public.exam_grace() returns interval language sql immutable as $$ select interval '15 seconds' $$;

create or replace function public.exam_status(e public.exams) returns text language sql stable as $$
  select case when not e.published then 'draft'
              when e.opens_at is not null and now() < e.opens_at then 'upcoming'
              when e.closes_at is not null and now() >= e.closes_at then 'closed'
              else 'open' end
$$;

-- Chấm một lượt làm bài (nội bộ). Gọi nhiều lần cũng chỉ chấm một lần.
create or replace function public.exam_grade_attempt(p_attempt uuid)
returns void language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts;
begin
  select * into a from public.exam_attempts where id = p_attempt for update;
  if not found or a.submitted_at is not null then return; end if;
  insert into public.exam_answers (attempt_id, qid)
    select a.id, q.qid from public.exam_questions q where q.exam_id = a.exam_id
  on conflict do nothing;
  update public.exam_answers ans set correct = case q.type
      when 'numeric' then coalesce(ans.value is not null and abs(ans.value - q.key_value) <= q.key_tolerance + 1e-12, false)
      else coalesce((select array_agg(x order by x) from unnest(ans.choice) x)
                    = (select array_agg(x order by x) from unnest(q.key_choices) x), false)
    end
  from public.exam_questions q
  where ans.attempt_id = a.id and q.exam_id = a.exam_id and q.qid = ans.qid;
  update public.exam_attempts set
    submitted_at = case when a.deadline is not null and now() > a.deadline then a.deadline else now() end,
    score = (select coalesce(sum(q.points), 0) from public.exam_answers ans
               join public.exam_questions q on q.exam_id = a.exam_id and q.qid = ans.qid
             where ans.attempt_id = a.id and ans.correct),
    max_score = (select coalesce(sum(points), 0) from public.exam_questions where exam_id = a.exam_id)
  where id = a.id;
end $$;

-- Tự nộp các lượt đã hết giờ (nội bộ).
create or replace function public.exam_close_expired(p_exam uuid, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.exam_attempts
           where submitted_at is null and deadline is not null and now() > deadline + public.exam_grace()
             and (p_exam is null or exam_id = p_exam) and (p_user is null or user_id = p_user)
  loop perform public.exam_grade_attempt(r.id); end loop;
end $$;

-- Danh sách bài kiểm tra của một khoá, kèm tình trạng làm bài của chính mình.
create or replace function public.exam_list(p_course text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare staff boolean := public.is_staff();
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  perform public.exam_close_expired(null, auth.uid());
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', e.id, 'course_id', e.course_id, 'lesson_id', e.lesson_id, 'title', e.title, 'description', e.description,
      'opens_at', e.opens_at, 'closes_at', e.closes_at, 'time_limit_min', e.time_limit_min,
      'max_attempts', e.max_attempts, 'review_mode', e.review_mode, 'published', e.published,
      'status', public.exam_status(e),
      'n_questions', (select count(*) from public.exam_questions q where q.exam_id = e.id),
      'max_score', (select coalesce(sum(points), 0) from public.exam_questions q where q.exam_id = e.id),
      'attempts', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'attempt_no', a.attempt_no,
                     'started_at', a.started_at, 'deadline', a.deadline, 'submitted_at', a.submitted_at,
                     'score', a.score, 'max_score', a.max_score) order by a.attempt_no)
                   from public.exam_attempts a where a.exam_id = e.id and a.user_id = auth.uid()), '[]'::jsonb)
    ) order by coalesce(e.opens_at, e.created_at) desc)
    from public.exams e
    where e.course_id = p_course and (e.published or staff)), '[]'::jsonb);
end $$;

-- Bắt đầu (hoặc tiếp tục) làm bài. Trả về id lượt làm.
create or replace function public.exam_start(p_exam uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare e public.exams; v_id uuid; n integer;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  perform public.exam_close_expired(p_exam, auth.uid());
  select * into e from public.exams where id = p_exam;
  if not found or not e.published then raise exception 'Không tìm thấy bài kiểm tra' using errcode = 'P0002'; end if;
  select id into v_id from public.exam_attempts where exam_id = p_exam and user_id = auth.uid() and submitted_at is null;
  if found then return v_id; end if;
  if public.exam_status(e) <> 'open' then raise exception 'Bài kiểm tra chưa mở hoặc đã đóng' using errcode = 'P0001'; end if;
  select count(*) into n from public.exam_attempts where exam_id = p_exam and user_id = auth.uid();
  if n >= e.max_attempts then raise exception 'Bạn đã dùng hết số lần làm bài' using errcode = 'P0001'; end if;
  insert into public.exam_attempts (exam_id, user_id, attempt_no, deadline)
  values (p_exam, auth.uid(), n + 1,
          case when e.time_limit_min is null then e.closes_at
               else least(coalesce(e.closes_at, 'infinity'::timestamptz), now() + make_interval(mins => e.time_limit_min)) end)
  returning id into v_id;
  return v_id;
end $$;

-- Đề bài của một lượt làm. Chỉ kèm đáp án/giải thích khi được phép xem lại.
create or replace function public.exam_paper(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts; e public.exams; review boolean;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  select * into a from public.exam_attempts where id = p_attempt;
  if not found or (a.user_id <> auth.uid() and not public.is_staff()) then
    raise exception 'Không tìm thấy lượt làm bài' using errcode = 'P0002';
  end if;
  if a.submitted_at is null and a.deadline is not null and now() > a.deadline + public.exam_grace() then
    perform public.exam_grade_attempt(a.id);
    select * into a from public.exam_attempts where id = p_attempt;
  end if;
  select * into e from public.exams where id = a.exam_id;
  review := a.submitted_at is not null and (public.is_staff() or e.review_mode = 'after_submit'
            or (e.review_mode = 'after_close' and e.closes_at is not null and now() >= e.closes_at));
  return jsonb_build_object(
    'now', now(), 'review', review,
    'exam', jsonb_build_object('id', e.id, 'title', e.title, 'description', e.description, 'course_id', e.course_id,
             'lesson_id', e.lesson_id, 'review_mode', e.review_mode, 'closes_at', e.closes_at, 'time_limit_min', e.time_limit_min),
    'attempt', jsonb_build_object('id', a.id, 'attempt_no', a.attempt_no, 'started_at', a.started_at, 'deadline', a.deadline,
             'submitted_at', a.submitted_at, 'score', a.score, 'max_score', a.max_score, 'mine', a.user_id = auth.uid()),
    'questions', coalesce((select jsonb_agg(
        jsonb_build_object('qid', q.qid, 'type', q.type, 'prompt', q.prompt, 'points', q.points, 'options', q.options,
                           'choice', ans.choice, 'value', ans.value)
        || case when review then jsonb_build_object('correct', ans.correct, 'key_choices', q.key_choices,
                 'key_value', q.key_value, 'key_tolerance', q.key_tolerance, 'option_whys', q.option_whys,
                 'explanation', q.explanation) else '{}'::jsonb end
        order by q.position)
      from public.exam_questions q left join public.exam_answers ans on ans.attempt_id = a.id and ans.qid = q.qid
      where q.exam_id = a.exam_id), '[]'::jsonb));
end $$;

-- Lưu một câu trả lời (lưu ngay khi chọn, nộp bài sau).
create or replace function public.exam_save(p_attempt uuid, p_qid text, p_choice integer[], p_value double precision)
returns void language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts; q public.exam_questions;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  perform public.write_guard('exam', 300);
  select * into a from public.exam_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'Không tìm thấy lượt làm bài' using errcode = 'P0002'; end if;
  if a.submitted_at is not null then raise exception 'Bài đã nộp, không sửa được nữa' using errcode = 'P0001'; end if;
  if a.deadline is not null and now() > a.deadline + public.exam_grace() then
    perform public.exam_grade_attempt(a.id);
    raise exception 'Đã hết giờ làm bài' using errcode = 'P0001';
  end if;
  select * into q from public.exam_questions where exam_id = a.exam_id and qid = p_qid;
  if not found then raise exception 'Câu hỏi không tồn tại' using errcode = '22023'; end if;
  if p_choice is not null and (cardinality(p_choice) > 20 or exists (
       select 1 from unnest(p_choice) x where x < 0 or x >= jsonb_array_length(q.options))) then
    raise exception 'Lựa chọn không hợp lệ' using errcode = '22023';
  end if;
  insert into public.exam_answers (attempt_id, qid, choice, value)
  values (a.id, p_qid, p_choice, p_value)
  on conflict (attempt_id, qid) do update set choice = excluded.choice, value = excluded.value, updated_at = now();
end $$;

-- Nộp bài: chấm ngay trên máy chủ.
create or replace function public.exam_submit(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập' using errcode = '42501'; end if;
  select * into a from public.exam_attempts where id = p_attempt and user_id = auth.uid();
  if not found then raise exception 'Không tìm thấy lượt làm bài' using errcode = 'P0002'; end if;
  if a.submitted_at is not null then raise exception 'Bài này đã nộp rồi' using errcode = 'P0001'; end if;
  perform public.exam_grade_attempt(a.id);
  select * into a from public.exam_attempts where id = p_attempt;
  return jsonb_build_object('score', a.score, 'max_score', a.max_score, 'submitted_at', a.submitted_at);
end $$;

-- ---------- Dành cho Giáo viên / Quản trị ----------
-- Tạo hoặc sửa bài kiểm tra. Câu hỏi theo định dạng quiz.json (có đáp án); chỉ lưu trong cơ sở dữ liệu.
create or replace function public.exam_upsert(p jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid := nullif(p->>'id', '')::uuid; q jsonb; o jsonb; i integer := 0; j integer;
        v_type text; v_opts jsonb; v_whys jsonb; v_keys integer[]; v_qid text; seen text[] := '{}';
begin
  if not public.is_staff() then raise exception 'Chỉ Giáo viên hoặc Quản trị được tạo bài kiểm tra' using errcode = '42501'; end if;
  if not public.valid_code(p->>'course_id', 64) then raise exception 'Mã khoá không hợp lệ' using errcode = '22023'; end if;
  if nullif(p->>'lesson_id', '') is not null and not public.valid_code(p->>'lesson_id', 128) then
    raise exception 'Mã bài không hợp lệ' using errcode = '22023';
  end if;
  if v_id is null then
    insert into public.exams (course_id, lesson_id, title, description, opens_at, closes_at, time_limit_min,
                              max_attempts, review_mode, published, created_by)
    values (p->>'course_id', nullif(p->>'lesson_id', ''), p->>'title', coalesce(p->>'description', ''),
            nullif(p->>'opens_at', '')::timestamptz, nullif(p->>'closes_at', '')::timestamptz,
            nullif(p->>'time_limit_min', '')::integer, coalesce(nullif(p->>'max_attempts', '')::integer, 1),
            coalesce(nullif(p->>'review_mode', ''), 'after_close'), coalesce((p->>'published')::boolean, false), auth.uid())
    returning id into v_id;
  else
    update public.exams set course_id = p->>'course_id', lesson_id = nullif(p->>'lesson_id', ''), title = p->>'title',
      description = coalesce(p->>'description', ''),
      opens_at = nullif(p->>'opens_at', '')::timestamptz, closes_at = nullif(p->>'closes_at', '')::timestamptz,
      time_limit_min = nullif(p->>'time_limit_min', '')::integer,
      max_attempts = coalesce(nullif(p->>'max_attempts', '')::integer, 1),
      review_mode = coalesce(nullif(p->>'review_mode', ''), 'after_close'),
      published = coalesce((p->>'published')::boolean, false), updated_at = now()
    where id = v_id;
    if not found then raise exception 'Không tìm thấy bài kiểm tra' using errcode = 'P0002'; end if;
  end if;

  if p ? 'questions' then
    if exists (select 1 from public.exam_attempts where exam_id = v_id) then
      raise exception 'Đã có học viên làm bài này nên không sửa câu hỏi được nữa. Hãy tạo bài kiểm tra mới.' using errcode = 'P0001';
    end if;
    if jsonb_typeof(p->'questions') is distinct from 'array' or jsonb_array_length(p->'questions') not between 1 and 200 then
      raise exception 'Cần từ 1 đến 200 câu hỏi' using errcode = '22023';
    end if;
    delete from public.exam_questions where exam_id = v_id;
    for q in select * from jsonb_array_elements(p->'questions') loop
      i := i + 1;
      v_qid := coalesce(nullif(q->>'id', ''), 'c' || i);
      v_type := q->>'type';
      if not public.valid_code(v_qid, 64) or v_qid = any(seen) then
        raise exception 'Câu %: mã câu "%" không hợp lệ hoặc bị trùng', i, v_qid using errcode = '22023';
      end if;
      seen := seen || v_qid;
      if v_type is null or v_type not in ('single', 'multi', 'numeric') then raise exception 'Câu %: loại câu phải là single, multi hoặc numeric', i using errcode = '22023'; end if;
      if coalesce(q->>'prompt', '') = '' then raise exception 'Câu %: thiếu đề bài', i using errcode = '22023'; end if;
      v_opts := '[]'::jsonb; v_whys := '[]'::jsonb; v_keys := null;
      if v_type = 'numeric' then
        if jsonb_typeof(q->'answer') is distinct from 'number' then raise exception 'Câu %: câu nhập số cần "answer" là một số', i using errcode = '22023'; end if;
      else
        if jsonb_typeof(q->'options') is distinct from 'array' or jsonb_array_length(q->'options') not between 2 and 10 then
          raise exception 'Câu %: cần từ 2 đến 10 phương án', i using errcode = '22023';
        end if;
        v_keys := '{}'; j := 0;
        for o in select * from jsonb_array_elements(q->'options') loop
          if coalesce(o->>'text', '') = '' then raise exception 'Câu %: phương án % trống', i, j + 1 using errcode = '22023'; end if;
          v_opts := v_opts || jsonb_build_array(jsonb_build_object('text', o->>'text'));
          v_whys := v_whys || jsonb_build_array(coalesce(o->>'why', ''));
          if coalesce((o->>'correct')::boolean, false) then v_keys := v_keys || j; end if;
          j := j + 1;
        end loop;
        if v_type = 'single' and cardinality(v_keys) <> 1 then raise exception 'Câu %: câu một đáp án cần đúng 1 phương án đúng', i using errcode = '22023'; end if;
        if v_type = 'multi' and cardinality(v_keys) < 1 then raise exception 'Câu %: cần ít nhất 1 phương án đúng', i using errcode = '22023'; end if;
      end if;
      insert into public.exam_questions (exam_id, qid, position, type, prompt, options, points, key_choices,
                                         key_value, key_tolerance, option_whys, explanation)
      values (v_id, v_qid, i, v_type, q->>'prompt', v_opts, coalesce((q->>'points')::numeric, 1), v_keys,
              (q->>'answer')::double precision, coalesce((q->>'tolerance')::double precision, 0), v_whys,
              coalesce(q->>'explanation', ''));
    end loop;
  end if;
  if not exists (select 1 from public.exam_questions where exam_id = v_id) and coalesce((p->>'published')::boolean, false) then
    raise exception 'Bài kiểm tra chưa có câu hỏi nên chưa mở cho học viên được' using errcode = '22023';
  end if;
  return v_id;
end $$;

-- Toàn bộ bài kiểm tra kèm đáp án (để sửa / xuất file), định dạng quiz.json.
create or replace function public.exam_admin_get(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare e public.exams;
begin
  if not public.is_staff() then raise exception 'Chỉ Giáo viên hoặc Quản trị' using errcode = '42501'; end if;
  select * into e from public.exams where id = p_exam;
  if not found then raise exception 'Không tìm thấy bài kiểm tra' using errcode = 'P0002'; end if;
  return to_jsonb(e) || jsonb_build_object(
    'has_attempts', exists (select 1 from public.exam_attempts where exam_id = p_exam),
    'questions', coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
        'id', q.qid, 'type', q.type, 'prompt', q.prompt, 'points', q.points, 'explanation', q.explanation,
        'answer', q.key_value, 'tolerance', case when q.type = 'numeric' then q.key_tolerance end,
        'options', case when q.type <> 'numeric' then (
           select jsonb_agg(jsonb_build_object('text', o.v->>'text', 'correct', (o.n - 1) = any(q.key_choices),
                                               'why', q.option_whys->>(o.n::int - 1)) order by o.n)
           from jsonb_array_elements(q.options) with ordinality o(v, n)) end)) order by q.position)
      from public.exam_questions q where q.exam_id = p_exam), '[]'::jsonb));
end $$;

-- Kết quả cả lớp của một bài kiểm tra.
create or replace function public.exam_results(p_exam uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'Chỉ Giáo viên hoặc Quản trị' using errcode = '42501'; end if;
  perform public.exam_close_expired(p_exam, null);
  return jsonb_build_object(
    'questions', coalesce((select jsonb_agg(jsonb_build_object('qid', qid, 'points', points) order by position)
                           from public.exam_questions where exam_id = p_exam), '[]'::jsonb),
    'attempts', coalesce((select jsonb_agg(jsonb_build_object(
        'id', a.id, 'user_id', a.user_id, 'email', pr.email, 'display_name', pr.display_name, 'attempt_no', a.attempt_no,
        'started_at', a.started_at, 'deadline', a.deadline, 'submitted_at', a.submitted_at, 'score', a.score, 'max_score', a.max_score,
        'answers', coalesce((select jsonb_object_agg(ans.qid, ans.correct) from public.exam_answers ans where ans.attempt_id = a.id), '{}'::jsonb))
        order by pr.email, a.attempt_no)
      from public.exam_attempts a join public.profiles pr on pr.id = a.user_id where a.exam_id = p_exam), '[]'::jsonb));
end $$;

create or replace function public.exam_delete(p_exam uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not (public.has_role('admin') or exists (select 1 from public.exams where id = p_exam and created_by = auth.uid() and public.is_staff())) then
    raise exception 'Chỉ Quản trị hoặc người tạo bài được xoá' using errcode = '42501';
  end if;
  delete from public.exams where id = p_exam;
end $$;

revoke all on function public.exam_grade_attempt(uuid) from public, anon, authenticated;
revoke all on function public.exam_close_expired(uuid, uuid) from public, anon, authenticated;
revoke all on function public.exam_list(text) from public, anon;
revoke all on function public.exam_start(uuid) from public, anon;
revoke all on function public.exam_paper(uuid) from public, anon;
revoke all on function public.exam_save(uuid, text, integer[], double precision) from public, anon;
revoke all on function public.exam_submit(uuid) from public, anon;
revoke all on function public.exam_upsert(jsonb) from public, anon;
revoke all on function public.exam_admin_get(uuid) from public, anon;
revoke all on function public.exam_results(uuid) from public, anon;
revoke all on function public.exam_delete(uuid) from public, anon;
grant execute on function public.exam_list(text), public.exam_start(uuid), public.exam_paper(uuid),
  public.exam_save(uuid, text, integer[], double precision), public.exam_submit(uuid), public.exam_upsert(jsonb),
  public.exam_admin_get(uuid), public.exam_results(uuid), public.exam_delete(uuid) to authenticated;
