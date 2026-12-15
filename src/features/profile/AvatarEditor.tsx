import { useRef, useState, type ChangeEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import type { Profile } from '../auth/authContext'
import { Avatar } from '../../components/ui/Avatar'
import { Button } from '../../components/ui/Button'
import { Alert } from '../../components/ui/Alert'
import { removeAvatar, uploadAvatar, validateAvatarFile } from '../../lib/avatar'

export function AvatarEditor({ profile }: { profile: Profile }) {
  const { refreshProfile } = useAuth()
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ type: 'error' | 'success'; text: string } | null>(null)

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const invalid = validateAvatarFile(file)
    if (invalid) {
      setMessage({ type: 'error', text: invalid })
      return
    }

    setBusy(true)
    setMessage(null)
    try {
      await uploadAvatar(profile.id, file, profile.avatar_url)
      await refreshProfile()
      setMessage({ type: 'success', text: 'Foto actualizada.' })
    } catch {
      setMessage({ type: 'error', text: 'No se pudo subir la foto. Inténtalo de nuevo.' })
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    setBusy(true)
    setMessage(null)
    try {
      await removeAvatar(profile.id, profile.avatar_url)
      await refreshProfile()
      setMessage({ type: 'success', text: 'Foto eliminada.' })
    } catch {
      setMessage({ type: 'error', text: 'No se pudo quitar la foto. Inténtalo de nuevo.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-5">
        <Avatar url={profile.avatar_url} name={profile.display_name || profile.username} size="lg" />
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="secondary" loading={busy} onClick={() => inputRef.current?.click()}>
            {profile.avatar_url ? 'Cambiar foto' : 'Subir foto'}
          </Button>
          {profile.avatar_url && (
            <Button type="button" variant="ghost" disabled={busy} onClick={handleRemove}>
              Quitar foto
            </Button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          onChange={handleFile}
        />
      </div>
      <p className="text-xs text-muted">JPG, PNG o WebP de hasta 5 MB. Se recorta en cuadrado automáticamente.</p>
      {message && <Alert variant={message.type}>{message.text}</Alert>}
    </div>
  )
}
