import crypto from 'crypto'
import { Router } from 'express'
import { eq, and, asc, desc, sql } from 'drizzle-orm'
import {
  db,
  events,
  userEnrolledEvents,
  users,
  eventTeams,
  eventTeamMembers,
  eventSubmissions,
  eventVotes,
  eventAnnouncements,
  newsletterSubscribers,
} from '../db'
import { authenticate, optionalAuth } from '../middleware/auth'
import { cacheDel, getOrSetCache } from '../lib/cache'
import { sortNewestFirst } from '../lib/sortByDate'
import {
  computeEventState,
  enrichEventPayload,
  sendEventNotificationEmail,
} from '../lib/eventLifecycle'

const router = Router()

const makeTicketCode = (eventId: string) => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase()
  const suffix = eventId.replace(/[^a-zA-Z0-9]/g, '').slice(-4).toUpperCase() || 'EV'
  return `CD-${suffix}-${rand}`
}

const makeInviteCode = () => crypto.randomBytes(3).toString('hex').toUpperCase()

// POST /api/events/newsletter/subscribe
router.post('/newsletter/subscribe', optionalAuth, async (req, res): Promise<void> => {
  try {
    const rawEmail = String(req.body?.email || '').trim().toLowerCase()
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' })
      return
    }

    const inserted = await db
      .insert(newsletterSubscribers)
      .values({
        id: `sub_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        email: rawEmail,
        userId: req.user?.userId ?? null,
      })
      .onConflictDoNothing({ target: newsletterSubscribers.email })
      .returning({ id: newsletterSubscribers.id })

    res.status(inserted.length > 0 ? 201 : 200).json({
      message:
        inserted.length > 0
          ? 'Subscribed to Code Dynamos event dispatches.'
          : 'This email is already subscribed to event updates.',
      alreadySubscribed: inserted.length === 0,
    })
  } catch (err) {
    console.error('Newsletter subscribe error:', err)
    res.status(500).json({ error: 'Failed to subscribe.' })
  }
})

// GET /api/events
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { data: processed } = await getOrSetCache('events:public', 25, async () => {
      const allEvents = await db.select().from(events)
      const visible = allEvents.filter((e) => e.published !== false)

      const counts = await db
        .select({
          eventId: userEnrolledEvents.eventId,
          regStatus: userEnrolledEvents.regStatus,
          cnt: sql<number>`cast(count(*) as integer)`,
        })
        .from(userEnrolledEvents)
        .groupBy(userEnrolledEvents.eventId, userEnrolledEvents.regStatus)

      const countMap = new Map<string, { confirmed: number; waitlisted: number; pending: number }>()
      for (const row of counts) {
        const cur = countMap.get(row.eventId) ?? { confirmed: 0, waitlisted: 0, pending: 0 }
        if (row.regStatus === 'waitlisted') cur.waitlisted += row.cnt
        else if (row.regStatus === 'pending') cur.pending += row.cnt
        else if (row.regStatus !== 'rejected' && row.regStatus !== 'cancelled') cur.confirmed += row.cnt
        countMap.set(row.eventId, cur)
      }

      const enrichedList = visible.map((ev) => {
        const c = countMap.get(ev.id) ?? { confirmed: 0, waitlisted: 0, pending: 0 }
        return enrichEventPayload(ev, {
          confirmedCount: c.confirmed,
          waitlistCount: c.waitlisted,
          pendingCount: c.pending,
        })
      })
      return sortNewestFirst(enrichedList, (e) => e.date)
    })

    if (req.user) {
      const enrolledRows = await db
        .select({
          eventId: userEnrolledEvents.eventId,
          regStatus: userEnrolledEvents.regStatus,
          ticketCode: userEnrolledEvents.ticketCode,
          checkedIn: userEnrolledEvents.checkedIn,
        })
        .from(userEnrolledEvents)
        .where(eq(userEnrolledEvents.userId, req.user.userId))

      const enrolledMap = new Map(enrolledRows.map((r) => [r.eventId, r]))
      const enriched = processed.map((e: any) => {
        const mine = enrolledMap.get(e.id)
        const activeReg = mine && mine.regStatus !== 'cancelled' && mine.regStatus !== 'rejected'
        return {
          ...e,
          enrolledByMe: Boolean(activeReg),
          myRegistration: mine ?? null,
        }
      })
      res.json(enriched)
      return
    }

    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=45')
    res.json(processed.map((e: any) => ({ ...e, enrolledByMe: false, myRegistration: null })))
  } catch (err) {
    console.error('Events fetch error:', err)
    res.status(500).json({ error: 'Failed to fetch events' })
  }
})

// GET /api/events/:id — enriched detail, announcements, teams, submissions & winners
router.get('/:id', optionalAuth, async (req, res): Promise<void> => {
  try {
    const [row] = await db.select().from(events).where(eq(events.id, req.params.id))
    if (!row || (row.published === false && req.user?.role !== 'admin')) {
      res.status(404).json({ error: 'Event not found' })
      return
    }

    const computed = computeEventState(row)
    let myRegistration: {
      regStatus: string
      ticketCode: string | null
      checkedIn: boolean
      college: string | null
      department: string | null
    } | null = null

    if (req.user) {
      const [enrollRow] = await db
        .select({
          regStatus: userEnrolledEvents.regStatus,
          ticketCode: userEnrolledEvents.ticketCode,
          checkedIn: userEnrolledEvents.checkedIn,
          college: userEnrolledEvents.college,
          department: userEnrolledEvents.department,
        })
        .from(userEnrolledEvents)
        .where(and(eq(userEnrolledEvents.userId, req.user.userId), eq(userEnrolledEvents.eventId, row.id)))
      if (enrollRow) myRegistration = enrollRow
    }

    const regCounts = await db
      .select({
        regStatus: userEnrolledEvents.regStatus,
        cnt: sql<number>`cast(count(*) as integer)`,
      })
      .from(userEnrolledEvents)
      .where(eq(userEnrolledEvents.eventId, row.id))
      .groupBy(userEnrolledEvents.regStatus)

    let confirmedCount = 0
    let waitlistCount = 0
    for (const r of regCounts) {
      if (r.regStatus === 'waitlisted') waitlistCount += r.cnt
      else if (r.regStatus !== 'rejected' && r.regStatus !== 'cancelled' && r.regStatus !== 'pending') {
        confirmedCount += r.cnt
      }
    }

    const notices = await db
      .select()
      .from(eventAnnouncements)
      .where(eq(eventAnnouncements.eventId, row.id))
      .orderBy(desc(eventAnnouncements.createdAt))

    // Teams & Members
    const teamsRaw = await db
      .select()
      .from(eventTeams)
      .where(eq(eventTeams.eventId, row.id))
      .orderBy(desc(eventTeams.createdAt))

    const memberRows = teamsRaw.length
      ? await db
          .select({
            teamId: eventTeamMembers.teamId,
            userId: users.id,
            name: users.name,
            avatar: users.avatar,
            track: users.track,
            role: eventTeamMembers.role,
          })
          .from(eventTeamMembers)
          .innerJoin(users, eq(eventTeamMembers.userId, users.id))
          .where(
            sql`${eventTeamMembers.teamId} IN (${sql.join(
              teamsRaw.map((t) => sql`${t.id}`),
              sql`, `,
            )})`,
          )
      : []

    const teamMap = new Map<string, typeof memberRows>()
    for (const m of memberRows) {
      const list = teamMap.get(m.teamId) ?? []
      list.push(m)
      teamMap.set(m.teamId, list)
    }

    const teams = teamsRaw.map((t) => {
      const members = teamMap.get(t.id) ?? []
      const isMember = !!(req.user && members.some((m) => m.userId === req.user!.userId))
      return {
        id: t.id,
        name: t.name,
        leaderId: t.leaderId,
        lookingForTeammates: t.lookingForTeammates,
        skillsNeeded: t.skillsNeeded,
        inviteCode: isMember || req.user?.role === 'admin' ? t.inviteCode : undefined,
        members,
      }
    })

    // Submissions + Vote Counts (never expose private judge rubric rows from event_scores)
    const subsRaw = await db
      .select({
        id: eventSubmissions.id,
        eventId: eventSubmissions.eventId,
        teamId: eventSubmissions.teamId,
        submitterId: eventSubmissions.submitterId,
        title: eventSubmissions.title,
        description: eventSubmissions.description,
        repoUrl: eventSubmissions.repoUrl,
        demoUrl: eventSubmissions.demoUrl,
        videoUrl: eventSubmissions.videoUrl,
        images: eventSubmissions.images,
        techStack: eventSubmissions.techStack,
        award: eventSubmissions.award,
        createdAt: eventSubmissions.createdAt,
        submitterName: users.name,
        teamName: eventTeams.name,
      })
      .from(eventSubmissions)
      .innerJoin(users, eq(eventSubmissions.submitterId, users.id))
      .leftJoin(eventTeams, eq(eventSubmissions.teamId, eventTeams.id))
      .where(eq(eventSubmissions.eventId, row.id))
      .orderBy(desc(eventSubmissions.createdAt))

    const voteCounts = subsRaw.length
      ? await db
          .select({
            submissionId: eventVotes.submissionId,
            cnt: sql<number>`cast(count(*) as integer)`,
          })
          .from(eventVotes)
          .where(
            sql`${eventVotes.submissionId} IN (${sql.join(
              subsRaw.map((s) => sql`${s.id}`),
              sql`, `,
            )})`,
          )
          .groupBy(eventVotes.submissionId)
      : []

    const myVotes =
      req.user && subsRaw.length
        ? await db
            .select({ submissionId: eventVotes.submissionId })
            .from(eventVotes)
            .where(eq(eventVotes.userId, req.user.userId))
        : []

    const voteMap = new Map(voteCounts.map((v) => [v.submissionId, v.cnt]))
    const myVoteSet = new Set(myVotes.map((v) => v.submissionId))

    const submissions = subsRaw.map((s) => ({
      ...s,
      votes: voteMap.get(s.id) ?? 0,
      votedByMe: myVoteSet.has(s.id),
    }))

    // Winners if completed/closed
    let winners: Array<{
      id: string; name: string; position: number | null; awardXp: number;
      avatar?: string | null; githubUrl?: string | null; linkedinUrl?: string | null;
      leetcodeProfile?: string | null; department?: string | null; year?: string | null;
      track?: string | null; xp?: number;
    }> = []
    if (computed.effectiveStatus === 'Closed' || computed.lifecycleState === 'COMPLETED') {
      winners = await db
        .select({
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
        })
        .from(userEnrolledEvents)
        .innerJoin(users, eq(userEnrolledEvents.userId, users.id))
        .where(and(eq(userEnrolledEvents.eventId, row.id), sql`${userEnrolledEvents.position} IS NOT NULL`))
        .orderBy(userEnrolledEvents.position)
    }

    const activeReg =
      myRegistration &&
      myRegistration.regStatus !== 'cancelled' &&
      myRegistration.regStatus !== 'rejected'

    res.json(
      enrichEventPayload(row, {
        enrolledByMe: Boolean(activeReg),
        myRegistration,
        confirmedCount,
        waitlistCount,
        announcements: notices,
        teams,
        submissions,
        winners,
      }),
    )
  } catch (err) {
    console.error('Event detail error:', err)
    res.status(500).json({ error: 'Failed to fetch event detail' })
  }
})

// POST /api/events/:id/rsvp — authentic capacity, approval, waitlist, & duplicate prevention
router.post('/:id/rsvp', authenticate, async (req, res): Promise<void> => {
  try {
    const college = typeof req.body?.college === 'string' ? req.body.college.trim().slice(0, 120) : null
    const department = typeof req.body?.department === 'string' ? req.body.department.trim().slice(0, 120) : null
    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim().slice(0, 400) : null

    const result = await db.transaction(async (tx) => {
      const [row] = await tx.select().from(events).where(eq(events.id, req.params.id))
      if (!row || row.published === false) return { status: 404 as const, error: 'Event not found' }

      const computed = computeEventState(row)
      if (computed.registrationState === 'REGISTRATION CLOSED') {
        return { status: 409 as const, error: 'Registration for this event is closed' }
      }
      if (computed.registrationState === 'SOLD OUT') {
        return { status: 409 as const, error: 'Event capacity reached and waitlist is disabled' }
      }

      // Check existing record so duplicate attempts are blocked cleanly
      const [existing] = await tx
        .select()
        .from(userEnrolledEvents)
        .where(and(eq(userEnrolledEvents.userId, req.user!.userId), eq(userEnrolledEvents.eventId, row.id)))

      if (existing && existing.regStatus !== 'cancelled' && existing.regStatus !== 'rejected') {
        return { status: 409 as const, error: `Already registered (${existing.regStatus})` }
      }

      const ticketCode = existing?.ticketCode || makeTicketCode(row.id)
      let nextRegStatus: 'confirmed' | 'waitlisted' | 'pending' = 'confirmed'
      let xpAwarded = 0

      if (row.approvalRequired) {
        nextRegStatus = 'pending'
      } else if (row.slots > 0) {
        const decremented = await tx
          .update(events)
          .set({ slots: sql`${events.slots} - 1` })
          .where(and(eq(events.id, row.id), sql`${events.slots} > 0`))
          .returning({ id: events.id })

        if (decremented.length > 0) {
          nextRegStatus = 'confirmed'
          xpAwarded = Number(row.enrollmentXp || 0)
        } else if (row.waitlistEnabled !== false) {
          nextRegStatus = 'waitlisted'
        } else {
          return { status: 409 as const, error: 'Event sold out' }
        }
      } else if (row.waitlistEnabled !== false) {
        nextRegStatus = 'waitlisted'
      } else {
        return { status: 409 as const, error: 'Event sold out' }
      }

      if (existing) {
        await tx
          .update(userEnrolledEvents)
          .set({
            regStatus: nextRegStatus,
            ticketCode,
            college,
            department,
            notes,
            enrolledAt: new Date(),
          })
          .where(and(eq(userEnrolledEvents.userId, req.user!.userId), eq(userEnrolledEvents.eventId, row.id)))
      } else {
        await tx.insert(userEnrolledEvents).values({
          userId: req.user!.userId,
          eventId: row.id,
          regStatus: nextRegStatus,
          ticketCode,
          college,
          department,
          notes,
        })
      }

      if (xpAwarded > 0) {
        await tx
          .update(users)
          .set({ xp: sql`${users.xp} + ${xpAwarded}` })
          .where(eq(users.id, req.user!.userId))
      }

      return {
        status: 200 as const,
        eventId: row.id,
        eventTitle: row.title,
        eventDate: row.date,
        eventLocation: row.location,
        regStatus: nextRegStatus,
        ticketCode,
        xpAwarded,
      }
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

    // Best-effort email dispatch if RESEND_API_KEY is configured
    const [member] = await db
      .select({ email: users.email, name: users.name })
      .from(users)
      .where(eq(users.id, req.user!.userId))
    if (member?.email) {
      sendEventNotificationEmail(
        member.email,
        `Code Dynamos Ticket [${result.regStatus.toUpperCase()}]: ${result.eventTitle}`,
        `<p>Hi ${member.name},</p><p>Your registration status for <strong>${result.eventTitle}</strong> (${result.eventDate} · ${result.eventLocation}) is <strong>${result.regStatus.toUpperCase()}</strong>.</p><p>Ticket Code: <code>${result.ticketCode}</code></p>`,
      ).catch(() => {})
    }

    res.json({
      message:
        result.regStatus === 'waitlisted'
          ? 'Added to waitlist'
          : result.regStatus === 'pending'
          ? 'Registration submitted for organizer approval'
          : 'Registration confirmed',
      eventId: result.eventId,
      regStatus: result.regStatus,
      ticketCode: result.ticketCode,
      xpAwarded: result.xpAwarded,
    })
  } catch (err) {
    console.error('RSVP error:', err)
    res.status(500).json({ error: 'Failed to complete registration' })
  }
})

// DELETE /api/events/:id/rsvp — cancel registration + auto-promote waitlist atomically
router.delete('/:id/rsvp', authenticate, async (req, res): Promise<void> => {
  try {
    const result = await db.transaction(async (tx) => {
      const [event] = await tx.select().from(events).where(eq(events.id, req.params.id))
      if (!event) return { status: 404 as const, error: 'Event not found' }

      const [existing] = await tx
        .select()
        .from(userEnrolledEvents)
        .where(and(eq(userEnrolledEvents.userId, req.user!.userId), eq(userEnrolledEvents.eventId, event.id)))

      if (!existing || existing.regStatus === 'cancelled') {
        return { status: 409 as const, error: 'Not registered for this event' }
      }

      const wasConfirmed = existing.regStatus === 'confirmed'
      await tx
        .delete(userEnrolledEvents)
        .where(and(eq(userEnrolledEvents.userId, req.user!.userId), eq(userEnrolledEvents.eventId, event.id)))

      let xpDeducted = 0
      if (wasConfirmed) {
        if (event.enrollmentXp > 0) {
          xpDeducted = event.enrollmentXp
          await tx
            .update(users)
            .set({ xp: sql`GREATEST(${users.xp} - ${event.enrollmentXp}, 0)` })
            .where(eq(users.id, req.user!.userId))
        }

        // Auto-promote earliest waitlisted registrant if waitlist is enabled
        if (event.waitlistEnabled !== false) {
          const [nextWaitlisted] = await tx
            .select()
            .from(userEnrolledEvents)
            .where(and(eq(userEnrolledEvents.eventId, event.id), eq(userEnrolledEvents.regStatus, 'waitlisted')))
            .orderBy(asc(userEnrolledEvents.enrolledAt))
            .limit(1)

          if (nextWaitlisted) {
            await tx
              .update(userEnrolledEvents)
              .set({ regStatus: 'confirmed' })
              .where(
                and(
                  eq(userEnrolledEvents.eventId, event.id),
                  eq(userEnrolledEvents.userId, nextWaitlisted.userId),
                ),
              )
            if (event.enrollmentXp > 0) {
              await tx
                .update(users)
                .set({ xp: sql`${users.xp} + ${event.enrollmentXp}` })
                .where(eq(users.id, nextWaitlisted.userId))
            }
          } else {
            await tx
              .update(events)
              .set({ slots: sql`LEAST(${events.total}, ${events.slots} + 1)` })
              .where(eq(events.id, event.id))
          }
        } else {
          await tx
            .update(events)
            .set({ slots: sql`LEAST(${events.total}, ${events.slots} + 1)` })
            .where(eq(events.id, event.id))
        }
      }

      return { status: 200 as const, eventId: event.id, xpDeducted }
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

    res.json({ message: 'Registration cancelled', eventId: result.eventId, xpDeducted: result.xpDeducted })
  } catch (err) {
    console.error('RSVP cancellation error:', err)
    res.status(500).json({ error: 'Failed to cancel registration' })
  }
})

// POST /api/events/:id/teams — Create a hackathon / competition team
router.post('/:id/teams', authenticate, async (req, res): Promise<void> => {
  try {
    const name = String(req.body?.name || '').trim()
    const lookingForTeammates = Boolean(req.body?.lookingForTeammates)
    const skillsNeeded = Array.isArray(req.body?.skillsNeeded)
      ? req.body.skillsNeeded.map((s: unknown) => String(s).trim()).filter(Boolean)
      : typeof req.body?.skillsNeeded === 'string'
      ? req.body.skillsNeeded.split(',').map((s: string) => s.trim()).filter(Boolean)
      : []

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Team name (min 2 chars) is required' })
      return
    }

    const [ev] = await db.select().from(events).where(eq(events.id, req.params.id))
    if (!ev) { res.status(404).json({ error: 'Event not found' }); return }

    // Ensure user is not already on a team for this event
    const existingMembership = await db
      .select({ teamId: eventTeamMembers.teamId })
      .from(eventTeamMembers)
      .innerJoin(eventTeams, eq(eventTeamMembers.teamId, eventTeams.id))
      .where(and(eq(eventTeams.eventId, ev.id), eq(eventTeamMembers.userId, req.user!.userId)))

    if (existingMembership.length > 0) {
      res.status(409).json({ error: 'You are already in a team for this event' })
      return
    }

    const teamId = `tm_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`
    const inviteCode = makeInviteCode()

    const [created] = await db.transaction(async (tx) => {
      const [team] = await tx
        .insert(eventTeams)
        .values({
          id: teamId,
          eventId: ev.id,
          name,
          inviteCode,
          leaderId: req.user!.userId,
          lookingForTeammates,
          skillsNeeded,
        })
        .returning()

      await tx.insert(eventTeamMembers).values({
        teamId: team.id,
        userId: req.user!.userId,
        role: 'Leader',
      })
      return [team]
    })

    res.status(201).json(created)
  } catch (err) {
    console.error('Create team error:', err)
    res.status(500).json({ error: 'Failed to create team' })
  }
})

// POST /api/events/:id/teams/join — Join team by inviteCode
router.post('/:id/teams/join', authenticate, async (req, res): Promise<void> => {
  try {
    const inviteCode = String(req.body?.inviteCode || '').trim().toUpperCase()
    if (!inviteCode) { res.status(400).json({ error: 'Invite code is required' }); return }

    const [ev] = await db.select().from(events).where(eq(events.id, req.params.id))
    if (!ev) { res.status(404).json({ error: 'Event not found' }); return }

    const [team] = await db
      .select()
      .from(eventTeams)
      .where(and(eq(eventTeams.eventId, ev.id), eq(eventTeams.inviteCode, inviteCode)))

    if (!team) { res.status(404).json({ error: 'Invalid team invite code for this event' }); return }

    const existingMembership = await db
      .select({ teamId: eventTeamMembers.teamId })
      .from(eventTeamMembers)
      .innerJoin(eventTeams, eq(eventTeamMembers.teamId, eventTeams.id))
      .where(and(eq(eventTeams.eventId, ev.id), eq(eventTeamMembers.userId, req.user!.userId)))

    if (existingMembership.length > 0) {
      res.status(409).json({ error: 'You already belong to a team in this event' })
      return
    }

    const currentMembers = await db
      .select()
      .from(eventTeamMembers)
      .where(eq(eventTeamMembers.teamId, team.id))

    const maxSize = Math.max(1, Number(ev.maxTeamSize || 4))
    if (currentMembers.length >= maxSize) {
      res.status(409).json({ error: `Team is full (max ${maxSize} members)` })
      return
    }

    await db.insert(eventTeamMembers).values({
      teamId: team.id,
      userId: req.user!.userId,
      role: 'Member',
    })

    res.json({ message: `Joined team ${team.name}`, teamId: team.id })
  } catch (err) {
    console.error('Join team error:', err)
    res.status(500).json({ error: 'Failed to join team' })
  }
})

// DELETE /api/events/:id/teams/:teamId/leave — Leave or disband team
router.delete('/:id/teams/:teamId/leave', authenticate, async (req, res): Promise<void> => {
  try {
    const [team] = await db
      .select()
      .from(eventTeams)
      .where(and(eq(eventTeams.id, req.params.teamId), eq(eventTeams.eventId, req.params.id)))
    if (!team) { res.status(404).json({ error: 'Team not found' }); return }

    if (team.leaderId === req.user!.userId) {
      await db.delete(eventTeams).where(eq(eventTeams.id, team.id))
      res.json({ message: 'Team disbanded' })
      return
    }

    await db
      .delete(eventTeamMembers)
      .where(and(eq(eventTeamMembers.teamId, team.id), eq(eventTeamMembers.userId, req.user!.userId)))
    res.json({ message: 'Left team' })
  } catch (err) {
    console.error('Leave team error:', err)
    res.status(500).json({ error: 'Failed to leave team' })
  }
})

// POST /api/events/:id/submissions — Submit or update project before lock
router.post('/:id/submissions', authenticate, async (req, res): Promise<void> => {
  try {
    const [ev] = await db.select().from(events).where(eq(events.id, req.params.id))
    if (!ev) { res.status(404).json({ error: 'Event not found' }); return }
    if (ev.submissionsLocked) {
      res.status(409).json({ error: 'Submissions are locked by organizer' })
      return
    }

    const title = String(req.body?.title || '').trim()
    const description = String(req.body?.description || '').trim()
    const repoUrl = typeof req.body?.repoUrl === 'string' ? req.body.repoUrl.trim() || null : null
    const demoUrl = typeof req.body?.demoUrl === 'string' ? req.body.demoUrl.trim() || null : null
    const videoUrl = typeof req.body?.videoUrl === 'string' ? req.body.videoUrl.trim() || null : null
    const images = Array.isArray(req.body?.images)
      ? req.body.images.map((s: unknown) => String(s).trim()).filter(Boolean)
      : []
    const techStack = Array.isArray(req.body?.techStack)
      ? req.body.techStack.map((s: unknown) => String(s).trim()).filter(Boolean)
      : typeof req.body?.techStack === 'string'
      ? req.body.techStack.split(',').map((s: string) => s.trim()).filter(Boolean)
      : []

    if (!title || !description) {
      res.status(400).json({ error: 'Project title and description are required' })
      return
    }

    const [teamRow] = await db
      .select({ teamId: eventTeamMembers.teamId })
      .from(eventTeamMembers)
      .innerJoin(eventTeams, eq(eventTeamMembers.teamId, eventTeams.id))
      .where(and(eq(eventTeams.eventId, ev.id), eq(eventTeamMembers.userId, req.user!.userId)))

    const teamId = teamRow?.teamId ?? null

    // Update existing submission for this user/team in this event if present
    const existingList = teamId
      ? await db
          .select()
          .from(eventSubmissions)
          .where(and(eq(eventSubmissions.eventId, ev.id), eq(eventSubmissions.teamId, teamId)))
      : await db
          .select()
          .from(eventSubmissions)
          .where(and(eq(eventSubmissions.eventId, ev.id), eq(eventSubmissions.submitterId, req.user!.userId)))

    if (existingList.length > 0) {
      const [updated] = await db
        .update(eventSubmissions)
        .set({
          title,
          description,
          repoUrl,
          demoUrl,
          videoUrl,
          images,
          techStack,
          updatedAt: new Date(),
        })
        .where(eq(eventSubmissions.id, existingList[0].id))
        .returning()
      res.json(updated)
      return
    }

    const [created] = await db
      .insert(eventSubmissions)
      .values({
        id: `subm_${Date.now()}_${crypto.randomBytes(2).toString('hex')}`,
        eventId: ev.id,
        teamId,
        submitterId: req.user!.userId,
        title,
        description,
        repoUrl,
        demoUrl,
        videoUrl,
        images,
        techStack,
      })
      .returning()

    res.status(201).json(created)
  } catch (err) {
    console.error('Project submission error:', err)
    res.status(500).json({ error: 'Failed to save project submission' })
  }
})

// POST /api/events/:id/submissions/:subId/vote — Toggle participant vote when enabled
router.post('/:id/submissions/:subId/vote', authenticate, async (req, res): Promise<void> => {
  try {
    const [ev] = await db.select().from(events).where(eq(events.id, req.params.id))
    if (!ev) { res.status(404).json({ error: 'Event not found' }); return }
    if (!ev.votingEnabled) {
      res.status(409).json({ error: 'Community voting is not enabled for this event' })
      return
    }

    const [sub] = await db
      .select()
      .from(eventSubmissions)
      .where(and(eq(eventSubmissions.id, req.params.subId), eq(eventSubmissions.eventId, ev.id)))
    if (!sub) { res.status(404).json({ error: 'Submission not found' }); return }

    const [existingVote] = await db
      .select()
      .from(eventVotes)
      .where(and(eq(eventVotes.submissionId, sub.id), eq(eventVotes.userId, req.user!.userId)))

    if (existingVote) {
      await db
        .delete(eventVotes)
        .where(and(eq(eventVotes.submissionId, sub.id), eq(eventVotes.userId, req.user!.userId)))
      res.json({ voted: false })
      return
    }

    await db.insert(eventVotes).values({
      submissionId: sub.id,
      userId: req.user!.userId,
    })
    res.json({ voted: true })
  } catch (err) {
    console.error('Vote toggle error:', err)
    res.status(500).json({ error: 'Failed to toggle vote' })
  }
})

export default router
