import { Router } from 'express'
import { asc, desc, sql } from 'drizzle-orm'
import { db, developers } from '../db'
import { getOrSetCache } from '../lib/cache'

const router = Router()

export async function ensureDevelopersTable(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "developers" (
      "id" serial PRIMARY KEY NOT NULL,
      "name" text NOT NULL,
      "role" text NOT NULL,
      "department" text NOT NULL DEFAULT 'CSE',
      "year" text NOT NULL DEFAULT '2025-26',
      "bio" text NOT NULL DEFAULT '',
      "highlights" text[] NOT NULL DEFAULT ARRAY[]::text[],
      "github_url" text,
      "linkedin_url" text,
      "instagram_url" text,
      "image" text,
      "is_founder" boolean NOT NULL DEFAULT false
    );
    ALTER TABLE "developers" ADD COLUMN IF NOT EXISTS "department" text NOT NULL DEFAULT 'CSE';
  `)
}

export function parseYearStart(year?: string | null): number {
  const match = String(year || '').match(/\d{4}/)
  return match ? parseInt(match[0], 10) : 0
}

// GET /api/developers
router.get('/', async (_req, res) => {
  try {
    const { data, hit } = await getOrSetCache('developers:all', 60, async () => {
      await ensureDevelopersTable()
      const list = await db
        .select()
        .from(developers)
        .orderBy(desc(developers.isFounder), asc(developers.id))

      return [...list].sort((a, b) => {
        if (a.isFounder !== b.isFounder) return a.isFounder ? -1 : 1
        const yDiff = parseYearStart(b.year) - parseYearStart(a.year)
        if (yDiff !== 0) return yDiff
        return a.id - b.id
      })
    })
    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
    res.json(data)
  } catch (err) {
    console.warn('Developers query unavailable, returning empty list:', (err as Error)?.message)
    res.json([])
  }
})

export default router
