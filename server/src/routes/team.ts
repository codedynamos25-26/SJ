import { Router } from 'express'
import { asc } from 'drizzle-orm'
import { db, teamMembers } from '../db'

const router = Router()

function parseYearStart(year?: string | null): number {
  const match = String(year || '').match(/\d{4}/)
  return match ? parseInt(match[0], 10) : 0
}

// GET /api/team
router.get('/', async (_req, res) => {
  try {
    const all = await db.select().from(teamMembers).orderBy(asc(teamMembers.id))
    const sorted = [...all].sort((a, b) => {
      const yDiff = parseYearStart(b.year) - parseYearStart(a.year)
      if (yDiff !== 0) return yDiff
      return a.id.localeCompare(b.id)
    })
    res.json(sorted)
  } catch (err) {
    // Graceful fallback if 'year' column hasn't been added yet during rolling deploy
    try {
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
      res.json(fallback.map((m) => ({ ...m, year: '2025-26' })))
    } catch (innerErr) {
      console.error('Team fetch error:', innerErr)
      res.json([])
    }
  }
})

export default router
