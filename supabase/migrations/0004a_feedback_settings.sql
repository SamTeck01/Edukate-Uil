-- S22 Feedback + S23 Settings. RLS: students only touch their own rows; staff may read feedback and deletion requests.

create table feedback (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  category text not null check (category in ('website_issue','incorrect_material','broken_document','ai_response','feature_suggestion','other')),
  message text not null check (char_length(btrim(message)) between 5 and 2000),
  material_id uuid references materials(id) on delete set null,
  page text check (page is null or char_length(page) <= 200),
  status text not null default 'new' check (status in ('new','reviewed','resolved')),
  created_at timestamptz not null default now()
);
create index feedback_user_idx on feedback(user_id, created_at desc);
create index feedback_status_idx on feedback(status, created_at desc);
alter table feedback enable row level security;
create policy feedback_insert on feedback for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'new');
create policy feedback_select on feedback for select to authenticated
  using (user_id = (select auth.uid()) or is_staff());
create policy feedback_staff_update on feedback for update to authenticated
  using (is_staff()) with check (is_staff());

create table user_settings (
  user_id uuid primary key references profiles(id) on delete cascade,
  notify_new_materials boolean not null default true,
  notify_upload_updates boolean not null default true,
  notify_exam boolean not null default true,
  notify_flashcards boolean not null default false,
  notify_daily boolean not null default false,
  weekly_goal smallint not null default 5 check (weekly_goal between 1 and 30),
  focus_minutes smallint not null default 25 check (focus_minutes in (15, 25, 45)),
  buhari_mode text not null default 'explain' check (buhari_mode in ('explain', 'guide')),
  updated_at timestamptz not null default now()
);
alter table user_settings enable row level security;
create policy settings_select on user_settings for select to authenticated using (user_id = (select auth.uid()));
create policy settings_insert on user_settings for insert to authenticated with check (user_id = (select auth.uid()));
create policy settings_update on user_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Account deletion is a request only; staff process it (no service key on the client).
create table deletion_requests (
  user_id uuid primary key references profiles(id) on delete cascade,
  requested_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending','done'))
);
alter table deletion_requests enable row level security;
create policy deletion_select on deletion_requests for select to authenticated using (user_id = (select auth.uid()) or is_staff());
create policy deletion_insert on deletion_requests for insert to authenticated with check (user_id = (select auth.uid()) and status = 'pending');
create policy deletion_cancel on deletion_requests for delete to authenticated using (user_id = (select auth.uid()) and status = 'pending');
