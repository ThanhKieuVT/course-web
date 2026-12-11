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
