-- =====================================================================
-- GIROK · Migración 003 · Géneros iniciales
-- =====================================================================
insert into public.genres (name, slug) values
  ('Acción', 'accion'),
  ('Aventura', 'aventura'),
  ('Comedia', 'comedia'),
  ('Drama', 'drama'),
  ('Fantasía', 'fantasia'),
  ('Romance', 'romance'),
  ('Recuentos de la vida', 'recuentos-de-la-vida'),
  ('Misterio', 'misterio'),
  ('Terror', 'terror'),
  ('Sobrenatural', 'sobrenatural'),
  ('Artes marciales', 'artes-marciales'),
  ('Ciencia ficción', 'ciencia-ficcion'),
  ('Deportes', 'deportes'),
  ('Histórico', 'historico'),
  ('Psicológico', 'psicologico'),
  ('Escolar', 'escolar')
on conflict (slug) do nothing;
