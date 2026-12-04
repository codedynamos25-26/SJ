/**
 * Input validation & sanitization helpers to protect against XSS,
 * dangerous URL schemes, SVG script injection, and oversized payloads.
 */

export function sanitizeHttpUrl(raw: unknown): string | null | undefined {
  if (raw === undefined) return undefined
  if (raw === null) return null
  if (typeof raw !== 'string') return null

  const trimmed = raw.trim()
  if (!trimmed) return null

  // Disallow dangerous schemes outright
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    throw new Error('Unsafe URL protocol is not allowed')
  }

  const normalized =
    trimmed.startsWith('http://') || trimmed.startsWith('https://')
      ? trimmed
      : `https://${trimmed}`

  try {
    const parsed = new URL(normalized)
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Only HTTP/HTTPS URLs are allowed')
    }
    return parsed.toString()
  } catch {
    throw new Error('Invalid URL format')
  }
}

export function sanitizeImageInput(raw: unknown, maxBytes = 1_500_000): string | null | undefined {
  if (raw === undefined) return undefined
  if (raw === null) return null
  if (typeof raw !== 'string') return null

  const trimmed = raw.trim()
  if (!trimmed) return null

  // Allow safe local public paths (e.g. /demo/member_1.webp)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed.slice(0, 300)
  }

  // Allow raster data URIs only (explicitly exclude image/svg+xml which can execute scripts)
  const compactDataUri = trimmed.replace(/\s+/g, '')
  if (/^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(compactDataUri)) {
    if (compactDataUri.length > maxBytes) {
      throw new Error('Uploaded image is too large')
    }
    return compactDataUri
  }

  // Otherwise must be a safe http/https URL
  return sanitizeHttpUrl(trimmed) ?? null
}
