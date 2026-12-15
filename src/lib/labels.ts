import type { Database } from '../types/database'

type Enums = Database['public']['Enums']

export const workTypeLabel: Record<Enums['work_type'], string> = {
  manhwa: 'Manhwa',
  novel: 'Novela',
}

export const publicationStatusLabel: Record<Enums['publication_status'], string> = {
  ongoing: 'En emisión',
  completed: 'Finalizado',
  hiatus: 'En pausa',
  cancelled: 'Cancelado',
}

export const authorRoleLabel: Record<Enums['author_role'], string> = {
  story: 'Historia',
  art: 'Arte',
  original_author: 'Autor original',
  adaptation: 'Adaptación',
}

export const readingStatusLabel: Record<Enums['reading_status'], string> = {
  plan_to_read: 'Por leer',
  reading: 'Leyendo',
  completed: 'Completado',
  on_hold: 'En pausa',
  dropped: 'Abandonado',
}
