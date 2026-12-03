import { Router } from 'express'
import { sql } from 'drizzle-orm'
import { db, users, events, challenges, projects } from '../db'
import { getOrSetCache } from '../lib/cache'

const router = Router()

// Public home stats endpoint (single-flight coalesced & cached 180s)
router.get('/home', async (_req, res): Promise<void> => {
  try {
    const { data: payload, hit } = await getOrSetCache('stats:home', 180, async () => {
      const [[{ totalUsers }], [{ totalEvents }], [{ totalChallenges }], [{ totalProjects }]] = await Promise.all([
        db.select({ totalUsers:      sql<number>`count(*)` }).from(users),
        db.select({ totalEvents:     sql<number>`count(*)` }).from(events),
        db.select({ totalChallenges: sql<number>`count(*)` }).from(challenges),
        db.select({ totalProjects:   sql<number>`count(*)` }).from(projects),
      ])

      return {
        totalUsers: Number(totalUsers || 0),
        totalEvents: Number(totalEvents || 0),
        totalChallenges: Number(totalChallenges || 0),
        totalProjects: Number(totalProjects || 0),
      }
    })

    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120')
    res.json(payload)
  } catch (err) {
    console.error('Stats error:', err)
    // Return safe default fallback instead of 500 error to keep home page healthy
    res.json({
      totalUsers: 0,
      totalEvents: 0,
      totalChallenges: 0,
      totalProjects: 0,
    })
  }
})

export default router

