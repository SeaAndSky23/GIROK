import { supabase } from './supabase'

const BUCKET = 'covers'
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_INPUT_BYTES = 8 * 1024 * 1024
const WIDTH = 600
const HEIGHT = 900 // proporción 2:3, la misma de las tarjetas

export function validateCoverFile(file: File): string | undefined {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Elige una imagen JPG, PNG o WebP.'
  if (file.size > MAX_INPUT_BYTES) return 'La imagen pesa más de 8 MB. Elige una más ligera.'
  return undefined
}

// Recorta al centro en proporción 2:3 y reduce a 600×900 en formato WebP.
async function toCoverBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const ratio = WIDTH / HEIGHT
  let sw = bitmap.width
  let sh = bitmap.height
  if (sw / sh > ratio) sw = sh * ratio
  else sh = sw / ratio

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la imagen.')
  ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, WIDTH, HEIGHT)
  bitmap.close()

  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo procesar la imagen.'))),
      'image/webp',
      0.85,
    ),
  )
}

export function coverUrl(path: string | null | undefined): string | null {
  if (!path) return null
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

// Devuelve la ruta guardada en la BD (cover_path)
export async function uploadCover(file: File): Promise<string> {
  const blob = await toCoverBlob(file)
  const ext = blob.type === 'image/webp' ? 'webp' : 'png'
  const path = `${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error
  return path
}

export async function removeCover(path: string | null) {
  if (path) await supabase.storage.from(BUCKET).remove([path])
}
