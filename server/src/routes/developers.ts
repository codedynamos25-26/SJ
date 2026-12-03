import { Router } from 'express'
import { asc, desc } from 'drizzle-orm'
import { db, developers } from '../db'
import { cacheGet, cacheSet } from '../lib/cache'

const router = Router()

export function parseYearStart(year?: string | null): number {
  const match = String(year || '').match(/\d{4}/)
  return match ? parseInt(match[0], 10) : 0
}

// GET /api/developers
router.get('/', async (_req, res) => {
  try {
    const cacheKey = 'developers:all'
    const cached = await cacheGet<any[]>(cacheKey)
    if (cached) {
      res.json(cached)
      return
    }

    const list = await db
      .select()
      .from(developers)
      .orderBy(desc(developers.isFounder), asc(developers.id))

    const sorted = [...list].sort((a, b) => {
      if (a.isFounder !== b.isFounder) return a.isFounder ? -1 : 1
      const yDiff = parseYearStart(b.year) - parseYearStart(a.year)
      if (yDiff !== 0) return yDiff
      return a.id - b.id
    })

    await cacheSet(cacheKey, sorted, 60)
    res.json(sorted)
  } catch (err) {
    console.warn('Developers query unavailable, returning empty list:', (err as Error)?.message)
    res.json([])
  }
})

export default router
