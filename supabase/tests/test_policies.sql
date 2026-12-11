-- Kiểm tra phân quyền của schema.sql. Chạy bằng supabase/tests/run_local.sh.
-- Mỗi kiểm tra in "ok: ..."; sai một cái là dừng với lỗi.
\set ON_ERROR_STOP on
\set QUIET on
\set A '00000000-0000-0000-0000-00000000000a'
\set B '00000000-0000-0000-0000-00000000000b'
\set C '00000000-0000-0000-0000-00000000000c'

create schema t;
grant usage on schema t to anon, authenticated;
create function t.ok(cond boolean, name text) returns void language plpgsql as $$
begin
  if cond is distinct from true then raise exception 'FAIL: %', name; end if;
  raise notice 'ok: %', name;
end $$;
create function t.fails(q text, name text) returns void language plpgsql as $$
begin
  begin
    execute q;
  exception when others then
    raise notice 'ok: % (bị chặn: %)', name, sqlerrm;
    return;
  end;
  raise exception 'FAIL: % — lẽ ra phải bị chặn', name;
end $$;
grant execute on all functions in schema t to anon, authenticated;

-- ---------- Đăng ký 3 người ----------
insert into auth.users (id, email, raw_user_meta_data) values
  (:'A', 'a@example.com', '{"display_name":"An"}'),
  (:'B', 'b@example.com', '{}'),
  (:'C', 'c@example.com', '{}');
select t.ok((select count(*) from public.profiles) = 3, 'đăng ký tạo hồ sơ');
select t.ok((select count(*) from public.user_roles where role = 'student') = 3, 'người mới có vai trò student');
select t.ok((select display_name from public.profiles where id = :'A') = 'An', 'lưu tên hiển thị khi đăng ký');

-- Admin đầu tiên được gán bằng SQL Editor (quyền postgres), như hướng dẫn.
insert into public.user_roles (user_id, role) values (:'A', 'admin');

-- ---------- Khách chưa đăng nhập ----------
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select t.fails('select * from public.profiles', 'khách không đọc được profiles');
select t.fails('select public.record_answer(''ai'',''l'',''q'',true)', 'khách không ghi được kết quả');

-- ---------- B là học viên ----------
reset role; select set_config('request.jwt.claim.sub', :'B', false); set role authenticated;
select t.ok((select count(*) from public.profiles) = 1, 'học viên chỉ thấy hồ sơ của mình');
select t.fails($$insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'admin')$$, 'học viên không tự thêm vai trò');
select t.fails($$select public.set_user_role('00000000-0000-0000-0000-00000000000b', 'admin', true)$$, 'học viên không gọi được set_user_role');
select t.fails($$update public.profiles set active_role = 'admin' where id = '00000000-0000-0000-0000-00000000000b'$$, 'không chuyển sang vai trò mình không có');
select t.fails($$update public.profiles set email = 'x@x.com' where id = '00000000-0000-0000-0000-00000000000b'$$, 'không sửa được email');
update public.profiles set display_name = 'Bình' where id = :'B';
update public.profiles set display_name = 'hack' where id = :'C';
select public.record_answer('ai', 'm06w02-optimizers', 'q01', false);
select public.record_answer('ai', 'm06w02-optimizers', 'q01', true);
select public.record_answer('ai', 'm06w02-optimizers', 'q01', false);
select public.touch_lesson('ai', 'm06w02-optimizers', 'quiz');
select t.fails($$insert into public.quiz_results (user_id, course_id, lesson_id, question_id, correct) values ('00000000-0000-0000-0000-00000000000c','ai','l','q',true)$$, 'không ghi thẳng vào quiz_results');
select t.ok((select attempts from public.quiz_results where question_id = 'q01') = 3, 'đếm số lần làm');
select t.ok((select not correct and first_correct_at is not null from public.quiz_results where question_id = 'q01'), 'giữ kết quả mới nhất và lần đúng đầu tiên');

-- ---------- C là học viên khác ----------
reset role; select set_config('request.jwt.claim.sub', :'C', false); set role authenticated;
select public.record_answer('ai', 'm06w02-optimizers', 'q02', true);
select t.ok((select count(*) from public.quiz_results) = 1, 'học viên không thấy điểm người khác');
delete from public.quiz_results where user_id = :'B';
reset role;
select t.ok((select count(*) from public.quiz_results where user_id = :'B') = 1, 'học viên không xoá được điểm người khác');
select t.ok((select display_name from public.profiles where id = :'C') is null, 'học viên không sửa được hồ sơ người khác');
select t.ok((select display_name from public.profiles where id = :'B') = 'Bình', 'học viên sửa được tên của mình');

-- ---------- Chống spam (C ghi đã 1 lần ở trên) ----------
select set_config('request.jwt.claim.sub', :'C', false); set role authenticated;
select t.fails($$select public.record_answer('ai', '../x', 'q', true)$$, 'từ chối mã bài lạ');
select t.fails($$select public.record_answer('ai', 'l', repeat('q', 65), true)$$, 'từ chối mã câu quá dài');
select t.fails($$update public.profiles set display_name = repeat('x', 61) where id = '00000000-0000-0000-0000-00000000000c'$$, 'tên hiển thị tối đa 60 ký tự');
select t.fails('select public.write_guard(''answer'', 1)', 'không tự gọi được hàm đếm giới hạn');
select t.fails('select * from public.rate_limits', 'không đọc được bảng giới hạn');
select public.record_answer('ai', 'm06w02-optimizers', 'q' || i, true) from generate_series(1, 299) i;
select t.fails($$select public.record_answer('ai', 'm06w02-optimizers', 'q999', true)$$, 'quá 300 lần ghi/phút thì bị chặn');
reset role;
select t.ok((select count(*) from public.quiz_results where user_id = :'C') = 300, 'các lần ghi trong giới hạn vẫn được lưu');
update public.rate_limits set window_start = window_start - interval '1 minute' where user_id = :'C';
select set_config('request.jwt.claim.sub', :'C', false); set role authenticated;
select public.record_answer('ai', 'm06w02-optimizers', 'q999', true);
reset role;
select t.ok(exists (select 1 from public.quiz_results where user_id = :'C' and question_id = 'q999'), 'sang phút mới thì ghi tiếp được');
insert into public.quiz_results (user_id, course_id, lesson_id, question_id, correct)
  select :'C', 'ai', 'fill', 'f' || i, true from generate_series(1, 5000 - 301) i;
update public.rate_limits set window_start = window_start - interval '1 minute' where user_id = :'C';
select set_config('request.jwt.claim.sub', :'C', false); set role authenticated;
select public.record_answer('ai', 'm06w02-optimizers', 'q999', false);
select t.fails($$select public.record_answer('ai', 'm06w02-optimizers', 'new1', true)$$, 'đủ 5000 câu thì không thêm câu mới');
reset role;
select t.ok((select attempts from public.quiz_results where user_id = :'C' and question_id = 'q999') = 2, 'đủ 5000 câu vẫn cập nhật câu cũ được');
delete from public.quiz_results where user_id = :'C' and lesson_id <> 'm06w02-optimizers';
delete from public.quiz_results where user_id = :'C' and question_id <> 'q02';

-- ---------- A là admin ----------
select set_config('request.jwt.claim.sub', :'A', false); set role authenticated;
select t.ok((select count(*) from public.profiles) = 3, 'admin thấy mọi hồ sơ');
select public.set_user_role(:'B', 'teacher', true);
select t.ok((select count(*) from public.role_audit where target = :'B' and action = 'grant') = 1, 'gán vai trò có ghi nhật ký');
select t.fails($$select public.set_user_role('00000000-0000-0000-0000-00000000000a', 'admin', false)$$, 'không thu hồi admin cuối cùng');
select t.fails($$select public.set_user_role('00000000-0000-0000-0000-00000000000c', 'student', false)$$, 'không xoá vai trò duy nhất của một người');
select t.fails($$select public.set_user_role('00000000-0000-0000-0000-00000000000c', 'superuser', true)$$, 'không gán vai trò lạ');

-- ---------- B giờ là giáo viên ----------
reset role; select set_config('request.jwt.claim.sub', :'B', false); set role authenticated;
update public.profiles set active_role = 'teacher' where id = :'B';
select t.ok((select active_role from public.profiles where id = :'B') = 'teacher', 'chuyển sang vai trò mình có');
select t.ok((select count(*) from public.quiz_results) = 2, 'giáo viên thấy điểm mọi học viên');
select t.fails($$select public.set_user_role('00000000-0000-0000-0000-00000000000c', 'teacher', true)$$, 'giáo viên không gán được vai trò');
select t.ok((select count(*) from public.role_audit) = 0, 'giáo viên không thấy nhật ký vai trò');

-- ---------- Thu hồi vai trò đang dùng ----------
reset role; select set_config('request.jwt.claim.sub', :'A', false); set role authenticated;
select public.set_user_role(:'B', 'teacher', false);
reset role;
select t.ok((select active_role from public.profiles where id = :'B') = 'student', 'bị thu hồi vai trò đang dùng thì về student');
select t.ok((select count(*) from public.role_audit where target = :'B' and action = 'revoke') = 1, 'thu hồi có ghi nhật ký');

-- Hai admin thì thu hồi được một
select set_config('request.jwt.claim.sub', :'A', false); set role authenticated;
select public.set_user_role(:'C', 'admin', true);
select public.set_user_role(:'A', 'admin', false);
reset role;
select t.ok(not exists (select 1 from public.user_roles where user_id = :'A' and role = 'admin'), 'có admin khác thì thu hồi được admin');
\echo 'TẤT CẢ KIỂM TRA PHÂN QUYỀN ĐỀU ĐẠT'
