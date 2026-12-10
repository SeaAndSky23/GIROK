-- =====================================================================
-- GIROK · Migración 002 · Rol administrador, permisos y RLS
-- Ejecutar DESPUÉS de la migración 001
-- =====================================================================

-- ---------------------------------------------------------------------
-- ¿Es administrador? Lee app_metadata del JWT.
-- app_metadata solo se puede modificar desde el servidor / dashboard,
-- nunca desde el cliente, así que nadie puede autoasignarse el rol.
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

-- =====================================================================
-- CATÁLOGO: lectura pública, escritura solo admin
-- =====================================================================
do $$
declare
  t text;
begin
  foreach t in array array[
    'manhwas', 'manhwa_titles', 'authors', 'genres', 'tags',
    'manhwa_authors', 'manhwa_genres', 'manhwa_tags', 'characters'
  ] loop
    execute format('alter table public.%I enable row level security', t);

    execute format('revoke insert, update, delete, truncate on public.%I from anon', t);
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);

    execute format(
      'create policy "Catálogo visible para todos" on public.%I
         for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "Solo admin crea" on public.%I
         for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Solo admin edita" on public.%I
         for update to authenticated
         using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "Solo admin elimina" on public.%I
         for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end;
$$;

-- Las estadísticas de manhwas solo las cambia el sistema, ni siquiera el admin
revoke insert, update on public.manhwas from authenticated;
grant insert (slug, type, synopsis, cover_path, status, publication_year, end_year, chapter_count)
  on public.manhwas to authenticated;
grant update (slug, type, synopsis, cover_path, status, publication_year, end_year, chapter_count)
  on public.manhwas to authenticated;

-- =====================================================================
-- PERFILES: públicos visibles, cada quien edita solo el suyo
-- =====================================================================
alter table public.profiles enable row level security;

revoke insert, update, delete, truncate on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (username, display_name, biography, avatar_url, is_public)
  on public.profiles to authenticated;

create policy "Perfiles públicos visibles" on public.profiles
  for select to anon, authenticated
  using (is_public or id = (select auth.uid()));

create policy "Cada usuario edita su perfil" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- =====================================================================
-- BIBLIOTECA: 100 % privada, solo el dueño (ni el admin la ve)
-- =====================================================================
alter table public.library_entries enable row level security;

revoke all on public.library_entries from anon;
grant select, insert, update, delete on public.library_entries to authenticated;

create policy "Ver mi biblioteca" on public.library_entries
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Agregar a mi biblioteca" on public.library_entries
  for insert to authenticated with check (user_id = (select auth.uid()));

create policy "Editar mi biblioteca" on public.library_entries
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Quitar de mi biblioteca" on public.library_entries
  for delete to authenticated using (user_id = (select auth.uid()));
