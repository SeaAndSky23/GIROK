import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { AuthCard } from '../components/layout/AuthCard'
import { Input } from '../components/ui/Input'
import { Button } from '../components/ui/Button'
import { Alert } from '../components/ui/Alert'
import { validateEmail } from '../lib/validation'
import { translateAuthError } from '../lib/authErrors'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string>()
  const [formError, setFormError] = useState('')
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setFormError('')
    const invalid = validateEmail(email)
    setEmailError(invalid)
    if (invalid) return

    setSubmitting(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/restablecer`,
    })
    setSubmitting(false)
    if (error) setFormError(translateAuthError(error))
    else setSent(true)
  }

  return (
    <AuthCard
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace para elegir una nueva."
      footer={<Link to="/ingresar" className="text-celadon hover:underline">Volver a ingresar</Link>}
    >
      {sent ? (
        <Alert variant="success">
          Si existe una cuenta con {email}, recibirás un enlace en unos minutos. Revisa también la carpeta de spam.
        </Alert>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {formError && <Alert>{formError}</Alert>}
          <Input
            label="Correo"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value.trim())}
            error={emailError}
          />
          <Button type="submit" loading={submitting}>
            Enviar enlace
          </Button>
        </form>
      )}
    </AuthCard>
  )
}
