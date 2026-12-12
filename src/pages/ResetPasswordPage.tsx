import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'
import { AuthCard } from '../components/layout/AuthCard'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { validatePassword } from '../lib/validation'
import { translateAuthError } from '../lib/authErrors'

export default function ResetPasswordPage() {
  const { session, loading } = useAuth()
  const navigate = useNavigate()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (loading) return <p className="py-16 text-center text-muted">Verificando enlace…</p>

  if (!session) {
    return (
      <AuthCard
        title="Enlace no válido"
        subtitle="El enlace expiró o ya se usó. Solicita uno nuevo para cambiar tu contraseña."
        footer={<Link to="/recuperar" className="text-celadon hover:underline">Solicitar nuevo enlace</Link>}
      />
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormError('')
    const next = {
      password: validatePassword(password),
      confirm: confirm !== password ? 'Las contraseñas no coinciden.' : undefined,
    }
    setErrors(next)
    if (next.password || next.confirm) return

    setSubmitting(true)
    const { error } = await supabase.auth.updateUser({ password })
    setSubmitting(false)
    if (error) setFormError(translateAuthError(error))
    else navigate('/', { replace: true })
  }

  return (
    <AuthCard title="Nueva contraseña" subtitle="Elige una contraseña que no uses en otros sitios.">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
        <Input
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Input
          label="Repite la contraseña"
          type="password"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={errors.confirm}
        />
        <Button type="submit" loading={submitting}>
          Guardar contraseña
        </Button>
      </form>
    </AuthCard>
  )
}
