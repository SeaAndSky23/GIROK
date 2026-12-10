interface PagePlaceholderProps {
  title: string
  phase: string
  detail?: string
}

export function PagePlaceholder({ title, phase, detail }: PagePlaceholderProps) {
  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      {detail && <p className="mt-2 text-celadon">{detail}</p>}
      <p className="mt-4 text-muted">Esta pantalla se construye en la {phase}.</p>
    </section>
  )
}
