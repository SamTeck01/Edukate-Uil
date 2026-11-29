-- T3.2/T3.3: stored AI summaries + Buhari chat history. RLS on every table.
create table if not exists ai_summaries (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references materials(id) on delete cascade,
  kind text not null check (kind in ('summary','simple')),
  content text not null,
  model text not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (material_id, kind)
);
alter table ai_summaries enable row level security;
-- Readable by anyone who can see the material (materials RLS applies inside the subquery). No direct writes.
create policy ai_summaries_read on ai_summaries for select to authenticated
  using (exists (select 1 from materials m where m.id = material_id));
create policy ai_summaries_staff_delete on ai_summaries for delete to authenticated using (is_staff());

-- Store a generated summary once. First writer wins; returns the stored content either way.
create or replace function save_ai_summary(p_material uuid, p_kind text, p_content text, p_model text)
returns text language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_kind not in ('summary','simple') or length(coalesce(p_content,'')) < 20 then raise exception 'invalid summary'; end if;
  if not exists (select 1 from materials m where m.id = p_material and m.ingest_status = 'ready'
                 and (m.status = 'approved' or m.uploader_id = auth.uid() or is_staff())) then
    raise exception 'material not available';
  end if;
  insert into ai_summaries (material_id, kind, content, model, created_by)
  values (p_material, p_kind, p_content, p_model, auth.uid()) on conflict (material_id, kind) do nothing;
  select content into v from ai_summaries where material_id = p_material and kind = p_kind;
  return v;
end $$;
revoke execute on function save_ai_summary(uuid, text, text, text) from public, anon;
grant execute on function save_ai_summary(uuid, text, text, text) to authenticated;

create table if not exists chat_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  material_id uuid not null references materials(id) on delete cascade,
  mode text not null default 'explain' check (mode in ('explain','guide')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chat_sessions_student_idx on chat_sessions (student_id, material_id, updated_at desc);
alter table chat_sessions enable row level security;
create policy chat_sessions_own_read on chat_sessions for select to authenticated using (student_id = auth.uid());
create policy chat_sessions_own_insert on chat_sessions for insert to authenticated
  with check (student_id = auth.uid() and exists (select 1 from materials m where m.id = material_id));
create policy chat_sessions_own_update on chat_sessions for update to authenticated using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy chat_sessions_own_delete on chat_sessions for delete to authenticated using (student_id = auth.uid());

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references chat_sessions(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (length(content) <= 20000),
  citations int[] not null default '{}',
  model text,
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_session_idx on chat_messages (session_id, created_at);
create index if not exists chat_messages_student_day_idx on chat_messages (student_id, created_at desc) where role = 'user';
alter table chat_messages enable row level security;
create policy chat_messages_own_read on chat_messages for select to authenticated using (student_id = auth.uid());
create policy chat_messages_own_insert on chat_messages for insert to authenticated
  with check (student_id = auth.uid() and exists (select 1 from chat_sessions s where s.id = session_id and s.student_id = auth.uid()));
create policy chat_messages_own_delete on chat_messages for delete to authenticated using (student_id = auth.uid());
