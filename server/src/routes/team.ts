import { Router } from 'express'
import { asc, sql } from 'drizzle-orm'
import { db, teamMembers } from '../db'
import { getOrSetCache } from '../lib/cache'

const router = Router()

function parseYearStart(year?: string | null): number {
  const match = String(year || '').match(/\d{4}/)
  return match ? parseInt(match[0], 10) : 0
}

// GET /api/team
router.get('/', async (_req, res) => {
  try {
    const { data, hit } = await getOrSetCache('team:all', 60, async () => {
      try {
        await db.execute(sql`ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "github_url" text;`).catch(() => {})
        const all = await db.select().from(teamMembers).orderBy(asc(teamMembers.id))
        return [...all].sort((a, b) => {
          const yDiff = parseYearStart(b.year) - parseYearStart(a.year)
          if (yDiff !== 0) return yDiff
          return a.id.localeCompare(b.id)
        })
      } catch {
        const fallback = await db.select({
          id: teamMembers.id,
          name: teamMembers.name,
          role: teamMembers.role,
          dept: teamMembers.dept,
          instagramUrl: teamMembers.instagramUrl,
          linkedinUrl: teamMembers.linkedinUrl,
          tier: teamMembers.tier,
          image: teamMembers.image,
        }).from(teamMembers).orderBy(asc(teamMembers.id))
        return fallback.map((m) => ({ ...m, githubUrl: null, year: '2025-26' }))
      }
    })
    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
    res.json(data)
  } catch (err) {
    console.error('Team fetch error:', err)
    res.json([])
  }
})

export default router
