import { supabase } from './supabase'
import type { Database } from '../types/database'

export type CatalogItem = Database['public']['Functions']['search_manhwas']['Returns'][number]
export type SortKey = 'popular' | 'rating' | 'recent'
export const PAGE_SIZE = 24

export async function searchManhwas(opts: {
  query: string
  genre: string
  sort: SortKey
  offset: number
}): Promise<CatalogItem[]> {
  const { data, error } = await supabase.rpc('search_manhwas', {
    p_query: opts.query || undefined,
    p_genre: opts.genre || undefined,
    p_sort: opts.sort,
    p_limit: PAGE_SIZE,
    p_offset: opts.offset,
  })
  if (error) throw error
  return data ?? []
}

export async function fetchGenres() {
  const { data, error } = await supabase.from('genres').select('id, name, slug').order('name')
  if (error) throw error
  return data ?? []
}

export async function fetchAuthorNames() {
  const { data, error } = await supabase.from('authors').select('name').order('name')
  if (error) throw error
  return (data ?? []).map((a) => a.name)
}

export async function fetchTagNames() {
  const { data, error } = await supabase.from('tags').select('name').order('name')
  if (error) throw error
  return (data ?? []).map((t) => t.name)
}

const DETAIL_SELECT =
  '*, manhwa_titles(*), manhwa_authors(role, authors(id, name)), manhwa_genres(genres(id, name, slug)), manhwa_tags(tags(id, name, slug)), characters(*)'

export async function fetchManhwaDetail(slug: string) {
  const { data, error } = await supabase.from('manhwas').select(DETAIL_SELECT).eq('slug', slug).maybeSingle()
  if (error) throw error
  return data
}
export type ManhwaDetail = NonNullable<Awaited<ReturnType<typeof fetchManhwaDetail>>>

const EDIT_SELECT =
  '*, manhwa_titles(*), manhwa_authors(role, authors(name)), manhwa_genres(genre_id), manhwa_tags(tags(name)), characters(*)'

export async function fetchManhwaForEdit(id: number) {
  const { data, error } = await supabase.from('manhwas').select(EDIT_SELECT).eq('id', id).maybeSingle()
  if (error) throw error
  return data
}
export type ManhwaEditRow = NonNullable<Awaited<ReturnType<typeof fetchManhwaForEdit>>>

export function pickTitle(titles: { title: string; is_primary: boolean }[], fallback: string): string {
  return titles.find((t) => t.is_primary)?.title ?? titles[0]?.title ?? fallback
}
