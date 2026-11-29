-- A8 activity feed. Own rows only; written by the student's own actions (best effort), never edited.
create table activity_events (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  type text not null check (type in ('material_opened','material_completed','quiz_submitted','flashcards_reviewed','upload_submitted','upload_approved')),
  ref_id uuid,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index activity_events_student_idx on activity_events(student_id, created_at desc);
alter table activity_events enable row level security;
create policy activity_select_own on activity_events for select to authenticated using (student_id = (select auth.uid()));
create policy activity_insert_own on activity_events for insert to authenticated with check (student_id = (select auth.uid()));
revoke all on activity_events from anon;
