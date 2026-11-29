-- 0001g_role_bootstrap.sql — the role guard also blocked the database owner, so there was no way to create the
-- first moderator/admin. Roles may now change only by existing staff (via the app) or in a direct DB session
-- (postgres / service_role — never reachable by students through the API, where current_user is anon/authenticated).
create or replace function protect_role() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.role is distinct from old.role
     and not is_staff()
     and current_user not in ('postgres', 'supabase_admin', 'service_role') then
    raise exception 'Not allowed to change role';
  end if;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.protect_role() from public, anon, authenticated;
