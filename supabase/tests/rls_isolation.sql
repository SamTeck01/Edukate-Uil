-- RLS isolation test (T0.2). Run against the database as a privileged role
-- (Supabase SQL editor / MCP / psql). Everything happens in a transaction that
-- is rolled back, so no test data remains. Raises an exception on any failure.
begin;

-- Two students (the auth trigger creates their profiles) and one course.
insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-a@test.local', '{"full_name":"Student A"}'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'rls-b@test.local', '{"full_name":"Student B"}');

-- B's private data: a pending upload, plus progress on an approved material.
insert into materials (id, title, course_id, material_type, file_path, file_name, file_size, mime_type, file_hash, uploader_id, status)
select '00000000-0000-0000-0000-0000000000b1', 'B pending', id, 'lecture_note', 'b/1.pdf', '1.pdf', 1, 'application/pdf', 'hash-b1', '00000000-0000-0000-0000-00000000000b', 'pending'
from courses limit 1;
insert into materials (id, title, course_id, material_type, file_path, file_name, file_size, mime_type, file_hash, uploader_id, status)
select '00000000-0000-0000-0000-0000000000b2', 'B approved', id, 'lecture_note', 'b/2.pdf', '2.pdf', 1, 'application/pdf', 'hash-b2', '00000000-0000-0000-0000-00000000000b', 'approved'
from courses limit 1;
insert into material_progress (student_id, material_id, status)
values ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b2', 'in_progress');

-- Act as student A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

do $$
declare n int;
begin
  select count(*) into n from profiles where id = '00000000-0000-0000-0000-00000000000b';
  if n <> 0 then raise exception 'FAIL: A can read B''s profile'; end if;

  select count(*) into n from profiles where id = '00000000-0000-0000-0000-00000000000a';
  if n <> 1 then raise exception 'FAIL: A cannot read own profile'; end if;

  select count(*) into n from material_progress where student_id = '00000000-0000-0000-0000-00000000000b';
  if n <> 0 then raise exception 'FAIL: A can read B''s progress'; end if;

  select count(*) into n from materials where id = '00000000-0000-0000-0000-0000000000b1';
  if n <> 0 then raise exception 'FAIL: A can read B''s pending material'; end if;

  select count(*) into n from materials where id = '00000000-0000-0000-0000-0000000000b2';
  if n <> 1 then raise exception 'FAIL: A cannot read an approved material'; end if;

  update profiles set full_name = 'hacked' where id = '00000000-0000-0000-0000-00000000000b';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL: A can update B''s profile'; end if;

  begin
    update profiles set role = 'admin' where id = '00000000-0000-0000-0000-00000000000a';
    raise exception 'FAIL: A can change own role';
  exception when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
  end;

  raise notice 'PASS: RLS isolation (7 checks)';
end $$;

rollback;
