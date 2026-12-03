import { Router } from 'express'
import { eq } from 'drizzle-orm'
import { db, users } from '../db'
import { authenticate } from '../middleware/auth'
import { cacheGet, cacheSet, cacheDel, getOrSetCache } from '../lib/cache'
import { sanitizeHttpUrl, sanitizeImageInput } from '../lib/sanitize'

const router = Router()
router.use(authenticate)

const parseLeetCodeUsername = (input: string): string => {
  const value = input.trim()
  if (!value) return ''

  if (value.includes('leetcode.com')) {
    const match = value.match(/leetcode\.com\/(u|profile)\/([^/?#]+)/i)
    if (match?.[2]) return match[2]
    const fallback = value.replace(/^https?:\/\//i, '').split('/').filter(Boolean)
    return fallback[fallback.length - 1] ?? ''
  }

  return value.replace(/^@/, '')
}

router.post('/leetcode', async (req, res): Promise<void> => {
  const { username } = req.body as { username?: string }
  if (!username) {
    res.status(400).json({ error: 'username or profile link is required' })
    return
  }

  const parsed = parseLeetCodeUsername(username)
  if (!parsed) {
    res.status(400).json({ error: 'Invalid LeetCode profile input' })
    return
  }

  // Check 1-hour cache first
  const cacheKey = `leetcode:${parsed.toLowerCase()}`
  const cached = await cacheGet<any>(cacheKey)
  if (cached) {
    res.setHeader('X-Cache', 'HIT')
    res.json(cached)
    return
  }

  const query = `
    query userPublicProfile($username: String!) {
      matchedUser(username: $username) {
        username
        profile { ranking }
        submitStatsGlobal {
          acSubmissionNum {
            difficulty
            count
            submissions
          }
        }
      }
      userContestRanking(username: $username) {
        rating
      }
    }
  `

  try {
    const response = await fetch('https://leetcode.com/graphql/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'User-Agent': 'CodeDynamosBot/1.0',
        'Referer': 'https://leetcode.com/',
      },
      body: JSON.stringify({ query, variables: { username: parsed } }),
      signal: AbortSignal.timeout(7000),
    })

    if (!response.ok) {
      res.status(502).json({ error: 'Failed to reach LeetCode service' })
      return
    }

    const payload = await response.json() as {
      data?: {
        matchedUser?: {
          username: string
          profile?: { ranking?: number }
          submitStatsGlobal?: {
            acSubmissionNum?: Array<{ difficulty: string; count: number }>
          }
        }
        userContestRanking?: { rating?: number }
      }
      errors?: Array<{ message?: string }>
    }

    const userData = payload.data?.matchedUser
    if (!userData) {
      res.status(404).json({ error: payload.errors?.[0]?.message ?? 'LeetCode profile not found' })
      return
    }

    const stats = userData.submitStatsGlobal?.acSubmissionNum ?? []
    const getCount = (difficulty: string) => stats.find((s) => s.difficulty === difficulty)?.count ?? 0

    const totalSolved = getCount('All')
    const easyCount = getCount('Easy')
    const mediumCount = getCount('Medium')
    const hardCount = getCount('Hard')
    const ranking = userData.profile?.ranking ?? 0
    const contestRating = payload.data?.userContestRanking?.rating ?? 0

    const result = {
      username: userData.username,
      totalSolved,
      easyCount,
      mediumCount,
      hardCount,
      ranking,
      contestRating,
    }

    // Cache for 1 hour
    await cacheSet(cacheKey, result, 3600)

    res.setHeader('X-Cache', 'MISS')
    res.json(result)
  } catch (fetchErr: any) {
    console.error('LeetCode fetch error:', fetchErr)
    res.status(504).json({ error: 'LeetCode verification timed out. Please try again.' })
  }
})
router.put('/profile', async (req, res): Promise<void> => {
  const { githubUrl, linkedinUrl, avatar, leetcodeProfile, leetcodeSolved, leetcodeRating, year, semester, track, usn, name, department } = req.body as {
    githubUrl?: string
    linkedinUrl?: string
    avatar?: string
    leetcodeProfile?: string
    leetcodeSolved?: number
    leetcodeRating?: number
    year?: string
    semester?: string
    track?: string
    usn?: string
    name?: string
    department?: string
  }

  const updates: Partial<typeof users.$inferInsert> = {}

  try {
    if (typeof githubUrl === 'string') updates.githubUrl = sanitizeHttpUrl(githubUrl) ?? null
    if (typeof linkedinUrl === 'string') updates.linkedinUrl = sanitizeHttpUrl(linkedinUrl) ?? null
    if (typeof avatar === 'string') updates.avatar = sanitizeImageInput(avatar) ?? null
  } catch (validationErr: any) {
    res.status(400).json({ error: validationErr?.message || 'Invalid profile media or URL format' })
    return
  }
  if (typeof leetcodeProfile === 'string') updates.leetcodeProfile = parseLeetCodeUsername(leetcodeProfile)
  if (typeof leetcodeSolved === 'number') updates.leetcodeSolved = Math.max(0, Math.floor(leetcodeSolved))
  if (typeof leetcodeRating === 'number') updates.leetcodeRating = Math.max(0, Math.floor(leetcodeRating))
  if (typeof year === 'string') updates.year = year.trim().slice(0, 30)
  if (typeof semester === 'string') updates.semester = semester.trim().slice(0, 20)
  if (typeof track === 'string') updates.track = track.trim().slice(0, 50)
  if (typeof usn === 'string') updates.usn = usn.trim().slice(0, 30)
  if (typeof name === 'string') updates.name = name.trim().slice(0, 80)
  if (typeof department === 'string') updates.department = department.trim().slice(0, 60)

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: 'No valid profile fields provided' })
    return
  }

  try {
    const [updated] = await db.update(users).set(updates).where(eq(users.id, req.user!.userId)).returning()
    if (!updated) {
      res.status(404).json({ error: 'User not found' })
      return
    }

    // Non-blocking leaderboard cache invalidation so Redis issues never stall user profile updates
    Promise.race([
      cacheDel('leaderboard:all'),
      new Promise<void>((resolve) => setTimeout(resolve, 150)),
    ]).catch(() => {})

    const lSolved = updated.leetcodeSolved ?? 0
    const lRating = updated.leetcodeRating ?? 0
    const leetcodeScore = Math.floor(lSolved * 0.4 + lRating * 0.6)

    res.json({
      id: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
      xp: updated.xp + leetcodeScore,
      rank: updated.rank,
      usn: updated.usn,
      department: updated.department,
      year: updated.year,
      semester: updated.semester,
      githubUrl: updated.githubUrl,
      linkedinUrl: updated.linkedinUrl,
      avatar: updated.avatar,
      leetcodeProfile: updated.leetcodeProfile,
      leetcodeSolved: updated.leetcodeSolved,
      leetcodeRating: updated.leetcodeRating,
      track: updated.track,
    })
  } catch (err: any) {
    if (err.code === '23505') {
      res.status(409).json({ error: 'This LeetCode profile is already connected to another operator.' })
      return
    }
    console.error('Profile update error:', err)
    res.status(500).json({ error: 'Internal server error' })
  }
})

export default router
