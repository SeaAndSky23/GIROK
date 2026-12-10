-- =====================================================================
-- GIROK · Migración 001 · Esquema base
-- Ejecutar en: Supabase → SQL Editor (una sola vez)
-- =====================================================================

-- Búsqueda por similitud de texto (para el buscador del catálogo)
create extension if not exists pg_trgm with schema extensions;

-- Esquema privado: funciones internas que NO se exponen por la API
create schema if not exists private;

-- ---------------------------------------------------------------------
-- TIPOS (valores en inglés para el código; la interfaz los traduce)
-- ---------------------------------------------------------------------
create type public.work_type          as enum ('manhwa', 'novel');
create type public.publication_status as enum ('ongoing', 'completed', 'hiatus', 'cancelled');
create type public.reading_status     as enum ('plan_to_read', 'reading', 'completed', 'on_hold', 'dropped');
create type public.author_role        as enum ('story', 'art', 'original_author', 'adaptation');

-- ---------------------------------------------------------------------
-- UTILIDAD: mantener updated_at al día
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- =====================================================================
-- PERFILES
-- =====================================================================
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  username      text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name  text check (char_length(display_name) <= 50),
  biography     text check (char_length(biography) <= 500),
  avatar_url    text,
  is_public     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Crea el perfil automáticamente cuando alguien se registra
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text := lower(new.raw_user_meta_data ->> 'username');
begin
  if v_username is null
     or v_username !~ '^[a-z0-9_]{3,20}$'
     or exists (select 1 from public.profiles where username = v_username) then
    v_username := 'user_' || substr(replace(new.id::text, '-', ''), 1, 10);
  end if;

  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    v_username,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', v_username), 50)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- =====================================================================
-- CATÁLOGO
-- =====================================================================
create table public.manhwas (
  id                bigint generated always as identity primary key,
  slug              text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  type              public.work_type not null default 'manhwa',
  synopsis          text,
  cover_path        text,                       -- ruta en Supabase Storage
  status            public.publication_status not null default 'ongoing',
  publication_year  smallint check (publication_year between 1900 and 2100),
  end_year          smallint check (end_year between 1900 and 2100),
  chapter_count     integer check (chapter_count >= 0),
  -- Estadísticas calculadas automáticamente desde las bibliotecas
  rating_avg        numeric(4,2) not null default 0,
  rating_count      integer not null default 0,
  readers_count     integer not null default 0,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint manhwas_years_ok check (
    end_year is null or publication_year is null or end_year >= publication_year
  )
);

create index manhwas_rating_idx  on public.manhwas (rating_avg desc);
create index manhwas_readers_idx on public.manhwas (readers_count desc);

create trigger manhwas_updated_at
  before update on public.manhwas
  for each row execute function public.set_updated_at();

-- Títulos alternativos (una obra tiene varios; uno es el principal)
create table public.manhwa_titles (
  id          bigint generated always as identity primary key,
  manhwa_id   bigint not null references public.manhwas (id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 255),
  language    text not null check (char_length(language) between 2 and 5), -- 'es', 'en', 'ko'
  is_primary  boolean not null default false,
  unique (manhwa_id, title, language)
);

create unique index manhwa_titles_one_primary
  on public.manhwa_titles (manhwa_id) where is_primary;
create index manhwa_titles_search_idx
  on public.manhwa_titles using gin (title extensions.gin_trgm_ops);

create table public.authors (
  id    bigint generated always as identity primary key,
  name  text not null unique check (char_length(name) between 1 and 150)
);

create table public.genres (
  id    bigint generated always as identity primary key,
  name  text not null unique check (char_length(name) between 1 and 100),
  slug  text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

create table public.tags (
  id    bigint generated always as identity primary key,
  name  text not null unique check (char_length(name) between 1 and 100),
  slug  text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

-- Una misma persona puede tener varios roles en la misma obra
create table public.manhwa_authors (
  manhwa_id  bigint not null references public.manhwas (id) on delete cascade,
  author_id  bigint not null references public.authors (id) on delete cascade,
  role       public.author_role not null default 'story',
  primary key (manhwa_id, author_id, role)
);
create index manhwa_authors_author_idx on public.manhwa_authors (author_id);

create table public.manhwa_genres (
  manhwa_id  bigint not null references public.manhwas (id) on delete cascade,
  genre_id   bigint not null references public.genres (id) on delete cascade,
  primary key (manhwa_id, genre_id)
);
create index manhwa_genres_genre_idx on public.manhwa_genres (genre_id);

create table public.manhwa_tags (
  manhwa_id  bigint not null references public.manhwas (id) on delete cascade,
  tag_id     bigint not null references public.tags (id) on delete cascade,
  primary key (manhwa_id, tag_id)
);
create index manhwa_tags_tag_idx on public.manhwa_tags (tag_id);

create table public.characters (
  id           bigint generated always as identity primary key,
  manhwa_id    bigint not null references public.manhwas (id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 150),
  role         text check (char_length(role) <= 100),   -- protagonista, villano...
  description  text check (char_length(description) <= 2000)
);
create index characters_manhwa_idx on public.characters (manhwa_id);

-- =====================================================================
-- BIBLIOTECA PERSONAL (privada)
-- =====================================================================
create table public.library_entries (
  id           bigint generated always as identity primary key,
  user_id      uuid not null default auth.uid()
               references public.profiles (id) on delete cascade,
  manhwa_id    bigint not null references public.manhwas (id) on delete cascade,
  status       public.reading_status not null default 'plan_to_read',
  progress     integer not null default 0 check (progress >= 0),
  rating       smallint check (rating between 1 and 10),
  notes        text check (char_length(notes) <= 2000),
  started_at   date,
  finished_at  date,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (user_id, manhwa_id),
  constraint library_dates_ok check (
    finished_at is null or started_at is null or finished_at >= started_at
  )
);
create index library_entries_manhwa_idx on public.library_entries (manhwa_id);

create trigger library_entries_updated_at
  before update on public.library_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Estadísticas públicas: se recalculan solas sin exponer bibliotecas
-- ---------------------------------------------------------------------
create or replace function private.refresh_manhwa_stats(p_manhwa_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.manhwas m
  set readers_count = s.readers,
      rating_count  = s.ratings,
      rating_avg    = coalesce(s.average, 0)
  from (
    select count(*)                as readers,
           count(rating)           as ratings,
           round(avg(rating), 2)   as average
    from public.library_entries
    where manhwa_id = p_manhwa_id
  ) s
  where m.id = p_manhwa_id;
end;
$$;

create or replace function private.on_library_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    perform private.refresh_manhwa_stats(old.manhwa_id);
  end if;
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and new.manhwa_id <> old.manhwa_id) then
    perform private.refresh_manhwa_stats(new.manhwa_id);
  end if;
  return null;
end;
$$;

create trigger library_entries_stats
  after insert or delete or update of rating, manhwa_id on public.library_entries
  for each row execute function private.on_library_change();

-- Nadie fuera del sistema puede ejecutar las funciones privadas
revoke all on schema private from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
