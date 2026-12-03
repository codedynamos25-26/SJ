import { Router } from 'express'
import { eq, and, sql } from 'drizzle-orm'
import { db, challenges, userActiveChallenges, users } from '../db'
import { authenticate, optionalAuth } from '../middleware/auth'
import { cacheDel, getOrSetCache } from '../lib/cache'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

const isLegacyChallengeSchemaError = (error: unknown) => {
  const message = (error as { message?: string })?.message?.toLowerCase() ?? ''
  return message.includes('requirements') || message.includes('timeline') || message.includes('prizes')
}

const checkExpiration = (c: any) => {
  if (c.endsAt && new Date(c.endsAt) < new Date()) {
    return { ...c, status: 'Closed' }
  }
  return c
}

// GET /api/challenges
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { data: baseList } = await getOrSetCache('challenges:public', 30, async () => {
      try {
        const all = await db.select({
          id: challenges.id,
          title: challenges.title,
          difficulty: challenges.difficulty,
          xp: challenges.xp,
          pool: challenges.pool,
          completions: challenges.completions,
          tags: challenges.tags,
          description: challenges.description,
          requirements: challenges.requirements,
          timeline: challenges.timeline,
          prizes: challenges.prizes,
          status: challenges.status,
          endsAt: challenges.endsAt,
          externalUrl: challenges.externalUrl,
          image: challenges.image,
          participants: sql<number>`cast(count(${userActiveChallenges.userId}) as integer)`,
        })
        .from(challenges)
        .leftJoin(userActiveChallenges, eq(challenges.id, userActiveChallenges.challengeId))
        .groupBy(challenges.id)

        return sortNewestFirst(all.map(checkExpiration))
      } catch (error) {
        if (!isLegacyChallengeSchemaError(error)) throw error
        const all = await db.select({
          id: challenges.id,
          title: challenges.title,
          difficulty: challenges.difficulty,
          xp: challenges.xp,
          pool: challenges.pool,
          completions: challenges.completions,
          tags: challenges.tags,
          description: challenges.description,
          status: challenges.status,
          endsAt: challenges.endsAt,
          externalUrl: challenges.externalUrl,
          image: challenges.image,
          participants: sql<number>`cast(count(${userActiveChallenges.userId}) as integer)`,
        })
        .from(challenges)
        .leftJoin(userActiveChallenges, eq(challenges.id, userActiveChallenges.challengeId))
        .groupBy(challenges.id)

        return sortNewestFirst(
          all.map((item) => checkExpiration({ ...item, requirements: [], timeline: [], prizes: [] }))
        )
      }
    })

    if (req.user) {
      const enrolledRows = await db
        .select({ challengeId: userActiveChallenges.challengeId })
        .from(userActiveChallenges)
        .where(eq(userActiveChallenges.userId, req.user.userId))
      const enrolledSet = new Set(enrolledRows.map((r) => r.challengeId))
      res.json(baseList.map((c: any) => ({ ...c, enrolledByMe: enrolledSet.has(c.id) })))
      return
    }

    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=45')
    res.json(baseList.map((c: any) => ({ ...c, enrolledByMe: false })))
  } catch (err) {
    console.error('Challenges fetch error:', err)
    res.status(500).json({ error: 'Failed to retrieve challenges' })
  }
})

// GET /api/challenges/:id — enriched with enrolledByMe
router.get('/:id', optionalAuth, async (req, res): Promise<void> => {
  try {
  let row:
    | {
        id: string
        title: string
        difficulty: string
        xp: number
        pool: number
        completions: number
        tags: string[]
        description: string
        requirements: string[]
        timeline: string[]
        prizes: string[]
        status: string
        endsAt: Date | null
        externalUrl: string | null
        participants: number
        image?: string | null
      }
    | undefined

  try {
    ;[row] = await db.select({
      id: challenges.id,
      title: challenges.title,
      difficulty: challenges.difficulty,
      xp: challenges.xp,
      pool: challenges.pool,
      completions: challenges.completions,
      tags: challenges.tags,
      description: challenges.description,
      requirements: challenges.requirements,
      timeline: challenges.timeline,
      prizes: challenges.prizes,
      status: challenges.status,
      endsAt: challenges.endsAt,
      externalUrl: challenges.externalUrl,
      image: challenges.image,
      participants: sql<number>`cast(count(${userActiveChallenges.userId}) as integer)`
    })
    .from(challenges)
    .leftJoin(userActiveChallenges, eq(challenges.id, userActiveChallenges.challengeId))
    .where(eq(challenges.id, req.params.id))
    .groupBy(challenges.id)
  } catch (error) {
    if (!isLegacyChallengeSchemaError(error)) throw error
    const [legacyRow] = await db.select({
      id: challenges.id,
      title: challenges.title,
      difficulty: challenges.difficulty,
      xp: challenges.xp,
      pool: challenges.pool,
      completions: challenges.completions,
      tags: challenges.tags,
      description: challenges.description,
      status: challenges.status,
      endsAt: challenges.endsAt,
      externalUrl: challenges.externalUrl,
      image: challenges.image,
      participants: sql<number>`cast(count(${userActiveChallenges.userId}) as integer)`
    })
    .from(challenges)
    .leftJoin(userActiveChallenges, eq(challenges.id, userActiveChallenges.challengeId))
    .where(eq(challenges.id, req.params.id))
    .groupBy(challenges.id)

    row = legacyRow ? { ...legacyRow, requirements: [], timeline: [], prizes: [] } : undefined
  }

  if (!row) { res.status(404).json({ error: 'Challenge not found' }); return }

  const challenge = checkExpiration(row)
  let enrolledByMe = false
  if (req.user) {
    const [enrollRow] = await db.select().from(userActiveChallenges)
      .where(and(eq(userActiveChallenges.userId, req.user.userId), eq(userActiveChallenges.challengeId, challenge.id)))
    enrolledByMe = !!enrollRow
  }

  // Fetch winners if Closed
  let winners: Array<{
    id: string; name: string; position: number | null; awardXp: number;
    avatar?: string | null; githubUrl?: string | null; linkedinUrl?: string | null;
    leetcodeProfile?: string | null; department?: string | null; year?: string | null;
    track?: string | null; xp?: number;
  }> = []
  if (challenge.status === 'Closed') {
    winners = await db.select({
      id: users.id,
      name: users.name,
      avatar: users.avatar,
      githubUrl: users.githubUrl,
      linkedinUrl: users.linkedinUrl,
      leetcodeProfile: users.leetcodeProfile,
      department: users.department,
      year: users.year,
      track: users.track,
      xp: users.xp,
      position: userActiveChallenges.position,
      awardXp: userActiveChallenges.awardXp,
    }).from(userActiveChallenges)
      .innerJoin(users, eq(userActiveChallenges.userId, users.id))
      .where(and(eq(userActiveChallenges.challengeId, challenge.id), sql`${userActiveChallenges.position} IS NOT NULL`))
      .orderBy(userActiveChallenges.position)
  }

  res.json({ ...challenge, enrolledByMe, winners })
  } catch (err) {
    console.error('Challenge detail error:', err)
    res.status(500).json({ error: 'Failed to fetch challenge detail' })
  }
})

// POST /api/challenges/:id/enroll (atomic transaction prevents duplicate XP / participant drift)
router.post('/:id/enroll', authenticate, async (req, res): Promise<void> => {
  try {
    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select({
        id: challenges.id,
        status: challenges.status,
        endsAt: challenges.endsAt,
        enrollmentXp: challenges.enrollmentXp,
      }).from(challenges).where(eq(challenges.id, req.params.id))
      if (!row) return { status: 404 as const, error: 'Challenge not found' }

      const challenge = checkExpiration(row)
      if (challenge.status !== 'Open') return { status: 409 as const, error: 'This challenge is no longer accepting participants' }

      const inserted = await tx
        .insert(userActiveChallenges)
        .values({ userId: req.user!.userId, challengeId: challenge.id })
        .onConflictDoNothing()
        .returning({ challengeId: userActiveChallenges.challengeId })

      if (inserted.length === 0) {
        return { status: 409 as const, error: 'Already enrolled' }
      }

      await tx.update(challenges).set({ participants: sql`${challenges.participants} + 1` }).where(eq(challenges.id, challenge.id))

      if (challenge.enrollmentXp > 0) {
        await tx.update(users).set({ xp: sql`${users.xp} + ${challenge.enrollmentXp}` }).where(eq(users.id, req.user!.userId))
      }

      return { status: 200 as const, challengeId: challenge.id, xpAwarded: challenge.enrollmentXp }
    })

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error })
      return
    }

    await Promise.allSettled([
      cacheDel('challenges:public'),
      cacheDel('stats:home'),
      result.xpAwarded > 0 ? cacheDel('leaderboard:all') : Promise.resolve(),
    ])

    res.json({ message: 'Enrolled', challengeId: result.challengeId, xpAwarded: result.xpAwarded })
  } catch (err) {
    console.error('Challenge enrollment error:', err)
    res.status(500).json({ error: 'Failed to enroll in challenge' })
  }
})

// DELETE /api/challenges/:id/enroll — withdraw (atomic transaction prevents double refunds)
router.delete('/:id/enroll', authenticate, async (req, res): Promise<void> => {
  try {
    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select({
        id: challenges.id,
        enrollmentXp: challenges.enrollmentXp
      }).from(challenges).where(eq(challenges.id, req.params.id))
      if (!row) return { status: 404 as const, error: 'Challenge not found' }

      const deleted = await tx
        .delete(userActiveChallenges)
        .where(and(eq(userActiveChallenges.userId, req.user!.userId), eq(userActiveChallenges.challengeId, row.id)))
        .returning({ challengeId: userActiveChallenges.challengeId })

      if (deleted.length === 0) {
        return { status: 409 as const, error: 'Not enrolled' }
      }

      await tx.update(challenges).set({ participants: sql`GREATEST(${challenges.participants} - 1, 0)` }).where(eq(challenges.id, row.id))

      if (row.enrollmentXp > 0) {
        await tx.update(users).set({ xp: sql`GREATEST(${users.xp} - ${row.enrollmentXp}, 0)` }).where(eq(users.id, req.user!.userId))
      }

      return { status: 200 as const, challengeId: row.id, xpDeducted: row.enrollmentXp }
    })

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error })
      return
    }

    await Promise.allSettled([
      cacheDel('challenges:public'),
      cacheDel('stats:home'),
      result.xpDeducted > 0 ? cacheDel('leaderboard:all') : Promise.resolve(),
    ])

    res.json({ message: 'Withdrawn', challengeId: result.challengeId, xpDeducted: result.xpDeducted })
  } catch (err) {
    console.error('Challenge withdrawal error:', err)
    res.status(500).json({ error: 'Failed to withdraw from challenge' })
  }
})

export default router
