-- 0001f_upload_duplicates.sql — exact-duplicate check for S10. Students can't see others' pending uploads (RLS),
-- but must still be stopped from re-uploading the same file. This reports THAT a copy exists, and only reveals
-- its id/title when the caller could open it anyway (approved, or their own).
create or replace function material_by_hash(p_hash text)
returns table (id uuid, title text, status material_status, visible boolean)
language sql stable security definer set search_path = public as $$
  select case when m.status = 'approved' or m.uploader_id = auth.uid() then m.id end,
         case when m.status = 'approved' or m.uploader_id = auth.uid() then m.title end,
         m.status,
         (m.status = 'approved' or m.uploader_id = auth.uid())
  from materials m where m.file_hash = p_hash and m.status <> 'rejected' and auth.uid() is not null
  limit 1;
$$;
revoke execute on function material_by_hash(text) from public, anon;
grant execute on function material_by_hash(text) to authenticated;
