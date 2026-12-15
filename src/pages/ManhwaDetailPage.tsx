import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../features/auth/useAuth'
import { fetchManhwaDetail, pickTitle, type ManhwaDetail } from '../lib/catalog'
import { coverUrl } from '../lib/covers'
import { authorRoleLabel, publicationStatusLabel, workTypeLabel } from '../lib/labels'

type Loaded = { kind: 'ready'; manhwa: ManhwaDetail } | { kind: 'missing' } | { kind: 'error' }

const ROLE_ORDER = ['story', 'art', 'original_author', 'adaptation'] as const
const number = new Intl.NumberFormat('es')

export default function ManhwaDetailPage() {
  const { slug } = useParams()
  const { isAdmin } = useAuth()
  const [result, setResult] = useState<{ slug: string; value: Loaded } | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    fetchManhwaDetail(slug).then(
      (m) => {
        if (!cancelled) setResult({ slug, value: m ? { kind: 'ready', manhwa: m } : { kind: 'missing' } })
      },
      () => {
        if (!cancelled) setResult({ slug, value: { kind: 'error' } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [slug])

  const current = result && result.slug === slug ? result.value : null
  const title = current?.kind === 'ready' ? pickTitle(current.manhwa.manhwa_titles, current.manhwa.slug) : null

  useEffect(() => {
    if (!title) return
    document.title = `${title} · Girok`
    return () => {
      document.title = 'Girok'
    }
  }, [title])

  if (!current) return <p className="py-16 text-center text-muted">Cargando obra…</p>
  if (current.kind === 'error') {
    return <p className="py-16 text-center text-muted">No se pudo cargar la obra. Inténtalo de nuevo.</p>
  }
  if (current.kind === 'missing' || !title) {
    return (
      <section className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-3xl font-bold">Obra no encontrada</h1>
        <p className="mt-4 text-muted">Es posible que el enlace esté mal escrito o que la obra ya no exista.</p>
        <Link to="/" className="mt-6 inline-block text-celadon hover:underline">Ir al catálogo</Link>
      </section>
    )
  }

  const m = current.manhwa
  const cover = coverUrl(m.cover_path)
  const altTitles = m.manhwa_titles.filter((t) => t.title !== title)
  const genres = m.manhwa_genres.flatMap((g) => (g.genres ? [g.genres] : []))
  const tags = m.manhwa_tags.flatMap((t) => (t.tags ? [t.tags] : []))
  const authorsByRole = ROLE_ORDER.map((role) => ({
    role,
    names: m.manhwa_authors.filter((a) => a.role === role && a.authors).map((a) => a.authors!.name),
  })).filter((g) => g.names.length > 0)
  const characters = [...m.characters].sort((a, b) => a.id - b.id)
  const years = m.publication_year
    ? m.end_year
      ? `${m.publication_year}–${m.end_year}`
      : m.status === 'ongoing'
        ? `${m.publication_year}–presente`
        : `${m.publication_year}`
    : null

  return (
    <article className="flex flex-col gap-10">
      <div className="grid gap-8 md:grid-cols-[16rem_1fr]">
        <div className="mx-auto w-48 md:w-full">
          <div className="aspect-[2/3] overflow-hidden rounded-sm border border-line bg-raised">
            {cover ? (
              <img src={cover} alt={`Portada de ${title}`} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-7xl text-muted/50">
                {title.charAt(0)}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-full border border-line px-2.5 py-0.5 text-muted">{workTypeLabel[m.type]}</span>
            <span className="rounded-full border border-celadon/40 px-2.5 py-0.5 text-celadon">
              {publicationStatusLabel[m.status]}
            </span>
            {isAdmin && (
              <Link to={`/admin/obras/${m.id}/editar`} className="ml-auto text-muted hover:text-celadon">
                Editar obra
              </Link>
            )}
          </div>

          <div>
            <h1 className="text-4xl font-bold leading-tight">{title}</h1>
            {altTitles.length > 0 && (
              <p className="mt-1 text-sm text-muted">También conocido como: {altTitles.map((t) => t.title).join(' · ')}</p>
            )}
          </div>

          <ul className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <li className="text-gold">
              ★ {m.rating_count > 0 ? m.rating_avg.toFixed(1) : 'Sin notas'}
              {m.rating_count > 0 && (
                <span className="text-muted">
                  {' '}
                  ({number.format(m.rating_count)} {m.rating_count === 1 ? 'calificación' : 'calificaciones'})
                </span>
              )}
            </li>
            <li className="text-muted">
              {number.format(m.readers_count)} {m.readers_count === 1 ? 'lector' : 'lectores'}
            </li>
            {m.chapter_count !== null && <li className="text-muted">{number.format(m.chapter_count)} capítulos</li>}
            {years && <li className="text-muted">{years}</li>}
          </ul>

          {genres.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <Link
                  key={g.id}
                  to={`/?genero=${g.slug}`}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-sm text-muted hover:text-paper"
                >
                  {g.name}
                </Link>
              ))}
            </div>
          )}

          {m.synopsis && <p className="whitespace-pre-line leading-relaxed">{m.synopsis}</p>}

          {authorsByRole.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              {authorsByRole.map((g) => (
                <div key={g.role} className="contents">
                  <dt className="text-muted">{authorRoleLabel[g.role]}</dt>
                  <dd>{g.names.join(', ')}</dd>
                </div>
              ))}
            </dl>
          )}

          {tags.length > 0 && (
            <ul className="flex flex-wrap gap-2 text-xs text-muted" aria-label="Etiquetas">
              {tags.map((t) => (
                <li key={t.id} className="rounded-sm bg-raised px-2 py-0.5">
                  {t.name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {characters.length > 0 && (
        <section>
          <h2 className="mb-4 text-2xl font-bold">Personajes</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {characters.map((c) => (
              <li key={c.id} className="rounded-md border border-line bg-surface p-4">
                <p className="font-semibold">
                  {c.name}
                  {c.role && <span className="ml-2 text-sm font-normal text-celadon">{c.role}</span>}
                </p>
                {c.description && <p className="mt-1 text-sm text-muted">{c.description}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
