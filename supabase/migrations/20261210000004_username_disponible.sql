-- =====================================================================
-- GIROK · Migración 004 · Comprobar si un username está libre
-- Devuelve solo true/false: no expone ningún dato de los perfiles.
-- =====================================================================
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select lower(p_username) ~ '^[a-z0-9_]{3,20}$'
     and not exists (
       select 1 from public.profiles where username = lower(p_username)
     );
$$;

revoke execute on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;
