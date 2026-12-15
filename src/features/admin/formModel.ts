import type { Database } from '../../types/database'
import type { ManhwaEditRow } from '../../lib/catalog'
import { SLUG_REGEX, slugify } from '../../lib/slug'

type Enums = Database['public']['Enums']
export type WorkType = Enums['work_type']
export type PubStatus = Enums['publication_status']
export type AuthorRole = Enums['author_role']

export interface TitleRow {
  title: string
  language: string
  is_primary: boolean
}
export interface AuthorRow {
  name: string
  role: AuthorRole
}
export interface CharacterRow {
  name: string
  role: string
  description: string
}

export interface FormValues {
  slug: string
  slugTouched: boolean
  type: WorkType
  status: PubStatus
  synopsis: string
  publicationYear: string
  endYear: string
  chapterCount: string
  titles: TitleRow[]
  genreIds: number[]
  tags: string[]
  authors: AuthorRow[]
  characters: CharacterRow[]
  coverPath: string | null
}

export const emptyValues: FormValues = {
  slug: '',
  slugTouched: false,
  type: 'manhwa',
  status: 'ongoing',
  synopsis: '',
  publicationYear: '',
  endYear: '',
  chapterCount: '',
  titles: [{ title: '', language: 'es', is_primary: true }],
  genreIds: [],
  tags: [],
  authors: [],
  characters: [],
  coverPath: null,
}

export function fromRow(row: ManhwaEditRow): FormValues {
  const titles = [...row.manhwa_titles]
    .sort((a, b) => Number(b.is_primary) - Number(a.is_primary) || a.id - b.id)
    .map((t) => ({ title: t.title, language: t.language, is_primary: t.is_primary }))

  return {
    slug: row.slug,
    slugTouched: true,
    type: row.type,
    status: row.status,
    synopsis: row.synopsis ?? '',
    publicationYear: row.publication_year?.toString() ?? '',
    endYear: row.end_year?.toString() ?? '',
    chapterCount: row.chapter_count?.toString() ?? '',
    titles: titles.length ? titles : emptyValues.titles,
    genreIds: row.manhwa_genres.map((g) => g.genre_id),
    tags: row.manhwa_tags.flatMap((t) => (t.tags ? [t.tags.name] : [])),
    authors: row.manhwa_authors.flatMap((a) => (a.authors ? [{ name: a.authors.name, role: a.role }] : [])),
    characters: [...row.characters]
      .sort((a, b) => a.id - b.id)
      .map((c) => ({ name: c.name, role: c.role ?? '', description: c.description ?? '' })),
    coverPath: row.cover_path,
  }
}

export type FormErrors = Partial<Record<'slug' | 'titles' | 'years' | 'chapters' | 'tags' | 'characters', string>>

export function validate(v: FormValues): FormErrors {
  const e: FormErrors = {}

  if (!SLUG_REGEX.test(v.slug)) e.slug = 'Usa minúsculas, números y guiones. Ejemplo: solo-leveling.'

  const filled = v.titles.filter((t) => t.title.trim())
  if (filled.length === 0) e.titles = 'Agrega al menos un título.'
  else if (!v.titles.some((t) => t.is_primary && t.title.trim())) e.titles = 'El título principal no puede estar vacío.'
  else if (new Set(filled.map((t) => `${t.language}|${t.title.trim().toLowerCase()}`)).size !== filled.length) {
    e.titles = 'Hay un título repetido en el mismo idioma.'
  }

  const pub = v.publicationYear ? Number(v.publicationYear) : null
  const end = v.endYear ? Number(v.endYear) : null
  const badYear = (n: number | null) => n !== null && (!Number.isInteger(n) || n < 1900 || n > 2100)
  if (badYear(pub) || badYear(end)) e.years = 'Los años deben estar entre 1900 y 2100.'
  else if (pub !== null && end !== null && end < pub) {
    e.years = 'El año de finalización no puede ser anterior al de publicación.'
  }

  if (v.chapterCount && (!Number.isInteger(Number(v.chapterCount)) || Number(v.chapterCount) < 0)) {
    e.chapters = 'Escribe un número entero de 0 o más.'
  }

  if (v.tags.some((t) => t.trim() && !slugify(t))) e.tags = 'Las etiquetas deben tener letras o números.'

  if (v.characters.some((c) => !c.name.trim() && (c.role.trim() || c.description.trim()))) {
    e.characters = 'Cada personaje necesita un nombre.'
  }

  return e
}

export function toPayload(v: FormValues, id: number | null, coverPath: string | null) {
  return {
    id,
    slug: v.slug,
    type: v.type,
    status: v.status,
    synopsis: v.synopsis.trim(),
    cover_path: coverPath,
    publication_year: v.publicationYear || null,
    end_year: v.endYear || null,
    chapter_count: v.chapterCount || null,
    titles: v.titles
      .map((t) => ({ title: t.title.trim(), language: t.language, is_primary: t.is_primary }))
      .filter((t) => t.title),
    genre_ids: v.genreIds,
    tags: [...new Set(v.tags.map((t) => t.trim()).filter(Boolean))].map((name) => ({ name, slug: slugify(name) })),
    authors: v.authors.map((a) => ({ name: a.name.trim(), role: a.role })).filter((a) => a.name),
    characters: v.characters
      .filter((c) => c.name.trim())
      .map((c) => ({
        name: c.name.trim(),
        role: c.role.trim() || null,
        description: c.description.trim() || null,
      })),
  }
}
