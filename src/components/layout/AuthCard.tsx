import type { ReactNode } from 'react'

interface AuthCardProps {
  title: string
  subtitle?: string
  children?: ReactNode
  footer?: ReactNode
}

export function AuthCard({ title, subtitle, children, footer }: AuthCardProps) {
  return (
    <section className="mx-auto w-full max-w-sm py-8">
      <h1 className="text-3xl font-bold">{title}</h1>
      {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      {children && <div className="mt-8 rounded-lg border border-line p-6">{children}</div>}
      {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
    </section>
  )
}
