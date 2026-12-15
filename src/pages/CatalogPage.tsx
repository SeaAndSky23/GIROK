import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAuth } from '../features/auth/useAuth'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { ManhwaCard } from '../components/manhwa/ManhwaCard'
import { PAGE_SIZE, fetchGenres, searchManhwas, type CatalogItem, type SortKey } from '../lib/catalog'
import { coverUrl } from '../lib/covers'

type Genre = { id: number; name: string; slug: string }
type Result = { key: string; items: CatalogItem[]; hasMore: boolean; error: boolean }

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'popular', label: 'Más populares' },
  { value: 'rating', label: 'Mejor calificados' },
  { value: 'recent', label: 'Agregados recientemente' },
]

export default function CatalogPage() {
  const { isAdmin } = useAuth()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const genre = params.get('genero') ?? ''
  const rawSort = params.get('orden')
  const sort: SortKey = rawSort === 'rating' || rawSort === 'recent' ? rawSort : 'popular'
  const key = `${query}|${genre}|${sort}`

  const [genres, setGenres] = useState<Genre[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const [loadingMore, setLoadingMore] = useState(false)
  const [moreError, setMoreError] = useState(false)

  useEffect(() => {
    fetchGenres()
      .then(setGenres)
      .catch(() => {
        /* sin géneros el catálogo sigue funcionando, solo sin filtros */
      })
  }, [])

  useEffect(() => {
    let cancelled = false
    // Con texto en el buscador esperamos 300 ms para no consultar en cada tecla
    const timer = setTimeout(
      () => {
        searchManhwas({ query, genre, sort, offset: 0 }).then(
          (items) => {
            if (!cancelled) setResult({ key, items, hasMore: items.length === PAGE_SIZE, error: false })
          },
          () => {
            if (!cancelled) setResult({ key, items: [], hasMore: false, error: true })
          },
        )
      },
      query ? 300 : 0,
    )
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [key, query, genre, sort])

  const current = result && result.key === key ? result : null

  function setParam(name: string, value: string) {
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (value) next.set(name, value)
        else next.delete(name)
        return next
      },
      { replace: true },
    )
  }

  async function loadMore() {
    if (!current) return
    setLoadingMore(true)
    setMoreError(false)
    try {
      const more = await searchManhwas({ query, genre, sort, offset: current.items.length })
      setResult({ key, items: [...current.items, ...more], hasMore: more.length === PAGE_SIZE, error: false })
    } catch {
      setMoreError(true)
    } finally {
      setLoadingMore(false)
    }
  }

  const filtering = query !== '' || genre !== ''

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-4xl font-bold">Catálogo</h1>
          <p className="mt-1 text-muted">Encuentra tu próxima historia.</p>
        </div>
        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <div className="sm:w-72">
            <Input
              label="Buscar por título"
              hideLabel
              placeholder="Buscar por título"
              type="search"
              value={query}
              onChange={(e) => setParam('q', e.target.value)}
            />
          </div>
          <Select
            label="Ordenar por"
            hideLabel
            value={sort}
            onChange={(e) => setParam('orden', e.target.value === 'popular' ? '' : e.target.value)}
          >
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {genres.length > 0 && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por género">
          {[{ id: 0, name: 'Todos', slug: '' }, ...genres].map((g) => {
            const active = genre === g.slug
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={active}
                onClick={() => setParam('genero', g.slug)}
                className={`rounded-full border px-3 py-1 text-sm transition-colors ${
                  active
                    ? 'border-celadon bg-celadon text-ink'
                    : 'border-line bg-surface text-muted hover:text-paper'
                }`}
              >
                {g.name}
              </button>
            )
          })}
        </div>
      )}

      {!current ? (
        <p className="py-16 text-center text-muted">Cargando catálogo…</p>
      ) : current.error ? (
        <p className="py-16 text-center text-muted">No se pudo cargar el catálogo. Inténtalo de nuevo.</p>
      ) : current.items.length === 0 ? (
        <div className="py-16 text-center">
          <p className="text-muted">
            {filtering ? 'No encontramos obras con esos filtros.' : 'Aún no hay obras en el catálogo.'}
          </p>
          {!filtering && isAdmin && (
            <Link to="/admin/obras/nueva" className="mt-3 inline-block text-celadon hover:underline">
              Crear la primera obra
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {current.items.map((m) => (
              <ManhwaCard
                key={m.id}
                slug={m.slug}
                title={m.title}
                coverUrl={coverUrl(m.cover_path)}
                rating={m.rating_count > 0 ? m.rating_avg : 0}
                readers={m.readers_count}
              />
            ))}
          </div>
          {current.hasMore && (
            <div className="flex flex-col items-center gap-2">
              <Button variant="secondary" loading={loadingMore} onClick={loadMore}>
                Cargar más
              </Button>
              {moreError && <p className="text-sm text-danger">No se pudieron cargar más obras.</p>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
