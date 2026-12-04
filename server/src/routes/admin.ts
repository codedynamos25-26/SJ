import { Router } from 'express'
import { eq, sql, and } from 'drizzle-orm'
import { db, users, events, challenges, projects, gallery, announcements, teamMembers, developers, userActiveChallenges, userEnrolledEvents } from '../db'
import { authenticate, adminOnly } from '../middleware/auth'
import { cacheDel } from '../lib/cache'
import { createAutoBackup, getLatestSnapshot } from '../lib/autoBackup'
import { sortNewestFirst } from '../lib/sortByDate'
import { ensureDevelopersTable } from './developers'
import type { Event, Challenge, Project, GalleryPhoto } from '../types'

const invalidateAppCaches = async () => {
  try {
    // Non-blocking / bounded wait so slow external caches never stall admin CRUD operations
    await Promise.race([
      Promise.allSettled([
        cacheDel('leaderboard:all'),
        cacheDel('stats:home'),
        cacheDel('developers:all'),
        cacheDel('team:all'),
        cacheDel('events:public'),
        cacheDel('challenges:public'),
        cacheDel('gallery:all'),
        cacheDel('projects:all'),
        cacheDel('announcements:active'),
      ]),
      new Promise<void>((resolve) => setTimeout(resolve, 150)),
    ])
    // Trigger background auto backup on changes without blocking response
    createAutoBackup().catch(() => {})
  } catch (err) {
    console.warn('[Cache] Invalidation error:', err)
  }
}

interface Announcement { id: string; text: string; active: boolean }

interface DriveFolderImage {
  id: string
  name: string
  url: string
}

const isLegacyChallengeSchemaError = (error: unknown) => {
  const message = (error as { message?: string })?.message?.toLowerCase() ?? ''
  return message.includes('requirements') || message.includes('timeline') || message.includes('prizes')
}

const toCommaArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value.split(',').map((entry) => entry.trim()).filter(Boolean)
  }
  return []
}

const toLineArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.map((entry) => String(entry).trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value.split(/\r?\n/).map((entry) => entry.trim()).filter(Boolean)
  }
  return []
}

const toScheduleArray = (value: unknown): string[] => {
  const entries = Array.isArray(value) ? value : typeof value === 'string' ? toLineArray(value) : []
  return entries
    .map((entry) => {
      if (typeof entry !== 'string') {
        const time = String((entry as { time?: unknown }).time ?? '').trim()
        const activity = String((entry as { activity?: unknown }).activity ?? '').trim()
        if (!time && !activity) return ''
        if (!time || !activity) return `${time}${activity}`.trim()
        return `${time}|${activity}`
      }

      const line = entry.trim()
      if (!line) return ''

      const dividerIndex = line.indexOf('|')
      if (dividerIndex === -1) return line

      const time = line.slice(0, dividerIndex).trim()
      const activity = line.slice(dividerIndex + 1).trim()
      if (!time || !activity) return line

      return `${time}|${activity}`
    })
    .filter(Boolean)
}

const toNullableDate = (value: unknown): Date | null => {
  if (value == null || value === '') return null
  const date = new Date(String(value))
  return Number.isNaN(date.getTime()) ? null : date
}

const inferPlatformFromUrl = (url: string | null | undefined): string | null => {
  if (!url) return null
  const lower = url.toLowerCase()
  if (lower.includes('hackerrank')) return 'HackerRank'
  if (lower.includes('github')) return 'GitHub'
  if (lower.includes('leetcode')) return 'LeetCode'
  if (lower.includes('codechef')) return 'CodeChef'
  if (lower.includes('meet.google')) return 'Google Meet'
  if (lower.includes('zoom')) return 'Zoom'
  if (lower.includes('teams.microsoft')) return 'MS Teams'
  if (lower.includes('discord')) return 'Discord'
  return 'External Platform'
}

const isValidDriveId = (id: string): boolean => /^[a-zA-Z0-9_-]{10,100}$/.test(id)

const extractDriveFolderId = (value: string): string | null => {
  const trimmed = value.trim()
  if (!trimmed) return null

  const directMatch = trimmed.match(/drive\.google\.com\/(?:drive\/u\/\d+\/)?folders\/([a-zA-Z0-9_-]+)/)
  if (directMatch?.[1] && isValidDriveId(directMatch[1])) return directMatch[1]

  const queryMatch = trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/)
  if (queryMatch?.[1] && isValidDriveId(queryMatch[1])) return queryMatch[1]

  if (isValidDriveId(trimmed)) return trimmed

  return null
}

const extractDriveFileIdsFromHtml = (html: string): string[] => {
  const ids = new Set<string>()

  const filePathMatches = html.matchAll(/\/file\/d\/([a-zA-Z0-9_-]{10,})/g)
  for (const match of filePathMatches) {
    if (match[1] && isValidDriveId(match[1])) ids.add(match[1])
  }

  const queryIdMatches = html.matchAll(/(?:[?&]|\\u003d)id(?:=|\\u003d)([a-zA-Z0-9_-]{10,})/g)
  for (const match of queryIdMatches) {
    if (match[1] && isValidDriveId(match[1])) ids.add(match[1])
  }

  return Array.from(ids)
}

const getDriveApiImages = async (folderId: string, apiKey: string): Promise<DriveFolderImage[]> => {
  if (!isValidDriveId(folderId)) return []
  const images: DriveFolderImage[] = []
  let nextPageToken: string | undefined

  do {
    const params = new URLSearchParams({
      q: `'${folderId}' in parents and trashed = false and mimeType contains 'image/'`,
      fields: 'nextPageToken,files(id,name,mimeType)',
      pageSize: '1000',
      key: apiKey,
    })

    if (nextPageToken) params.set('pageToken', nextPageToken)

    const response = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) {
      throw new Error(`Drive API error: ${response.status}`)
    }

    const payload = await response.json() as {
      nextPageToken?: string
      files?: Array<{ id: string; name?: string; mimeType?: string }>
    }

    for (const file of payload.files ?? []) {
      if (!file?.id) continue
      images.push({
        id: file.id,
        name: file.name ?? 'Drive Image',
        url: `https://lh3.googleusercontent.com/d/${file.id}`,
      })
    }

    nextPageToken = payload.nextPageToken
  } while (nextPageToken)

  return images
}

const getDriveScrapedImages = async (folderId: string): Promise<DriveFolderImage[]> => {
  if (!isValidDriveId(folderId)) return []
  const sources = [
    `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#grid`,
    `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}`,
  ]

  const ids = new Set<string>()

  for (const source of sources) {
    try {
      const response = await fetch(source, {
        signal: AbortSignal.timeout(6000),
      })
      if (!response.ok) continue
      const html = await response.text()
      for (const id of extractDriveFileIdsFromHtml(html)) {
        if (id !== folderId && isValidDriveId(id)) ids.add(id)
      }
    } catch {
      // Continue trying other source pages.
    }
  }

  return Array.from(ids).map((id, index) => ({
    id,
    name: `Drive Image ${index + 1}`,
    url: `https://lh3.googleusercontent.com/d/${id}`,
  }))
}

const getDriveFolderImages = async (folderId: string): Promise<DriveFolderImage[]> => {
  const apiKey = process.env.GOOGLE_DRIVE_API_KEY?.trim()

  if (apiKey) {
    try {
      const apiImages = await getDriveApiImages(folderId, apiKey)
      if (apiImages.length > 0) return apiImages
    } catch {
      // Fall back to scraping when API key is misconfigured or blocked.
    }
  }

  return getDriveScrapedImages(folderId)
}

const applyExpirationStatus = <T extends { endsAt?: Date | string | null; status: string; slots?: number }>(item: T) => {
  if (item.endsAt && new Date(item.endsAt) < new Date()) {
    return { ...item, status: 'Closed', closedByTime: true }
  }
  if (item.slots === 0 && item.status !== 'Closed') {
    return { ...item, status: 'Full', closedByTime: false }
  }
  return { ...item, closedByTime: false }
}

const router = Router()
router.use(authenticate, adminOnly)

// ── Database Backup & Restore ─────────────────────────────────────────────
router.get('/backup', async (_req, res) => {
  try {
    const allUsers = await db.select().from(users)
    const allEvents = await db.select().from(events)
    const allChallenges = await db.select().from(challenges)
    const allTeam = await db.select().from(teamMembers)
    const allDevelopers = await db.select().from(developers).catch(() => [])
    const allGallery = await db.select().from(gallery)
    const allProjects = await db.select().from(projects)
    const allAnnouncements = await db.select().from(announcements)
    const allEnrolledEvents = await db.select().from(userEnrolledEvents)
    const allActiveChallenges = await db.select().from(userActiveChallenges)

    const dateStr = new Date().toISOString().replace(/:/g, '-').slice(0, 19)
    const backup = {
      version: '2.0',
      timestamp: new Date().toISOString(),
      counts: {
        users: allUsers.length,
        events: allEvents.length,
        challenges: allChallenges.length,
        teamMembers: allTeam.length,
        developers: allDevelopers.length,
        gallery: allGallery.length,
        projects: allProjects.length,
        announcements: allAnnouncements.length,
        userEnrolledEvents: allEnrolledEvents.length,
        userActiveChallenges: allActiveChallenges.length,
      },
      data: {
        users: allUsers,
        events: allEvents,
        challenges: allChallenges,
        teamMembers: allTeam,
        developers: allDevelopers,
        gallery: allGallery,
        projects: allProjects,
        announcements: allAnnouncements,
        userEnrolledEvents: allEnrolledEvents,
        userActiveChallenges: allActiveChallenges,
      }
    }

    res.setHeader('Content-Disposition', `attachment; filename="code-dynamos-backup-${dateStr}.json"`)
    res.setHeader('Content-Type', 'application/json')
    res.send(JSON.stringify(backup, null, 2))
  } catch (error) {
    console.error('Backup failed:', error)
    res.status(500).json({ error: 'Failed to generate backup' })
  }
})

router.post('/restore', async (req, res) => {
  try {
    const backupPayload = req.body
    const data = backupPayload?.data || backupPayload

    if (!data || typeof data !== 'object') {
      return res.status(400).json({ error: 'Invalid backup format' })
    }

    let restoredCount = 0

    // 1. Restore Users
    if (Array.isArray(data.users) && data.users.length > 0) {
      for (const u of data.users) {
        if (!u.id || !u.email) continue
        await db.insert(users).values({
          ...u,
          resetTokenExpiry: u.resetTokenExpiry ? new Date(u.resetTokenExpiry) : null,
          createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
        }).onConflictDoUpdate({
          target: users.id,
          set: {
            name: u.name,
            email: u.email,
            role: u.role ?? 'member',
            xp: u.xp ?? 0,
            rank: u.rank ?? 0,
            usn: u.usn,
            department: u.department,
            year: u.year,
            semester: u.semester,
            githubUrl: u.githubUrl,
            leetcodeProfile: u.leetcodeProfile,
            leetcodeSolved: u.leetcodeSolved ?? 0,
            leetcodeRating: u.leetcodeRating ?? 0,
            track: u.track ?? 'Fullstack',
          }
        })
        restoredCount++
      }
    }

    // 2. Restore Events
    if (Array.isArray(data.events) && data.events.length > 0) {
      for (const e of data.events) {
        if (!e.id || !e.title) continue
        await db.insert(events).values({
          ...e,
          endsAt: e.endsAt ? new Date(e.endsAt) : null,
        }).onConflictDoUpdate({
          target: events.id,
          set: {
            title: e.title,
            description: e.description,
            type: e.type,
            date: e.date,
            slots: e.slots,
            total: e.total,
            status: e.status,
            location: e.location,
            accent: e.accent,
            image: e.image,
            platform: e.platform,
            externalUrl: e.externalUrl,
            benefits: e.benefits ?? [],
            schedule: e.schedule ?? [],
            requirements: e.requirements ?? [],
            enrollmentXp: e.enrollmentXp ?? 0,
            endsAt: e.endsAt ? new Date(e.endsAt) : null,
          }
        })
        restoredCount++
      }
    }

    // 3. Restore Challenges
    if (Array.isArray(data.challenges) && data.challenges.length > 0) {
      for (const c of data.challenges) {
        if (!c.id || !c.title) continue
        await db.insert(challenges).values({
          ...c,
          endsAt: c.endsAt ? new Date(c.endsAt) : null,
        }).onConflictDoUpdate({
          target: challenges.id,
          set: {
            title: c.title,
            difficulty: c.difficulty,
            xp: c.xp,
            pool: c.pool,
            completions: c.completions ?? 0,
            participants: c.participants ?? 0,
            tags: c.tags ?? [],
            description: c.description,
            requirements: c.requirements ?? [],
            timeline: c.timeline ?? [],
            prizes: c.prizes ?? [],
            status: c.status ?? 'Open',
            image: c.image,
            enrollmentXp: c.enrollmentXp ?? 0,
            externalUrl: c.externalUrl,
            endsAt: c.endsAt ? new Date(c.endsAt) : null,
          }
        })
        restoredCount++
      }
    }

    // 4. Restore Team Members
    if (Array.isArray(data.teamMembers) && data.teamMembers.length > 0) {
      for (const t of data.teamMembers) {
        if (!t.id || !t.name) continue
        await db.insert(teamMembers).values({
          ...t,
          year: t.year || '2025-26',
        }).onConflictDoUpdate({
          target: teamMembers.id,
          set: {
            name: t.name,
            role: t.role,
            dept: t.dept,
            githubUrl: t.githubUrl ?? null,
            instagramUrl: t.instagramUrl,
            linkedinUrl: t.linkedinUrl,
            tier: t.tier ?? 'Core',
            year: t.year ?? '2025-26',
            image: t.image,
          }
        })
        restoredCount++
      }
    }

    // 4b. Restore Developers
    if (Array.isArray(data.developers) && data.developers.length > 0) {
      for (const d of data.developers) {
        if (!d.name) continue
        const devPayload = {
          name: d.name,
          role: d.role ?? 'Developer',
          dept: d.dept ?? 'CSE',
          year: d.year ?? '2025-26',
          bio: d.bio ?? '',
          highlights: Array.isArray(d.highlights) ? d.highlights : [],
          githubUrl: d.githubUrl ?? null,
          linkedinUrl: d.linkedinUrl ?? null,
          instagramUrl: d.instagramUrl ?? null,
          image: d.image ?? null,
          isFounder: Boolean(d.isFounder),
        }
        if (typeof d.id === 'number') {
          await db.insert(developers).values({ id: d.id, ...devPayload }).onConflictDoUpdate({
            target: developers.id,
            set: devPayload,
          })
        } else {
          await db.insert(developers).values(devPayload)
        }
        restoredCount++
      }
    }

    // 5. Restore Gallery
    if (Array.isArray(data.gallery) && data.gallery.length > 0) {
      for (const g of data.gallery) {
        if (!g.id || !g.img) continue
        await db.insert(gallery).values(g).onConflictDoUpdate({
          target: gallery.id,
          set: {
            tag: g.tag,
            year: g.year,
            label: g.label,
            span: g.span,
            img: g.img,
            driveUrl: g.driveUrl,
            eventTitle: g.eventTitle ?? null,
            date: g.date ?? null,
          }
        })
        restoredCount++
      }
    }

    // 6. Restore Projects
    if (Array.isArray(data.projects) && data.projects.length > 0) {
      for (const p of data.projects) {
        if (!p.id || !p.title) continue
        await db.insert(projects).values(p).onConflictDoUpdate({
          target: projects.id,
          set: {
            title: p.title,
            description: p.description,
            status: p.status,
            tech: p.tech ?? [],
            stars: p.stars ?? 0,
            forks: p.forks ?? 0,
            img: p.img,
            githubUrl: p.githubUrl,
          }
        })
        restoredCount++
      }
    }

    // 7. Restore Announcements
    if (Array.isArray(data.announcements) && data.announcements.length > 0) {
      for (const a of data.announcements) {
        if (!a.id || !a.text) continue
        await db.insert(announcements).values({
          ...a,
          createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
        }).onConflictDoUpdate({
          target: announcements.id,
          set: {
            text: a.text,
            active: a.active ?? true,
          }
        })
        restoredCount++
      }
    }

    // 8. Restore Enrollments
    if (Array.isArray(data.userEnrolledEvents) && data.userEnrolledEvents.length > 0) {
      for (const ue of data.userEnrolledEvents) {
        if (!ue.userId || !ue.eventId) continue
        try {
          await db.insert(userEnrolledEvents).values({
            ...ue,
            enrolledAt: ue.enrolledAt ? new Date(ue.enrolledAt) : new Date(),
          }).onConflictDoNothing()
          restoredCount++
        } catch {}
      }
    }

    // 9. Restore Active Challenges
    if (Array.isArray(data.userActiveChallenges) && data.userActiveChallenges.length > 0) {
      for (const uc of data.userActiveChallenges) {
        if (!uc.userId || !uc.challengeId) continue
        try {
          await db.insert(userActiveChallenges).values({
            ...uc,
            enrolledAt: uc.enrolledAt ? new Date(uc.enrolledAt) : new Date(),
          }).onConflictDoNothing()
          restoredCount++
        } catch {}
      }
    }

    await invalidateAppCaches()

    res.json({
      success: true,
      message: `Database restored successfully. Restored/updated ${restoredCount} records.`,
      restoredCount,
    })
  } catch (error) {
    console.error('Restore failed:', error)
    res.status(500).json({ error: 'Failed to restore database backup' })
  }
})

router.get('/backup/latest-info', async (_req, res) => {
  try {
    const snapshot = getLatestSnapshot()
    if (!snapshot) {
      return res.json({ available: false })
    }
    res.json({
      available: true,
      timestamp: snapshot.timestamp,
      counts: snapshot.counts,
      totalRecords: Object.values(snapshot.counts).reduce((a, b) => a + b, 0),
    })
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch latest snapshot info' })
  }
})

router.post('/restore/auto', async (_req, res) => {
  try {
    const snapshot = getLatestSnapshot()
    if (!snapshot || !snapshot.data) {
      return res.status(404).json({ error: 'No automated snapshot found on server' })
    }

    const data = snapshot.data
    let restoredCount = 0

    // 1. Users
    if (Array.isArray(data.users)) {
      for (const u of data.users) {
        if (!u.id || !u.email) continue
        await db.insert(users).values({
          ...u,
          resetTokenExpiry: u.resetTokenExpiry ? new Date(u.resetTokenExpiry) : null,
          createdAt: u.createdAt ? new Date(u.createdAt) : new Date(),
        }).onConflictDoUpdate({
          target: users.id,
          set: {
            name: u.name,
            email: u.email,
            role: u.role ?? 'member',
            xp: u.xp ?? 0,
            rank: u.rank ?? 0,
            usn: u.usn,
            department: u.department,
            year: u.year,
            semester: u.semester,
            githubUrl: u.githubUrl,
            leetcodeProfile: u.leetcodeProfile,
            leetcodeSolved: u.leetcodeSolved ?? 0,
            leetcodeRating: u.leetcodeRating ?? 0,
            track: u.track ?? 'Fullstack',
          }
        })
        restoredCount++
      }
    }

    // 2. Events
    if (Array.isArray(data.events)) {
      for (const e of data.events) {
        if (!e.id || !e.title) continue
        await db.insert(events).values({
          ...e,
          endsAt: e.endsAt ? new Date(e.endsAt) : null,
        }).onConflictDoUpdate({
          target: events.id,
          set: {
            title: e.title,
            description: e.description,
            type: e.type,
            date: e.date,
            slots: e.slots,
            total: e.total,
            status: e.status,
            location: e.location,
            accent: e.accent,
            image: e.image,
            platform: e.platform,
            externalUrl: e.externalUrl,
            benefits: e.benefits ?? [],
            schedule: e.schedule ?? [],
            requirements: e.requirements ?? [],
            enrollmentXp: e.enrollmentXp ?? 0,
            endsAt: e.endsAt ? new Date(e.endsAt) : null,
          }
        })
        restoredCount++
      }
    }

    // 3. Challenges
    if (Array.isArray(data.challenges)) {
      for (const c of data.challenges) {
        if (!c.id || !c.title) continue
        await db.insert(challenges).values({
          ...c,
          endsAt: c.endsAt ? new Date(c.endsAt) : null,
        }).onConflictDoUpdate({
          target: challenges.id,
          set: {
            title: c.title,
            difficulty: c.difficulty,
            xp: c.xp,
            pool: c.pool,
            completions: c.completions ?? 0,
            participants: c.participants ?? 0,
            tags: c.tags ?? [],
            description: c.description,
            requirements: c.requirements ?? [],
            timeline: c.timeline ?? [],
            prizes: c.prizes ?? [],
            status: c.status ?? 'Open',
            image: c.image,
            enrollmentXp: c.enrollmentXp ?? 0,
            externalUrl: c.externalUrl,
            endsAt: c.endsAt ? new Date(c.endsAt) : null,
          }
        })
        restoredCount++
      }
    }

    // 4. Team Members
    if (Array.isArray(data.teamMembers)) {
      for (const t of data.teamMembers) {
        if (!t.id || !t.name) continue
        await db.insert(teamMembers).values({
          ...t,
          year: t.year || '2025-26',
        }).onConflictDoUpdate({
          target: teamMembers.id,
          set: {
            name: t.name,
            role: t.role,
            dept: t.dept,
            githubUrl: t.githubUrl ?? null,
            instagramUrl: t.instagramUrl,
            linkedinUrl: t.linkedinUrl,
            tier: t.tier ?? 'Core',
            year: t.year ?? '2025-26',
            image: t.image,
          }
        })
        restoredCount++
      }
    }

    // 4b. Developers
    if (Array.isArray(data.developers)) {
      for (const d of data.developers) {
        if (!d.name) continue
        const devPayload = {
          name: d.name,
          role: d.role ?? 'Developer',
          dept: d.dept ?? 'CSE',
          year: d.year ?? '2025-26',
          bio: d.bio ?? '',
          highlights: Array.isArray(d.highlights) ? d.highlights : [],
          githubUrl: d.githubUrl ?? null,
          linkedinUrl: d.linkedinUrl ?? null,
          instagramUrl: d.instagramUrl ?? null,
          image: d.image ?? null,
          isFounder: Boolean(d.isFounder),
        }
        if (typeof d.id === 'number') {
          await db.insert(developers).values({ id: d.id, ...devPayload }).onConflictDoUpdate({
            target: developers.id,
            set: devPayload,
          })
        } else {
          await db.insert(developers).values(devPayload)
        }
        restoredCount++
      }
    }

    // 5. Gallery
    if (Array.isArray(data.gallery)) {
      for (const g of data.gallery) {
        if (!g.id || !g.img) continue
        await db.insert(gallery).values(g).onConflictDoUpdate({
          target: gallery.id,
          set: {
            tag: g.tag,
            year: g.year,
            label: g.label,
            span: g.span,
            img: g.img,
            driveUrl: g.driveUrl,
            eventTitle: g.eventTitle ?? null,
            date: g.date ?? null,
          }
        })
        restoredCount++
      }
    }

    // 6. Projects
    if (Array.isArray(data.projects)) {
      for (const p of data.projects) {
        if (!p.id || !p.title) continue
        await db.insert(projects).values(p).onConflictDoUpdate({
          target: projects.id,
          set: {
            title: p.title,
            description: p.description,
            status: p.status,
            tech: p.tech ?? [],
            stars: p.stars ?? 0,
            forks: p.forks ?? 0,
            img: p.img,
            githubUrl: p.githubUrl,
          }
        })
        restoredCount++
      }
    }

    // 7. Announcements
    if (Array.isArray(data.announcements)) {
      for (const a of data.announcements) {
        if (!a.id || !a.text) continue
        await db.insert(announcements).values({
          ...a,
          createdAt: a.createdAt ? new Date(a.createdAt) : new Date(),
        }).onConflictDoUpdate({
          target: announcements.id,
          set: {
            text: a.text,
            active: a.active ?? true,
          }
        })
        restoredCount++
      }
    }

    // 8. Enrollments
    if (Array.isArray(data.userEnrolledEvents)) {
      for (const ue of data.userEnrolledEvents) {
        if (!ue.userId || !ue.eventId) continue
        try {
          await db.insert(userEnrolledEvents).values({
            ...ue,
            enrolledAt: ue.enrolledAt ? new Date(ue.enrolledAt) : new Date(),
          }).onConflictDoNothing()
          restoredCount++
        } catch {}
      }
    }

    // 9. Active Challenges
    if (Array.isArray(data.userActiveChallenges)) {
      for (const uc of data.userActiveChallenges) {
        if (!uc.userId || !uc.challengeId) continue
        try {
          await db.insert(userActiveChallenges).values({
            ...uc,
            enrolledAt: uc.enrolledAt ? new Date(uc.enrolledAt) : new Date(),
          }).onConflictDoNothing()
          restoredCount++
        } catch {}
      }
    }

    await invalidateAppCaches()

    res.json({
      success: true,
      message: `Database successfully restored from server auto-snapshot (${snapshot.timestamp}). Restored/updated ${restoredCount} records.`,
      restoredCount,
      timestamp: snapshot.timestamp,
    })
  } catch (err) {
    console.error('Auto restore failed:', err)
    res.status(500).json({ error: 'Failed to restore from automated snapshot' })
  }
})

// ── Stats ──────────────────────────────────────────────────────────────────
router.get('/stats', async (_req, res) => {
  const [{ totalMembers }] = await db.select({ totalMembers: sql<number>`count(*)` }).from(users)
  const [{ totalEvents }] = await db.select({ totalEvents: sql<number>`count(*)` }).from(events)
  const [{ activeEvents }] = await db.select({ activeEvents: sql<number>`count(*)` }).from(events).where(sql`${events.status} != 'Full'`)
  const [{ totalChallenges }] = await db.select({ totalChallenges: sql<number>`count(*)` }).from(challenges)
  const [{ totalProjects }] = await db.select({ totalProjects: sql<number>`count(*)` }).from(projects)
  const [{ totalXp }] = await db.select({ totalXp: sql<number>`coalesce(sum(${users.xp}), 0)` }).from(users)

  res.json({ totalMembers, activeEvents, totalEvents, totalChallenges, totalProjects, totalXpAwarded: totalXp })
})

// ── Members ────────────────────────────────────────────────────────────────
router.get('/members', async (_req, res) => {
  const all = await db.select({
    id: users.id, email: users.email, name: users.name, role: users.role,
    xp: users.xp, rank: users.rank, track: users.track,
    usn: users.usn, department: users.department, year: users.year, githubUrl: users.githubUrl,
    createdAt: users.createdAt,
  }).from(users)
  res.json(all)
})

router.patch('/members/:id/role', async (req, res): Promise<void> => {
  const { role } = req.body as { role?: 'member' | 'admin' }
  if (role !== 'member' && role !== 'admin') { res.status(400).json({ error: 'Role must be "member" or "admin"' }); return }
  const [updated] = await db.update(users).set({ role }).where(eq(users.id, req.params.id)).returning()
  if (!updated) { res.status(404).json({ error: 'User not found' }); return }
  res.json({ id: updated.id, role: updated.role })
})

// Admin awards XP to a member (controls leaderboard ranking)
router.patch('/members/:id/xp', async (req, res): Promise<void> => {
  const { xp } = req.body as { xp?: number }
  if (xp == null || typeof xp !== 'number') { res.status(400).json({ error: 'xp must be a number' }); return }
  const [updated] = await db.update(users).set({ xp }).where(eq(users.id, req.params.id)).returning()
  if (!updated) { res.status(404).json({ error: 'User not found' }); return }
  await invalidateAppCaches()
  res.json({ id: updated.id, xp: updated.xp })
})

router.delete('/members/:id', async (req, res): Promise<void> => {
  const [deleted] = await db.delete(users).where(eq(users.id, req.params.id)).returning()
  if (!deleted) { res.status(404).json({ error: 'User not found' }); return }
  await invalidateAppCaches()
  res.json({ message: 'Deleted' })
})

// ── Announcements CRUD ───────────────────────────────────────────────────────
router.get('/announcements', async (_req, res) => {
  const all = sortNewestFirst(await db.select().from(announcements), (a) => a.createdAt)
  res.json(all)
})

router.post('/announcements', async (req, res): Promise<void> => {
  const { text } = req.body as { text: string }
  if (!text || typeof text !== 'string' || !text.trim()) { res.status(400).json({ error: 'text is required' }); return }
  const [ann] = await db.insert(announcements).values({ id: `ann${Date.now()}`, text: text.trim().slice(0, 500) }).returning()
  await invalidateAppCaches()
  res.status(201).json(ann)
})

router.patch('/announcements/:id', async (req, res): Promise<void> => {
  const input = req.body as Partial<Announcement>
  const fields: Partial<typeof announcements.$inferInsert> = {}
  if (typeof input.text === 'string') fields.text = input.text.trim().slice(0, 500)
  if (typeof input.active === 'boolean') fields.active = input.active
  if (Object.keys(fields).length === 0) { res.status(400).json({ error: 'No valid fields provided' }); return }
  const [updated] = await db.update(announcements).set(fields).where(eq(announcements.id, req.params.id)).returning()
  if (!updated) { res.status(404).json({ error: 'Announcement not found' }); return }
  await invalidateAppCaches()
  res.json(updated)
})

router.delete('/announcements/:id', async (req, res): Promise<void> => {
  const [deleted] = await db.delete(announcements).where(eq(announcements.id, req.params.id)).returning()
  if (!deleted) { res.status(404).json({ error: 'Announcement not found' }); return }
  await invalidateAppCaches()
  res.json({ message: 'Deleted' })
})

// ── Team CRUD ──────────────────────────────────────────────────────────────
router.get('/team', async (_req, res) => {
  try {
    await db.execute(sql`ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "github_url" text;`).catch(() => {})
    res.json(await db.select().from(teamMembers))
  } catch (err) {
    console.warn('Admin team fetch fallback:', (err as Error)?.message)
    const fallback = await db.select({
      id: teamMembers.id,
      name: teamMembers.name,
      role: teamMembers.role,
      dept: teamMembers.dept,
      instagramUrl: teamMembers.instagramUrl,
      linkedinUrl: teamMembers.linkedinUrl,
      tier: teamMembers.tier,
      image: teamMembers.image,
    }).from(teamMembers)
    res.json(fallback.map((m) => ({ ...m, githubUrl: null, year: '2025-26' })))
  }
})

router.post('/team', async (req, res): Promise<void> => {
  try {
    await db.execute(sql`
      ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "year" text NOT NULL DEFAULT '2025-26';
      ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "github_url" text;
    `).catch(() => {})
    const { name, role, dept, githubUrl, instagramUrl, linkedinUrl, tier, year, image } = req.body
    if (!name || !role || !dept) { res.status(400).json({ error: 'name, role, dept are required' }); return }
    const [member] = await db.insert(teamMembers).values({
      id: `tm${Date.now()}`,
      name,
      role,
      dept,
      githubUrl: typeof githubUrl === 'string' && githubUrl.trim() ? githubUrl.trim() : null,
      instagramUrl: typeof instagramUrl === 'string' && instagramUrl.trim() ? instagramUrl.trim() : null,
      linkedinUrl: typeof linkedinUrl === 'string' && linkedinUrl.trim() ? linkedinUrl.trim() : null,
      tier: tier ?? 'Core',
      year: typeof year === 'string' && year.trim() ? year.trim() : '2025-26',
      image: image ?? null,
    }).returning()
    await invalidateAppCaches()
    res.status(201).json(member)
  } catch (err: any) {
    console.error('Create team error:', err)
    res.status(500).json({ error: err?.message || 'Failed to create team member' })
  }
})

router.patch('/team/:id', async (req, res): Promise<void> => {
  try {
    await db.execute(sql`
      ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "year" text NOT NULL DEFAULT '2025-26';
      ALTER TABLE "team_members" ADD COLUMN IF NOT EXISTS "github_url" text;
    `).catch(() => {})
    const input = req.body as Record<string, unknown>
    const fields: Partial<typeof teamMembers.$inferInsert> = {}
    if (typeof input.name === 'string') fields.name = input.name.trim()
    if (typeof input.role === 'string') fields.role = input.role.trim()
    if (typeof input.dept === 'string') fields.dept = input.dept.trim()
    if (typeof input.tier === 'string') fields.tier = input.tier.trim() || 'Core'
    if (typeof input.year === 'string') fields.year = input.year.trim() || '2025-26'
    if (input.githubUrl !== undefined) fields.githubUrl = typeof input.githubUrl === 'string' && input.githubUrl.trim() ? input.githubUrl.trim() : null
    if (input.instagramUrl !== undefined) fields.instagramUrl = typeof input.instagramUrl === 'string' && input.instagramUrl.trim() ? input.instagramUrl.trim() : null
    if (input.linkedinUrl !== undefined) fields.linkedinUrl = typeof input.linkedinUrl === 'string' && input.linkedinUrl.trim() ? input.linkedinUrl.trim() : null
    if (input.image !== undefined) fields.image = typeof input.image === 'string' && input.image.trim() ? input.image.trim() : null

    const [updated] = await db.update(teamMembers).set(fields).where(eq(teamMembers.id, req.params.id)).returning()
    if (!updated) { res.status(404).json({ error: 'Team member not found' }); return }
    await invalidateAppCaches()
    res.json(updated)
  } catch (err: any) {
    console.error('Update team error:', err)
    res.status(500).json({ error: err?.message || 'Failed to update team member' })
  }
})

router.delete('/team/:id', async (req, res): Promise<void> => {
  try {
    const [deleted] = await db.delete(teamMembers).where(eq(teamMembers.id, req.params.id)).returning()
    if (!deleted) { res.status(404).json({ error: 'Team member not found' }); return }
    await invalidateAppCaches()
    res.json({ message: 'Deleted' })
  } catch (err: any) {
    console.error('Delete team error:', err)
    res.status(500).json({ error: err?.message || 'Failed to delete team member' })
  }
})

// ── Developers CRUD ────────────────────────────────────────────────────────
router.get('/developers', async (_req, res) => {
  try {
    await ensureDevelopersTable()
    res.json(await db.select().from(developers))
  } catch (err) {
    console.warn('Admin developers fetch error:', (err as Error)?.message)
    res.json([])
  }
})

router.post('/developers', async (req, res): Promise<void> => {
  try {
    await ensureDevelopersTable()
    const { name, role, dept, year, bio, highlights, githubUrl, linkedinUrl, instagramUrl, image, isFounder } = req.body
    if (!name || !role) { res.status(400).json({ error: 'name and role are required' }); return }
    const parsedHighlights = toLineArray(highlights)
    const [dev] = await db.insert(developers).values({
      name: String(name).trim(),
      role: String(role).trim(),
      dept: typeof dept === 'string' && dept.trim() ? dept.trim() : 'CSE',
      year: typeof year === 'string' && year.trim() ? year.trim() : '2025-26',
      bio: typeof bio === 'string' ? bio.trim() : '',
      highlights: parsedHighlights,
      githubUrl: githubUrl ? String(githubUrl).trim() : null,
      linkedinUrl: linkedinUrl ? String(linkedinUrl).trim() : null,
      instagramUrl: instagramUrl ? String(instagramUrl).trim() : null,
      image: image ? String(image).trim() : null,
      isFounder: Boolean(isFounder),
    }).returning()
    await invalidateAppCaches()
    res.status(201).json(dev)
  } catch (err: any) {
    console.error('Create developer error:', err)
    res.status(500).json({ error: err?.message || 'Failed to create developer' })
  }
})

router.patch('/developers/:id', async (req, res): Promise<void> => {
  try {
    await ensureDevelopersTable()
    const devId = Number(req.params.id)
    if (!Number.isFinite(devId)) { res.status(400).json({ error: 'Invalid developer ID' }); return }
    const { name, role, dept, year, bio, highlights, githubUrl, linkedinUrl, instagramUrl, image, isFounder } = req.body
    const fields: Partial<typeof developers.$inferInsert> = {}
    if (typeof name === 'string') fields.name = name.trim()
    if (typeof role === 'string') fields.role = role.trim()
    if (typeof dept === 'string') fields.dept = dept.trim() || 'CSE'
    if (typeof year === 'string') fields.year = year.trim() || '2025-26'
    if (typeof bio === 'string') fields.bio = bio.trim()
    if (highlights !== undefined) fields.highlights = toLineArray(highlights)
    if (githubUrl !== undefined) fields.githubUrl = githubUrl ? String(githubUrl).trim() : null
    if (linkedinUrl !== undefined) fields.linkedinUrl = linkedinUrl ? String(linkedinUrl).trim() : null
    if (instagramUrl !== undefined) fields.instagramUrl = instagramUrl ? String(instagramUrl).trim() : null
    if (image !== undefined) fields.image = image ? String(image).trim() : null
    if (typeof isFounder === 'boolean') fields.isFounder = isFounder

    const [updated] = await db.update(developers).set(fields).where(eq(developers.id, devId)).returning()
    if (!updated) { res.status(404).json({ error: 'Developer not found' }); return }
    await invalidateAppCaches()
    res.json(updated)
  } catch (err: any) {
    console.error('Update developer error:', err)
    res.status(500).json({ error: err?.message || 'Failed to update developer' })
  }
})

router.delete('/developers/:id', async (req, res): Promise<void> => {
  try {
    await ensureDevelopersTable()
    const devId = Number(req.params.id)
    if (!Number.isFinite(devId)) { res.status(400).json({ error: 'Invalid developer ID' }); return }
    const [deleted] = await db.delete(developers).where(eq(developers.id, devId)).returning()
    if (!deleted) { res.status(404).json({ error: 'Developer not found' }); return }
    await invalidateAppCaches()
    res.json({ message: 'Deleted' })
  } catch (err: any) {
    console.error('Delete developer error:', err)
    res.status(500).json({ error: err?.message || 'Failed to delete developer' })
  }
})

// ── Events CRUD ────────────────────────────────────────────────────────────
router.get('/events', async (_req, res) => {
  const all = await db.select().from(events)
  const processed = sortNewestFirst(all.map(applyExpirationStatus), (e) => e.date)
  res.json(processed)
})

router.get('/events/:id/participants', async (req, res) => {
  const all = await db.select({
    id: users.id, name: users.name, email: users.email, usn: users.usn,
    position: userEnrolledEvents.position,
    awardXp: userEnrolledEvents.awardXp,
  }).from(userEnrolledEvents)
    .innerJoin(users, eq(userEnrolledEvents.userId, users.id))
    .where(eq(userEnrolledEvents.eventId, req.params.id))
  res.json(all)
})

router.post('/events', async (req, res): Promise<void> => {
  const { type, date, title, description, slots, total, status, location, accent, image, enrollmentXp, endsAt, benefits, schedule, requirements, externalUrl } = req.body as Partial<Event>
  if (!type || !date || !title || !description || slots == null || total == null) {
    res.status(400).json({ error: 'type, date, title, description, slots, total are required' }); return
  }
  const [ev] = await db.insert(events).values({
    id: `ev${Date.now()}`, type, date, title, description,
    slots: Number(slots || 0), total: Number(total || 0),
    status: status ?? 'Open', location: location ?? 'TBD',
    accent: accent ?? '#d3ef57', image: image ?? null,
    enrollmentXp: Number(enrollmentXp ?? 0),
    endsAt: toNullableDate(endsAt),
    benefits: toCommaArray(benefits),
    schedule: toScheduleArray(schedule),
    requirements: toCommaArray(requirements),
    externalUrl: externalUrl ?? null,
    platform: inferPlatformFromUrl(externalUrl),
  }).returning()
  res.status(201).json(ev)
})

router.patch('/events/:id', async (req, res): Promise<void> => {
  const input = req.body as Record<string, unknown>
  const fields: Record<string, unknown> = {}

  if ('type' in input) fields.type = input.type
  if ('date' in input) fields.date = input.date
  if ('title' in input) fields.title = input.title
  if ('description' in input) fields.description = input.description
  if ('status' in input) fields.status = input.status
  if ('location' in input) fields.location = input.location
  if ('accent' in input) fields.accent = input.accent
  if ('image' in input) fields.image = input.image
  if ('slots' in input) fields.slots = Number(input.slots || 0)
  if ('total' in input) fields.total = Number(input.total || 0)
  if ('enrollmentXp' in input) fields.enrollmentXp = Number(input.enrollmentXp || 0)
  if ('endsAt' in input) fields.endsAt = toNullableDate(input.endsAt)
  if ('benefits' in input) fields.benefits = toCommaArray(input.benefits)
  if ('requirements' in input) fields.requirements = toCommaArray(input.requirements)
  if ('schedule' in input) fields.schedule = toScheduleArray(input.schedule)
  if ('externalUrl' in input) {
    fields.externalUrl = input.externalUrl
    fields.platform = inferPlatformFromUrl(input.externalUrl as string)
  }

  const [updated] = await db.update(events).set(fields).where(eq(events.id, req.params.id)).returning()
  if (!updated) { res.status(404).json({ error: 'Event not found' }); return }
  await invalidateAppCaches()
  res.json(updated)
})

router.delete('/events/:id', async (req, res): Promise<void> => {
  const [deleted] = await db.delete(events).where(eq(events.id, req.params.id)).returning()
  if (!deleted) { res.status(404).json({ error: 'Event not found' }); return }
  await invalidateAppCaches()
  res.json({ message: 'Deleted' })
})

// ── Challenges CRUD ────────────────────────────────────────────────────────
router.get('/challenges', async (_req, res) => {
  try {
    const all = await db.select({
      id: challenges.id,
      title: challenges.title,
      difficulty: challenges.difficulty,
      xp: challenges.xp,
      pool: challenges.pool,
      completions: challenges.completions,
      participants: challenges.participants,
      tags: challenges.tags,
      description: challenges.description,
      requirements: challenges.requirements,
      timeline: challenges.timeline,
      prizes: challenges.prizes,
      status: challenges.status,
      enrollmentXp: challenges.enrollmentXp,
      endsAt: challenges.endsAt,
      image: challenges.image,
    }).from(challenges)
    const processed = sortNewestFirst(all.map(applyExpirationStatus))
    res.json(processed)
  } catch (error) {
    if (!isLegacyChallengeSchemaError(error)) throw error
    const all = await db.select({
      id: challenges.id,
      title: challenges.title,
      difficulty: challenges.difficulty,
      xp: challenges.xp,
      pool: challenges.pool,
      completions: challenges.completions,
      participants: challenges.participants,
      tags: challenges.tags,
      description: challenges.description,
      status: challenges.status,
      enrollmentXp: challenges.enrollmentXp,
      endsAt: challenges.endsAt,
      image: challenges.image,
    }).from(challenges)
    const processed = sortNewestFirst(all.map((item) => applyExpirationStatus({ ...item, requirements: [], timeline: [], prizes: [] })))
    res.json(processed)
  }
})

router.get('/challenges/:id/participants', async (req, res) => {
  const all = await db.select({
    id: users.id, name: users.name, email: users.email, usn: users.usn,
    verified: userActiveChallenges.verified,
    position: userActiveChallenges.position,
    awardXp: userActiveChallenges.awardXp,
  }).from(userActiveChallenges)
    .innerJoin(users, eq(userActiveChallenges.userId, users.id))
    .where(eq(userActiveChallenges.challengeId, req.params.id))
  res.json(all)
})

router.post('/challenges', async (req, res): Promise<void> => {
  const { title, difficulty, xp, pool, tags, description, requirements, timeline, prizes, status, enrollmentXp, endsAt, externalUrl, image } = req.body as Partial<Challenge> & { image?: string }
  if (!title || !difficulty || xp == null || pool == null || !description) {
    res.status(400).json({ error: 'title, difficulty, xp, pool, description are required' }); return
  }
  let ch
  try {
    ;[ch] = await db.insert(challenges).values({
      id: `ch${Date.now()}`, title,
      difficulty: difficulty as Challenge['difficulty'],
      xp: Number(xp || 0), pool: Number(pool || 0),
      completions: 0, participants: 0,
      tags: toCommaArray(tags), description,
      requirements: toCommaArray(requirements),
      timeline: toLineArray(timeline),
      prizes: toLineArray(prizes),
      status: status ?? 'Open',
      enrollmentXp: Number(enrollmentXp ?? 0),
      endsAt: toNullableDate(endsAt),
      externalUrl: externalUrl ?? null,
      image: image ?? null,
    }).returning()
  } catch (error) {
    if (!isLegacyChallengeSchemaError(error)) throw error
      ;[ch] = await db.insert(challenges).values({
        id: `ch${Date.now()}`, title,
        difficulty: difficulty as Challenge['difficulty'],
        xp: Number(xp || 0), pool: Number(pool || 0),
        completions: 0, participants: 0,
        tags: toCommaArray(tags), description,
        status: status ?? 'Open',
        enrollmentXp: Number(enrollmentXp ?? 0),
        endsAt: toNullableDate(endsAt),
        externalUrl: externalUrl ?? null,
        image: image ?? null,
      }).returning()
    ch = { ...ch, requirements: [], timeline: [], prizes: [] }
  }
  res.status(201).json(ch)
})

router.patch('/challenges/:id', async (req, res): Promise<void> => {
  const input = req.body as Record<string, unknown>
  const fields: Record<string, unknown> = {}

  if ('title' in input) fields.title = input.title
  if ('difficulty' in input) fields.difficulty = input.difficulty
  if ('description' in input) fields.description = input.description
  if ('status' in input) fields.status = input.status
  if ('xp' in input) fields.xp = Number(input.xp || 0)
  if ('pool' in input) fields.pool = Number(input.pool || 0)
  if ('enrollmentXp' in input) fields.enrollmentXp = Number(input.enrollmentXp || 0)
  if ('endsAt' in input) fields.endsAt = toNullableDate(input.endsAt)
  if ('tags' in input) fields.tags = toCommaArray(input.tags)
  if ('requirements' in input) fields.requirements = toCommaArray(input.requirements)
  if ('timeline' in input) fields.timeline = toLineArray(input.timeline)
  if ('prizes' in input) fields.prizes = toLineArray(input.prizes)
  if ('externalUrl' in input) fields.externalUrl = input.externalUrl
  if ('image' in input) fields.image = input.image

  let updated
  try {
    ;[updated] = await db.update(challenges).set(fields).where(eq(challenges.id, req.params.id)).returning()
  } catch (error) {
    if (!isLegacyChallengeSchemaError(error)) throw error
    const legacyFields = { ...fields }
    delete legacyFields.requirements
    delete legacyFields.timeline
    delete legacyFields.prizes
      ;[updated] = await db.update(challenges).set(legacyFields).where(eq(challenges.id, req.params.id)).returning()
    if (updated) updated = { ...updated, requirements: [], timeline: [], prizes: [] }
  }
  if (!updated) { res.status(404).json({ error: 'Challenge not found' }); return }
  await invalidateAppCaches()
  res.json(updated)
})

router.delete('/challenges/:id', async (req, res): Promise<void> => {
  const [deleted] = await db.delete(challenges).where(eq(challenges.id, req.params.id)).returning()
  if (!deleted) { res.status(404).json({ error: 'Challenge not found' }); return }
  await invalidateAppCaches()
  res.json({ message: 'Deleted' })
})

// ── Gallery CRUD ───────────────────────────────────────────────────────────
router.get('/gallery', async (_req, res) => {
  const all = await db.select().from(gallery)
  res.json(sortNewestFirst(all, (g) => g.date, (g) => g.year))
})

router.post('/gallery', async (req, res): Promise<void> => {
  const { tag, year, label, span, img, driveUrl, eventTitle, date } = req.body as {
    tag?: string; year?: string; label?: string; span?: string; img?: string; driveUrl?: string; eventTitle?: string; date?: string
  }
  const imageInput = typeof img === 'string' ? img.trim() : ''
  const derivedYear = (year || '').trim() || (date?.match(/\b(20\d{2}|19\d{2})\b/)?.[1] ?? String(new Date().getFullYear()))

  if (!tag || !derivedYear || !label) {
    res.status(400).json({ error: 'tag, year, label are required' }); return
  }

  const normalizedDrive = typeof driveUrl === 'string' && driveUrl.trim() ? driveUrl.trim() : null
  if (!imageInput) {
    res.status(400).json({ error: normalizedDrive ? 'img (thumbnail) is required for Drive link cards' : 'img is required' })
    return
  }

  const [photo] = await db.insert(gallery).values({
    id: `g${Date.now()}`,
    tag,
    year: derivedYear,
    label: label.trim(),
    span: span ?? '',
    img: imageInput,
    driveUrl: normalizedDrive,
    eventTitle: typeof eventTitle === 'string' && eventTitle.trim() ? eventTitle.trim() : null,
    date: typeof date === 'string' && date.trim() ? date.trim() : null,
  }).returning()
  res.status(201).json(photo)
})

router.patch('/gallery/:id', async (req, res): Promise<void> => {
  const input = req.body as Record<string, unknown>
  const fields: Record<string, unknown> = {}

  if ('tag' in input && typeof input.tag === 'string') fields.tag = input.tag.trim()
  if ('label' in input && typeof input.label === 'string') fields.label = input.label.trim()
  if ('span' in input && typeof input.span === 'string') fields.span = input.span
  if ('img' in input && typeof input.img === 'string' && input.img.trim()) fields.img = input.img.trim()
  if ('driveUrl' in input) {
    fields.driveUrl = typeof input.driveUrl === 'string' && input.driveUrl.trim() ? input.driveUrl.trim() : null
  }
  if ('eventTitle' in input) {
    fields.eventTitle = typeof input.eventTitle === 'string' && input.eventTitle.trim() ? input.eventTitle.trim() : null
  }
  if ('date' in input) {
    fields.date = typeof input.date === 'string' && input.date.trim() ? input.date.trim() : null
  }
  if ('year' in input && typeof input.year === 'string' && input.year.trim()) {
    fields.year = input.year.trim()
  } else if (typeof fields.date === 'string') {
    const yr = fields.date.match(/\b(20\d{2}|19\d{2})\b/)?.[1]
    if (yr) fields.year = yr
  }

  if (Object.keys(fields).length === 0) {
    res.status(400).json({ error: 'No valid fields to update' }); return
  }

  const [updated] = await db.update(gallery).set(fields).where(eq(gallery.id, req.params.id)).returning()
  if (!updated) { res.status(404).json({ error: 'Photo not found' }); return }
  await invalidateAppCaches()
  res.json(updated)
})

router.delete('/gallery/:id', async (req, res): Promise<void> => {
  const [deleted] = await db.delete(gallery).where(eq(gallery.id, req.params.id)).returning()
  if (!deleted) { res.status(404).json({ error: 'Photo not found' }); return }
  await invalidateAppCaches()
  res.json({ message: 'Deleted' })
})

// ── Projects CRUD ──────────────────────────────────────────────────────────
router.get('/projects', async (_req, res) => {
  const all = await db.select().from(projects)
  res.json(sortNewestFirst(all))
})

router.post('/projects', async (req, res): Promise<void> => {
  const { title, description, status, tech, stars, forks, img, githubUrl } = req.body as Partial<Project> & { githubUrl?: string }
  if (!title || !description || !status) {
    res.status(400).json({ error: 'title, description, status are required' }); return
  }

  // Auto-fetch stars & forks from GitHub if URL given
  let finalStars = Number(stars ?? 0)
  let finalForks = Number(forks ?? 0)
  if (githubUrl) {
    try {
      const match = githubUrl.match(/github\.com\/([^/]+)\/([^/]+)/)
      if (match) {
        const ghRes = await fetch(`https://api.github.com/repos/${match[1]}/${match[2]}`, {
          headers: { 'User-Agent': 'code-dynamos-app' },
          signal: AbortSignal.timeout(2000),
        })
        if (ghRes.ok) {
          const ghData = await ghRes.json() as { stargazers_count: number; forks_count: number }
          finalStars = ghData.stargazers_count ?? finalStars
          finalForks = ghData.forks_count ?? finalForks
        }
      }
    } catch { /* use provided values */ }
  }

  const [proj] = await db.insert(projects).values({
    id: `p${Date.now()}`, title, description,
    status: status as Project['status'],
    tech: tech ?? [], stars: finalStars, forks: finalForks,
    img: img ?? '', githubUrl: githubUrl ?? null,
  }).returning()
  res.status(201).json(proj)
})

router.patch('/projects/:id', async (req, res): Promise<void> => {
  const body = req.body as Partial<Project> & { githubUrl?: string }

  // Auto-refresh stars & forks if a githubUrl is present
  if (body.githubUrl) {
    try {
      const match = body.githubUrl.match(/github\.com\/([^/]+)\/([^/]+)/)
      if (match) {
        const ghRes = await fetch(`https://api.github.com/repos/${match[1]}/${match[2]}`, {
          headers: { 'User-Agent': 'code-dynamos-app' },
          signal: AbortSignal.timeout(2000),
        })
        if (ghRes.ok) {
          const ghData = await ghRes.json() as { stargazers_count: number; forks_count: number }
          body.stars = ghData.stargazers_count
          body.forks = ghData.forks_count
        }
      }
    } catch { /* keep existing values */ }
  }

  const [updated] = await db.update(projects).set(body).where(eq(projects.id, req.params.id)).returning()
  if (!updated) { res.status(404).json({ error: 'Project not found' }); return }
  await invalidateAppCaches()
  res.json(updated)
})

router.delete('/projects/:id', async (req, res): Promise<void> => {
  const [deleted] = await db.delete(projects).where(eq(projects.id, req.params.id)).returning()
  if (!deleted) { res.status(404).json({ error: 'Project not found' }); return }
  await invalidateAppCaches()
  res.json({ message: 'Deleted' })
})

// ── Winners & Verifications ────────────────────────────────────────────────
router.post('/challenges/:id/winners', async (req, res): Promise<void> => {
  const { winners } = req.body as { winners: { userId: string; position: number; awardXp: number }[] }
  if (!winners || !Array.isArray(winners)) { res.status(400).json({ error: 'winners array is required' }); return }

  const challengeId = req.params.id
  for (const w of winners) {
    const [existing] = await db.select().from(userActiveChallenges)
      .where(and(eq(userActiveChallenges.userId, w.userId), eq(userActiveChallenges.challengeId, challengeId)))

    const oldXp = existing?.awardXp || 0
    const diff = w.awardXp - oldXp

    await db.update(userActiveChallenges)
      .set({ position: w.position, awardXp: w.awardXp, verified: true, completed: true })
      .where(and(eq(userActiveChallenges.userId, w.userId), eq(userActiveChallenges.challengeId, challengeId)))

    if (diff !== 0) {
      await db.update(users)
        .set({ xp: sql`${users.xp} + ${diff}` })
        .where(eq(users.id, w.userId))
    }
  }
  await invalidateAppCaches()
  res.json({ message: 'Winners assigned and XP awarded' })
})

router.post('/events/:id/winners', async (req, res): Promise<void> => {
  const { winners } = req.body as { winners: { userId: string; position: number; awardXp: number }[] }
  if (!winners || !Array.isArray(winners)) { res.status(400).json({ error: 'winners array is required' }); return }

  const eventId = req.params.id
  for (const w of winners) {
    const [existing] = await db.select().from(userEnrolledEvents)
      .where(and(eq(userEnrolledEvents.userId, w.userId), eq(userEnrolledEvents.eventId, eventId)))

    const oldXp = existing?.awardXp || 0
    const diff = w.awardXp - oldXp

    await db.update(userEnrolledEvents)
      .set({ position: w.position, awardXp: w.awardXp })
      .where(and(eq(userEnrolledEvents.userId, w.userId), eq(userEnrolledEvents.eventId, eventId)))

    if (diff !== 0) {
      await db.update(users)
        .set({ xp: sql`${users.xp} + ${diff}` })
        .where(eq(users.id, w.userId))
    }
  }
  await invalidateAppCaches()
  res.json({ message: 'Event winners assigned and XP awarded' })
})

router.post('/challenges/verify', async (req, res): Promise<void> => {
  const { userId, challengeId } = req.body as { userId: string; challengeId: string }
  if (!userId || !challengeId) { res.status(400).json({ error: 'userId and challengeId are required' }); return }

  const [enrollment] = await db.select().from(userActiveChallenges)
    .where(and(eq(userActiveChallenges.userId, userId), eq(userActiveChallenges.challengeId, challengeId)))

  if (!enrollment) { res.status(404).json({ error: 'Enrollment not found' }); return }
  if (enrollment.verified) { res.status(400).json({ error: 'Already verified' }); return }

  const [challenge] = await db.select({ id: challenges.id, xp: challenges.xp }).from(challenges).where(eq(challenges.id, challengeId))
  if (!challenge) { res.status(404).json({ error: 'Challenge not found' }); return }

  await db.update(userActiveChallenges)
    .set({ verified: true, completed: true })
    .where(and(eq(userActiveChallenges.userId, userId), eq(userActiveChallenges.challengeId, challengeId)))

  await db.update(users)
    .set({ xp: sql`${users.xp} + ${challenge.xp}` })
    .where(eq(users.id, userId))

  await db.update(challenges)
    .set({ completions: sql`${challenges.completions} + 1` })
    .where(eq(challenges.id, challengeId))

  await invalidateAppCaches()
  res.json({ message: 'Challenge verified and XP awarded' })
})

export default router
