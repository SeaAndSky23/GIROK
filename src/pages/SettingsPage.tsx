import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'
import type { Profile } from '../features/auth/authContext'
import { AvatarEditor } from '../features/profile/AvatarEditor'
import { Input } from '../components/ui/Input'
import { Textarea } from '../components/ui/Textarea'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { validateUsername } from '../lib/validation'

type Errors = { username?: string; displayName?: string; biography?: string }

function SettingsForm({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [username, setUsername] = useState(profile.username)
  const [displayName, setDisplayName] = useState(profile.display_name ?? '')
  const [biography, setBiography] = useState(profile.biography ?? '')
  const [isPublic, setIsPublic] = useState(profile.is_public)
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormError('')

    const next: Errors = {
      username: validateUsername(username),
      displayName: displayName.length > 50 ? 'Máximo 50 caracteres.' : undefined,
      biography: biography.length > 500 ? 'Máximo 500 caracteres.' : undefined,
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) return

    setSubmitting(true)
    const { error } = await supabase
      .from('profiles')
      .update({
        username,
        display_name: displayName.trim() || null,
        biography: biography.trim() || null,
        is_public: isPublic,
      })
      .eq('id', profile.id)
    setSubmitting(false)

    if (error) {
      if (error.code === '23505') setErrors({ username: 'Ese nombre de usuario ya está en uso. Prueba con otro.' })
      else setFormError('No se pudieron guardar los cambios. Inténtalo de nuevo.')
      return
    }
    await refreshProfile()
    navigate(`/u/${username}`)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      {formError && <Alert>{formError}</Alert>}
      <Input
        label="Nombre de usuario"
        value={username}
        onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
        error={errors.username}
        maxLength={20}
      />
      <p className="-mt-3 text-xs text-muted">
        Si lo cambias, tu enlace público anterior dejará de funcionar.
      </p>
      <Input
        label="Nombre para mostrar"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        error={errors.displayName}
        maxLength={50}
      />
      <Textarea
        label="Biografía"
        value={biography}
        onChange={(e) => setBiography(e.target.value)}
        error={errors.biography}
        hint={`${biography.length}/500`}
        maxLength={500}
      />
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={isPublic}
          onChange={(e) => setIsPublic(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-celadon"
        />
        <span>
          <span className="font-medium">Perfil público</span>
          <span className="block text-muted">
            Si lo desactivas, solo tú podrás ver tu perfil. Tu biblioteca siempre es privada.
          </span>
        </span>
      </label>
      <div className="flex gap-3">
        <Button type="submit" loading={submitting}>
          Guardar cambios
        </Button>
        <Link
          to={`/u/${profile.username}`}
          className="inline-flex items-center rounded-md px-4 py-2 text-sm font-semibold text-muted hover:text-paper"
        >
          Cancelar
        </Link>
      </div>
    </form>
  )
}

export default function SettingsPage() {
  const { profile } = useAuth()
  if (!profile) return <p className="py-16 text-center text-muted">Cargando…</p>

  return (
    <section className="mx-auto flex w-full max-w-xl flex-col gap-8">
      <h1 className="text-3xl font-bold">Editar perfil</h1>
      <AvatarEditor profile={profile} />
      <hr className="border-line" />
      <SettingsForm key={profile.id} profile={profile} />
    </section>
  )
}
