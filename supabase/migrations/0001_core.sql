-- 0001_core.sql — Edukate-UIl core schema (Priority 1 & 2)
create extension if not exists pg_trgm;
create extension if not exists "uuid-ossp";

-- ===== Enums =====
create type user_role as enum ('student','moderator','admin');
create type semester_t as enum ('first','second');
create type material_type as enum ('lecture_note','slides','past_question','handout','practical','other');
create type material_status as enum ('pending','approved','rejected','needs_correction');
create type progress_status as enum ('opened','in_progress','completed');

-- ===== Academic structure =====
create table departments (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table courses (
  id uuid primary key default uuid_generate_v4(),
  code text not null unique,              -- e.g. CHM 101
  title text not null,
  department_id uuid not null references departments(id),
  level int not null check (level in (100,200,300,400,500)),
  semester semester_t not null,
  description text,
  created_at timestamptz not null default now()
);
create index courses_dept_level_idx on courses(department_id, level);
create index courses_code_trgm on courses using gin (code gin_trgm_ops);
create index courses_title_trgm on courses using gin (title gin_trgm_ops);

-- ===== Profiles =====
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  department_id uuid references departments(id),
  level int check (level in (100,200,300,400,500)),
  avatar_url text,
  role user_role not null default 'student',
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('moderator','admin'));
$$;

-- Auto-create profile on signup (metadata passed from registration form)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, department_id, level)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name',''),
    nullif(new.raw_user_meta_data->>'department_id','')::uuid,
    nullif(new.raw_user_meta_data->>'level','')::int
  );
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- Students cannot change their own role
create or replace function protect_role() returns trigger
language plpgsql as $$
begin
  if new.role is distinct from old.role and not is_staff() then
    raise exception 'Not allowed to change role';
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger profiles_protect_role before update on profiles
  for each row execute function protect_role();

create table student_courses (
  student_id uuid not null references profiles(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (student_id, course_id)
);

-- ===== Materials =====
create table materials (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  description text,
  course_id uuid not null references courses(id),
  material_type material_type not null,
  academic_session text,                  -- e.g. 2025/2026
  file_path text not null,                -- storage path in bucket 'materials'
  file_name text not null,
  file_size bigint not null,
  mime_type text not null,
  file_hash text not null,                -- sha-256, exact duplicate detection
  page_count int,
  uploader_id uuid references profiles(id) on delete set null,
  status material_status not null default 'pending',
  review_feedback text,
  reviewed_by uuid references profiles(id),
  reviewed_at timestamptz,
  is_verified boolean not null default false,
  download_allowed boolean not null default true,
  useful_count int not null default 0,
  search tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title,'')), 'A') ||
    setweight(to_tsvector('english', coalesce(description,'')), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index materials_hash_unique on materials(file_hash) where status <> 'rejected';
create index materials_course_status_idx on materials(course_id, status);
create index materials_search_idx on materials using gin (search);
create index materials_title_trgm on materials using gin (title gin_trgm_ops);
create index materials_created_idx on materials(created_at desc);

create table material_votes (
  material_id uuid not null references materials(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (material_id, student_id)
);

create or replace function sync_useful_count() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update materials set useful_count =
    (select count(*) from material_votes where material_id = coalesce(new.material_id, old.material_id))
  where id = coalesce(new.material_id, old.material_id);
  return null;
end $$;
create trigger votes_sync after insert or delete on material_votes
  for each row execute function sync_useful_count();

create table material_reports (
  id uuid primary key default uuid_generate_v4(),
  material_id uuid not null references materials(id) on delete cascade,
  reporter_id uuid not null references profiles(id) on delete cascade,
  reason text not null,
  details text,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table material_progress (
  student_id uuid not null references profiles(id) on delete cascade,
  material_id uuid not null references materials(id) on delete cascade,
  status progress_status not null default 'opened',
  last_page int,
  first_opened_at timestamptz not null default now(),
  last_accessed_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (student_id, material_id)
);
create index progress_recent_idx on material_progress(student_id, last_accessed_at desc);

-- Likely-duplicate lookup used by the upload flow
create or replace function find_similar_materials(p_course uuid, p_type material_type, p_title text)
returns table (id uuid, title text, status material_status, similarity real)
language sql stable as $$
  select m.id, m.title, m.status, similarity(m.title, p_title)
  from materials m
  where m.course_id = p_course and m.material_type = p_type
    and m.status in ('approved','pending') and similarity(m.title, p_title) > 0.4
  order by 4 desc limit 5;
$$;

-- ===== Row Level Security =====
alter table departments enable row level security;
alter table courses enable row level security;
alter table profiles enable row level security;
alter table student_courses enable row level security;
alter table materials enable row level security;
alter table material_votes enable row level security;
alter table material_reports enable row level security;
alter table material_progress enable row level security;

-- Reference data: readable by everyone (landing/explore), writable by staff
create policy dept_read on departments for select using (true);
create policy dept_staff on departments for all using (is_staff()) with check (is_staff());
create policy course_read on courses for select using (true);
create policy course_staff on courses for all using (is_staff()) with check (is_staff());

-- Profiles: own row only (staff can read all)
create policy profile_read on profiles for select using (id = auth.uid() or is_staff());
create policy profile_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());

create policy sc_own on student_courses for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());

-- Materials: approved are public to signed-in users; own uploads in any status; staff see all
create policy mat_read on materials for select using (
  (status = 'approved' and auth.uid() is not null) or uploader_id = auth.uid() or is_staff()
);
create policy mat_insert on materials for insert with check (
  uploader_id = auth.uid() and status = 'pending'
);
-- Uploader can edit metadata only while pending / needs_correction; resubmission sets it back to pending
create policy mat_update_own on materials for update
  using (uploader_id = auth.uid() and status in ('pending','needs_correction'))
  with check (uploader_id = auth.uid() and status = 'pending');
create policy mat_staff on materials for all using (is_staff()) with check (is_staff());

create policy votes_own on material_votes for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy reports_insert on material_reports for insert with check (reporter_id = auth.uid());
create policy reports_read on material_reports for select using (reporter_id = auth.uid() or is_staff());
create policy progress_own on material_progress for all
  using (student_id = auth.uid()) with check (student_id = auth.uid());

-- ===== Storage =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('materials','materials', false, 26214400, array['application/pdf'])
on conflict (id) do nothing;

-- Upload into own folder: materials/<uid>/<file>
create policy storage_upload_own on storage.objects for insert
  with check (bucket_id = 'materials' and (storage.foldername(name))[1] = auth.uid()::text);
-- Reads go through server-generated signed URLs after checking the materials row.
create policy storage_read_staff_or_owner on storage.objects for select
  using (bucket_id = 'materials' and ((storage.foldername(name))[1] = auth.uid()::text or is_staff()));
