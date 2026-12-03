import { Router } from 'express'
import { db, users } from '../db'
import { sql } from 'drizzle-orm'
import { getOrSetCache } from '../lib/cache'

const router = Router()

// GET /api/leaderboard — returns all members ordered by XP (single-flight coalesced & cached 60s)
router.get('/', async (_req, res) => {
  try {
    const { data: withBadge, hit } = await getOrSetCache('leaderboard:all', 60, async () => {
      const rows = await db
        .select({
          id:           users.id,
          name:         users.name,
          usn:          users.usn,
          xp:           users.xp,
          rank:         users.rank,
          track:        users.track,
          department:   users.department,
          year:         users.year,
          semester:     users.semester,
          avatar:       users.avatar,
          githubUrl:    users.githubUrl,
          linkedinUrl:  users.linkedinUrl,
          leetcodeProfile: users.leetcodeProfile,
          leetcodeSolved: users.leetcodeSolved,
          leetcodeRating: users.leetcodeRating,
          completedChallenges: sql<number>`0`,
          streak:       sql<number>`0`,
        })
        .from(users)

      const mapped = rows.map((u) => {
        const lSolved = u.leetcodeSolved ?? 0
        const lRating = u.leetcodeRating ?? 0
        const leetcodeScore = Math.floor(lSolved * 0.4 + lRating * 0.6)
        return { ...u, xp: u.xp + leetcodeScore }
      })

      mapped.sort((a, b) => b.xp - a.xp)

      return mapped.map((u, i) => ({
        ...u,
        position: i + 1,
        badge: u.xp >= 15000 ? 'Legendary' : u.xp >= 10000 ? 'Architect' : u.xp >= 7000 ? 'Elite' : u.xp >= 4000 ? 'Expert' : u.xp >= 1000 ? 'Senior' : 'Member',
      }))
    })

    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60')
    res.json(withBadge)
  } catch (err) {
    console.error('Leaderboard fetch error:', err)
    res.status(500).json({ error: 'Failed to retrieve leaderboard data' })
  }
})

export default router
