-- 0013a_admin_insights.sql — T5.6: A-01 Overview, A-05 Reports inbox, A-06 Students.
-- Staff-only SECURITY DEFINER aggregates (never return private study content), suspension, admin-only roles.

alter table profiles add column if not exists suspended_at timestamptz;
alter table material_reports add column if not exists resolution_note text, add column if not exists resolved_at timestamptz,
  add column if not exists resolved_by uuid references profiles(id);
alter table feedback add column if not exists resolution_note text;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- Roles: admin only. suspended_at: staff only. (DB owner / service_role may still do either.)
create or replace function protect_role() returns trigger
language plpgsql set search_path = public as $$
declare owner_session boolean := current_user in ('postgres', 'supabase_admin', 'service_role');
begin
  if new.role is distinct from old.role and not is_admin() and not owner_session then
    raise exception 'Not allowed to change role';
  end if;
  if new.suspended_at is distinct from old.suspended_at and not is_staff() and not owner_session then
    raise exception 'Not allowed to suspend';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.protect_role() from public, anon, authenticated;

-- ===== A-01 overview =====
create or replace function admin_overview() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  select jsonb_build_object(
    'pending', (select count(*) from materials where status = 'pending'),
    'open_reports', (select count(*) from material_reports where not resolved)
      + (select count(*) from feedback where category in ('incorrect_material','broken_document','ai_response') and status <> 'resolved'),
    'new_students', (select count(*) from profiles where role = 'student' and created_at >= now() - interval '7 days'),
    'buhari_questions', (select count(*) from chat_messages where role = 'user' and created_at >= now() - interval '7 days'),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'count', coalesce(c.n, 0)) order by d), '[]'::jsonb)
      from generate_series((now() at time zone 'utc')::date - 13, (now() at time zone 'utc')::date, interval '1 day') d
      left join (select (created_at at time zone 'utc')::date as day, count(*) n from activity_events
                 where type = 'material_opened' and created_at >= now() - interval '15 days' group by 1) c on c.day = d::date),
    'top', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select m.id, m.title, count(*) as opens from activity_events e join materials m on m.id = e.ref_id
        where e.type = 'material_opened' and e.created_at >= now() - interval '14 days'
        group by m.id, m.title order by count(*) desc, m.title limit 5) t),
    'recent', (select coalesce(jsonb_agg(jsonb_build_object('kind', k, 'text', txt, 'at', at, 'link', lnk) order by at desc), '[]'::jsonb) from (
        (select 'approval' k, 'Approved "' || coalesce(a.details->>'title', 'a material') || '"' txt, a.created_at at, '/admin/library' lnk
           from audit_log a where a.action = 'material.approved' order by a.created_at desc limit 5)
        union all
        (select 'report', 'Report: ' || left(rp.reason, 60), rp.created_at, '/admin/reports'
           from material_reports rp order by rp.created_at desc limit 5)
        union all
        (select 'signup', 'New student: ' || p.full_name, p.created_at, '/admin/students'
           from profiles p where p.role = 'student' order by p.created_at desc limit 5)
      ) u)
  ) into r;
  return r;
end $$;

-- ===== A-05 reports =====
create or replace function admin_reports(p_status text default 'open', p_kind text default 'all')
returns table (kind text, id uuid, material_id uuid, material_title text, reporter_id uuid, reporter_name text,
               reason text, details text, resolved boolean, resolution_note text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  select u.kind, u.id, u.material_id, u.material_title, u.reporter_id, u.reporter_name, u.reason, u.details, u.resolved, u.resolution_note, u.created_at
  from (
    select 'material'::text as kind, r.id, r.material_id, m.title as material_title, r.reporter_id, p.full_name as reporter_name,
           r.reason, r.details, r.resolved, r.resolution_note, r.created_at
      from material_reports r left join materials m on m.id = r.material_id left join profiles p on p.id = r.reporter_id
    union all
    select 'feedback'::text, f.id, f.material_id, m.title, f.user_id, p.full_name, f.category, f.message, f.status = 'resolved', f.resolution_note, f.created_at
      from feedback f left join materials m on m.id = f.material_id left join profiles p on p.id = f.user_id
      where f.category in ('incorrect_material','broken_document','ai_response')
  ) u
  where (p_kind = 'all' or u.kind = p_kind)
    and (p_status = 'all' or (p_status = 'open' and not u.resolved) or (p_status = 'resolved' and u.resolved))
  order by u.created_at desc limit 200;
end $$;

create or replace function resolve_report(p_kind text, p_id uuid, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_reporter uuid; v_material uuid; v_note text := nullif(btrim(coalesce(p_note, '')), '');
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if v_note is null then raise exception 'note_required'; end if;
  if p_kind = 'material' then
    update material_reports set resolved = true, resolution_note = v_note, resolved_at = now(), resolved_by = auth.uid()
      where id = p_id and not resolved returning reporter_id, material_id into v_reporter, v_material;
  elsif p_kind = 'feedback' then
    update feedback set status = 'resolved', resolution_note = v_note
      where id = p_id and status <> 'resolved' returning user_id, material_id into v_reporter, v_material;
  else raise exception 'bad_kind'; end if;
  if v_reporter is null then raise exception 'already_resolved'; end if;
  insert into audit_log (actor_id, action, entity, entity_id, details)
    values (auth.uid(), 'report.resolved', 'report', p_id, jsonb_build_object('kind', p_kind, 'note', v_note, 'material_id', v_material));
  insert into notifications (user_id, type, title, body, link)
    values (v_reporter, 'report_resolved', 'Your report was resolved', v_note, case when v_material is not null then '/materials/' || v_material end);
end $$;

-- ===== A-06 students =====
create or replace function admin_students(p_q text default '', p_dept uuid default null, p_level int default null,
                                         p_limit int default 25, p_offset int default 0)
returns table (id uuid, full_name text, email text, email_confirmed boolean, department text, level int, role user_role,
               joined_at timestamptz, suspended_at timestamptz, uploads bigint, reports bigint, total bigint)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  select p.id, p.full_name, u.email::text, u.email_confirmed_at is not null, d.name, p.level, p.role, p.created_at, p.suspended_at,
         (select count(*) from materials m where m.uploader_id = p.id),
         (select count(*) from material_reports r where r.reporter_id = p.id),
         count(*) over()
    from profiles p join auth.users u on u.id = p.id left join departments d on d.id = p.department_id
   where (coalesce(btrim(p_q), '') = '' or p.full_name ilike '%' || btrim(p_q) || '%' or u.email ilike '%' || btrim(p_q) || '%')
     and (p_dept is null or p.department_id = p_dept) and (p_level is null or p.level = p_level)
   order by p.created_at desc
   limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0);
end $$;

create or replace function set_suspended(p_user uuid, p_suspend boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_role user_role;
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'self'; end if;
  select role into v_role from profiles where id = p_user;
  if v_role is null then raise exception 'not_found'; end if;
  if v_role <> 'student' and not is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  update profiles set suspended_at = case when p_suspend then now() else null end where id = p_user;
  insert into audit_log (actor_id, action, entity, entity_id, details)
    values (auth.uid(), case when p_suspend then 'student.suspended' else 'student.unsuspended' end, 'profile', p_user, '{}'::jsonb);
end $$;

create or replace function set_user_role(p_user uuid, p_role user_role) returns void
language plpgsql security definer set search_path = public as $$
declare v_old user_role;
begin
  if not is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_user = auth.uid() then raise exception 'self'; end if;
  select role into v_old from profiles where id = p_user;
  if v_old is null then raise exception 'not_found'; end if;
  update profiles set role = p_role where id = p_user;
  insert into audit_log (actor_id, action, entity, entity_id, details)
    values (auth.uid(), 'student.role_changed', 'profile', p_user, jsonb_build_object('before', v_old, 'after', p_role));
end $$;

-- Staff-only email lookup for resend-verification (email + confirmed flag only).
create or replace function admin_user_contact(p_user uuid)
returns table (email text, confirmed boolean)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query select u.email::text, u.email_confirmed_at is not null from auth.users u where u.id = p_user;
end $$;

revoke execute on function is_admin(), admin_overview(), admin_reports(text, text), resolve_report(text, uuid, text),
  admin_students(text, uuid, int, int, int), set_suspended(uuid, boolean), set_user_role(uuid, user_role), admin_user_contact(uuid) from public, anon;
grant execute on function is_admin(), admin_overview(), admin_reports(text, text), resolve_report(text, uuid, text),
  admin_students(text, uuid, int, int, int), set_suspended(uuid, boolean), set_user_role(uuid, user_role), admin_user_contact(uuid) to authenticated;
