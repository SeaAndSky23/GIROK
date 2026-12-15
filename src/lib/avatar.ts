import { supabase } from './supabase'

const BUCKET = 'avatars'
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_INPUT_BYTES = 5 * 1024 * 1024
const OUTPUT_SIZE = 256

export function validateAvatarFile(file: File): string | undefined {
  if (!ALLOWED_TYPES.includes(file.type)) return 'Elige una imagen JPG, PNG o WebP.'
  if (file.size > MAX_INPUT_BYTES) return 'La imagen pesa más de 5 MB. Elige una más ligera.'
  return undefined
}

// Recorta al centro, reduce a 256×256 y re-codifica: la foto final pesa pocos KB
// y se descartan los metadatos del original (ubicación GPS, cámara, etc.).
async function toSquareBlob(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT_SIZE
  canvas.height = OUTPUT_SIZE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('No se pudo procesar la imagen.')
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    OUTPUT_SIZE,
    OUTPUT_SIZE,
  )
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se pudo procesar la imagen.'))),
      'image/webp',
      0.85,
    ),
  )
}

function pathFromUrl(url: string | null): string | null {
  if (!url) return null
  const marker = `/${BUCKET}/`
  const i = url.indexOf(marker)
  return i === -1 ? null : url.slice(i + marker.length)
}

async function removeFile(url: string | null) {
  const path = pathFromUrl(url)
  if (path) await supabase.storage.from(BUCKET).remove([path])
}

export async function uploadAvatar(userId: string, file: File, previousUrl: string | null) {
  const blob = await toSquareBlob(file)
  const ext = blob.type === 'image/webp' ? 'webp' : 'png'
  // Nombre único: evita que el navegador muestre una foto vieja en caché.
  const path = `${userId}/avatar-${Date.now()}.${ext}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: '31536000' })
  if (error) throw error

  const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: data.publicUrl })
    .eq('id', userId)
  if (updateError) throw updateError

  await removeFile(previousUrl)
}

export async function removeAvatar(userId: string, currentUrl: string | null) {
  const { error } = await supabase.from('profiles').update({ avatar_url: null }).eq('id', userId)
  if (error) throw error
  await removeFile(currentUrl)
}
