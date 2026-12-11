-- Kiểm tra chế độ bài kiểm tra (chạy sau test_policies.sql, dùng lại hàm t.ok / t.fails).
\set ON_ERROR_STOP on
\set QUIET on
\set T '00000000-0000-0000-0000-0000000000d1'
\set S1 '00000000-0000-0000-0000-0000000000e1'
\set S2 '00000000-0000-0000-0000-0000000000e2'

reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  (:'T', 'gv@example.com', '{"display_name":"Cô Giáo"}'),
  (:'S1', 'hv1@example.com', '{"display_name":"Học viên 1"}'),
  (:'S2', 'hv2@example.com', '{}');
insert into public.user_roles (user_id, role) values (:'T', 'teacher');

-- Đề mẫu: 3 câu (một đáp án, nhiều đáp án, nhập số), tổng 4 điểm.
create temp table exam_json as select $j${
  "course_id": "ai", "lesson_id": "m06w02-optimizers", "title": "Kiểm tra Optimizer",
  "time_limit_min": 10, "max_attempts": 1, "review_mode": "after_submit", "published": true,
  "questions": [
    {"id": "k1", "type": "single", "prompt": "1 + 1 = ?", "points": 2,
     "options": [{"text": "1", "correct": false, "why": "sai"}, {"text": "2", "correct": true, "why": "đúng"}],
     "explanation": "cộng"},
    {"id": "k2", "type": "multi", "prompt": "Số chẵn?",
     "options": [{"text": "2", "correct": true}, {"text": "3", "correct": false}, {"text": "4", "correct": true}]},
    {"id": "k3", "type": "numeric", "prompt": "0.8^4 * 70 = ?", "answer": 28.672, "tolerance": 0.001}
  ]}$j$::jsonb as j;
grant select on exam_json to authenticated;

-- ---------- Học viên không tạo được đề, không đọc được bảng ----------
select set_config('request.jwt.claim.sub', :'S1', false); set role authenticated;
select t.fails($$select public.exam_upsert((select j from exam_json))$$, 'học viên không tạo được bài kiểm tra');
select t.fails('select * from public.exam_questions', 'học viên không đọc thẳng được bảng câu hỏi/đáp án');
select t.fails('select * from public.exams', 'học viên không đọc thẳng được bảng bài kiểm tra');
select t.fails('select * from public.exam_answers', 'học viên không đọc thẳng được bảng câu trả lời');

-- ---------- Giáo viên tạo đề ----------
reset role; select set_config('request.jwt.claim.sub', :'T', false); set role authenticated;
select t.fails($$select public.exam_upsert((select j || '{"questions":[{"id":"x","type":"single","prompt":"?","options":[{"text":"a","correct":true},{"text":"b","correct":true}]}]}' from exam_json))$$,
  'câu một đáp án mà có 2 phương án đúng bị từ chối');
select t.fails($$select public.exam_upsert((select j || '{"questions":[{"id":"x","type":"numeric","prompt":"?"}]}' from exam_json))$$,
  'câu nhập số thiếu đáp án bị từ chối');
select t.fails($$select public.exam_upsert((select j || '{"title":"Nháp","questions":[]}' from exam_json))$$,
  'không mở bài kiểm tra rỗng');
create temp table ids (name text primary key, id uuid);
grant all on ids to authenticated;
insert into ids select 'exam', public.exam_upsert((select j from exam_json));
select t.ok((select (public.exam_admin_get((select id from ids where name = 'exam'))->'questions'->1->'options'->2->>'correct')::boolean),
  'giáo viên xem lại được đáp án để sửa');

-- ---------- Học viên 1 làm bài ----------
reset role; select set_config('request.jwt.claim.sub', :'S1', false); set role authenticated;
select t.ok(jsonb_array_length(public.exam_list('ai')) = 1, 'học viên thấy bài kiểm tra đã mở');
insert into ids select 'a1', public.exam_start((select id from ids where name = 'exam'));
select t.ok(public.exam_start((select id from ids where name = 'exam')) = (select id from ids where name = 'a1'), 'bấm Bắt đầu lần nữa thì tiếp tục lượt cũ');
select t.ok(public.exam_paper((select id from ids where name = 'a1'))::text !~ '(key_|correct|why|explanation)',
  'đề bài khi đang làm không chứa đáp án hay giải thích');
select t.ok(jsonb_array_length(public.exam_paper((select id from ids where name = 'a1'))->'questions') = 3, 'đề có đủ 3 câu');
select t.fails($$select public.exam_save((select id from ids where name = 'a1'), 'k1', '{5}', null)$$, 'chọn phương án không tồn tại bị từ chối');
select t.fails($$select public.exam_save((select id from ids where name = 'a1'), 'zzz', '{0}', null)$$, 'câu không tồn tại bị từ chối');
select public.exam_save((select id from ids where name = 'a1'), 'k1', '{0}', null);
select public.exam_save((select id from ids where name = 'a1'), 'k1', '{1}', null);          -- đổi ý: đúng
select public.exam_save((select id from ids where name = 'a1'), 'k2', '{2,0}', null);        -- đúng (thứ tự khác)
select public.exam_save((select id from ids where name = 'a1'), 'k3', null, 28.6725);       -- trong sai số

-- Học viên 2 không xem / sửa / nộp được bài của học viên 1
reset role; select set_config('request.jwt.claim.sub', :'S2', false); set role authenticated;
select t.fails($$select public.exam_paper((select id from ids where name = 'a1'))$$, 'học viên khác không xem được bài làm');
select t.fails($$select public.exam_save((select id from ids where name = 'a1'), 'k1', '{0}', null)$$, 'học viên khác không sửa được bài làm');
select t.fails($$select public.exam_submit((select id from ids where name = 'a1'))$$, 'học viên khác không nộp hộ được');

reset role; select set_config('request.jwt.claim.sub', :'S1', false); set role authenticated;
select t.ok((public.exam_submit((select id from ids where name = 'a1'))->>'score')::numeric = 4, 'chấm trên máy chủ: đúng cả 3 câu được 4/4 điểm');
select t.fails($$select public.exam_submit((select id from ids where name = 'a1'))$$, 'không nộp lại lần hai');
select t.fails($$select public.exam_save((select id from ids where name = 'a1'), 'k1', '{0}', null)$$, 'nộp rồi không sửa được');
select t.fails($$select public.exam_start((select id from ids where name = 'exam'))$$, 'hết số lần làm bài thì không bắt đầu lại được');
select t.ok((public.exam_paper((select id from ids where name = 'a1'))->>'review')::boolean
        and public.exam_paper((select id from ids where name = 'a1'))->'questions'->0->>'explanation' = 'cộng',
  'chế độ xem lại "sau khi nộp": nộp xong thấy đáp án và giải thích');

-- ---------- Học viên 2: hết giờ thì tự nộp, câu sai / bỏ trống không được điểm ----------
reset role; select set_config('request.jwt.claim.sub', :'S2', false); set role authenticated;
insert into ids select 'a2', public.exam_start((select id from ids where name = 'exam'));
select public.exam_save((select id from ids where name = 'a2'), 'k1', '{1}', null);
select public.exam_save((select id from ids where name = 'a2'), 'k2', '{0}', null);         -- thiếu một đáp án: sai
reset role;
update public.exam_attempts set deadline = now() - interval '1 minute' where id = (select id from ids where name = 'a2');
select set_config('request.jwt.claim.sub', :'S2', false); set role authenticated;
select t.fails($$select public.exam_save((select id from ids where name = 'a2'), 'k3', null, 28.672)$$, 'hết giờ thì không lưu được câu trả lời');
select t.ok((public.exam_paper((select id from ids where name = 'a2'))->'attempt'->>'score')::numeric = 2, 'hết giờ tự nộp; câu sai và bỏ trống không có điểm (2/4)');

-- ---------- Chế độ xem lại "sau khi đóng" ----------
reset role; select set_config('request.jwt.claim.sub', :'T', false); set role authenticated;
insert into ids select 'exam2', public.exam_upsert((select j || '{"title":"Lần 2","review_mode":"after_close","max_attempts":2,"closes_at":"2999-01-01T00:00:00Z"}' from exam_json));
reset role; select set_config('request.jwt.claim.sub', :'S1', false); set role authenticated;
insert into ids select 'b1', public.exam_start((select id from ids where name = 'exam2'));
select public.exam_submit((select id from ids where name = 'b1'));
select t.ok(not (public.exam_paper((select id from ids where name = 'b1'))->>'review')::boolean
        and public.exam_paper((select id from ids where name = 'b1'))::text !~ '(key_|explanation)',
  'chế độ "sau khi đóng": nộp rồi vẫn chưa thấy đáp án khi bài còn mở');
insert into ids select 'b2', public.exam_start((select id from ids where name = 'exam2'));
select t.ok((select attempt_no from public.exam_list('ai') l, jsonb_to_recordset(l) as x(id uuid, attempts jsonb),
             jsonb_to_recordset(x.attempts) as y(attempt_no int) where x.id = (select id from ids where name = 'exam2') order by attempt_no desc limit 1) = 2,
  'được làm lần 2 khi max_attempts = 2');

-- ---------- Giáo viên xem kết quả; không sửa câu hỏi khi đã có người làm ----------
reset role; select set_config('request.jwt.claim.sub', :'T', false); set role authenticated;
select t.ok(jsonb_array_length(public.exam_results((select id from ids where name = 'exam'))->'attempts') = 2, 'giáo viên thấy kết quả cả lớp');
select t.ok((public.exam_paper((select id from ids where name = 'a2'))->>'review')::boolean, 'giáo viên xem lại được bài làm của học viên');
select t.fails($$select public.exam_upsert((select j || jsonb_build_object('id', (select id from ids where name = 'exam')) from exam_json))$$,
  'đã có người làm thì không sửa được câu hỏi');
select public.exam_upsert((select (j - 'questions') || jsonb_build_object('id', (select id from ids where name = 'exam'), 'title', 'Đổi tên') from exam_json));
select t.ok((select x.title from jsonb_to_recordset(public.exam_list('ai')) as x(id uuid, title text) where x.id = (select id from ids where name = 'exam')) = 'Đổi tên',
  'vẫn sửa được tên, thời gian khi đã có người làm');

-- ---------- Bản nháp chỉ giáo viên thấy ----------
insert into ids select 'draft', public.exam_upsert((select j || '{"title":"Nháp","published":false}' from exam_json));
reset role; select set_config('request.jwt.claim.sub', :'S1', false); set role authenticated;
select t.ok(not exists (select 1 from jsonb_to_recordset(public.exam_list('ai')) as x(id uuid) where x.id = (select id from ids where name = 'draft')), 'học viên không thấy bản nháp');
select t.fails($$select public.exam_start((select id from ids where name = 'draft'))$$, 'học viên không làm được bản nháp');
select t.fails($$select public.exam_results((select id from ids where name = 'exam'))$$, 'học viên không xem được kết quả cả lớp');
select t.fails($$select public.exam_admin_get((select id from ids where name = 'exam'))$$, 'học viên không lấy được đề kèm đáp án');
select t.fails($$select public.exam_delete((select id from ids where name = 'exam'))$$, 'học viên không xoá được bài kiểm tra');

-- Bài chưa tới giờ mở
reset role; select set_config('request.jwt.claim.sub', :'T', false); set role authenticated;
insert into ids select 'later', public.exam_upsert((select j || '{"title":"Tuần sau","opens_at":"2999-01-01T00:00:00Z"}' from exam_json));
reset role; select set_config('request.jwt.claim.sub', :'S1', false); set role authenticated;
select t.fails($$select public.exam_start((select id from ids where name = 'later'))$$, 'chưa tới giờ mở thì không làm được');

-- Khách
reset role; select set_config('request.jwt.claim.sub', '', false); set role anon;
select t.fails($$select public.exam_list('ai')$$, 'khách không xem được danh sách bài kiểm tra');
reset role;
\echo 'TẤT CẢ KIỂM TRA BÀI KIỂM TRA ĐỀU ĐẠT'
