import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'
import { AuthCard } from '../components/layout/AuthCard'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { validateEmail, validatePassword, validateUsername } from '../lib/validation'
import { translateAuthError } from '../lib/authErrors'

type Field = 'username' | 'email' | 'password' | 'confirm'
type Errors = Partial<Record<Field, string>>

export default function RegisterPage() {
  const { session } = useAuth()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState('')
  const [sentTo, setSentTo] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (session) return <Navigate to="/" replace />

  if (sentTo) {
    return (
      <AuthCard
        title="Revisa tu correo"
        subtitle={`Enviamos un enlace de confirmación a ${sentTo}. Ábrelo para activar tu cuenta. Si no lo ves, revisa la carpeta de spam.`}
        footer={<Link to="/ingresar" className="text-celadon hover:underline">Ir a ingresar</Link>}
      />
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormError('')

    const next: Errors = {
      username: validateUsername(username),
      email: validateEmail(email),
      password: validatePassword(password),
      confirm: confirm !== password ? 'Las contraseñas no coinciden.' : undefined,
    }
    setErrors(next)
    if (Object.values(next).some(Boolean)) return

    setSubmitting(true)
    const { data: available, error: rpcError } = await supabase.rpc('is_username_available', {
      p_username: username,
    })
    if (rpcError) {
      setFormError('No se pudo comprobar el nombre de usuario. Inténtalo de nuevo.')
      setSubmitting(false)
      return
    }
    if (!available) {
      setErrors({ username: 'Ese nombre de usuario ya está en uso. Prueba con otro.' })
      setSubmitting(false)
      return
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username, display_name: username },
        emailRedirectTo: `${window.location.origin}/`,
      },
    })
    setSubmitting(false)

    if (error) {
      setFormError(translateAuthError(error))
      return
    }
    if (!data.session) setSentTo(email)
  }

  return (
    <AuthCard
      title="Crear cuenta"
      subtitle="Guarda tu progreso y arma tu biblioteca."
      footer={
        <>
          ¿Ya tienes cuenta? <Link to="/ingresar" className="text-celadon hover:underline">Ingresar</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
        <Input
          label="Nombre de usuario"
          autoComplete="username"
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase().trim())}
          error={errors.username}
          placeholder="lectora_nocturna"
        />
        <Input
          label="Correo"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value.trim())}
          error={errors.email}
        />
        <Input
          label="Contraseña"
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
        <Button type="submit" loading={submitting} className="mt-2">
          Crear cuenta
        </Button>
      </form>
    </AuthCard>
  )
}
