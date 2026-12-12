export const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/

export function validateUsername(value: string): string | undefined {
  if (!USERNAME_REGEX.test(value)) {
    return 'Usa de 3 a 20 caracteres: letras minúsculas, números o guion bajo.'
  }
  return undefined
}

export function validateEmail(value: string): string | undefined {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
    return 'Escribe un correo válido, por ejemplo nombre@correo.com.'
  }
  return undefined
}

export function validatePassword(value: string): string | undefined {
  if (value.length < 8) return 'La contraseña necesita al menos 8 caracteres.'
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) return 'Combina letras y números en tu contraseña.'
  return undefined
}
