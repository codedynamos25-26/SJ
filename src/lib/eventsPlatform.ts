import type { WinnerItem } from '../components/ui/WinnerShowcase'

export type EventLifecycleState =
  | 'LIVE NOW'
  | 'STARTING SOON'
  | 'THIS WEEK'
  | 'UPCOMING'
  | 'COMPLETED'
  | 'CANCELLED'

export type RegistrationState =
  | 'OPEN'
  | 'WAITLIST OPEN'
  | 'SOLD OUT'
  | 'REGISTRATION CLOSED'

export interface EventRegistrationRecord {
  regStatus: string
  ticketCode: string | null
  checkedIn: boolean
  college?: string | null
  department?: string | null
}

export interface EventTeamMember {
  teamId: string
  userId: string
  name: string
  avatar?: string | null
  track?: string
  role: string
}

export interface EventTeam {
  id: string
  name: string
  leaderId: string
  lookingForTeammates: boolean
  skillsNeeded: string[]
  inviteCode?: string
  members: EventTeamMember[]
}

export interface EventSubmission {
  id: string
  eventId: string
  teamId?: string | null
  submitterId: string
  submitterName?: string
  teamName?: string | null
  title: string
  description: string
  repoUrl?: string | null
  demoUrl?: string | null
  videoUrl?: string | null
  images: string[]
  techStack: string[]
  award?: string | null
  votes: number
  votedByMe?: boolean
  createdAt?: string
}

export interface EventAnnouncementItem {
  id: string
  eventId: string
  title: string
  message: string
  createdAt?: string
}

export interface PlatformEvent {
  id: string
  type: string
  date: string
  title: string
  description: string
  slots: number
  total: number
  status: string
  location: string
  accent: string
  image?: string | null
  platform?: string | null
  externalUrl?: string | null
  benefits?: string[]
  schedule?: (string | { time: string; activity: string })[]
  requirements?: string[]
  enrollmentXp?: number
  startsAt?: string | null
  endsAt?: string | null
  registrationDeadline?: string | null
  published?: boolean
  cancelled?: boolean
  waitlistEnabled?: boolean
  approvalRequired?: boolean
  venueUrl?: string | null
  organizerName?: string | null
  organizerContact?: string | null
  prizes?: string[]
  faqs?: string[]
  rules?: string[]
  sponsors?: string[]
  tags?: string[]
  maxTeamSize?: number
  minTeamSize?: number
  judgingCriteria?: string[]
  votingEnabled?: boolean
  submissionsLocked?: boolean
  createdAt?: string | null
  closedByTime?: boolean
  lifecycleState?: EventLifecycleState
  registrationState?: RegistrationState
  confirmedCount?: number
  waitlistCount?: number
  pendingCount?: number
  enrolledByMe?: boolean
  myRegistration?: EventRegistrationRecord | null
  announcements?: EventAnnouncementItem[]
  teams?: EventTeam[]
  submissions?: EventSubmission[]
  winners?: WinnerItem[]
}

export interface CategoryTheme {
  hex: string
  label: string
  text: string
  bg: string
  border: string
  badge: string
  gradient: string
  icon: string
}

export const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  Hackathon: {
    hex: '#B4581B',
    label: 'HACKATHON',
    text: 'text-[#D97736]',
    bg: 'bg-[#B4581B]/12',
    border: 'border-[#B4581B]/45',
    badge: 'bg-[#B4581B] text-[#FEFEFE]',
    gradient: 'from-[#B4581B] via-[#D97736] to-[#707889]/40',
    icon: 'hub',
  },
  Robotics: {
    hex: '#D97736',
    label: 'ROBOTICS',
    text: 'text-[#E5924E]',
    bg: 'bg-[#B4581B]/15',
    border: 'border-[#D97736]/45',
    badge: 'bg-[#FEFEFE] text-[#070605]',
    gradient: 'from-[#FEFEFE]/70 via-[#B4581B] to-[#707889]/40',
    icon: 'precision_manufacturing',
  },
  Competition: {
    hex: '#B4581B',
    label: 'COMPETITION',
    text: 'text-[#D97736]',
    bg: 'bg-[#707889]/15',
    border: 'border-[#707889]/45',
    badge: 'bg-[#B4581B] text-[#FEFEFE]',
    gradient: 'from-[#B4581B] via-[#707889] to-transparent',
    icon: 'swords',
  },
  Workshop: {
    hex: '#707889',
    label: 'WORKSHOP',
    text: 'text-[#A0A8B8]',
    bg: 'bg-[#707889]/15',
    border: 'border-[#707889]/45',
    badge: 'bg-[#1D1B19] text-[#FEFEFE] border border-[#707889]/45',
    gradient: 'from-[#707889] via-[#B4581B]/60 to-transparent',
    icon: 'build_circle',
  },
  'Technical Seminar': {
    hex: '#B4581B',
    label: 'TECH SEMINAR',
    text: 'text-[#D97736]',
    bg: 'bg-[#B4581B]/10',
    border: 'border-[#707889]/40',
    badge: 'bg-[#141311] text-[#FEFEFE] border border-[#B4581B]/50',
    gradient: 'from-[#B4581B] to-[#5F5858]',
    icon: 'neurology',
  },
  Meetup: {
    hex: '#707889',
    label: 'MEETUP',
    text: 'text-[#A0A8B8]',
    bg: 'bg-[#5F5858]/20',
    border: 'border-[#707889]/40',
    badge: 'bg-[#5F5858] text-[#FEFEFE]',
    gradient: 'from-[#707889] to-[#5F5858]',
    icon: 'groups',
  },
}

export const getCategoryTheme = (type?: string | null): CategoryTheme =>
  CATEGORY_THEMES[type || ''] ?? CATEGORY_THEMES.Competition

export const parseEventTimestamp = (value?: string | null): Date | null => {
  if (!value) return null
  const normalized = value
    .trim()
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/(\b\d{1,2})\s*-\s*\d{1,2}\b/g, '$1')

  if (!/\b(19|20)\d{2}\b/.test(normalized)) {
    const now = new Date()
    const attempt = new Date(`${normalized} ${now.getFullYear()}`)
    if (!Number.isNaN(attempt.getTime())) {
      if (attempt.getTime() < now.getTime() - 180 * 86400_000) {
        const nextYr = new Date(`${normalized} ${now.getFullYear() + 1}`)
        if (!Number.isNaN(nextYr.getTime())) return nextYr
      }
      return attempt
    }
  }
  const d = new Date(normalized)
  return Number.isNaN(d.getTime()) ? null : d
}

export const getStartDate = (ev: PlatformEvent): Date | null =>
  parseEventTimestamp(ev.startsAt) || parseEventTimestamp(ev.date)

export const getEndDate = (ev: PlatformEvent): Date | null =>
  parseEventTimestamp(ev.endsAt) || getStartDate(ev)

export const getLifecycleState = (ev: PlatformEvent, nowMs = Date.now()): EventLifecycleState => {
  if (ev.cancelled) return 'CANCELLED'
  const startDt = getStartDate(ev)
  const endDt = parseEventTimestamp(ev.endsAt)
  const endMs = endDt?.getTime() ?? null
  const startMs = startDt?.getTime() ?? null

  const statusLower = (ev.status || '').toLowerCase()
  if (statusLower === 'cancelled') return 'CANCELLED'
  if (ev.closedByTime || statusLower === 'closed' || statusLower === 'finished' || (endMs !== null && endMs < nowMs)) {
    return 'COMPLETED'
  }
  if (startMs !== null && startMs <= nowMs && (endMs === null || endMs >= nowMs)) {
    return 'LIVE NOW'
  }
  if (startMs !== null) {
    const diffHrs = (startMs - nowMs) / 3600_000
    if (diffHrs <= 48) return 'STARTING SOON'
    if (diffHrs <= 24 * 7) return 'THIS WEEK'
    return 'UPCOMING'
  }
  return ev.lifecycleState ?? 'UPCOMING'
}

export const getRegistrationState = (ev: PlatformEvent, nowMs = Date.now()): RegistrationState => {
  const lifecycle = getLifecycleState(ev, nowMs)
  if (lifecycle === 'CANCELLED' || lifecycle === 'COMPLETED') return 'REGISTRATION CLOSED'

  const deadline = parseEventTimestamp(ev.registrationDeadline)
  if (deadline && deadline.getTime() < nowMs) return 'REGISTRATION CLOSED'

  if (Number(ev.slots ?? 0) <= 0) {
    return ev.waitlistEnabled === false ? 'SOLD OUT' : 'WAITLIST OPEN'
  }
  return 'OPEN'
}

export const formatLocalDateTime = (ev: PlatformEvent): string => {
  const dt = parseEventTimestamp(ev.startsAt)
  if (!dt) return ev.date
  return dt.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export const formatCountdownParts = (targetMs: number, nowMs = Date.now()) => {
  const diff = Math.max(0, targetMs - nowMs)
  const totalSec = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSec / 86400),
    hours: Math.floor((totalSec % 86400) / 3600),
    mins: Math.floor((totalSec % 3600) / 60),
    secs: totalSec % 60,
    totalMs: diff,
  }
}

export const formatCompactCountdown = (ev: PlatformEvent, nowMs = Date.now()): string | null => {
  const lifecycle = getLifecycleState(ev, nowMs)
  if (lifecycle === 'CANCELLED' || lifecycle === 'COMPLETED') return null
  const target = lifecycle === 'LIVE NOW' ? parseEventTimestamp(ev.endsAt) : getStartDate(ev)
  if (!target) return null
  const { days, hours, mins, totalMs } = formatCountdownParts(target.getTime(), nowMs)
  if (totalMs <= 0) return lifecycle === 'LIVE NOW' ? 'Live in progress' : null
  const suffix = lifecycle === 'LIVE NOW' ? 'left' : 'to start'
  if (days > 0) return `${days}d ${hours}h ${suffix}`
  if (hours > 0) return `${hours}h ${mins}m ${suffix}`
  return `${Math.max(1, mins)}m ${suffix}`
}

export const getNearestUpcomingEvent = (events: PlatformEvent[], nowMs = Date.now()): PlatformEvent | null => {
  const candidates = events.filter((ev) => {
    const state = getLifecycleState(ev, nowMs)
    return state === 'LIVE NOW' || state === 'STARTING SOON' || state === 'THIS WEEK' || state === 'UPCOMING'
  })
  if (candidates.length === 0) return null

  return [...candidates].sort((a, b) => {
    const aLive = getLifecycleState(a, nowMs) === 'LIVE NOW' ? 0 : 1
    const bLive = getLifecycleState(b, nowMs) === 'LIVE NOW' ? 0 : 1
    if (aLive !== bLive) return aLive - bLive
    const aMs = getStartDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER
    const bMs = getStartDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER
    return aMs - bMs
  })[0]
}

export const isHackathonOrComp = (type?: string): boolean => {
  const lower = (type || '').toLowerCase()
  return lower.includes('hackathon') || lower.includes('competition') || lower.includes('robotics')
}

// ── Google Calendar & RFC 5545 ICS Download ──────────────────────────────
const toIcsUtc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')

export const buildGoogleCalendarUrl = (ev: PlatformEvent): string => {
  const start = getStartDate(ev) ?? new Date(Date.now() + 86400_000)
  const end = parseEventTimestamp(ev.endsAt) ?? new Date(start.getTime() + 3 * 3600_000)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.title,
    dates: `${toIcsUtc(start)}/${toIcsUtc(end)}`,
    details: ev.description,
    location: ev.location || 'CMR University',
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}

export const downloadEventIcs = (ev: PlatformEvent): void => {
  const start = getStartDate(ev) ?? new Date(Date.now() + 86400_000)
  const end = parseEventTimestamp(ev.endsAt) ?? new Date(start.getTime() + 3 * 3600_000)
  const esc = (s: string) => s.replace(/[\r\n]+/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Code Dynamos//Events Platform//EN',
    'BEGIN:VEVENT',
    `UID:${ev.id}@codedynamos.club`,
    `DTSTAMP:${toIcsUtc(new Date())}`,
    `DTSTART:${toIcsUtc(start)}`,
    `DTEND:${toIcsUtc(end)}`,
    `SUMMARY:${esc(ev.title)}`,
    `DESCRIPTION:${esc(ev.description)}`,
    `LOCATION:${esc(ev.location || 'CMR University')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${ev.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
