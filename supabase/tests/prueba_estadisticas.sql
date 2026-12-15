-- =====================================================================
-- GIROK · Prueba de estadísticas del perfil (Fase 5)
-- Ejecuta como postgres en el SQL Editor. Cambia TU_USERNAME.
-- =====================================================================

-- 1) Crea una obra y una entrada de biblioteca de prueba para ti
insert into public.manhwas (slug) values ('obra-de-prueba') on conflict do nothing;

insert into public.library_entries (user_id, manhwa_id, status, progress, rating)
select p.id, m.id, 'reading', 25, 8
from public.profiles p, public.manhwas m
where p.username = 'TU_USERNAME' and m.slug = 'obra-de-prueba';

-- 2) Recarga tu perfil público en la app: debe mostrar
--    1 en biblioteca · 1 leyendo · 25 capítulos · nota 8.0

-- 3) LIMPIEZA al terminar
delete from public.manhwas where slug = 'obra-de-prueba';
