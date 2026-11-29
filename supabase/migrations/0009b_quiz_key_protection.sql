-- 0009b_quiz_key_protection.sql — students could read quiz answer keys (correct_index, explanation) through the API,
-- and could insert attempts with any score. Now: those columns are hidden from students; grading + saving happens in
-- submit_quiz(); answers/explanations are released only for the caller's own submitted attempt via quiz_answer_key().
revoke select on quiz_questions from anon, authenticated;
grant select (id, material_id, position, question, options, topic, page, created_at) on quiz_questions to authenticated;
revoke insert, update on quiz_attempts, quiz_attempt_answers from anon, authenticated;

create or replace function submit_quiz(p_material uuid, p_mode text, p_answers jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_att uuid; v_total int; v_correct int; v_found int;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if p_mode not in ('short','standard') then raise exception 'bad mode'; end if;
  if not exists (select 1 from materials m where m.id = p_material and m.deleted_at is null
                 and (m.status = 'approved' or m.uploader_id = auth.uid() or is_staff())) then
    raise exception 'material not available';
  end if;
  v_total := jsonb_array_length(p_answers);
  if v_total < 1 or v_total > (case p_mode when 'short' then 5 else 10 end) then raise exception 'bad answers'; end if;
  select count(distinct q.id) into v_found from jsonb_array_elements(p_answers) a
    join quiz_questions q on q.id = (a->>'questionId')::uuid and q.material_id = p_material;
  if v_found <> v_total then raise exception 'questions changed'; end if;
  select count(*) into v_correct from jsonb_array_elements(p_answers) a
    join quiz_questions q on q.id = (a->>'questionId')::uuid
    where nullif(a->>'chosen','') is not null and (a->>'chosen')::int = q.correct_index;
  insert into quiz_attempts (student_id, material_id, mode, total, correct, score_pct)
    values (auth.uid(), p_material, p_mode, v_total, v_correct, round(100.0 * v_correct / v_total)::int)
    returning id into v_att;
  insert into quiz_attempt_answers (attempt_id, question_id, position, chosen_index, is_correct)
    select v_att, q.id, (a.ord - 1)::int, nullif(a.v->>'chosen','')::int,
           coalesce(nullif(a.v->>'chosen','')::int = q.correct_index, false)
    from jsonb_array_elements(p_answers) with ordinality a(v, ord)
    join quiz_questions q on q.id = (a.v->>'questionId')::uuid;
  return v_att;
end;
$$;

create or replace function quiz_answer_key(p_attempt uuid)
returns table (question_id uuid, correct_index int, explanation text)
language sql stable security definer set search_path = public as $$
  select q.id, q.correct_index, q.explanation
  from quiz_attempts t join quiz_attempt_answers a on a.attempt_id = t.id join quiz_questions q on q.id = a.question_id
  where t.id = p_attempt and t.student_id = auth.uid();
$$;
revoke execute on function submit_quiz(uuid, text, jsonb) from public, anon;
revoke execute on function quiz_answer_key(uuid) from public, anon;
grant execute on function submit_quiz(uuid, text, jsonb) to authenticated;
grant execute on function quiz_answer_key(uuid) to authenticated;
