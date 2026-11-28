-- 0001c_library_search.sql — library search (S07). SECURITY INVOKER: RLS still applies.
-- Case-insensitive; tolerant of spacing in course codes ("chm301" = "CHM 301") and of small spelling slips (pg_trgm).
create index if not exists courses_code_nospace_trgm on courses using gin ((replace(lower(code), ' ', '')) gin_trgm_ops);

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
    select m.*, c.code, c.title as ctitle, c.level as clevel, c.semester as csem,
      case when (select q from params) is null then 0 else greatest(
        ts_rank(m.search, websearch_to_tsquery('english', (select q from params))),
        word_similarity((select q from params), m.title),
        case when replace(lower(c.code), ' ', '') like '%' || (select qn from params) || '%' then 1 else 0 end,
        word_similarity((select q from params), c.title)
      ) end as score
    from materials m join courses c on c.id = m.course_id
    where m.status = 'approved'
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
      or word_similarity((select q from params), h.title) > 0.4
      or word_similarity((select q from params), h.ctitle) > 0.4
  )
  select id, title, material_type, academic_session, created_at, is_verified, useful_count, course_id, code, ctitle, clevel, csem,
    count(*) over () as total_count
  from matched
  order by
    case when p_sort = 'useful' then useful_count end desc nulls last,
    created_at desc, id
  limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
$$;

create or replace function library_sessions() returns table (academic_session text)
language sql stable security invoker set search_path = public as $$
  select distinct m.academic_session from materials m
  where m.status = 'approved' and m.academic_session is not null order by 1 desc;
$$;

revoke execute on function search_materials from anon;
revoke execute on function library_sessions from anon;
