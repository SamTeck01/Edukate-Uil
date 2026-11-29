-- A5 focus sessions, A6 weekly goal (nullable = not set) + once-a-day in-app goal reminder.
alter table user_settings alter column weekly_goal drop not null;
alter table user_settings alter column weekly_goal drop default;
update user_settings set weekly_goal = null; -- old default 5 was never a student's choice

create table focus_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  material_id uuid references materials(id) on delete set null,
  started_at timestamptz not null,
  minutes smallint not null check (minutes between 0 and 600),
  completed boolean not null default false,
  created_at timestamptz not null default now()
);
create index focus_sessions_student_idx on focus_sessions(student_id, started_at desc);
alter table focus_sessions enable row level security;
create policy focus_select_own on focus_sessions for select to authenticated using (student_id = (select auth.uid()));
create policy focus_insert_own on focus_sessions for insert to authenticated with check (student_id = (select auth.uid()));
create policy focus_delete_own on focus_sessions for delete to authenticated using (student_id = (select auth.uid()));
revoke all on focus_sessions from anon;

alter table activity_events drop constraint if exists activity_events_type_check;
alter table activity_events add constraint activity_events_type_check
  check (type in ('material_opened','material_completed','quiz_submitted','flashcards_reviewed','upload_submitted','upload_approved','focus_completed'));

-- Called by the student's own dashboard visit. Creates at most one goal_reminder per Lagos day, only when behind pace.
create or replace function maybe_goal_reminder() returns boolean
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  goal int;
  lagos_now timestamp := (now() at time zone 'Africa/Lagos');
  day_start timestamptz := (date_trunc('day', lagos_now)) at time zone 'Africa/Lagos';
  week_start timestamptz := (date_trunc('week', lagos_now)) at time zone 'Africa/Lagos';
  done int;
  expected int;
begin
  if uid is null then return false; end if;
  select weekly_goal into goal from user_settings where user_id = uid;
  if goal is null then return false; end if;
  select count(*) into done from material_progress where student_id = uid and status = 'completed' and completed_at >= week_start;
  expected := floor(goal * extract(isodow from lagos_now) / 7.0);
  if done >= goal or done >= expected then return false; end if;
  if exists (select 1 from notifications where user_id = uid and type = 'goal_reminder' and created_at >= day_start) then return false; end if;
  insert into notifications(user_id, type, title, body, link)
  values (uid, 'goal_reminder', 'You''re behind on your weekly goal',
          done || ' of ' || goal || ' materials completed this week. Pick one up today.', '/my-learning');
  return true;
end $$;
revoke all on function maybe_goal_reminder() from public, anon;
grant execute on function maybe_goal_reminder() to authenticated;
