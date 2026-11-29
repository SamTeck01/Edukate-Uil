-- 0005a_courses_admin.sql — T2.8 A-04 courses & departments admin + exam timetable.
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

alter table courses add column archived_at timestamptz;
alter table departments add column archived_at timestamptz;

-- duplicate codes / names rejected regardless of case and spacing
create unique index courses_code_norm_uidx on courses (lower(regexp_replace(code, '\s', '', 'g')));
create unique index departments_name_norm_uidx on departments (lower(btrim(name)));

-- course management is admin-only (moderators keep read access)
drop policy course_staff on courses;
drop policy dept_staff on departments;
create policy course_admin_write on courses for all using (is_admin()) with check (is_admin());
create policy dept_admin_write on departments for all using (is_admin()) with check (is_admin());

-- exams: student_id null = official date set by an admin
create table exams (
  id uuid primary key default uuid_generate_v4(),
  course_id uuid not null references courses(id) on delete cascade,
  student_id uuid references profiles(id) on delete cascade,
  exam_at timestamptz not null,
  created_at timestamptz not null default now()
);
create unique index exams_official_uidx on exams(course_id) where student_id is null;
create unique index exams_personal_uidx on exams(course_id, student_id) where student_id is not null;
alter table exams enable row level security;
create policy exams_read on exams for select using (auth.uid() is not null and (student_id is null or student_id = auth.uid()));
create policy exams_own_write on exams for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy exams_admin_official on exams for all using (student_id is null and is_admin()) with check (student_id is null and is_admin());
