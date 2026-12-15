-- =====================================================================
-- GIROK · Migración 006 · Catálogo: búsqueda, guardado de obras y portadas
-- Ejecutar DESPUÉS de la migración 005
-- =====================================================================

-- ---------------------------------------------------------------------
-- Buscador del catálogo: texto, género y orden en una sola consulta.
-- Busca en TODOS los títulos de la obra (cualquier idioma) y devuelve
-- el título principal. Respeta RLS (el catálogo es público).
-- ---------------------------------------------------------------------
create or replace function public.search_manhwas(
  p_query  text default null,
  p_genre  text default null,      -- slug del género
  p_sort   text default 'popular', -- 'popular' | 'rating' | 'recent'
  p_limit  integer default 24,
  p_offset integer default 0
)
returns table (
  id            bigint,
  slug          text,
  title         text,
  cover_path    text,
  rating_avg    numeric,
  rating_count  integer,
  readers_count integer,
  type          public.work_type,
  status        public.publication_status
)
language sql
stable
set search_path = ''
as $$
  select
    m.id,
    m.slug,
    coalesce(
      (select t.title from public.manhwa_titles t where t.manhwa_id = m.id and t.is_primary limit 1),
      (select t.title from public.manhwa_titles t where t.manhwa_id = m.id order by t.id limit 1),
      m.slug
    ) as title,
    m.cover_path,
    m.rating_avg,
    m.rating_count,
    m.readers_count,
    m.type,
    m.status
  from public.manhwas m
  where (
      nullif(trim(p_query), '') is null
      or exists (
        select 1 from public.manhwa_titles t
        where t.manhwa_id = m.id
          and t.title ilike '%' || replace(replace(replace(trim(p_query), '\', '\\'), '%', '\%'), '_', '\_') || '%'
      )
    )
    and (
      nullif(p_genre, '') is null
      or exists (
        select 1
        from public.manhwa_genres mg
        join public.genres g on g.id = mg.genre_id
        where mg.manhwa_id = m.id and g.slug = p_genre
      )
    )
  order by
    case when p_sort = 'rating'  then m.rating_avg end desc nulls last,
    case when p_sort = 'popular' then m.readers_count end desc nulls last,
    case when p_sort = 'recent'  then m.created_at end desc nulls last,
    m.rating_avg desc,
    m.id desc
  limit least(greatest(p_limit, 1), 48)
  offset greatest(p_offset, 0);
$$;

-- ---------------------------------------------------------------------
-- Guardar una obra COMPLETA en una sola transacción (crear o editar):
-- datos, títulos, géneros, etiquetas, autores y personajes.
-- Corre con los permisos de quien llama: si no es admin, RLS la rechaza.
-- ---------------------------------------------------------------------
create or replace function public.save_manhwa(p jsonb)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  v_id         bigint := nullif(p ->> 'id', '')::bigint;
  v_item       jsonb;
  v_ref        bigint;
  v_primaries  integer;
begin
  if not (select public.is_admin()) then
    raise exception 'Solo los administradores pueden guardar obras.' using errcode = '42501';
  end if;

  if jsonb_typeof(p -> 'titles') is distinct from 'array' or jsonb_array_length(p -> 'titles') = 0 then
    raise exception 'La obra necesita al menos un título.' using errcode = '22023';
  end if;

  select count(*) into v_primaries
  from jsonb_array_elements(p -> 'titles') as e(x)
  where coalesce((x ->> 'is_primary')::boolean, false);

  if v_primaries <> 1 then
    raise exception 'Debe haber exactamente un título principal.' using errcode = '22023';
  end if;

  -- Datos principales
  if v_id is null then
    insert into public.manhwas
      (slug, type, synopsis, cover_path, status, publication_year, end_year, chapter_count)
    values (
      p ->> 'slug',
      (p ->> 'type')::public.work_type,
      nullif(p ->> 'synopsis', ''),
      nullif(p ->> 'cover_path', ''),
      (p ->> 'status')::public.publication_status,
      nullif(p ->> 'publication_year', '')::smallint,
      nullif(p ->> 'end_year', '')::smallint,
      nullif(p ->> 'chapter_count', '')::integer
    )
    returning id into v_id;
  else
    update public.manhwas set
      slug             = p ->> 'slug',
      type             = (p ->> 'type')::public.work_type,
      synopsis         = nullif(p ->> 'synopsis', ''),
      cover_path       = nullif(p ->> 'cover_path', ''),
      status           = (p ->> 'status')::public.publication_status,
      publication_year = nullif(p ->> 'publication_year', '')::smallint,
      end_year         = nullif(p ->> 'end_year', '')::smallint,
      chapter_count    = nullif(p ->> 'chapter_count', '')::integer
    where id = v_id;

    if not found then
      raise exception 'La obra que intentas editar no existe.' using errcode = '22023';
    end if;
  end if;

  -- Títulos
  delete from public.manhwa_titles where manhwa_id = v_id;
  insert into public.manhwa_titles (manhwa_id, title, language, is_primary)
  select v_id, trim(x ->> 'title'), x ->> 'language', coalesce((x ->> 'is_primary')::boolean, false)
  from jsonb_array_elements(p -> 'titles') as e(x);

  -- Géneros
  delete from public.manhwa_genres where manhwa_id = v_id;
  insert into public.manhwa_genres (manhwa_id, genre_id)
  select v_id, g::bigint
  from jsonb_array_elements_text(coalesce(p -> 'genre_ids', '[]'::jsonb)) as e(g)
  on conflict do nothing;

  -- Etiquetas (se crean si no existen)
  delete from public.manhwa_tags where manhwa_id = v_id;
  for v_item in select x from jsonb_array_elements(coalesce(p -> 'tags', '[]'::jsonb)) as e(x) loop
    insert into public.tags as tg (name, slug)
    values (trim(v_item ->> 'name'), v_item ->> 'slug')
    on conflict (slug) do update set name = tg.name
    returning tg.id into v_ref;

    insert into public.manhwa_tags (manhwa_id, tag_id) values (v_id, v_ref)
    on conflict do nothing;
  end loop;

  -- Autores (se crean si no existen) con su rol en esta obra
  delete from public.manhwa_authors where manhwa_id = v_id;
  for v_item in select x from jsonb_array_elements(coalesce(p -> 'authors', '[]'::jsonb)) as e(x) loop
    insert into public.authors as au (name)
    values (trim(v_item ->> 'name'))
    on conflict (name) do update set name = au.name
    returning au.id into v_ref;

    insert into public.manhwa_authors (manhwa_id, author_id, role)
    values (v_id, v_ref, coalesce(v_item ->> 'role', 'story')::public.author_role)
    on conflict do nothing;
  end loop;

  -- Personajes
  delete from public.characters where manhwa_id = v_id;
  insert into public.characters (manhwa_id, name, role, description)
  select v_id, trim(x ->> 'name'), nullif(x ->> 'role', ''), nullif(x ->> 'description', '')
  from jsonb_array_elements(coalesce(p -> 'characters', '[]'::jsonb)) as e(x);

  return v_id;
end;
$$;

revoke execute on function public.save_manhwa(jsonb) from public, anon;
grant execute on function public.save_manhwa(jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- Bucket de portadas: lectura pública, escritura SOLO admin
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('covers', 'covers', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Portadas: admin ve" on storage.objects
  for select to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()));

create policy "Portadas: admin sube" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'covers' and (select public.is_admin()));

create policy "Portadas: admin actualiza" on storage.objects
  for update to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()))
  with check (bucket_id = 'covers' and (select public.is_admin()));

create policy "Portadas: admin borra" on storage.objects
  for delete to authenticated
  using (bucket_id = 'covers' and (select public.is_admin()));
