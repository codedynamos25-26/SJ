import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Calendar, ChevronLeft, ChevronRight, MapPin, Users, X, Zap } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'
import type { CalendarScheduleItem } from '../../pages/EventsPage'
import { UiverseSplashButton } from '../ui/UiverseElements'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function parseCalendarDate(raw: string | undefined): Date | null {
  if (!raw) return null
  const parsed = Date.parse(raw)
  if (!Number.isNaN(parsed)) return new Date(parsed)
  return null
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export type TimelineEventItem = ArenaEvent

function extractEventYear(rawDate: string | undefined): string {
  const match = (rawDate || '').match(/\b(19\d{2}|20\d{2})\b/)
  return match ? match[1] : '2026'
}

function formatShortPill(rawDate: string): string {
  const trimmed = (rawDate || '').trim()
  if (!trimmed) return 'TBA'
  const parts = trimmed.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 3)} ${parts[1].replace(',', '')}`
  }
  return trimmed.slice(0, 10)
}

/**
 * Ornate Metallic Gold Filigree Corner Frame matching the user's reference border image.
 */
function GoldOrnateFrame({ uid, muted = false }: { uid: string; muted?: boolean }) {
  return (
    <svg
      viewBox="0 0 320 320"
      className={`pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-20 ${
        muted ? 'opacity-55 grayscale' : 'opacity-100 drop-shadow-[0_0_18px_rgba(251,191,36,0.38)]'
      }`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`gold-rim-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="28%" stopColor="#d97706" />
          <stop offset="52%" stopColor="#fde047" />
          <stop offset="78%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#fef08a" />
        </linearGradient>
      </defs>

      {/* Double Gold Border */}
      <rect x="24" y="24" width="272" height="272" rx="4" stroke={`url(#gold-rim-${uid})`} strokeWidth="2.8" />
      <rect x="30" y="30" width="260" height="260" rx="2" stroke={`url(#gold-rim-${uid})`} strokeWidth="1.1" strokeOpacity="0.65" />

      {/* Four Ornate Looped Filigree Corners */}
      {[
        '',
        'translate(320, 0) scale(-1, 1)',
        'translate(0, 320) scale(1, -1)',
        'translate(320, 320) scale(-1, -1)',
      ].map((transform, i) => (
        <g key={i} transform={transform} stroke={`url(#gold-rim-${uid})`} strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 58 C12 58, 10 42, 24 38 C16 24, 16 12, 24 14 C34 16, 34 26, 24 24" strokeWidth="2.4" />
          <path d="M58 24 C58 12, 42 10, 38 24 C24 16, 12 16, 14 24 C16 34, 26 34, 24 24" strokeWidth="2.4" />
          <path d="M24 72 C38 66, 44 46, 32 34" strokeWidth="1.6" />
          <path d="M72 24 C66 38, 46 44, 34 32" strokeWidth="1.6" />
          <circle cx="24" cy="24" r="3" fill="#fef08a" />
        </g>
      ))}
    </svg>
  )
}

const EventEvolutionTimeline = ({
  events,
  calendarItems = [],
  onRsvp,
  isRsvpPending,
}: {
  events: TimelineEventItem[]
  calendarItems?: CalendarScheduleItem[]
  onRsvp?: (ev: TimelineEventItem) => void
  isRsvpPending?: (eventId: string) => boolean
}) => {
  const wheelLockRef = useRef(0)
  const hasAutoTransitioned = useRef(false)
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedCalKey, setSelectedCalKey] = useState<string | null>(null)

  // Strict Sort Order: 1st Upcoming -> Next Active -> Last Past
  const items = useMemo(() => {
    const upcoming: TimelineEventItem[] = []
    const active: TimelineEventItem[] = []
    const past: TimelineEventItem[] = []
    for (const ev of events) {
      const phase = getEventPhase(ev)
      if (phase === 'Upcoming') upcoming.push(ev)
      else if (phase === 'Active') active.push(ev)
      else past.push(ev)
    }
    return [...upcoming, ...active, ...past]
  }, [events])

  // On page reload: go to first Active event, else first Upcoming (index 0)
  const targetInitialIdx = useMemo(() => {
    if (items.length === 0) return 0
    const firstActive = items.findIndex((ev) => getEventPhase(ev) === 'Active')
    if (firstActive !== -1) return firstActive
    const firstUpcoming = items.findIndex((ev) => getEventPhase(ev) === 'Upcoming')
    return firstUpcoming !== -1 ? firstUpcoming : 0
  }, [items])

  const [activeIdx, setActiveIdx] = useState(0)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)

  const goTo = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      setActiveIdx(clamped)
    },
    [items.length],
  )

  // Map calendar items (events + challenges + projects) by YYYY-MM-DD
  const calendarMap = useMemo(() => {
    const map = new Map<string, CalendarScheduleItem[]>()
    const source: CalendarScheduleItem[] =
      calendarItems.length > 0
        ? calendarItems
        : items.map((ev) => ({
            id: ev.id,
            title: ev.title,
            kind: 'Event' as const,
            dateStr: ev.date,
            to: `/events/${ev.id}`,
            image: ev.image,
          }))

    source.forEach((item, i) => {
      const dt = parseCalendarDate(item.dateStr) || new Date(2026, 11, 5 + (i % 22))
      const key = toDateKey(dt)
      const existing = map.get(key) || []
      existing.push(item)
      map.set(key, existing)
    })
    return map
  }, [calendarItems, items])

  // Smooth auto-transition on page reload to Active (else Upcoming)
  useEffect(() => {
    if (items.length === 0 || hasAutoTransitioned.current) return
    hasAutoTransitioned.current = true
    const timer = window.setTimeout(() => {
      goTo(targetInitialIdx)
    }, 320)
    return () => window.clearTimeout(timer)
  }, [goTo, items.length, targetInitialIdx])

  // Mouse wheel transitions events cleanly without scrolling the page
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      const now = Date.now()
      if (now - wheelLockRef.current < 240) return
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (Math.abs(delta) < 10) return
      wheelLockRef.current = now
      goTo(activeIdx + (delta > 0 ? 1 : -1))
    },
    [activeIdx, goTo],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedEvent) {
        if (e.key === 'Escape') setSelectedEvent(null)
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault()
        goTo(activeIdx + 1)
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault()
        goTo(activeIdx - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIdx, goTo, selectedEvent])

  if (items.length === 0) {
    return (
      <section className="flex-1 min-h-0 bg-[#07090d] flex items-center justify-center pt-24 px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/45">
          No events published yet.
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx))
  const currentEvent = items[safeIdx]
  const prevEvent = safeIdx > 0 ? items[safeIdx - 1] : null
  const nextEvent = safeIdx < items.length - 1 ? items[safeIdx + 1] : null
  const currentPhase = getEventPhase(currentEvent)
  const bgYear = extractEventYear(currentEvent.date)

  // Strictly show only 6 rolling dates at a time (sliding window around safeIdx)
  const MAX_VISIBLE_DOTS = 6
  const windowStart = Math.max(
    0,
    Math.min(items.length - MAX_VISIBLE_DOTS, safeIdx - Math.floor(MAX_VISIBLE_DOTS / 2)),
  )
  const visibleItems = items.slice(windowStart, windowStart + MAX_VISIBLE_DOTS)

  // Calendar grid cells for calMonth
  const calYear = calMonth.getFullYear()
  const calMonthIdx = calMonth.getMonth()
  const firstDayWeekday = new Date(calYear, calMonthIdx, 1).getDay()
  const daysInMonth = new Date(calYear, calMonthIdx + 1, 0).getDate()
  const calCells: (number | null)[] = [
    ...Array.from({ length: firstDayWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]
  const activeDayItems = selectedCalKey ? calendarMap.get(selectedCalKey) || [] : []

  return (
    <section
      onWheel={handleWheel}
      className="relative min-h-[100dvh] bg-[#07090d] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-8 px-4 sm:px-8 md:px-14 overflow-hidden select-none"
      aria-label="Events Interactive Timeline"
    >
      {/* Subtle Ambient Crimson/Gold Atmosphere (Website Preferred Colors) */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 68% 52%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 68% 52%, rgba(148,163,184,0.06) 0%, transparent 55%)'
                : 'radial-gradient(circle at 20% 50%, rgba(220,38,38,0.10) 0%, transparent 45%), radial-gradient(circle at 68% 52%, rgba(251,191,36,0.09) 0%, transparent 55%)',
        }}
      />

      {/* Top Centered Heading + Small Top-Right Calendar Button & Popover */}
      <div className="relative z-30 max-w-[1400px] w-full mx-auto flex items-center justify-center shrink-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>

        <div className="absolute right-0 top-1/2 -translate-y-1/2">
          <button
            type="button"
            onClick={() => setCalendarOpen((v) => !v)}
            aria-label="Toggle Events, Challenges & Projects Calendar"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#0b0f17] border border-white/20 hover:border-[#fbbf24] text-[#F4F1EA] hover:text-[#fbbf24] font-mono text-[10px] font-bold uppercase tracking-wider shadow-lg transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-[#ef4444]" />
            <span className="hidden sm:inline">Calendar</span>
          </button>

          <AnimatePresence>
            {calendarOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                className="absolute right-0 mt-2 w-[300px] sm:w-[328px] rounded-2xl bg-[#0b0f17]/98 backdrop-blur-xl border border-white/15 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.92)] z-50 text-left"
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

                {/* Weekday Headers */}
                <div className="grid grid-cols-7 gap-1 text-center font-mono text-[9px] text-white/40 mb-1">
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <span key={i}>{d}</span>
                  ))}
                </div>

                {/* Day Numbers Grid */}
                <div className="grid grid-cols-7 gap-1 text-center">
                  {calCells.map((day, i) => {
                    if (!day) return <span key={`empty-${i}`} className="h-7" />
                    const key = `${calYear}-${String(calMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                    const entries = calendarMap.get(key) || []
                    const isSel = selectedCalKey === key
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
                        onClick={() => setSelectedCalKey(key)}
                        className={`h-7 w-7 mx-auto rounded-full font-mono text-[10px] flex items-center justify-center transition-all cursor-pointer ${badgeCls} ${
                          isSel ? 'ring-2 ring-white scale-110' : ''
                        }`}
                      >
                        {day}
                      </button>
                    )
                  })}
                </div>

                {/* Legend */}
                <div className="flex items-center justify-between gap-2 mt-3 pt-2 border-t border-white/10 text-[9px] font-mono text-white/55">
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#dc2626]" />Event</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-[#fbbf24]" />Challenge</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" />Project</span>
                </div>

                {/* Selected Date Item Name & Link */}
                {selectedCalKey && (
                  <div className="mt-2.5 pt-2.5 border-t border-white/10 space-y-1.5 max-h-32 overflow-y-auto">
                    {activeDayItems.length === 0 ? (
                      <p className="text-[10px] font-mono text-white/45">No scheduled items on {selectedCalKey}.</p>
                    ) : (
                      activeDayItems.map((entry) => (
                        <Link
                          key={entry.id}
                          to={entry.to}
                          onClick={() => setCalendarOpen(false)}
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
      </div>

      {/* Main 12-Column Stage */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto my-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-4 py-2">
        {/* LEFT COLUMN (5 cols): Curved Rolling Date Wheel (2nd Image Style) + Free-Floating Event Details */}
        <div className="lg:col-span-5 flex flex-col justify-center gap-5 min-w-0 relative z-20">
          {/* Curved Rolling Date Arc (Each roll represents a date; rolling reveals the framed event image) */}
          <div className="relative py-2 pl-2 sm:pl-4">
            <div className="flex flex-col gap-1.5">
              {visibleItems.map((ev, vIdx) => {
                const idx = windowStart + vIdx
                const phase = getEventPhase(ev)
                const isSelected = idx === safeIdx
                const offset = idx - safeIdx
                const curveOffset = Math.abs(offset) * 14
                const tiltDeg = offset * -5

                return (
                  <motion.button
                    key={ev.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    animate={{
                      x: curveOffset,
                      rotate: tiltDeg,
                      scale: isSelected ? 1.06 : Math.max(0.84, 1 - Math.abs(offset) * 0.06),
                      opacity: isSelected ? 1 : Math.max(0.32, 0.78 - Math.abs(offset) * 0.16),
                    }}
                    transition={{ type: 'spring', stiffness: 300, damping: 26 }}
                    className="group origin-left text-left flex items-center gap-3 focus:outline-none cursor-pointer py-0.5"
                    title={`${ev.title} (${ev.date})`}
                  >
                    <span className="relative flex items-center justify-center w-3.5 h-3.5 shrink-0">
                      {phase === 'Active' && (
                        <span className="absolute -inset-1 rounded-full border border-[#fbbf24]/80 animate-ping" />
                      )}
                      <span
                        className={`w-2 h-2 rounded-full transition-colors ${
                          isSelected
                            ? 'bg-[#ef4444] shadow-[0_0_10px_#ef4444]'
                            : phase === 'Finished'
                              ? 'bg-zinc-500'
                              : 'bg-white/45 group-hover:bg-[#fbbf24]'
                        }`}
                      />
                    </span>

                    <span
                      className={`font-['Montserrat'] font-black uppercase tracking-tight leading-none transition-colors ${
                        isSelected
                          ? 'text-xl sm:text-2xl text-[#F4F1EA]'
                          : 'text-sm sm:text-base text-white/45 group-hover:text-white/85'
                      }`}
                    >
                      {formatShortPill(ev.date)}
                    </span>

                    {isSelected && (
                      <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#fbbf24] ml-1">
                        • {ev.type}
                      </span>
                    )}
                  </motion.button>
                )
              })}
            </div>
          </div>

          {/* Free-Floating Event Details (No Card Box — Event Name First, Then Date, Website Crimson/Gold Palette) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="max-w-lg space-y-3.5"
            >
              {/* Event Name FIRST */}
              <h2 className="text-2xl sm:text-3xl font-black text-[#F4F1EA] font-['Montserrat'] leading-tight">
                {currentEvent.title}
              </h2>

              {/* Date + Phase Badge */}
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`text-lg sm:text-xl font-black tracking-tight font-['Montserrat'] ${
                    currentPhase === 'Finished'
                      ? 'text-zinc-300 grayscale'
                      : currentPhase === 'Upcoming'
                        ? 'text-white'
                        : 'text-[#fbbf24]'
                  }`}
                >
                  {currentEvent.date}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest border inline-flex items-center gap-1.5 ${
                    currentPhase === 'Finished'
                      ? 'border-zinc-500/40 bg-zinc-700/30 text-zinc-300'
                      : currentPhase === 'Upcoming'
                        ? 'border-white/20 bg-black text-white/65'
                        : 'border-[#ef4444]/55 bg-[#dc2626]/15 text-[#ef4444]'
                  }`}
                >
                  {currentPhase === 'Active' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-ping" />
                  )}
                  {currentPhase === 'Finished' ? 'PAST' : currentPhase === 'Upcoming' ? 'UPCOMING' : 'ACTIVE'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#c6c8b0] font-body leading-relaxed line-clamp-3">
                {currentEvent.description}
              </p>

              {/* Inline Telemetry Badges */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[11px] font-mono">
                <span
                  className={`px-2.5 py-1 rounded-md border inline-flex items-center gap-1.5 font-bold ${
                    currentPhase === 'Finished'
                      ? 'bg-white/[0.04] border-white/10 text-zinc-300'
                      : currentEvent.slots > 0
                        ? 'bg-[#fbbf24]/10 border-[#fbbf24]/50 text-[#fbbf24]'
                        : 'bg-[#dc2626]/15 border-[#ef4444]/45 text-[#ef4444]'
                  }`}
                >
                  {currentPhase !== 'Finished' && currentEvent.slots > 0 && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#fbbf24] animate-ping" />
                  )}
                  <Users className="w-3.5 h-3.5" />
                  {currentEvent.slots} / {currentEvent.total} Slots Available
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 inline-flex items-center gap-1.5 text-white/80">
                  <MapPin className="w-3.5 h-3.5 text-[#fbbf24]" />
                  {currentEvent.location || 'CMR University'}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 inline-flex items-center gap-1.5 text-[#ef4444] font-bold">
                  <Zap className="w-3.5 h-3.5" />
                  +{currentEvent.enrollmentXp || 0} XP
                </span>
              </div>

              {/* Splash Register Button (Uiverse barisdogansutcu/average-chipmunk-44) */}
              {onRsvp && currentPhase !== 'Finished' && (
                <div className="pt-1">
                  <UiverseSplashButton
                    disabled={isRsvpPending?.(currentEvent.id) || (currentEvent.slots <= 0 && !currentEvent.enrolledByMe)}
                    onClick={() => onRsvp(currentEvent)}
                  >
                    {isRsvpPending?.(currentEvent.id)
                      ? 'PROCESSING...'
                      : currentEvent.enrolledByMe
                        ? 'CANCEL RSVP'
                        : currentEvent.slots <= 0
                          ? 'QUEUE FULL'
                          : 'REGISTER NOW'}
                  </UiverseSplashButton>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT COLUMN (7 cols): Left 1/4th Prev + Center Main Image over Year BG + Right 1/4th Next (Outside Year BG) */}
        <div className="lg:col-span-7 relative flex items-center justify-center min-h-[300px] sm:min-h-[380px] overflow-hidden">
          {/* LEFT 1/4th CARD (Previous Event — Outside Year BG, Hidden on 1st Event) */}
          {prevEvent && (
            <button
              type="button"
              onClick={() => goTo(safeIdx - 1)}
              title={`Previous: ${prevEvent.title}`}
              className="hidden sm:block absolute -left-36 md:-left-44 z-10 shrink-0 focus:outline-none cursor-pointer group"
            >
              <div className="relative w-48 h-48 md:w-56 md:h-56 bg-[#07090d] rounded-sm grayscale blur-[3px] opacity-40 group-hover:opacity-75 group-hover:blur-[1px] transition-all duration-300">
                <GoldOrnateFrame uid={`prev-${prevEvent.id}`} muted />
                <div className="w-full h-full overflow-hidden rounded-sm bg-black">
                  <img
                    src={prevEvent.image || '/demo/scene_1.webp'}
                    alt={prevEvent.title}
                    className="w-full h-full object-cover grayscale logo-color"
                  />
                </div>
              </div>
            </button>
          )}

          {/* CENTER STAGE: Year BG Strictly Behind Center Image + Type Label Above + ArrowUpRight Inside Frame Bottom-Right */}
          <div className="relative z-20 flex flex-col items-center">
            {/* Giant Year Watermark Centered Behind Main Image Only */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`${currentEvent.id}-${bgYear}`}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.03 }}
                transition={{ duration: 0.3 }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
              >
                <span className="font-serif font-black text-[clamp(6.5rem,17vw,14rem)] leading-none tracking-[-0.04em] text-white/[0.045]">
                  {bgYear}
                </span>
              </motion.div>
            </AnimatePresence>

            {/* Event / Workshop Text Above Frame */}
            <button
              type="button"
              onClick={() => setSelectedEvent(currentEvent)}
              className="relative z-10 mb-3 inline-flex items-center px-3.5 py-1 rounded-full bg-[#0b0f17]/90 border border-[#fbbf24]/45 text-[#F4F1EA] hover:border-[#ef4444] hover:text-[#fbbf24] font-mono text-[10px] font-bold uppercase tracking-[0.22em] transition-colors cursor-pointer"
            >
              {currentEvent.type}
            </button>

            <AnimatePresence mode="wait">
              <motion.button
                key={currentEvent.id}
                type="button"
                initial={{ opacity: 0, x: 32, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -32, scale: 0.94 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelectedEvent(currentEvent)}
                className="group relative z-10 focus:outline-none cursor-pointer shrink-0"
                title="Click to inspect event card"
              >
                <div className="relative w-52 h-52 sm:w-64 sm:h-64 md:w-72 md:h-72 bg-[#07090d] rounded-sm shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
                  {/* M2-Style Multi-Corner Ambient Glow (1st Reference Image) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-6 rounded-2xl blur-2xl opacity-70 -z-10 transition-opacity duration-500 group-hover:opacity-95"
                    style={{
                      background:
                        'radial-gradient(circle at 12% 14%, rgba(249,115,22,0.55), transparent 46%), radial-gradient(circle at 88% 14%, rgba(56,189,248,0.52), transparent 46%), radial-gradient(circle at 14% 88%, rgba(236,72,153,0.52), transparent 46%), radial-gradient(circle at 88% 88%, rgba(99,102,241,0.52), transparent 46%)',
                    }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-[1.5px] rounded-sm -z-[1]"
                    style={{
                      background: 'linear-gradient(135deg, #f97316, #ec4899, #38bdf8, #6366f1)',
                    }}
                  />

                  <GoldOrnateFrame
                    uid={currentEvent.id}
                    muted={currentPhase === 'Finished' || currentPhase === 'Upcoming'}
                  />

                  <div className="w-full h-full overflow-hidden rounded-sm bg-black">
                    <img
                      src={currentEvent.image || '/demo/scene_1.webp'}
                      alt={currentEvent.title}
                      className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 logo-color ${
                        currentPhase === 'Finished'
                          ? 'grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100'
                          : currentPhase === 'Upcoming'
                            ? 'grayscale brightness-[0.25] group-hover:grayscale-0 group-hover:brightness-90'
                            : 'grayscale-0'
                      }`}
                    />
                  </div>

                  {/* Upcoming Black Date Block Overlay */}
                  {currentPhase === 'Upcoming' && (
                    <div className="absolute inset-0 bg-black/60 group-hover:bg-black/25 transition-colors flex flex-col items-center justify-center p-4 text-center">
                      <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/50">
                        UPCOMING DATE
                      </span>
                      <span className="font-['Montserrat'] font-black text-xl sm:text-2xl text-white mt-1">
                        {currentEvent.date}
                      </span>
                    </div>
                  )}

                  {/* Team-Style Circular ArrowUpRight Icon Inside Frame Bottom-Right */}
                  <span
                    aria-hidden="true"
                    className="absolute right-3 bottom-3 z-30 w-10 h-10 rounded-full border border-[#ef4444]/60 bg-[#141016] text-white/85 flex items-center justify-center group-hover:bg-[#ef4444] group-hover:border-[#ef4444] group-hover:text-white group-hover:scale-110 transition-all duration-300 shadow-lg"
                  >
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </motion.button>
            </AnimatePresence>
          </div>

          {/* RIGHT 1/4th CARD (Next Event — Outside Year BG, Hidden on Last Event) */}
          {nextEvent && (
            <button
              type="button"
              onClick={() => goTo(safeIdx + 1)}
              title={`Next: ${nextEvent.title}`}
              className="hidden sm:block absolute -right-36 md:-right-44 z-10 shrink-0 focus:outline-none cursor-pointer group"
            >
              <div className="relative w-48 h-48 md:w-56 md:h-56 bg-[#07090d] rounded-sm grayscale blur-[3px] opacity-40 group-hover:opacity-75 group-hover:blur-[1px] transition-all duration-300">
                <GoldOrnateFrame uid={`next-${nextEvent.id}`} muted />
                <div className="w-full h-full overflow-hidden rounded-sm bg-black">
                  <img
                    src={nextEvent.image || '/demo/scene_2.webp'}
                    alt={nextEvent.title}
                    className="w-full h-full object-cover grayscale logo-color"
                  />
                </div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Bottom Arrow + Segmented Bars */}
      <div className="relative z-20 max-w-lg w-full mx-auto flex items-center justify-center gap-4 pt-1 shrink-0">
        <button
          type="button"
          onClick={() => goTo(safeIdx - 1)}
          disabled={safeIdx <= 0}
          aria-label="Previous event"
          className="p-1.5 text-white/55 hover:text-[#fbbf24] disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5">
          {visibleItems.map((ev, vIdx) => {
            const idx = windowStart + vIdx
            const phase = getEventPhase(ev)
            const active = idx === safeIdx
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => goTo(idx)}
                aria-label={`Jump to ${ev.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? phase === 'Finished'
                      ? 'w-7 bg-zinc-300'
                      : phase === 'Upcoming'
                        ? 'w-7 bg-white/80'
                        : 'w-7 bg-[#fbbf24] shadow-[0_0_12px_#fbbf24]'
                    : 'w-4 bg-white/20 hover:bg-white/45'
                }`}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => goTo(safeIdx + 1)}
          disabled={safeIdx >= items.length - 1}
          aria-label="Next event"
          className="p-1.5 text-white/55 hover:text-[#fbbf24] disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Event Details Modal (644e4e6 Obsidian Crimson-to-Gold EventCard UI) */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setSelectedEvent(null)}
          >
            {(() => {
              const modalPhase = getEventPhase(selectedEvent)
              const isFull = selectedEvent.slots === 0
              const isFinished = modalPhase === 'Finished'
              const filled = Math.max(0, selectedEvent.total - selectedEvent.slots)
              const fillPct = selectedEvent.total > 0 ? Math.min(100, Math.round((filled / selectedEvent.total) * 100)) : 0

              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.22 }}
                  onClick={(e) => e.stopPropagation()}
                  className="group relative rounded-2xl bg-[#0b0f17] border border-white/10 hover:border-[#ef4444]/85 overflow-hidden shadow-[0_26px_70px_rgba(0,0,0,0.9)] max-w-xl w-full max-h-[90dvh] overflow-y-auto"
                >
                  {/* Top Crimson-to-Gold Laser Accent */}
                  <div className="h-[3px] w-full bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent" />

                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    aria-label="Close event details"
                    className="absolute top-3.5 left-3.5 z-20 w-8 h-8 rounded-lg bg-black/75 border border-white/15 flex items-center justify-center text-white/75 hover:border-[#ef4444] hover:text-[#ef4444] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {selectedEvent.image && (
                    <div className="relative h-52 sm:h-56 bg-[#07090d] border-b border-white/10 overflow-hidden">
                      <img
                        src={selectedEvent.image}
                        alt={selectedEvent.title}
                        className={`w-full h-full object-cover logo-color ${
                          isFinished ? 'grayscale' : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f17] via-transparent to-black/35 pointer-events-none" />
                      <div className="absolute top-3.5 right-3.5 px-3 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-[0.18em] shadow-lg bg-[#dc2626] text-white">
                        {selectedEvent.type}
                      </div>
                    </div>
                  )}

                  <div className="p-6 sm:p-7 space-y-4">
                    <div className="text-[10px] font-mono font-bold tracking-[0.22em] flex flex-wrap items-center gap-1.5">
                      <span className="text-[#ef4444]">{(selectedEvent.type || 'Event').toUpperCase()}</span>
                      <span className="text-white/35">·</span>
                      <span className="text-[#fbbf24]">
                        {selectedEvent.date} · {selectedEvent.location || 'CMR University'}
                      </span>
                    </div>

                    <h3 className="font-['Poppins'] text-xl sm:text-2xl font-extrabold uppercase text-[#F4F1EA] leading-snug">
                      {selectedEvent.title}
                    </h3>

                    <p className="text-xs sm:text-[13px] text-[#c6c8b0] font-body leading-relaxed">
                      {selectedEvent.description}
                    </p>

                    <div className="pt-3 border-t border-white/10 space-y-4">
                      <div>
                        <div className="flex justify-between text-[10px] font-mono uppercase tracking-wider text-white/55 mb-2">
                          <span>Squad Capacity</span>
                          <span className={isFull ? 'text-[#ef4444] font-bold' : 'text-[#fbbf24] font-bold'}>
                            {isFull ? 'FULL' : `${filled} / ${selectedEvent.total}`}
                          </span>
                        </div>
                        <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-500 ${
                              isFull ? 'bg-[#ef4444]' : 'bg-gradient-to-r from-[#dc2626] to-[#fbbf24]'
                            }`}
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        {onRsvp && !isFinished && (
                          <button
                            type="button"
                            disabled={isRsvpPending?.(selectedEvent.id) || (isFull && !selectedEvent.enrolledByMe)}
                            onClick={() => onRsvp(selectedEvent)}
                            className={`flex-1 py-3 px-4 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-45 ${
                              selectedEvent.enrolledByMe
                                ? 'bg-[#fbbf24]/15 border border-[#fbbf24]/50 text-[#fbbf24] hover:bg-[#fbbf24]/25'
                                : isFull
                                  ? 'bg-[#dc2626]/10 border border-[#ef4444]/30 text-[#ef4444] cursor-not-allowed'
                                  : 'bg-gradient-to-r from-[#dc2626] to-[#991b1b] text-white border border-red-400/40 hover:brightness-115 shadow-[0_0_22px_rgba(220,38,38,0.4)]'
                            }`}
                          >
                            {isRsvpPending?.(selectedEvent.id)
                              ? 'PROCESSING...'
                              : selectedEvent.enrolledByMe
                                ? 'CANCEL RSVP'
                                : isFull
                                  ? 'QUEUE FULL'
                                  : 'REGISTER NOW →'}
                          </button>
                        )}

                        <Link
                          to={`/events/${selectedEvent.id}`}
                          className="py-3 px-4 rounded-xl border border-white/15 text-[#F4F1EA]/85 hover:border-[#fbbf24] hover:text-[#fbbf24] font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-colors"
                        >
                          FULL DETAILS →
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default EventEvolutionTimeline
