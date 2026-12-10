import { Link } from 'react-router'

export function Logo() {
  return (
    <Link to="/" className="flex items-baseline gap-2" aria-label="Girok, ir al inicio">
      <span className="font-display text-2xl font-bold tracking-tight">Girok</span>
      <span className="font-display text-sm text-celadon" aria-hidden="true">기록</span>
    </Link>
  )
}
