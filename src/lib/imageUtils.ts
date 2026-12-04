/**
 * Validates and normalizes user-submitted external links to safe http/https URLs.
 * Blocks javascript:, data:, vbscript:, file:, and other dangerous URI schemes.
 */
export const safeExternalUrl = (url?: string | null): string | undefined => {
  if (!url || typeof url !== 'string') return undefined
  const trimmed = url.trim()
  if (!trimmed) return undefined
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return undefined
  const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
  try {
    const parsed = new URL(normalized)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return undefined
    return parsed.toString()
  } catch {
    return undefined
  }
}

/**
 * Auto-converts Google Drive file/view links to direct high-speed CDN image URLs.
 */
export const formatDriveImageUrl = (url: string): string => {
  if (!url) return ''
  const formatted = url.trim()
  if (formatted.includes('drive.google.com/file/d/')) {
    const id = formatted.split('/d/')[1]?.split('/')[0]?.split('?')[0]
    if (id) return `https://lh3.googleusercontent.com/d/${id}`
  }
  if (formatted.includes('drive.google.com/open?id=') || formatted.includes('drive.google.com/uc?id=')) {
    const id = formatted.split('id=')[1]?.split('&')[0]
    if (id) return `https://lh3.googleusercontent.com/d/${id}`
  }
  return formatted
}

const MAX_ENCODED_CHARS = 350_000

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === 'string' && reader.result.length > 0) {
        resolve(reader.result)
      } else {
        reject(new Error('Could not read the selected image file.'))
      }
    }
    reader.onerror = () => reject(new Error('Failed to read the selected image file.'))
    reader.readAsDataURL(file)
  })

const loadImageSource = async (
  file: File,
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> => {
  // Prefer ObjectURL so multi-megabyte photos never allocate a huge base64 string just to decode
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(file)
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image()
        el.onload = () => resolve(el)
        el.onerror = () => reject(new Error('HTMLImageElement decode failed'))
        el.src = objectUrl
      })
      const width = img.naturalWidth || img.width
      const height = img.naturalHeight || img.height
      if (width > 0 && height > 0) {
        return {
          width,
          height,
          draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
          cleanup: () => URL.revokeObjectURL(objectUrl),
        }
      }
      URL.revokeObjectURL(objectUrl)
    } catch {
      URL.revokeObjectURL(objectUrl)
    }
  }

  // Fallback to createImageBitmap (handles certain browser codec & orientation edge cases)
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          width: bitmap.width,
          height: bitmap.height,
          draw: (ctx, w, h) => ctx.drawImage(bitmap, 0, 0, w, h),
          cleanup: () => bitmap.close(),
        }
      }
      bitmap.close()
    } catch {
      // fall through to DataURL fallback
    }
  }

  // Final fallback via FileReader DataURL
  const rawUrl = await readFileAsDataUrl(file)
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image()
    el.onload = () => resolve(el)
    el.onerror = () =>
      reject(new Error('Unsupported or unreadable image format. Please choose a PNG, JPG, WebP, or GIF image.'))
    el.src = rawUrl
  })
  const width = img.naturalWidth || img.width
  const height = img.naturalHeight || img.height
  if (width <= 0 || height <= 0) {
    throw new Error('Selected image appears empty or corrupted.')
  }
  return {
    width,
    height,
    draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
    cleanup: () => {},
  }
}

/**
 * Reliable client-side image normalizer & compressor.
 * Handles tiny (<10KB) and huge (25MB+) files uniformly, outputting a verified compact WebP/JPEG Data URI.
 */
export const compressImage = async (
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.82,
): Promise<string> => {
  if (!file || file.size === 0) {
    throw new Error('Selected image file is empty. Please pick a valid photo.')
  }

  const lowerName = file.name.toLowerCase()
  if (file.type === 'image/svg+xml' || lowerName.endsWith('.svg')) {
    throw new Error('SVG images are not allowed for profile photos. Please choose PNG, JPG, or WebP.')
  }
  // Preserve small animated GIFs directly when safely within the payload budget
  if (file.type === 'image/gif' && file.size <= 450 * 1024) {
    const gifUrl = await readFileAsDataUrl(file)
    if (/^data:image\/gif;base64,[A-Za-z0-9+/=]+$/i.test(gifUrl) && gifUrl.length <= MAX_ENCODED_CHARS * 2) {
      return gifUrl
    }
  }

  const isHeic =
    file.type === 'image/heic' ||
    file.type === 'image/heif' ||
    lowerName.endsWith('.heic') ||
    lowerName.endsWith('.heif')

  const source = await loadImageSource(file).catch((err) => {
    if (isHeic) {
      throw new Error('HEIC photos are not supported by this browser. Please select a JPG or PNG photo.')
    }
    throw err
  })
  try {
    let width = source.width
    let height = source.height

    if (width > maxWidth || height > maxHeight) {
      if (width / height > maxWidth / maxHeight) {
        height = Math.max(1, Math.round((height * maxWidth) / width))
        width = maxWidth
      } else {
        width = Math.max(1, Math.round((width * maxHeight) / height))
        height = maxHeight
      }
    }

    const encodeWithSize = (w: number, h: number, q: number): string => {
      const canvas = document.createElement('canvas')
      canvas.width = Math.max(1, w)
      canvas.height = Math.max(1, h)
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        throw new Error('Browser canvas is unavailable for image processing.')
      }

      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      source.draw(ctx, canvas.width, canvas.height)

      const webp = canvas.toDataURL('image/webp', q)
      if (webp && webp.length > 64 && webp.startsWith('data:image/webp;base64,')) {
        return webp
      }

      // JPEG fallback (paint dark surface behind transparent pixels)
      ctx.globalCompositeOperation = 'destination-over'
      ctx.fillStyle = '#0d141c'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'source-over'

      const jpeg = canvas.toDataURL('image/jpeg', q)
      if (jpeg && jpeg.length > 64 && jpeg.startsWith('data:image/jpeg;base64,')) {
        return jpeg
      }

      const png = canvas.toDataURL('image/png')
      if (png && png.length > 64 && png.startsWith('data:image/png;base64,')) {
        return png
      }
      throw new Error('Failed to encode profile image.')
    }

    let currentW = width
    let currentH = height
    let currentQ = quality
    let out = encodeWithSize(currentW, currentH, currentQ)

    // Progressively compact until safely below server & localStorage limits
    for (let attempt = 0; attempt < 8 && out.length > MAX_ENCODED_CHARS; attempt++) {
      currentQ = Math.max(0.36, Number((currentQ - 0.1).toFixed(2)))
      currentW = Math.max(128, Math.round(currentW * 0.78))
      currentH = Math.max(128, Math.round(currentH * 0.78))
      out = encodeWithSize(currentW, currentH, currentQ)
    }

    if (out.length > 1_200_000) {
      throw new Error('Image remains too large after compression. Please pick a smaller image.')
    }

    return out
  } finally {
    source.cleanup()
  }
}
