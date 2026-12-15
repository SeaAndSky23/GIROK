interface AvatarProps {
  url?: string | null
  name: string
  size?: 'sm' | 'md' | 'lg'
}

const sizes = {
  sm: 'h-7 w-7 text-xs',
  md: 'h-10 w-10 text-base',
  lg: 'h-24 w-24 text-4xl',
}

export function Avatar({ url, name, size = 'md' }: AvatarProps) {
  if (url) {
    return (
      <img
        src={url}
        alt=""
        className={`${sizes[size]} shrink-0 rounded-full border border-line object-cover`}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className={`${sizes[size]} flex shrink-0 items-center justify-center rounded-full border border-line bg-raised font-display text-muted`}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
