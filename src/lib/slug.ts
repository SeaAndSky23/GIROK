export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/

// "Torre de Dios: ¡Año 2!" → "torre-de-dios-ano-2"
export function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/g, '')
}
