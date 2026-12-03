/**
 * Shared newest-first sorting utilities across events, challenges, gallery, projects, and announcements.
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
