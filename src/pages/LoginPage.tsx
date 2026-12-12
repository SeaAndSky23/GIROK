import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { supabase } from '../lib/supabase'
import { useAuth } from '../features/auth/useAuth'
import { AuthCard } from '../components/layout/AuthCard'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { translateAuthError } from '../lib/authErrors'

export default function LoginPage() {
  const { session } = useAuth()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [formError, setFormError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (session) return <Navigate to={from} replace />

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormError('')
    if (!email || !password) {
      setFormError('Escribe tu correo y tu contraseña.')
      return
    }
    setSubmitting(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setSubmitting(false)
    if (error) setFormError(translateAuthError(error))
  }

  return (
    <AuthCard
      title="Ingresar"
      subtitle="Continúa donde te quedaste."
      footer={
        <>
          ¿No tienes cuenta? <Link to="/registro" className="text-celadon hover:underline">Crear cuenta</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {formError && <Alert>{formError}</Alert>}
        <Input
          label="Correo"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value.trim())}
        />
        <Input
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Link to="/recuperar" className="self-end text-sm text-muted hover:text-celadon">
          ¿Olvidaste tu contraseña?
        </Link>
        <Button type="submit" loading={submitting}>
          Ingresar
        </Button>
      </form>
    </AuthCard>
  )
}
