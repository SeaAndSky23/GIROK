import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchManhwaForEdit } from '../lib/catalog'
import { ManhwaForm } from '../features/admin/ManhwaForm'
import { emptyValues, fromRow, type FormValues } from '../features/admin/formModel'

type Loaded = { kind: 'ready'; values: FormValues } | { kind: 'missing' } | { kind: 'error' }

export default function AdminManhwaFormPage() {
  const { id } = useParams()
  const numericId = id === undefined ? null : Number(id)
  const validId = numericId !== null && Number.isInteger(numericId) ? numericId : null
  const [result, setResult] = useState<{ id: number; value: Loaded } | null>(null)

  useEffect(() => {
    if (validId === null) return
    let cancelled = false
    fetchManhwaForEdit(validId).then(
      (row) => {
        if (!cancelled) setResult({ id: validId, value: row ? { kind: 'ready', values: fromRow(row) } : { kind: 'missing' } })
      },
      () => {
        if (!cancelled) setResult({ id: validId, value: { kind: 'error' } })
      },
    )
    return () => {
      cancelled = true
    }
  }, [validId])

  const back = (
    <Link to="/admin" className="text-sm text-muted hover:text-paper">
      ← Volver al panel
    </Link>
  )

  // Ruta /admin/obras/nueva
  if (id === undefined) {
    return (
      <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
        {back}
        <h1 className="text-3xl font-bold">Nueva obra</h1>
        <ManhwaForm id={null} initial={emptyValues} />
      </section>
    )
  }

  const current = validId !== null && result && result.id === validId ? result.value : null

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {back}
      <h1 className="text-3xl font-bold">Editar obra</h1>
      {validId === null || current?.kind === 'missing' ? (
        <p className="text-muted">Esa obra no existe.</p>
      ) : !current ? (
        <p className="text-muted">Cargando obra…</p>
      ) : current.kind === 'error' ? (
        <p className="text-muted">No se pudo cargar la obra. Inténtalo de nuevo.</p>
      ) : (
        <ManhwaForm key={validId} id={validId} initial={current.values} />
      )}
    </section>
  )
}
