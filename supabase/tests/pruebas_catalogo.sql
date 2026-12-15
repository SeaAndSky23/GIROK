-- =====================================================================
-- GIROK · Pruebas del catálogo (Fase 6)
-- Ejecuta CADA BLOQUE POR SEPARADO en el SQL Editor.
-- Cambia TU_CORREO_ADMIN por el correo de tu cuenta administradora.
-- Usa el lector de prueba de la Fase 2 (lector.prueba@girok.test);
-- si ya lo borraste, crea otro usuario normal y cambia su correo aquí.
-- Los ids de género 1 y 2 son Acción y Aventura (migración 003).
-- =====================================================================

-- ---------- PRUEBA 1: un anónimo NO puede guardar obras ----------
begin;
set local role anon;
select public.save_manhwa('{}'::jsonb);   -- ✅ ERROR: permission denied for function save_manhwa
rollback;


-- ---------- PRUEBA 2: un lector NO puede guardar obras ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'lector.prueba@girok.test'), true);
set local role authenticated;
select public.save_manhwa('{}'::jsonb);   -- ✅ ERROR: Solo los administradores pueden guardar obras.
rollback;


-- ---------- PRUEBA 3: el admin guarda una obra completa (se guarda) ----------
begin;
select set_config('request.jwt.claims', (
  select json_build_object('sub', id, 'role', 'authenticated',
                           'app_metadata', raw_app_meta_data)::text
  from auth.users where email = 'TU_CORREO_ADMIN'), true);
set local role authenticated;
select public.save_manhwa('{
  "slug": "obra-catalogo-prueba", "type": "manhwa", "status": "ongoing",
  "synopsis": "Sinopsis de prueba", "chapter_count": 10,
  "titles": [{"title": "Obra de catálogo", "language": "es", "is_primary": true}],
  "genre_ids": [1, 2],
  "tags": [{"name": "Isekai", "slug": "isekai"}],
  "authors": [{"name": "Autor Prueba", "role": "story"}],
  "characters": [{"name": "Protagonista", "role": "protagonista"}]
}'::jsonb);
commit;   -- ✅ devuelve el id de la obra nueva


-- ---------- PRUEBA 4: un anónimo busca por texto y por género ----------
begin;
set local role anon;
select slug, title from public.search_manhwas('catalogo');          -- ✅ 1 fila (busca sin importar el %)
select slug from public.search_manhwas(null, 'accion');             -- ✅ incluye obra-catalogo-prueba
select slug from public.search_manhwas(null, 'terror');             -- ✅ 0 filas
select slug from public.search_manhwas('%');                        -- ✅ 0 filas (el % se trata como texto)
rollback;


-- ---------- LIMPIEZA (como postgres) ----------
delete from public.manhwas where slug = 'obra-catalogo-prueba';
delete from public.authors where name = 'Autor Prueba';
delete from public.tags    where slug = 'isekai';
