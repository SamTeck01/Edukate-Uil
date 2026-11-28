-- 0001a_hardening.sql — fixes from the Supabase security advisor after 0001.
-- Pin search_path on functions that lacked it.
alter function public.protect_role() set search_path = public;
alter function public.find_similar_materials(uuid, material_type, text) set search_path = public;
-- Trigger-only functions must not be callable through /rest/v1/rpc.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_useful_count() from public, anon, authenticated;
revoke execute on function public.protect_role() from public, anon, authenticated;
-- Kept on purpose: is_staff() stays executable — RLS policies call it for every
-- role, and it only reveals whether the caller themself is staff.
-- Kept on purpose: pg_trgm in public (moving it would require re-creating the trigram indexes).
