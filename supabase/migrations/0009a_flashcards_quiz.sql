-- 0009a_flashcards_quiz.sql — T3.4 flashcards (+A4 spaced repetition) and T3.5 quiz.
-- Generated decks/questions: one set per material, shared by all students, readable when the material is readable.
-- Writes go through SECURITY DEFINER functions: seeding only if empty (any signed-in reader), replacing is staff-only.
create table flashcards (
  id uuid primary key default uuid_generate_v4(),
  material_id uuid not null references materials(id) on delete cascade,
  position int not null,
  front text not null check (char_length(front) between 1 and 600),
  back text not null check (char_length(back) between 1 and 1200),
  page int,
  created_at timestamptz not null default now(),
  unique (material_id, position)
);
create table quiz_questions (
  id uuid primary key default uuid_generate_v4(),
  material_id uuid not null references materials(id) on delete cascade,
  position int not null,
  question text not null check (char_length(question) between 1 and 600),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_index int not null check (correct_index between 0 and 3),
  explanation text not null,
  topic text not null,
  page int,
  created_at timestamptz not null default now(),
  unique (material_id, position)
);
create table flashcard_reviews (
  card_id uuid not null references flashcards(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  ease numeric(4,2) not null default 2.5 check (ease >= 1.3),
  interval_days int not null default 0 check (interval_days >= 0),
  reps int not null default 0,
  due_at timestamptz not null default now(),
  last_rating text not null check (last_rating in ('again','hard','good','easy')),
  updated_at timestamptz not null default now(),
  primary key (card_id, student_id)
);
create index flashcard_reviews_due_idx on flashcard_reviews(student_id, due_at);
create table quiz_attempts (
  id uuid primary key default uuid_generate_v4(),
  student_id uuid not null references profiles(id) on delete cascade,
  material_id uuid not null references materials(id) on delete cascade,
  mode text not null check (mode in ('short','standard')),
  total int not null check (total > 0),
  correct int not null check (correct >= 0),
  score_pct int not null check (score_pct between 0 and 100),
  created_at timestamptz not null default now()
);
create index quiz_attempts_student_idx on quiz_attempts(student_id, created_at desc);
create table quiz_attempt_answers (
  attempt_id uuid not null references quiz_attempts(id) on delete cascade,
  question_id uuid not null references quiz_questions(id) on delete cascade,
  position int not null,
  chosen_index int check (chosen_index between 0 and 3),
  is_correct boolean not null,
  primary key (attempt_id, question_id)
);

alter table flashcards enable row level security;
alter table quiz_questions enable row level security;
alter table flashcard_reviews enable row level security;
alter table quiz_attempts enable row level security;
alter table quiz_attempt_answers enable row level security;

create policy flashcards_read on flashcards for select using (auth.uid() is not null and exists (select 1 from materials m where m.id = material_id));
create policy quiz_questions_read on quiz_questions for select using (auth.uid() is not null and exists (select 1 from materials m where m.id = material_id));
create policy reviews_own_select on flashcard_reviews for select using (student_id = auth.uid());
create policy reviews_own_insert on flashcard_reviews for insert with check (student_id = auth.uid());
create policy reviews_own_update on flashcard_reviews for update using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy attempts_own_select on quiz_attempts for select using (student_id = auth.uid());
create policy attempts_own_insert on quiz_attempts for insert with check (student_id = auth.uid());
create policy attempt_answers_own_select on quiz_attempt_answers for select using (exists (select 1 from quiz_attempts a where a.id = attempt_id and a.student_id = auth.uid()));
create policy attempt_answers_own_insert on quiz_attempt_answers for insert with check (exists (select 1 from quiz_attempts a where a.id = attempt_id and a.student_id = auth.uid()));

-- Seed (or, for staff, replace) a material's generated set. Caller must be able to read an ingested material.
create or replace function save_flashcards(p_material uuid, p_cards jsonb, p_replace boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or not exists (select 1 from materials m where m.id = p_material and m.ingest_status = 'ready') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_replace then
    if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
    delete from flashcards where material_id = p_material;
  elsif exists (select 1 from flashcards where material_id = p_material) then return 0; end if;
  insert into flashcards (material_id, position, front, back, page)
  select p_material, (o.ord - 1)::int, c->>'front', c->>'back', nullif(c->>'page','')::int from jsonb_array_elements(p_cards) with ordinality o(c, ord);
  get diagnostics n = row_count;
  return n;
end $$;
create or replace function save_quiz_questions(p_material uuid, p_questions jsonb, p_replace boolean default false)
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or not exists (select 1 from materials m where m.id = p_material and m.ingest_status = 'ready') then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_replace then
    if not is_staff() then raise exception 'forbidden' using errcode = '42501'; end if;
    delete from quiz_questions where material_id = p_material;
  elsif exists (select 1 from quiz_questions where material_id = p_material) then return 0; end if;
  insert into quiz_questions (material_id, position, question, options, correct_index, explanation, topic, page)
  select p_material, (o.ord - 1)::int, c->>'question', c->'options', (c->>'correct_index')::int, c->>'explanation', c->>'topic', nullif(c->>'page','')::int
  from jsonb_array_elements(p_questions) with ordinality o(c, ord);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function save_flashcards(uuid, jsonb, boolean) from public, anon;
revoke execute on function save_quiz_questions(uuid, jsonb, boolean) from public, anon;
grant execute on function save_flashcards(uuid, jsonb, boolean) to authenticated;
grant execute on function save_quiz_questions(uuid, jsonb, boolean) to authenticated;

create policy attempts_own_delete on quiz_attempts for delete using (student_id = auth.uid());
