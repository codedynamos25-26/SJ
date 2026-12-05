import type { WinnerItem } from '../components/ui/WinnerShowcase'

export interface ArenaEvent {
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
  image?: string
  endsAt?: string | null
  closedByTime?: boolean
  platform?: string | null
  externalUrl?: string | null
  enrollmentXp?: number
  enrolledByMe?: boolean
  benefits?: string[]
  schedule?: { time: string; activity: string }[]
  requirements?: string[]
  winners?: WinnerItem[]
}

export interface ArenaChallenge {
  id: string
  title: string
  difficulty: string
  xp: number
  pool: number
  completions: number
  tags: string[]
  description: string
  requirements?: string[]
  timeline?: string[]
  prizes?: string[]
  status: string
  endsAt: string | null
  externalUrl?: string | null
  participants: number
  enrolledByMe: boolean
  image?: string | null
  winners?: WinnerItem[]
}

export const DEMO_EVENTS: ArenaEvent[] = [
  {
    id: 'demo-ev-1',
    type: 'Workshop',
    date: 'AUG 12, 2025',
    title: 'UNIX & Shell Foundations',
    description: 'Terminal mastery workshop covering POSIX shell scripting, Git internals, SSH automation, and dotfiles setup.',
    slots: 0,
    total: 70,
    status: 'Closed',
    location: 'CS Lab 01 • CMRU',
    accent: '#94a3b8',
    image: '/demo/scene_3.webp',
    endsAt: '2025-08-12T18:00:00.000Z',
    enrollmentXp: 100,
    enrolledByMe: false,
    benefits: ['Shell starter kit', '+100 Club XP'],
    schedule: [{ time: '10:00', activity: 'Linux File System & Piping Lab' }],
    requirements: ['Laptop with Linux / WSL2 / macOS'],
  },
  {
    id: 'demo-ev-2',
    type: 'Meetup',
    date: 'NOV 08, 2025',
    title: 'Retro Computing & Assembly Night',
    description: 'Deep dive into 8-bit registers, memory-mapped displays, and how early microcomputers shaped modern OS kernels.',
    slots: 0,
    total: 85,
    status: 'Closed',
    location: 'Seminar Hall B • CMRU',
    accent: '#94a3b8',
    image: '/demo/scene_1.webp',
    endsAt: '2025-11-08T18:00:00.000Z',
    enrollmentXp: 110,
    enrolledByMe: false,
    benefits: ['Emulator starter pack', '+110 Club XP'],
    schedule: [{ time: '14:00', activity: '6502 Assembly Live Demo' }],
    requirements: ['Open to all CMRU students'],
  },
  {
    id: 'demo-ev-3',
    type: 'Workshop',
    date: 'MAR 22, 2026',
    title: 'Kernel & Cloud Systems Lab',
    description: 'Practical lab on Linux containers, reverse proxies, PostgreSQL indexing, and zero-downtime backend deployments.',
    slots: 0,
    total: 90,
    status: 'Closed',
    location: 'Lakeside Seminar Hall',
    accent: '#94a3b8',
    image: '/demo/scene_4.webp',
    endsAt: '2026-03-22T18:00:00.000Z',
    enrollmentXp: 125,
    enrolledByMe: false,
    benefits: ['Production Docker template', '+125 Club XP'],
    schedule: [{ time: '10:00', activity: 'Container Runtime & Networking' }],
    requirements: ['Docker & Node.js installed'],
  },
  {
    id: 'demo-ev-4',
    type: 'Competition',
    date: 'DEC 14, 2026',
    title: 'Code Clash Showdown',
    description: 'Algorithmic knockout rounds testing data structures, dynamic programming, and time-critical execution under live leaderboard pressure.',
    slots: 18,
    total: 90,
    status: 'Open',
    location: 'Main Auditorium',
    accent: '#22d3ee',
    image: '/demo/scene_2.webp',
    endsAt: '2026-12-14T18:00:00.000Z',
    enrollmentXp: 150,
    enrolledByMe: false,
    benefits: [
      'Live Elo rating & instant Code Dynamos leaderboard XP',
      'Direct mentorship review from Technical Lead & Core Team',
      'Top-3 cash prize pool + Verified Duel Winner badge',
    ],
    schedule: [
      { time: '09:30', activity: 'Terminal Check-in & Environment Sync' },
      { time: '10:15', activity: 'Round 01: Speed Algorithms Qualifier' },
      { time: '13:30', activity: 'Bracket Elimination Semifinals' },
      { time: '16:00', activity: 'Grand Final 1v1 Code Duel & Awards' },
    ],
    requirements: [
      'Bring fully charged laptop + charger',
      'Pre-registered Code Dynamos member account',
    ],
  },
  {
    id: 'demo-ev-5',
    type: 'Hackathon',
    date: 'DEC 28, 2026',
    title: 'Winter Build Sprint',
    description: '12-hour campus product sprint focused on real-time web apps, clean APIs, and live team demos.',
    slots: 22,
    total: 100,
    status: 'Open',
    location: 'Innovation Arena • CMRU',
    accent: '#facc15',
    image: '/demo/scene_1.webp',
    endsAt: '2026-12-28T20:00:00.000Z',
    enrollmentXp: 200,
    enrolledByMe: false,
    benefits: ['Fast-track mentorship', 'Showcase feature + +200 XP'],
    schedule: [{ time: '09:00', activity: 'Kickoff & Problem Statement Reveal' }],
    requirements: ['Teams of 1–3 members'],
  },
  {
    id: 'demo-ev-6',
    type: 'Hackathon',
    date: 'JAN 18, 2027',
    title: "Web Weave '27",
    description: 'Two-day flagship hybrid web architecture & cyber UI hackathon engineered for high craft, real backends, and live demo-day pitches.',
    slots: 24,
    total: 120,
    status: 'Open',
    location: 'CMR University • Bengaluru',
    accent: '#f97316',
    image: '/demo/scene_2.webp',
    endsAt: '2027-01-19T20:00:00.000Z',
    enrollmentXp: 250,
    enrolledByMe: false,
    benefits: [
      '24-hour flagship build sprint with industry judges',
      'Full-stack production deployment mentorship',
      'Winner spotlight on Code Dynamos Showcase & +1,000 XP',
    ],
    schedule: [
      { time: 'Day 1 • 09:00', activity: 'Opening Keynote & Problem Track Reveal' },
      { time: 'Day 2 • 14:30', activity: 'Live Demo Pitches & Podium Awards' },
    ],
    requirements: ['Teams of 1–4 builders from CMR University'],
  },
  {
    id: 'demo-ev-7',
    type: 'Workshop',
    date: 'FEB 06, 2027',
    title: 'Systems Architecture Live',
    description: 'Deep-dive practical seminar on distributed backends, Redis caching topologies, and zero-downtime APIs.',
    slots: 35,
    total: 80,
    status: 'Upcoming',
    location: 'Lakeside Seminar Hall',
    accent: '#10b981',
    image: '/demo/scene_3.webp',
    endsAt: '2027-02-06T17:30:00.000Z',
    enrollmentXp: 140,
    enrolledByMe: false,
    benefits: ['Production Node + Postgres + Redis blueprint', '+140 Club XP'],
    schedule: [{ time: '10:00', activity: 'Anatomy of High-Throughput APIs' }],
    requirements: ['Node.js 20+ & Git installed locally'],
  },
  {
    id: 'demo-ev-8',
    type: 'Workshop',
    date: 'MAR 20, 2027',
    title: '3D Fabrication & Edge Firmware Lab',
    description: 'Build precision microcontroller firmware, sensor telemetry streams, and automated 3D-printed hardware enclosures.',
    slots: 40,
    total: 40,
    status: 'Upcoming',
    location: 'Robotics & Maker Studio',
    accent: '#22d3ee',
    image: '/demo/scene_4.webp',
    endsAt: '2027-03-20T18:00:00.000Z',
    enrollmentXp: 180,
    enrolledByMe: false,
    benefits: ['Hands-on 3D printing & CAD workflow', '+180 Club XP'],
    schedule: [{ time: '09:30', activity: '3D Extruder Calibration & Slicing' }],
    requirements: ['Laptop with Python 3.11+'],
  },
  {
    id: 'demo-ev-9',
    type: 'Meetup',
    date: 'APR 15, 2027',
    title: 'Open Source & Maintainers Summit',
    description: 'Meet campus maintainers, ship your first PRs to real repositories, and explore developer tooling internals.',
    slots: 95,
    total: 100,
    status: 'Upcoming',
    location: 'Main Auditorium • CMRU',
    accent: '#a855f7',
    image: '/demo/scene_1.webp',
    endsAt: '2027-04-15T17:00:00.000Z',
    enrollmentXp: 150,
    enrolledByMe: false,
    benefits: ['OSS Contributor Badge', '+150 Club XP'],
    schedule: [{ time: '11:00', activity: 'Live PR Review & Maintainer Panel' }],
    requirements: ['GitHub account'],
  },
  {
    id: 'demo-ev-10',
    type: 'Competition',
    date: 'MAY 22, 2027',
    title: 'Grand Cyber Arena Finals',
    description: 'Season finale championship uniting top leaderboard builders for live full-stack & algorithmic finals.',
    slots: 120,
    total: 120,
    status: 'Upcoming',
    location: 'CMRU Grand Hall',
    accent: '#ef4444',
    image: '/demo/scene_2.webp',
    endsAt: '2027-05-22T20:00:00.000Z',
    enrollmentXp: 350,
    enrolledByMe: false,
    benefits: ['Grand Championship Trophy', '+350 Club XP'],
    schedule: [{ time: '10:00', activity: 'Championship Finals Kickoff' }],
    requirements: ['Season qualifier / Open spectator pass'],
  },
]

export const DEMO_CHALLENGES: ArenaChallenge[] = [
  {
    id: 'demo-ch-1',
    title: 'Zero-Latency Rate Limiter',
    difficulty: 'Legendary',
    xp: 2500,
    pool: 15000,
    completions: 14,
    tags: ['System Design', 'Distributed', 'Redis'],
    description: 'Architect a distributed token-bucket rate limiter sustaining 100k+ requests/sec with strict per-tenant isolation and sub-millisecond overhead.',
    status: 'Open',
    endsAt: '2027-01-30T23:59:00.000Z',
    participants: 68,
    enrolledByMe: false,
    image: '/demo/scene_2.webp',
    requirements: [
      'Atomic Redis Lua script or sliding-window log design',
      'Zero race conditions under concurrent burst load',
      'Automated benchmark report + clean GitHub repository',
    ],
    timeline: [
      'Enroll|Lock your slot in the Arena Sprint',
      'Design|Implement token-bucket core + fallback memory guard',
      'Benchmark|Submit p99 latency & throughput verification logs',
      'Judgment|Core Engineering panel audit & XP payout',
    ],
    prizes: [
      '1st|₹8,000 + +2,500 XP + Legendary Seal',
      '2nd|₹4,500 + +1,500 XP',
      '3rd|₹2,500 + +900 XP',
    ],
  },
  {
    id: 'demo-ch-2',
    title: 'Graph Shortest-Path Engine',
    difficulty: 'Hard',
    xp: 1600,
    pool: 10000,
    completions: 29,
    tags: ['Algorithms', 'C++', 'Rust', 'Graphs'],
    description: 'Optimize multi-source shortest path queries across dense weighted road networks under 200ms p95 latency with bidirectional heuristics.',
    status: 'Open',
    endsAt: '2027-01-12T23:59:00.000Z',
    participants: 112,
    enrolledByMe: false,
    image: '/demo/scene_1.webp',
    requirements: [
      'Support 500k+ edges within 256MB memory ceiling',
      'Deterministic output verified against Dijkstra baseline',
      'Clean CLI / API benchmark harness',
    ],
    timeline: [
      'Enroll|Register and pull sample road-network graph fixtures',
      'Build|Implement A* / Contraction Hierarchies solver',
      'Verify|Pass correctness & 200ms SLA suite',
    ],
    prizes: [
      '1st|₹5,500 + +1,600 XP',
      '2nd|₹3,000 + +1,000 XP',
      '3rd|₹1,500 + +600 XP',
    ],
  },
  {
    id: 'demo-ch-3',
    title: 'Realtime Canvas Shader Duel',
    difficulty: 'Medium',
    xp: 950,
    pool: 5000,
    completions: 46,
    tags: ['WebGL', 'TypeScript', 'Canvas'],
    description: 'Build an interactive fluid-physics cursor & 60 FPS procedural shader scene cleanly optimized for zero frame drops on mobile and desktop.',
    status: 'Open',
    endsAt: '2026-12-28T23:59:00.000Z',
    participants: 84,
    enrolledByMe: false,
    image: '/frames/seq_159.webp',
    requirements: [
      'Zero third-party physics bloat; custom canvas or GLSL shader',
      'Sustained 60 FPS profiling trace on standard viewport',
      'Interactive pointer response + clean fallback',
    ],
    timeline: [
      'Enroll|Claim starter canvas boilerplate',
      'Create|Craft procedural visual shader & interaction pass',
      'Demo|Deploy preview URL for live arena vote',
    ],
    prizes: [
      '1st|₹3,000 + +950 XP',
      '2nd|₹1,500 + +600 XP',
      '3rd|₹500 + +350 XP',
    ],
  },
  {
    id: 'demo-ch-4',
    title: 'REST API Rate-Guard Starter',
    difficulty: 'Easy',
    xp: 450,
    pool: 2000,
    completions: 92,
    tags: ['Express', 'TypeScript', 'Security'],
    description: 'Harden a sample Node/Express API with clean IP rate limiting, Zod validation, and structured error boundaries.',
    status: 'Closed',
    endsAt: '2026-10-30T23:59:00.000Z',
    participants: 135,
    enrolledByMe: false,
    image: '/demo/scene_3.webp',
  },
]

export const getDemoEventById = (id?: string): ArenaEvent | undefined =>
  DEMO_EVENTS.find((ev) => ev.id === id)

export const getDemoChallengeById = (id?: string): ArenaChallenge | undefined =>
  DEMO_CHALLENGES.find((ch) => ch.id === id)

export const parseArenaDate = (value?: string | null): Date | null => {
  if (!value) return null
  const normalized = value
    .trim()
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/(\b\d{1,2})\s*-\s*\d{1,2}\b/g, '$1')

  if (!/\b(19|20)\d{2}\b/.test(normalized)) {
    const now = new Date()
    const currentYearParsed = new Date(`${normalized} ${now.getFullYear()}`)
    if (!Number.isNaN(currentYearParsed.getTime())) {
      const sixMonthsAgo = now.getTime() - 180 * 24 * 60 * 60 * 1000
      if (currentYearParsed.getTime() < sixMonthsAgo) {
        const nextYearParsed = new Date(`${normalized} ${now.getFullYear() + 1}`)
        if (!Number.isNaN(nextYearParsed.getTime())) return nextYearParsed
      }
      return currentYearParsed
    }
  }

  const parsed = new Date(normalized)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export interface ClosestEventMatch {
  event: ArenaEvent
  targetMs: number
  daysAway: number
  isImminent: boolean
}

/**
 * Finds the nearest active/upcoming event within `maxDaysWindow` days
 * so it can be highlighted in the Big-Screen Advertisement spotlight.
 */
export const getClosestUpcomingEvent = (
  events: ArenaEvent[],
  maxDaysWindow = 30,
): ClosestEventMatch | null => {
  const now = Date.now()
  const candidates: Array<{ event: ArenaEvent; targetMs: number; daysAway: number }> = []

  for (const ev of events) {
    if (getEventPhase(ev) === 'Finished') continue
    const startDate = parseArenaDate(ev.date)
    const endDate = parseArenaDate(ev.endsAt)
    const targetDate = startDate || endDate
    if (!targetDate) continue

    const targetMs = targetDate.getTime()
    const diffMs = targetMs - now
    const daysAway = Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))
    if (diffMs >= -18 * 60 * 60 * 1000 && daysAway <= maxDaysWindow) {
      candidates.push({ event: ev, targetMs, daysAway })
    }
  }

  if (candidates.length === 0) return null
  candidates.sort((a, b) => a.targetMs - b.targetMs)
  const top = candidates[0]
  return {
    ...top,
    isImminent: top.daysAway <= 14,
  }
}

export type EventPhase = 'Active' | 'Upcoming' | 'Finished'

export const getEventPhase = (ev: Pick<ArenaEvent, 'status' | 'endsAt' | 'date' | 'closedByTime'>): EventPhase => {
  const status = (ev.status || '').toLowerCase()
  if (ev.closedByTime || status === 'closed' || status === 'finished') return 'Finished'

  const end = parseArenaDate(ev.endsAt)
  if (end && end.getTime() < Date.now()) return 'Finished'

  if (status === 'upcoming') return 'Upcoming'
  const eventDate = parseArenaDate(ev.date)
  if (eventDate && eventDate.getTime() > Date.now() + 7 * 24 * 60 * 60 * 1000) {
    return 'Upcoming'
  }
  return 'Active'
}

export const formatCountdown = (targetIso?: string | null): string | null => {
  if (!targetIso) return null
  const targetMs = Date.parse(targetIso)
  if (Number.isNaN(targetMs)) return null
  const diff = targetMs - Date.now()
  if (diff <= 0) return 'Closed'

  const totalMinutes = Math.floor(diff / 60000)
  const days = Math.floor(totalMinutes / (60 * 24))
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60)
  const mins = totalMinutes % 60

  if (days > 0) return `${days}d ${hours}h left`
  if (hours > 0) return `${hours}h ${mins}m left`
  return `${Math.max(1, mins)}m left`
}
