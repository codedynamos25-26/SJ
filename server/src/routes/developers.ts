import { Router } from 'express'
import { asc, desc, sql } from 'drizzle-orm'
import { db, developers } from '../db'
import { cacheGet, cacheSet } from '../lib/cache'

const router = Router()

export async function ensureDevelopersTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "developers" (
      "id" serial PRIMARY KEY NOT NULL,
      "name" text NOT NULL,
      "role" text NOT NULL,
      "year" text NOT NULL DEFAULT '2025-26',
      "bio" text NOT NULL DEFAULT '',
      "highlights" text[] NOT NULL DEFAULT ARRAY[]::text[],
      "github_url" text,
      "linkedin_url" text,
      "instagram_url" text,
      "image" text,
      "is_founder" boolean NOT NULL DEFAULT false
    );
  `)
}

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

    await ensureDevelopersTable()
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
