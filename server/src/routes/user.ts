import { Router } from 'express'
import { eq } from 'drizzle-orm'
import { db, users } from '../db'
import { authenticate } from '../middleware/auth'
import { cacheGet, cacheSet, cacheDel } from '../lib/cache'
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

async function fetchVerifiedLeetCodeStats(parsedUsername: string) {
  const cacheKey = `leetcode:${parsedUsername.toLowerCase()}`
  const cached = await cacheGet<any>(cacheKey)
  if (cached) {
    return { stats: cached, hit: true }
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

  const response = await fetch('https://leetcode.com/graphql/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'CodeDynamosBot/1.0',
      'Referer': 'https://leetcode.com/',
    },
    body: JSON.stringify({ query, variables: { username: parsedUsername } }),
    signal: AbortSignal.timeout(7000),
  })

  if (!response.ok) {
    throw new Error('Failed to reach LeetCode service')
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
    throw new Error(payload.errors?.[0]?.message ?? 'LeetCode profile not found')
  }

  const acNums = userData.submitStatsGlobal?.acSubmissionNum ?? []
  const getCount = (difficulty: string) => acNums.find((s) => s.difficulty === difficulty)?.count ?? 0

  const result = {
    username: userData.username,
    totalSolved: getCount('All'),
    easyCount: getCount('Easy'),
    mediumCount: getCount('Medium'),
    hardCount: getCount('Hard'),
    ranking: userData.profile?.ranking ?? 0,
    contestRating: payload.data?.userContestRanking?.rating ?? 0,
  }

  await cacheSet(cacheKey, result, 3600)
  return { stats: result, hit: false }
}

router.post('/leetcode', async (req, res): Promise<void> => {
  const { username } = req.body as { username?: string }
  if (!username) {
    res.status(400).json({ error: 'username or profile link is required' })
    return
  }

  const parsed = parseLeetCodeUsername(username)
  if (!parsed || !/^[A-Za-z0-9_-]{1,64}$/.test(parsed)) {
    res.status(400).json({ error: 'Invalid LeetCode profile input' })
    return
  }

  try {
    const { stats, hit } = await fetchVerifiedLeetCodeStats(parsed)
    res.setHeader('X-Cache', hit ? 'HIT' : 'MISS')
    res.json(stats)
  } catch (fetchErr: any) {
    const msg = fetchErr?.message || 'LeetCode verification failed'
    if (msg.includes('not found')) {
      res.status(404).json({ error: msg })
      return
    }
    console.error('LeetCode fetch error:', fetchErr)
    res.status(504).json({ error: 'LeetCode verification timed out. Please try again.' })
  }
})
router.put('/profile', async (req, res): Promise<void> => {
  const { githubUrl, linkedinUrl, avatar, leetcodeProfile, year, semester, track, usn, name, department } = req.body as {
    githubUrl?: string
    linkedinUrl?: string
    avatar?: string
    leetcodeProfile?: string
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
    if (typeof avatar === 'string' || avatar === null) updates.avatar = sanitizeImageInput(avatar) ?? null
  } catch (validationErr: any) {
    res.status(400).json({ error: validationErr?.message || 'Invalid profile media or URL format' })
    return
  }

  // Always derive LeetCode stats server-side from LeetCode API/cache — never trust client-submitted scores
  if (typeof leetcodeProfile === 'string') {
    const parsedLc = parseLeetCodeUsername(leetcodeProfile)
    if (!parsedLc) {
      updates.leetcodeProfile = null
      updates.leetcodeSolved = 0
      updates.leetcodeRating = 0
    } else if (!/^[A-Za-z0-9_-]{1,64}$/.test(parsedLc)) {
      res.status(400).json({ error: 'Invalid LeetCode username format' })
      return
    } else {
      try {
        const { stats } = await fetchVerifiedLeetCodeStats(parsedLc)
        updates.leetcodeProfile = stats.username
        updates.leetcodeSolved = Math.max(0, Math.floor(Number(stats.totalSolved || 0)))
        updates.leetcodeRating = Math.max(0, Math.floor(Number(stats.contestRating || 0)))
      } catch (lcErr: any) {
        res.status(400).json({ error: lcErr?.message || 'Unable to verify LeetCode profile server-side' })
        return
      }
    }
  }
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
