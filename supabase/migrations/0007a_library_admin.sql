-- 0007a_library_admin.sql — T2.9 admin library: soft delete.
alter table materials add column deleted_at timestamptz;
alter table materials add column deleted_by uuid references profiles(id);

-- Soft-deleted materials are invisible to everyone except staff (students never see them, even their own uploads).
drop policy mat_read on materials;
create policy mat_read on materials for select using (
  is_staff() or (deleted_at is null and ((status = 'approved' and auth.uid() is not null) or uploader_id = auth.uid()))
);
-- A deleted file's hash may be uploaded again.
drop index materials_hash_unique;
create unique index materials_hash_unique on materials(file_hash) where status <> 'rejected' and deleted_at is null;
create index materials_deleted_idx on materials(deleted_at) where deleted_at is not null;

create or replace function search_materials(
  p_q text default null, p_department uuid default null, p_level int default null, p_semester semester_t default null,
  p_course uuid default null, p_type material_type default null, p_session text default null,
  p_sort text default 'newest', p_limit int default 20, p_offset int default 0
)
returns table (
  id uuid, title text, material_type material_type, academic_session text, created_at timestamptz,
  is_verified boolean, useful_count int, course_id uuid, course_code text, course_title text, level int,
  semester semester_t, total_count bigint
)
language sql stable security invoker set search_path = public as $$
  with params as (
    select nullif(trim(p_q), '') as q, replace(lower(coalesce(trim(p_q), '')), ' ', '') as qn
  ), hits as (
    select m.*, c.code, c.title as ctitle, c.level as clevel, c.semester as csem
    from materials m join courses c on c.id = m.course_id
    where m.status = 'approved' and m.deleted_at is null
      and (p_department is null or c.department_id = p_department)
      and (p_level is null or c.level = p_level)
      and (p_semester is null or c.semester = p_semester)
      and (p_course is null or m.course_id = p_course)
      and (p_type is null or m.material_type = p_type)
      and (p_session is null or m.academic_session = p_session)
  ), matched as (
    select * from hits h where (select q from params) is null
      or h.search @@ websearch_to_tsquery('english', (select q from params))
      or replace(lower(h.code), ' ', '') like '%' || (select qn from params) || '%'
      or strict_word_similarity((select q from params), h.title) > 0.55
      or strict_word_similarity((select q from params), h.ctitle) > 0.55
  )
  select id, title, material_type, academic_session, created_at, is_verified, useful_count, course_id, code, ctitle, clevel, csem,
    count(*) over () as total_count
  from matched
  order by
    case when p_sort = 'useful' then useful_count end desc nulls last,
    created_at desc, id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
$$;
revoke execute on function search_materials from anon;

-- Exact-duplicate check ignores soft-deleted materials.
create or replace function material_by_hash(p_hash text)
returns table (id uuid, title text, status material_status, visible boolean)
language sql stable security definer set search_path = public as $$
  select case when m.status = 'approved' or m.uploader_id = auth.uid() then m.id end,
         case when m.status = 'approved' or m.uploader_id = auth.uid() then m.title end,
         m.status,
         (m.status = 'approved' or m.uploader_id = auth.uid())
  from materials m where m.file_hash = p_hash and m.status <> 'rejected' and m.deleted_at is null and auth.uid() is not null
  limit 1;
$$;
