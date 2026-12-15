-- =====================================================================
-- GIROK · Migración 005 · Perfiles: avatares y estadísticas públicas
-- Ejecutar DESPUÉS de la migración 004
-- =====================================================================

-- ---------------------------------------------------------------------
-- Estadísticas públicas de un perfil.
-- Devuelve SOLO conteos y promedios: nunca títulos ni notas de la
-- biblioteca. Si el perfil es privado, solo su dueño obtiene datos.
-- ---------------------------------------------------------------------
create or replace function public.get_profile_stats(p_username text)
returns table (
  total         bigint,
  reading       bigint,
  completed     bigint,
  plan_to_read  bigint,
  on_hold       bigint,
  dropped       bigint,
  chapters_read bigint,
  avg_rating    numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(e.id),
    count(e.id) filter (where e.status = 'reading'),
    count(e.id) filter (where e.status = 'completed'),
    count(e.id) filter (where e.status = 'plan_to_read'),
    count(e.id) filter (where e.status = 'on_hold'),
    count(e.id) filter (where e.status = 'dropped'),
    coalesce(sum(e.progress), 0)::bigint,
    round(avg(e.rating), 2)
  from public.profiles p
  left join public.library_entries e on e.user_id = p.id
  where p.username = lower(p_username)
    and (p.is_public or p.id = (select auth.uid()))
  group by p.id;
$$;

revoke execute on function public.get_profile_stats(text) from public;
grant execute on function public.get_profile_stats(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- El avatar solo puede apuntar a nuestro propio Storage.
-- (Si cambias de proyecto Supabase, actualiza la referencia del dominio.)
-- ---------------------------------------------------------------------
alter table public.profiles
  add constraint profiles_avatar_url_ok check (
    avatar_url is null
    or avatar_url ~ '^https://uovrdqjizqdzocyrcbou\.supabase\.co/storage/v1/object/public/avatars/'
  );

-- ---------------------------------------------------------------------
-- Bucket público de avatares: máx. 2 MB, solo imágenes
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Cada usuario solo toca archivos dentro de su propia carpeta: avatars/<su-uuid>/...
-- (Ver las imágenes por URL pública no necesita política: el bucket es público.)
create policy "Avatares: ver los míos" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Avatares: subir en mi carpeta" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Avatares: actualizar los míos" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Avatares: borrar los míos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
