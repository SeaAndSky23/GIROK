import type { ReactNode } from 'react'

interface AlertProps {
  variant?: 'error' | 'success'
  children: ReactNode
}

export function Alert({ variant = 'error', children }: AlertProps) {
  const styles =
    variant === 'error'
      ? 'border-danger/40 bg-danger/10 text-danger'
      : 'border-celadon/40 bg-celadon/10 text-celadon'
  return (
    <p role={variant === 'error' ? 'alert' : 'status'} className={`rounded-md border px-3 py-2 text-sm ${styles}`}>
      {children}
    </p>
  )
}
