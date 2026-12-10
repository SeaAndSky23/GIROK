-- =====================================================================
-- GIROK · Pruebas de seguridad (RLS)
-- Ejecuta CADA BLOQUE POR SEPARADO en el SQL Editor
-- (selecciona el bloque y pulsa Run) y compara con el resultado ✅.
-- Requiere dos usuarios creados en Authentication → Users:
--   admin.prueba@girok.test   y   lector.prueba@girok.test
-- =====================================================================

-- ---------- PASO 0: preparar (como postgres) ----------
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'
where email = 'admin.prueba@girok.test';

-- ✅ Deben aparecer 2 perfiles creados automáticamente
select p.username, u.email
from public.profiles p join auth.users u on u.id = p.id;


-- ---------- PRUEBA 1: un visitante anónimo ve el catálogo ----------
begin;
set local role anon;
select count(*) as generos_visibles from public.genres;   -- ✅ 16
rollback;


-- ---------- PRUEBA 2: un visitante anónimo NO ve bibliotecas ----------
begin;
set local role anon;
select * from public.library_entries;   -- ✅ ERROR: permission denied
rollback;


-- ---------- PRUEBA 3: un lector NO puede crear obras ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'lector.prueba@girok.test'), true);
set local role authenticated;
insert into public.manhwas (slug) values ('intento-lector');
-- ✅ ERROR: new row violates row-level security policy
rollback;


-- ---------- PRUEBA 4: el admin SÍ crea una obra (se guarda) ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'admin.prueba@girok.test'), true);
set local role authenticated;
insert into public.manhwas (slug, synopsis) values ('obra-de-prueba', 'Sinopsis de prueba');
insert into public.manhwa_titles (manhwa_id, title, language, is_primary)
select id, 'Obra de prueba', 'es', true from public.manhwas where slug = 'obra-de-prueba';
commit;   -- ✅ Success


-- ---------- PRUEBA 5: el lector agrega la obra a su biblioteca ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'lector.prueba@girok.test'), true);
set local role authenticated;
insert into public.library_entries (manhwa_id, status, progress, rating)
select id, 'reading', 12, 9 from public.manhwas where slug = 'obra-de-prueba';
select status, progress, rating from public.library_entries;   -- ✅ 1 fila: reading, 12, 9
commit;


-- ---------- PRUEBA 6: las estadísticas públicas se actualizaron ----------
begin;
set local role anon;
select slug, rating_avg, readers_count
from public.manhwas where slug = 'obra-de-prueba';   -- ✅ 9.00 y 1
rollback;


-- ---------- PRUEBA 7: el admin NO ve la biblioteca del lector ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'admin.prueba@girok.test'), true);
set local role authenticated;
select count(*) as entradas_visibles from public.library_entries;   -- ✅ 0
rollback;


-- ---------- PRUEBA 8: el lector NO edita perfiles ajenos ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'lector.prueba@girok.test'), true);
set local role authenticated;
update public.profiles set biography = 'hackeado' where id <> auth.uid();   -- ✅ UPDATE 0
rollback;


-- ---------- PRUEBA 9: el lector NO toca columnas protegidas ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'lector.prueba@girok.test'), true);
set local role authenticated;
update public.profiles set created_at = now() where id = auth.uid();
-- ✅ ERROR: permission denied
rollback;


-- ---------- LIMPIEZA (como postgres) ----------
delete from public.manhwas where slug = 'obra-de-prueba';
