import { Link } from 'react-router'

interface ManhwaCardProps {
  slug: string
  title: string
  coverUrl?: string | null
  rating?: number
  readers?: number
}

export function ManhwaCard({ slug, title, coverUrl, rating = 0, readers = 0 }: ManhwaCardProps) {
  return (
    <Link to={`/manhwa/${slug}`} className="group flex flex-col gap-2">
      <div className="aspect-[2/3] overflow-hidden rounded-sm border border-line bg-raised">
        {coverUrl ? (
          <img
            src={coverUrl}
            alt={`Portada de ${title}`}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-5xl text-muted/50">
            {title.charAt(0)}
          </div>
        )}
      </div>
      <h3 className="line-clamp-2 font-sans text-sm font-semibold leading-snug group-hover:text-celadon">
        {title}
      </h3>
      <p className="flex gap-3 text-xs text-muted">
        <span className="text-gold">★ {rating > 0 ? rating.toFixed(1) : 'Sin notas'}</span>
        <span>
          {readers} {readers === 1 ? 'lector' : 'lectores'}
        </span>
      </p>
    </Link>
  )
}
