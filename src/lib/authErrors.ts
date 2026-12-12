import type { AuthError } from '@supabase/supabase-js'

const messages: Record<string, string> = {
  invalid_credentials: 'El correo o la contraseña no coinciden.',
  email_not_confirmed: 'Confirma tu correo antes de ingresar. Revisa tu bandeja de entrada o la carpeta de spam.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Intenta ingresar.',
  weak_password: 'La contraseña es muy débil. Usa al menos 8 caracteres con letras y números.',
  same_password: 'La nueva contraseña debe ser distinta de la anterior.',
  over_email_send_rate_limit: 'Se enviaron demasiados correos. Espera unos minutos e inténtalo de nuevo.',
  over_request_rate_limit: 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.',
}

export function translateAuthError(error: AuthError): string {
  return (error.code && messages[error.code]) || 'No se pudo completar la acción. Inténtalo de nuevo en unos minutos.'
}
