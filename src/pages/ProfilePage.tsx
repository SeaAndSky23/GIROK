import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'
import type { Profile } from '../features/auth/authContext'
import type { Database } from '../types/database'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'

type Stats = Database['public']['Functions']['get_profile_stats']['Returns'][number]
type Loaded =
  | { kind: 'ready'; profile: Profile; stats: Stats | null }
  | { kind: 'missing' }
  | { kind: 'error' }

function StatBox({ label, value, gold = false }: { label: string; value: string | number; gold?: boolean }) {
  return (
    <div className="rounded-md border border-line bg-surface px-4 py-3">
      <p className={`font-display text-2xl font-bold ${gold ? 'text-gold' : ''}`}>{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  )
}

export default function ProfilePage() {
  const { username } = useParams()
  const { profile: me } = useAuth()
  const [result, setResult] = useState<{ username: string; value: Loaded } | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!username) return
    let cancelled = false

    async function load(name: string): Promise<Loaded> {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('username', name.toLowerCase())
        .maybeSingle()
      if (error) return { kind: 'error' }
      if (!profile) return { kind: 'missing' }

      const { data: stats } = await supabase.rpc('get_profile_stats', { p_username: profile.username })
      return { kind: 'ready', profile, stats: stats?.[0] ?? null }
    }

    load(username).then((value) => {
      if (!cancelled) setResult({ username, value })
    })
    return () => {
      cancelled = true
    }
  }, [username])

  const current = result && result.username === username ? result.value : null

  if (!current) return <p className="py-16 text-center text-muted">Cargando perfil…</p>

  if (current.kind === 'error') {
    return <p className="py-16 text-center text-muted">No se pudo cargar el perfil. Inténtalo de nuevo.</p>
  }

  if (current.kind === 'missing') {
    return (
      <section className="mx-auto max-w-xl py-16 text-center">
        <h1 className="text-3xl font-bold">Perfil no disponible</h1>
        <p className="mt-4 text-muted">Este perfil no existe o su dueño lo mantiene privado.</p>
        <Link to="/" className="mt-6 inline-block text-celadon hover:underline">Ir al catálogo</Link>
      </section>
    )
  }

  const { profile, stats } = current
  const isMine = me?.id === profile.id
  const name = profile.display_name || profile.username
  const joined = new Intl.DateTimeFormat('es', { month: 'long', year: 'numeric' }).format(
    new Date(profile.created_at),
  )

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/u/${profile.username}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* el navegador bloqueó el portapapeles: no hacemos nada */
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar url={profile.avatar_url} name={name} size="lg" />
        <div className="flex-1">
          <h1 className="text-3xl font-bold">{name}</h1>
          <p className="text-celadon">@{profile.username}</p>
          <p className="mt-1 text-sm text-muted">Se unió en {joined}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={copyLink}>
            {copied ? 'Enlace copiado' : 'Copiar enlace'}
          </Button>
          {isMine && (
            <Link
              to="/ajustes"
              className="inline-flex items-center rounded-md bg-celadon px-4 py-2 text-sm font-semibold text-ink hover:bg-celadon-deep"
            >
              Editar perfil
            </Link>
          )}
        </div>
      </div>

      {isMine && !profile.is_public && (
        <p className="rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-sm text-gold">
          Tu perfil es privado: solo tú lo ves. Puedes hacerlo público desde Editar perfil.
        </p>
      )}

      {profile.biography && <p className="whitespace-pre-line leading-relaxed">{profile.biography}</p>}

      <div>
        <h2 className="mb-3 text-xl font-bold">Estadísticas</h2>
        {stats && stats.total > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <StatBox label="En biblioteca" value={stats.total} />
            <StatBox label="Leyendo" value={stats.reading} />
            <StatBox label="Completados" value={stats.completed} />
            <StatBox label="Capítulos leídos" value={stats.chapters_read} />
            <StatBox label="Nota promedio" value={stats.avg_rating ? Number(stats.avg_rating).toFixed(1) : '—'} gold />
          </div>
        ) : (
          <p className="text-muted">Todavía no hay estadísticas para mostrar.</p>
        )}
        <p className="mt-3 text-xs text-muted">
          Solo se muestran totales. La lista de obras de cada biblioteca es siempre privada.
        </p>
      </div>
    </section>
  )
}
