import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { pickTitle } from '../lib/catalog'
import { removeCover } from '../lib/covers'
import { publicationStatusLabel, workTypeLabel } from '../lib/labels'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import type { Database } from '../types/database'

type Row = {
  id: number
  slug: string
  title: string
  type: Database['public']['Enums']['work_type']
  status: Database['public']['Enums']['publication_status']
  chapter_count: number | null
  cover_path: string | null
}

export default function AdminPage() {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [confirmId, setConfirmId] = useState<number | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  useEffect(() => {
    supabase
      .from('manhwas')
      .select('id, slug, type, status, chapter_count, cover_path, manhwa_titles(title, is_primary)')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data, error }) => {
        if (error || !data) {
          setLoadError(true)
          return
        }
        setRows(
          data.map((m) => ({
            id: m.id,
            slug: m.slug,
            title: pickTitle(m.manhwa_titles, m.slug),
            type: m.type,
            status: m.status,
            chapter_count: m.chapter_count,
            cover_path: m.cover_path,
          })),
        )
      })
  }, [])

  async function handleDelete(row: Row) {
    setDeleting(true)
    setMessage(null)
    const { error } = await supabase.from('manhwas').delete().eq('id', row.id)
    setDeleting(false)
    setConfirmId(null)
    if (error) {
      setMessage({ type: 'error', text: 'No se pudo eliminar la obra. Inténtalo de nuevo.' })
      return
    }
    await removeCover(row.cover_path).catch(() => {})
    setRows((prev) => prev?.filter((r) => r.id !== row.id) ?? null)
    setMessage({ type: 'success', text: `«${row.title}» fue eliminada.` })
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Panel de administración</h1>
          <p className="mt-1 text-muted">Obras del catálogo.</p>
        </div>
        <Link
          to="/admin/obras/nueva"
          className="rounded-md bg-celadon px-4 py-2 text-sm font-semibold text-ink hover:bg-celadon-deep"
        >
          Nueva obra
        </Link>
      </div>

      {message && <Alert variant={message.type}>{message.text}</Alert>}

      {loadError ? (
        <p className="text-muted">No se pudo cargar la lista. Inténtalo de nuevo.</p>
      ) : !rows ? (
        <p className="text-muted">Cargando obras…</p>
      ) : rows.length === 0 ? (
        <p className="text-muted">Todavía no hay obras. Crea la primera con «Nueva obra».</p>
      ) : (
        <ul className="divide-y divide-line rounded-lg border border-line">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <Link to={`/manhwa/${r.slug}`} className="font-semibold hover:text-celadon">
                  {r.title}
                </Link>
                <p className="text-sm text-muted">
                  {workTypeLabel[r.type]} · {publicationStatusLabel[r.status]}
                  {r.chapter_count !== null && ` · ${r.chapter_count} capítulos`}
                </p>
              </div>
              {confirmId === r.id ? (
                <div className="flex flex-col gap-2 sm:items-end">
                  <p className="text-sm text-danger">
                    También se quitará de las bibliotecas de todos los lectores. No se puede deshacer.
                  </p>
                  <div className="flex gap-2">
                    <Button variant="danger" loading={deleting} onClick={() => handleDelete(r)}>
                      Sí, eliminar
                    </Button>
                    <Button variant="ghost" disabled={deleting} onClick={() => setConfirmId(null)}>
                      Cancelar
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Link
                    to={`/admin/obras/${r.id}/editar`}
                    className="inline-flex items-center rounded-md border border-line bg-surface px-4 py-2 text-sm font-semibold hover:bg-raised"
                  >
                    Editar
                  </Link>
                  <Button variant="ghost" onClick={() => setConfirmId(r.id)}>
                    Eliminar
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
