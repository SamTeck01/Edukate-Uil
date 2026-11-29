-- 0014a_announcements_buhari_health.sql — T5.7: A-07 Announcements, A-08 Buhari health.
-- Writes go through staff-only SECURITY DEFINER functions. Buhari health returns aggregates only (never chat text).

create table announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 120),
  body text not null check (length(body) between 3 and 1000),
  audience text not null check (audience in ('all','department','level')),
  department_id uuid references departments(id),
  level int check (level in (100,200,300,400,500)),
  scheduled_for timestamptz,
  status text not null default 'scheduled' check (status in ('scheduled','sent','archived')),
  sent_at timestamptz,
  recipients int not null default 0,
  created_by uuid not null references profiles(id),
  created_at timestamptz not null default now(),
  archived_at timestamptz,
  check ((audience <> 'department' or department_id is not null) and (audience <> 'level' or level is not null))
);
create index announcements_status_idx on announcements(status, created_at desc);
alter table announcements enable row level security;
create policy ann_staff_read on announcements for select using (is_staff());
-- Students read only sent announcements aimed at them (own profile row is readable to them).
create policy ann_student_read on announcements for select using (
  status = 'sent' and (
    audience = 'all'
    or exists (select 1 from profiles p where p.id = auth.uid()
      and ((announcements.audience = 'department' and p.department_id = announcements.department_id)
        or (announcements.audience = 'level' and p.level = announcements.level)))
  )
);
-- no insert/update/delete policies: see the functions below.

-- Internal: fan out in-app notifications and mark sent. Not callable by clients.
create or replace function deliver_announcement(p_id uuid) returns int
language plpgsql security definer set search_path = public as $$
declare a announcements%rowtype; n int;
begin
  select * into a from announcements where id = p_id and status = 'scheduled' for update;
  if not found then return 0; end if;
  insert into notifications (user_id, type, title, body, link)
  select p.id, 'announcement', a.title, a.body, '/notifications' from profiles p
  where p.suspended_at is null and (
    a.audience = 'all' or (a.audience = 'department' and p.department_id = a.department_id) or (a.audience = 'level' and p.level = a.level));
  get diagnostics n = row_count;
  update announcements set status = 'sent', sent_at = now(), recipients = n where id = p_id;
  return n;
end $$;
revoke execute on function deliver_announcement(uuid) from public, anon, authenticated;

-- Delivers any scheduled announcements that are due. Idempotent and safe for any signed-in user to trigger.
create or replace function deliver_due_announcements() returns int
language plpgsql security definer set search_path = public as $$
declare r record; total int := 0;
begin
  if auth.uid() is null then return 0; end if;
  for r in select id from announcements where status = 'scheduled' and scheduled_for is not null and scheduled_for <= now() order by scheduled_for loop
    total := total + deliver_announcement(r.id);
  end loop;
  return total;
end $$;

create or replace function create_announcement(p_title text, p_body text, p_audience text, p_department uuid, p_level int, p_scheduled timestamptz)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_sent int := 0; v_now boolean := (p_scheduled is null or p_scheduled <= now());
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into announcements (title, body, audience, department_id, level, scheduled_for, created_by)
  values (trim(p_title), trim(p_body), p_audience,
          case when p_audience = 'department' then p_department end,
          case when p_audience = 'level' then p_level end,
          case when v_now then null else p_scheduled end, auth.uid())
  returning id into v_id;
  if v_now then v_sent := deliver_announcement(v_id); end if;
  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), case when v_now then 'announcement.sent' else 'announcement.scheduled' end, 'announcement', v_id,
          jsonb_build_object('title', trim(p_title), 'audience', p_audience, 'recipients', v_sent));
  return jsonb_build_object('id', v_id, 'sent', v_now, 'recipients', v_sent);
end $$;

create or replace function archive_announcement(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  update announcements set status = 'archived', archived_at = now() where id = p_id and status <> 'archived';
  if not found then raise exception 'not_found'; end if;
  insert into audit_log (actor_id, action, entity, entity_id) values (auth.uid(), 'announcement.archived', 'announcement', p_id);
end $$;

-- ===== A-08 Buhari health: counts only =====
create or replace function admin_buhari_health() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  select jsonb_build_object(
    'chats_7', (select count(*) from chat_sessions where created_at >= now() - interval '7 days'),
    'chats_30', (select count(*) from chat_sessions where created_at >= now() - interval '30 days'),
    'questions_7', (select count(*) from chat_messages where role = 'user' and created_at >= now() - interval '7 days'),
    'questions_30', (select count(*) from chat_messages where role = 'user' and created_at >= now() - interval '30 days'),
    'answers_7', (select count(*) from chat_messages where role = 'assistant' and created_at >= now() - interval '7 days'),
    'answers_30', (select count(*) from chat_messages where role = 'assistant' and created_at >= now() - interval '30 days'),
    'uncited_7', (select count(*) from chat_messages where role = 'assistant' and cardinality(citations) = 0 and created_at >= now() - interval '7 days'),
    'uncited_30', (select count(*) from chat_messages where role = 'assistant' and cardinality(citations) = 0 and created_at >= now() - interval '30 days'),
    'top', (select coalesce(jsonb_agg(t), '[]'::jsonb) from (
        select m.id, m.title, count(*) as questions from chat_messages cm
        join chat_sessions s on s.id = cm.session_id join materials m on m.id = s.material_id
        where cm.role = 'user' and cm.created_at >= now() - interval '30 days'
        group by m.id, m.title order by count(*) desc, m.title limit 5) t)
  ) into r;
  return r;
end $$;

create or replace function admin_unindexed_materials()
returns table (id uuid, title text, course_code text, ingest_status text, ingest_error text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
  select m.id, m.title, c.code, m.ingest_status, m.ingest_error
  from materials m join courses c on c.id = m.course_id
  where m.status = 'approved' and m.deleted_at is null
    and not exists (select 1 from material_chunks k where k.material_id = m.id)
  order by m.title limit 100;
end $$;

revoke execute on function deliver_due_announcements(), create_announcement(text, text, text, uuid, int, timestamptz), archive_announcement(uuid),
  admin_buhari_health(), admin_unindexed_materials() from public, anon;
grant execute on function deliver_due_announcements(), create_announcement(text, text, text, uuid, int, timestamptz), archive_announcement(uuid),
  admin_buhari_health(), admin_unindexed_materials() to authenticated;

-- Admins may hard-delete an announcement row (history normally uses archive; this also lets test data be cleaned up).
create policy ann_admin_delete on announcements for delete using (is_admin());
