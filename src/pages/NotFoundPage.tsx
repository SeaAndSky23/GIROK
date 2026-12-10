import { Link } from 'react-router'

export default function NotFoundPage() {
  return (
    <section className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-3xl font-bold">Esta página no existe</h1>
      <p className="mt-4 text-muted">Revisa el enlace o vuelve al catálogo para seguir explorando.</p>
      <Link to="/" className="mt-6 inline-block text-celadon hover:underline">Ir al catálogo</Link>
    </section>
  )
}
