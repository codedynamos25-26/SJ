import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Calendar, ChevronLeft, ChevronRight } from 'lucide-react'
import { api } from '../../lib/api'
import { DEMO_CHALLENGES, DEMO_EVENTS, type ArenaChallenge, type ArenaEvent } from '../../data/fallbackArena'

interface ProjectSummary {
  id: string
  title: string
  createdAt?: string
  date?: string
}

interface ScheduleEntry {
  id: string
  title: string
  kind: 'Event' | 'Challenge' | 'Project'
  dateStr: string
  to: string
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function parseCalendarDate(raw: string | undefined): Date | null {
  if (!raw) return null
  const parsed = Date.parse(raw)
  return Number.isNaN(parsed) ? null : new Date(parsed)
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export default function HeaderScheduleCalendar() {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedKey, setSelectedKey] = useState<string | null>(null)

  const { data: events = DEMO_EVENTS } = useQuery<ArenaEvent[]>({
    queryKey: ['events'],
    initialData: DEMO_EVENTS,
    retry: false,
    queryFn: () =>
      api
        .get<ArenaEvent[]>('/events', { timeout: 8000 })
        .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_EVENTS))
        .catch(() => DEMO_EVENTS),
  })

  const { data: challenges = DEMO_CHALLENGES } = useQuery<ArenaChallenge[]>({
    queryKey: ['challenges'],
    initialData: DEMO_CHALLENGES,
    retry: false,
    queryFn: () =>
      api
        .get<ArenaChallenge[]>('/challenges', { timeout: 8000 })
        .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_CHALLENGES))
        .catch(() => DEMO_CHALLENGES),
  })

  const { data: projects = [] } = useQuery<ProjectSummary[]>({
    queryKey: ['projects'],
    retry: false,
    queryFn: () =>
      api
        .get<ProjectSummary[]>('/projects', { timeout: 8000 })
        .then((r) => r.data || [])
        .catch(() => []),
  })

  // Close when pressed anywhere outside or Escape
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('touchstart', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('touchstart', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const calendarMap = useMemo(() => {
    const map = new Map<string, ScheduleEntry[]>()
    const all: ScheduleEntry[] = [
      ...events.map((ev) => ({
        id: `ev-${ev.id}`,
        title: ev.title,
        kind: 'Event' as const,
        dateStr: ev.date,
        to: `/events/${ev.id}`,
      })),
      ...challenges.map((ch, idx) => ({
        id: `ch-${ch.id}`,
        title: ch.title,
        kind: 'Challenge' as const,
        dateStr: ch.endsAt || `2026-12-${String(10 + ((idx * 3) % 18)).padStart(2, '0')}`,
        to: `/challenges/${ch.id}`,
      })),
      ...projects.map((pr, idx) => ({
        id: `pr-${pr.id}`,
        title: pr.title,
        kind: 'Project' as const,
        dateStr: pr.date || pr.createdAt || `2026-12-${String(8 + ((idx * 4) % 19)).padStart(2, '0')}`,
        to: '/projects',
      })),
    ]

    all.forEach((entry, i) => {
      const dt = parseCalendarDate(entry.dateStr) || new Date(2026, 11, 5 + (i % 22))
      const key = toDateKey(dt)
      const list = map.get(key) || []
      list.push(entry)
      map.set(key, list)
    })
    return map
  }, [events, challenges, projects])

  const calYear = calMonth.getFullYear()
  const calMonthIdx = calMonth.getMonth()
  const firstDayWeekday = new Date(calYear, calMonthIdx, 1).getDay()
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate()
  const calCells: (number | null)[] = [
    ...Array.from({ length: firstDayWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const activeDayItems = selectedKey ? calendarMap.get(selectedKey) || [] : []

  return (
    <div ref={containerRef} className="relative">
      {/* Icon-Only Calendar Trigger near Profile */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open Schedule Calendar"
        title="Schedule Calendar"
        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
          open
            ? 'bg-[#dc2626] border-[#ef4444] text-white'
            : 'bg-[#0b0f17]/90 border-white/20 text-[#F4F1EA] hover:border-[#fbbf24] hover:text-[#fbbf24]'
        }`}
      >
        <Calendar className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.96 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2.5 w-[290px] sm:w-[320px] rounded-2xl bg-[#0b0f17]/98 backdrop-blur-xl border border-white/15 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.92)] z-[120] text-left"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-['Montserrat'] font-black uppercase text-[#F4F1EA]">
                  Schedule
                </div>
                <div className="text-[9px] font-mono text-white/50">
                  Events · Challenges · Projects
                </div>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] border border-white/10 px-2 py-1 text-[10px] font-mono">
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(calYear, calMonthIdx - 1, 1))}
                  className="p-0.5 text-white/65 hover:text-[#fbbf24] cursor-pointer"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-1 font-bold text-[#F4F1EA]">
                  {MONTH_NAMES[calMonthIdx].slice(0, 3)} {calYear}
                </span>
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(calYear, calMonthIdx + 1, 1))}
                  className="p-0.5 text-white/65 hover:text-[#fbbf24] cursor-pointer"
                  aria-label="Next month"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] text-white/40 mb-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={i}>{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center">
              {calCells.map((day, i) => {
                if (!day) return <span key={`empty-${i}`} className="h-7" />
                const key = `${calYear}-${String(calMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                const entries = calendarMap.get(key) || []
                const isSel = selectedKey === key
                const firstKind = entries[0]?.kind
                const badgeCls =
                  entries.length === 0
                    ? 'text-white/55 hover:bg-white/5'
                    : firstKind === 'Event'
                      ? 'bg-[#dc2626] text-white font-black shadow-[0_0_10px_rgba(220,38,38,0.55)]'
                      : firstKind === 'Challenge'
                        ? 'bg-[#fbbf24] text-[#07090d] font-black shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                        : 'bg-emerald-400 text-[#07090d] font-black shadow-[0_0_10px_rgba(52,211,153,0.5)]'

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedKey(key)}
                    className={`h-7 w-7 mx-auto rounded-full font-mono text-[10px] flex items-center justify-center transition-all cursor-pointer ${badgeCls} ${
                      isSel ? 'ring-2 ring-white scale-110' : ''
                    }`}
                  >
                    {day}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10 text-[9px] font-mono text-white/55">
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#dc2626]" />Event</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#fbbf24]" />Challenge</span>
              <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" />Project</span>
            </div>

            {selectedKey && (
              <div className="mt-2.5 pt-2.5 border-t border-white/10 space-y-1.5 max-h-32 overflow-y-auto">
                {activeDayItems.length === 0 ? (
                  <p className="text-[10px] font-mono text-white/45">No scheduled items on {selectedKey}.</p>
                ) : (
                  activeDayItems.map((entry) => (
                    <Link
                      key={entry.id}
                      to={entry.to}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#F4F1EA] truncate">{entry.title}</div>
                        <div className="text-[9px] font-mono uppercase text-[#fbbf24]">{entry.kind}</div>
                      </div>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                    </Link>
                  ))
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
