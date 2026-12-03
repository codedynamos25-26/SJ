/**
 * Shared frontend newest-first date sorting & category color differentiation.
 */

const normalizeDateString = (raw: string): string => {
  const trimmed = raw.trim().replace(/[\u2013\u2014]/g, '-')
  if (/^\d{4}-\d{1,2}-\d{1,2}/.test(trimmed)) return trimmed
  return trimmed.replace(/(\b\d{1,2})\s*-\s*\d{1,2}\b/g, '$1')
}

const parseDateMeta = (
  value?: string | Date | null,
  fallbackYear?: string | null,
): { year: number; exactMs: number } => {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return { year: value.getFullYear(), exactMs: value.getTime() }
  }

  if (typeof value === 'string' && value.trim()) {
    const trimmed = value.trim()
    if (/^\d{4}$/.test(trimmed)) {
      return { year: Number(trimmed), exactMs: 0 }
    }
    const normalized = normalizeDateString(trimmed)
    const parsed = Date.parse(normalized)
    if (!Number.isNaN(parsed)) {
      const d = new Date(parsed)
      return { year: d.getFullYear(), exactMs: parsed }
    }
    const yrMatch = trimmed.match(/\b(20\d{2}|19\d{2})\b/)
    if (yrMatch) {
      return { year: Number(yrMatch[1]), exactMs: 0 }
    }
  }

  if (fallbackYear && /^\d{4}$/.test(fallbackYear.trim())) {
    return { year: Number(fallbackYear.trim()), exactMs: 0 }
  }

  return { year: 0, exactMs: 0 }
}

export const extractIdTimestamp = (id?: string | null): number => {
  if (!id) return 0
  const match = String(id).match(/(\d+)$/)
  if (!match) return 0
  const num = Number(match[1])
  return Number.isFinite(num) ? num : 0
}

export const sortNewestFirst = <T extends { id: string }>(
  items: T[],
  getDate?: (item: T) => string | Date | null | undefined,
  getYear?: (item: T) => string | null | undefined,
): T[] => {
  return [...items].sort((a, b) => {
    const aMeta = parseDateMeta(getDate?.(a), getYear?.(a))
    const bMeta = parseDateMeta(getDate?.(b), getYear?.(b))

    if (aMeta.year !== bMeta.year) {
      return bMeta.year - aMeta.year
    }
    if (aMeta.exactMs && bMeta.exactMs && aMeta.exactMs !== bMeta.exactMs) {
      return bMeta.exactMs - aMeta.exactMs
    }
    if (aMeta.exactMs !== bMeta.exactMs) {
      return bMeta.exactMs - aMeta.exactMs
    }

    const aIdTs = extractIdTimestamp(a.id)
    const bIdTs = extractIdTimestamp(b.id)
    if (aIdTs !== bIdTs) {
      return bIdTs - aIdTs
    }
    return b.id.localeCompare(a.id)
  })
}

export interface CategoryColorMeta {
  textDarkBg: string
  textLightBg: string
  badge: string
  dot: string
}

/**
 * Distinct text & badge colors for Workshops, Hackathons, Meetups, Competitions.
 */
export const getCategoryColor = (tagOrType?: string | null): CategoryColorMeta => {
  const lower = (tagOrType || '').toLowerCase()
  if (lower.includes('hackathon')) {
    return {
      textDarkBg: 'text-[#ef4444]',
      textLightBg: 'text-[#b91c1c]',
      badge: 'bg-[#dc2626] text-white',
      dot: 'bg-[#ef4444] shadow-[0_0_8px_#ef4444]',
    }
  }
  if (lower.includes('workshop')) {
    return {
      textDarkBg: 'text-[#fbbf24]',
      textLightBg: 'text-[#b45309]',
      badge: 'bg-[#fbbf24] text-[#07090d]',
      dot: 'bg-[#fbbf24] shadow-[0_0_8px_#fbbf24]',
    }
  }
  if (lower.includes('meetup')) {
    return {
      textDarkBg: 'text-[#34d399]',
      textLightBg: 'text-[#047857]',
      badge: 'bg-[#10b981] text-[#07090d]',
      dot: 'bg-[#34d399] shadow-[0_0_8px_#34d399]',
    }
  }
  if (lower.includes('competition')) {
    return {
      textDarkBg: 'text-[#38bdf8]',
      textLightBg: 'text-[#0369a1]',
      badge: 'bg-[#0ea5e9] text-[#07090d]',
      dot: 'bg-[#38bdf8] shadow-[0_0_8px_#38bdf8]',
    }
  }
  return {
    textDarkBg: 'text-[#e879f9]',
    textLightBg: 'text-[#86198f]',
    badge: 'bg-[#F4F1EA] text-[#07090d]',
    dot: 'bg-[#e879f9] shadow-[0_0_8px_#e879f9]',
  }
}
