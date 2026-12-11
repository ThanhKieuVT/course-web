-- Giả lập phần Supabase có sẵn (schema auth, vai trò anon/authenticated) để chạy
-- schema.sql trên Postgres cục bộ. KHÔNG chạy file này trên Supabase thật.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (
  id uuid primary key,
  email text not null,
  raw_user_meta_data jsonb not null default '{}'
);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema public, auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;
-- Supabase mặc định cấp mọi quyền trên bảng mới cho anon/authenticated;
-- giả lập điều đó để kiểm tra schema.sql tự thu hồi đúng.
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on functions to anon, authenticated;
