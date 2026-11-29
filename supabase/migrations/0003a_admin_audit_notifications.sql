-- 0003a_admin_audit_notifications.sql — T2.6 admin shell + T2.7 review queue.
-- audit_log (staff-only, append-only), notifications (in-app, per user), review_queue() + review_material().

-- ===== audit_log =====
create table audit_log (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid not null references profiles(id),
  action text not null,                 -- e.g. material.approved
  entity text not null,                 -- e.g. material
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on audit_log(created_at desc);
create index audit_log_entity_idx on audit_log(entity, entity_id);
alter table audit_log enable row level security;
create policy audit_staff_read on audit_log for select using (is_staff());
create policy audit_staff_insert on audit_log for insert with check (is_staff() and actor_id = auth.uid());
-- no update/delete policies: the log is append-only.

-- ===== notifications =====
create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null,                   -- e.g. upload_approved
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on notifications(user_id, created_at desc);
alter table notifications enable row level security;
create policy notif_own_read on notifications for select using (user_id = auth.uid());
create policy notif_own_update on notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notif_staff_insert on notifications for insert with check (is_staff());
-- users may only change read_at
revoke update on notifications from anon, authenticated;
grant update (read_at) on notifications to authenticated;

-- ===== Review queue (staff only; invoker so RLS still applies) =====
create or replace function review_queue()
returns table (id uuid, title text, course_code text, uploader_name text, created_at timestamptz, updated_at timestamptz,
               resubmitted boolean, dup_count int, dup_best real)
language sql stable set search_path = public as $$
  select m.id, m.title, c.code, p.full_name, m.created_at, m.updated_at,
         (m.reviewed_at is not null), coalesce(d.n, 0)::int, coalesce(d.best, 0)::real
  from materials m
  join courses c on c.id = m.course_id
  left join profiles p on p.id = m.uploader_id
  left join lateral (
    select count(*) n, max(similarity(o.title, m.title)) best
    from materials o
    where o.id <> m.id and o.course_id = m.course_id and o.material_type = m.material_type
      and o.status in ('approved','pending') and similarity(o.title, m.title) > 0.4
  ) d on true
  where is_staff() and m.status = 'pending'
  order by m.updated_at asc, m.created_at asc;
$$;

-- ===== Review action: update + audit + notification in one transaction =====
create or replace function review_material(
  p_material uuid, p_decision text, p_note text default null, p_verified boolean default false,
  p_title text default null, p_course uuid default null, p_type material_type default null, p_session text default null)
returns text
language plpgsql set search_path = public as $$
declare
  old materials%rowtype;
  v_status material_status;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_title text;
begin
  if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_decision not in ('approve','correction','reject') then raise exception 'bad_decision'; end if;
  if p_decision <> 'approve' and v_note is null then raise exception 'note_required'; end if;
  select * into old from materials where id = p_material for update;
  if not found then raise exception 'not_found'; end if;
  if old.status <> 'pending' then raise exception 'already_reviewed'; end if;

  v_status := case p_decision when 'approve' then 'approved' when 'correction' then 'needs_correction' else 'rejected' end;
  v_title := coalesce(nullif(btrim(p_title), ''), old.title);
  update materials set
    title = v_title, course_id = coalesce(p_course, old.course_id), material_type = coalesce(p_type, old.material_type),
    academic_session = nullif(btrim(coalesce(p_session, '')), ''),
    status = v_status, reviewed_by = auth.uid(), reviewed_at = now(), review_feedback = v_note,
    is_verified = (p_decision = 'approve' and coalesce(p_verified, false)), updated_at = now()
  where id = p_material;

  insert into audit_log (actor_id, action, entity, entity_id, details) values (
    auth.uid(), 'material.' || v_status, 'material', p_material,
    jsonb_build_object('title', v_title, 'note', v_note, 'verified', (p_decision = 'approve' and coalesce(p_verified, false)),
      'before', jsonb_build_object('title', old.title, 'course_id', old.course_id, 'material_type', old.material_type, 'academic_session', old.academic_session)));

  if old.uploader_id is not null then
    insert into notifications (user_id, type, title, body, link) values (
      old.uploader_id,
      case p_decision when 'approve' then 'upload_approved' when 'correction' then 'upload_correction' else 'upload_rejected' end,
      case p_decision when 'approve' then 'Your upload was approved' when 'correction' then 'Your upload needs a correction' else 'Your upload was not approved' end,
      case p_decision when 'approve' then '“' || v_title || '” is now in the library.' || coalesce(' Note: ' || v_note, '')
           when 'correction' then '“' || v_title || '”: ' || v_note else '“' || v_title || '”: ' || v_note end,
      case p_decision when 'approve' then '/materials/' || p_material::text else '/my-uploads' end);
  end if;
  return v_status::text;
end $$;

revoke execute on function review_queue() from public, anon;
revoke execute on function review_material(uuid, text, text, boolean, text, uuid, material_type, text) from public, anon;
grant execute on function review_queue() to authenticated;
grant execute on function review_material(uuid, text, text, boolean, text, uuid, material_type, text) to authenticated;
