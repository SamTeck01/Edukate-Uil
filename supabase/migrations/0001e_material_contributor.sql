-- 0001e_material_contributor.sql — S09 shows who contributed a material, but RLS hides other students'
-- profiles. This exposes ONLY the uploader's first name, ONLY for materials the caller may already see.
create or replace function material_contributor(p_material uuid) returns text
language sql stable security definer set search_path = public as $$
  select nullif(split_part(trim(p.full_name), ' ', 1), '')
  from materials m join profiles p on p.id = m.uploader_id
  where m.id = p_material and (m.status = 'approved' or m.uploader_id = auth.uid() or is_staff());
$$;
revoke execute on function material_contributor(uuid) from public, anon;
grant execute on function material_contributor(uuid) to authenticated;
