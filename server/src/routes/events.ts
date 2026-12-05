import { Router } from 'express'
import { eq, and, sql } from 'drizzle-orm'
import { db, events, userEnrolledEvents, users } from '../db'
import { authenticate, optionalAuth } from '../middleware/auth'
import { cacheDel, getOrSetCache } from '../lib/cache'
import { sortNewestFirst } from '../lib/sortByDate'

const router = Router()

const checkExpiration = (e: any) => {
  if (e.endsAt && new Date(e.endsAt) < new Date()) {
    return { ...e, status: 'Closed' }
  }
  if (e.slots <= 0 && e.status !== 'Closed') {
    return { ...e, status: 'Full' }
  }
  return e
}

// GET /api/events
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { data: processed } = await getOrSetCache('events:public', 30, async () => {
      const allEvents = await db.select().from(events)
      return sortNewestFirst(allEvents.map(checkExpiration), (e) => e.date)
    })

    if (req.user) {
      const enrolledIds = await db
        .select({ eventId: userEnrolledEvents.eventId })
        .from(userEnrolledEvents)
        .where(eq(userEnrolledEvents.userId, req.user.userId))
      
      const enrolledSet = new Set(enrolledIds.map(e => e.eventId))
      const enriched = processed.map(e => ({ ...e, enrolledByMe: enrolledSet.has(e.id) }))
      res.json(enriched)
      return
    }

    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=45')
    res.json(processed.map(e => ({ ...e, enrolledByMe: false })))
  } catch (err) {
    console.error('Events fetch error:', err)
    res.status(500).json({ error: 'Failed to fetch events' })
  }
})

// GET /api/events/:id — enriched with enrolledByMe when authenticated
router.get('/:id', optionalAuth, async (req, res): Promise<void> => {
  try {
    const [row] = await db.select().from(events).where(eq(events.id, req.params.id))
    if (!row) { res.status(404).json({ error: 'Event not found' }); return }

    const event = checkExpiration(row)
    let enrolledByMe = false
    if (req.user) {
      const [enrollRow] = await db.select().from(userEnrolledEvents)
        .where(and(eq(userEnrolledEvents.userId, req.user.userId), eq(userEnrolledEvents.eventId, event.id)))
      enrolledByMe = !!enrollRow
    }

    // Fetch winners if Closed
    let winners: Array<{
      id: string; name: string; position: number | null; awardXp: number;
      avatar?: string | null; githubUrl?: string | null; linkedinUrl?: string | null;
      leetcodeProfile?: string | null; department?: string | null; year?: string | null;
      track?: string | null; xp?: number;
    }> = []
    if (event.status === 'Closed') {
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
        position: userEnrolledEvents.position,
        awardXp: userEnrolledEvents.awardXp,
      }).from(userEnrolledEvents)
        .innerJoin(users, eq(userEnrolledEvents.userId, users.id))
        .where(and(eq(userEnrolledEvents.eventId, event.id), sql`${userEnrolledEvents.position} IS NOT NULL`))
        .orderBy(userEnrolledEvents.position)
    }

    res.json({ ...event, enrolledByMe, winners })
  } catch (err) {
    console.error('Event detail error:', err)
    res.status(500).json({ error: 'Failed to fetch event detail' })
  }
})

// POST /api/events/:id/rsvp — requires auth (atomic transaction prevents double XP / overselling slots)
router.post('/:id/rsvp', authenticate, async (req, res): Promise<void> => {
  try {
    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select().from(events).where(eq(events.id, req.params.id))
      if (!row) return { status: 404 as const, error: 'Event not found' }

      const event = checkExpiration(row)
      if (event.status !== 'Open') return { status: 409 as const, error: 'Registration for this event is closed' }

      const inserted = await tx
        .insert(userEnrolledEvents)
        .values({ userId: req.user!.userId, eventId: event.id })
        .onConflictDoNothing()
        .returning({ eventId: userEnrolledEvents.eventId })

      if (inserted.length === 0) {
        return { status: 409 as const, error: 'Already enrolled' }
      }

      const decremented = await tx
        .update(events)
        .set({ slots: sql`${events.slots} - 1` })
        .where(and(eq(events.id, event.id), sql`${events.slots} > 0`))
        .returning({ id: events.id })

      if (decremented.length === 0) {
        throw new Error('NO_SLOTS')
      }

      if (event.enrollmentXp > 0) {
        await tx
          .update(users)
          .set({ xp: sql`${users.xp} + ${event.enrollmentXp}` })
          .where(eq(users.id, req.user!.userId))
      }

      return { status: 200 as const, eventId: event.id, xpAwarded: event.enrollmentXp }
    })

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error })
      return
    }

    await Promise.allSettled([
      cacheDel('events:public'),
      cacheDel('stats:home'),
      result.xpAwarded > 0 ? cacheDel('leaderboard:all') : Promise.resolve(),
    ])

    res.json({ message: 'RSVP confirmed', eventId: result.eventId, xpAwarded: result.xpAwarded })
  } catch (err: any) {
    if (err?.message === 'NO_SLOTS') {
      res.status(409).json({ error: 'No slots available' })
      return
    }
    console.error('RSVP error:', err)
    res.status(500).json({ error: 'Failed to complete RSVP' })
  }
})

// DELETE /api/events/:id/rsvp — cancel RSVP (atomic transaction prevents double slot/XP refunds)
router.delete('/:id/rsvp', authenticate, async (req, res): Promise<void> => {
  try {
    const result = await db.transaction(async (tx) => {
      const [event] = await tx.select().from(events).where(eq(events.id, req.params.id))
      if (!event) return { status: 404 as const, error: 'Event not found' }

      const deleted = await tx
        .delete(userEnrolledEvents)
        .where(and(eq(userEnrolledEvents.userId, req.user!.userId), eq(userEnrolledEvents.eventId, event.id)))
        .returning({ eventId: userEnrolledEvents.eventId })

      if (deleted.length === 0) {
        return { status: 409 as const, error: 'Not enrolled' }
      }

      await tx
        .update(events)
        .set({ slots: sql`LEAST(${events.total}, ${events.slots} + 1)` })
        .where(eq(events.id, event.id))

      if (event.enrollmentXp > 0) {
        await tx
          .update(users)
          .set({ xp: sql`GREATEST(${users.xp} - ${event.enrollmentXp}, 0)` })
          .where(eq(users.id, req.user!.userId))
      }

      return { status: 200 as const, eventId: event.id, xpDeducted: event.enrollmentXp }
    })

    if (result.status !== 200) {
      res.status(result.status).json({ error: result.error })
      return
    }

    await Promise.allSettled([
      cacheDel('events:public'),
      cacheDel('stats:home'),
      result.xpDeducted > 0 ? cacheDel('leaderboard:all') : Promise.resolve(),
    ])

    res.json({ message: 'RSVP cancelled', eventId: result.eventId, xpDeducted: result.xpDeducted })
  } catch (err) {
    console.error('RSVP cancellation error:', err)
    res.status(500).json({ error: 'Failed to cancel RSVP' })
  }
})

export default router
