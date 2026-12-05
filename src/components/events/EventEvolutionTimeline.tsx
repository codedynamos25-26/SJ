import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronLeft, ChevronRight, MapPin, Users, X, Zap } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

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
  onRsvp,
  isRsvpPending,
}: {
  events: TimelineEventItem[]
  onRsvp?: (ev: TimelineEventItem) => void
  isRsvpPending?: (eventId: string) => boolean
}) => {
  const railRef = useRef<HTMLDivElement | null>(null)
  const pillRefs = useRef<(HTMLButtonElement | null)[]>([])
  const wheelLockRef = useRef(0)
  const hasAutoTransitioned = useRef(false)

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
  const [pulseKey, setPulseKey] = useState(0)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)

  const goTo = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      setActiveIdx(clamped)
      setPulseKey((k) => k + 1)
      const rail = railRef.current
      const pill = pillRefs.current[clamped]
      if (rail && pill) {
        const target = Math.max(0, pill.offsetLeft - rail.clientWidth * 0.35)
        rail.scrollTo({ left: target, behavior: 'smooth' })
      }
    },
    [items.length],
  )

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
  const nextEvent = safeIdx < items.length - 1 ? items[safeIdx + 1] : null
  const currentPhase = getEventPhase(currentEvent)
  const bgYear = extractEventYear(currentEvent.date)

  return (
    <section
      onWheel={handleWheel}
      className="relative flex-1 min-h-0 h-full bg-[#07090d] text-white flex flex-col justify-between pt-24 sm:pt-28 pb-3 px-4 sm:px-8 md:px-14 overflow-hidden select-none"
      aria-label="Events Interactive Timeline"
    >
      {/* Subtle Ambient Gold/Cyber Glow */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 68% 52%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 68% 52%, rgba(148,163,184,0.06) 0%, transparent 55%)'
                : 'radial-gradient(circle at 22% 55%, rgba(211,239,87,0.08) 0%, transparent 45%), radial-gradient(circle at 68% 52%, rgba(251,191,36,0.11) 0%, transparent 55%)',
        }}
      />

      {/* Giant Background Corresponding Year Watermark */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentEvent.id}-${bgYear}`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.3 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-24 overflow-hidden z-0"
        >
          <span className="font-serif font-black text-[clamp(7rem,22vw,18rem)] leading-none tracking-[-0.04em] text-white/[0.035]">
            {bgYear}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Top Centered Heading ONLY (No small eyebrow text above it) */}
      <div className="relative z-20 max-w-3xl mx-auto text-center shrink-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>
      </div>

      {/* Main 12-Column Stage */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto my-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-4 py-2">
        {/* LEFT COLUMN (5 cols): Horizontal Date Rail + Challenges-Style Event Card */}
        <div className="lg:col-span-5 flex flex-col justify-center gap-4 min-w-0 relative z-20">
          {/* Horizontal Date Pills + Unique Cyber-Diamond Fiber-Optic Rail */}
          <div ref={railRef} className="relative pt-4 pb-3 overflow-x-auto no-scrollbar">
            <div className="relative inline-flex items-center min-w-max gap-4 sm:gap-5 px-2">
              {/* Unique Dual-Pulse Fiber-Optic Track */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-[10px] h-[2px] bg-white/12 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#22d3ee] via-[#d3ef57] to-[#fbbf24] transition-all duration-500 shadow-[0_0_12px_#fbbf24]"
                  style={{
                    width: `${items.length <= 1 ? 100 : Math.max(8, ((safeIdx + 0.5) / items.length) * 100)}%`,
                  }}
                />
                {/* Traveling Data Wave */}
                <motion.div
                  animate={{ x: ['-20%', '120%'] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                  className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-transparent via-white to-[#22d3ee] shadow-[0_0_10px_#22d3ee]"
                />
              </div>

              {items.map((ev, idx) => {
                const phase = getEventPhase(ev)
                const isSelected = idx === safeIdx
                const isActivePhase = phase === 'Active'
                const isUpcomingPhase = phase === 'Upcoming'
                const isPastPhase = phase === 'Finished'

                return (
                  <button
                    key={ev.id}
                    ref={(el) => {
                      pillRefs.current[idx] = el
                    }}
                    type="button"
                    onClick={() => goTo(idx)}
                    className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
                    title={`${ev.title} (${ev.date})`}
                  >
                    {/* Date Pill with Outward Blinking Ring on Active Events */}
                    <div className="relative mb-3">
                      {isActivePhase && (
                        <span
                          className="pointer-events-none absolute -inset-1 rounded-full border border-[#fbbf24]/75 animate-ping"
                          aria-hidden="true"
                        />
                      )}
                      <div
                        className={`relative px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap transition-all duration-300 ${
                          isUpcomingPhase
                            ? isSelected
                              ? 'bg-black border border-white/60 text-white shadow-[0_0_14px_rgba(255,255,255,0.2)]'
                              : 'bg-black border border-white/20 text-white/55'
                            : isPastPhase
                              ? isSelected
                                ? 'bg-zinc-700 border border-zinc-300 text-white'
                                : 'bg-zinc-900 border border-zinc-700 text-zinc-400'
                              : isSelected
                                ? 'bg-[#091318] border border-[#fbbf24] text-[#fef08a] shadow-[0_0_18px_rgba(251,191,36,0.5)]'
                                : 'bg-[#091318] border border-emerald-400/60 text-emerald-300'
                        }`}
                      >
                        {formatShortPill(ev.date)}
                      </div>
                    </div>

                    {/* Unique Rotating Cyber-Diamond Switch Node (Instead of Plain Circle Dots) */}
                    <span className="relative z-10 flex items-center justify-center w-5 h-5">
                      {isSelected && (
                        <motion.span
                          layoutId="timeline-active-diamond"
                          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                          className={`absolute w-4 h-4 rotate-45 border ${
                            isUpcomingPhase
                              ? 'border-white/75'
                              : isPastPhase
                                ? 'border-zinc-300'
                                : 'border-[#fbbf24] shadow-[0_0_12px_#fbbf24]'
                          }`}
                        />
                      )}
                      <span
                        className={`w-2 h-2 rotate-45 transition-all duration-300 ${
                          isUpcomingPhase
                            ? 'bg-black border border-white/55'
                            : isPastPhase
                              ? 'bg-zinc-400'
                              : isSelected
                                ? 'bg-[#fbbf24]'
                                : 'bg-emerald-400'
                        }`}
                      />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Challenges-Style Obsidian Laser Card (Event Name FIRST, then Date, Highlights & Slots) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="group relative rounded-2xl bg-[#0b0f17] border border-white/10 overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
            >
              {/* Top Laser Accent Bar (Matching Challenges Card) */}
              <div
                className={`h-[3px] w-full ${
                  currentPhase === 'Finished'
                    ? 'bg-gradient-to-r from-zinc-500 via-zinc-400 to-transparent'
                    : currentPhase === 'Upcoming'
                      ? 'bg-gradient-to-r from-white/70 via-[#22d3ee] to-transparent'
                      : 'bg-gradient-to-r from-[#fbbf24] via-[#ef4444] to-[#22d3ee]'
                }`}
              />

              <div className="p-5 sm:p-6 space-y-3.5 relative">
                {/* 1. Event Name FIRST + Type/Status */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded bg-white/[0.06] border border-[#fbbf24]/35 text-[#fbbf24] font-mono text-[10px] font-black uppercase tracking-widest">
                      {currentEvent.type}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
                        currentPhase === 'Finished'
                          ? 'border-zinc-500/40 bg-zinc-700/30 text-zinc-300'
                          : currentPhase === 'Upcoming'
                            ? 'border-white/25 bg-black text-white/80'
                            : 'border-emerald-400/55 bg-emerald-500/12 text-emerald-300'
                      }`}
                    >
                      {currentPhase === 'Active' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      )}
                      {currentPhase === 'Finished' ? 'PAST' : currentPhase === 'Upcoming' ? 'UPCOMING' : 'ACTIVE'}
                    </span>
                  </div>

                  <h2 className="font-['Orbitron'] font-black uppercase tracking-tight text-xl sm:text-2xl text-[#F4F1EA] leading-snug">
                    {currentEvent.title}
                  </h2>

                  {/* 2. Date right below Event Name */}
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs text-[#22d3ee] font-bold">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{currentEvent.date}</span>
                  </div>
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2">
                  {currentEvent.description}
                </p>

                {/* Highlighted Slots & Telemetry Spec Boxes (Matching Challenges Card) */}
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div
                    className={`col-span-3 sm:col-span-1 px-3 py-2 rounded-xl border flex items-center gap-2 font-mono text-[11px] font-black ${
                      currentPhase === 'Finished'
                        ? 'border-zinc-600/40 bg-zinc-800/40 text-zinc-300'
                        : currentEvent.slots > 0
                          ? 'border-emerald-400/65 bg-emerald-500/12 text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.22)]'
                          : 'border-red-500/45 bg-red-500/12 text-red-300'
                    }`}
                  >
                    {currentPhase !== 'Finished' && currentEvent.slots > 0 && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping shrink-0" />
                    )}
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {currentPhase === 'Finished'
                        ? 'Closed'
                        : `${currentEvent.slots}/${currentEvent.total} Slots`}
                    </span>
                  </div>

                  <div className="col-span-2 sm:col-span-1 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 flex items-center gap-1.5 font-mono text-[11px] text-white/80 min-w-0">
                    <MapPin className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                    <span className="truncate">{currentEvent.location || 'CMRU'}</span>
                  </div>

                  <div className="col-span-1 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-center gap-1 font-mono text-[11px] text-primary font-black">
                    <Zap className="w-3.5 h-3.5 shrink-0" />
                    <span>+{currentEvent.enrollmentXp || 0}</span>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-white/10">
                  {onRsvp && currentPhase !== 'Finished' && (
                    <button
                      type="button"
                      disabled={isRsvpPending?.(currentEvent.id) || (currentEvent.slots <= 0 && !currentEvent.enrolledByMe)}
                      onClick={() => onRsvp(currentEvent)}
                      className={`flex-1 py-2.5 px-4 rounded-xl font-mono text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
                        currentEvent.enrolledByMe
                          ? 'border border-red-400/50 text-red-300 hover:bg-red-500/15'
                          : 'bg-gradient-to-r from-[#fbbf24] to-[#f97316] text-[#07090d] hover:brightness-110'
                      }`}
                    >
                      {isRsvpPending?.(currentEvent.id)
                        ? 'Processing...'
                        : currentEvent.enrolledByMe
                          ? 'Cancel RSVP'
                          : currentEvent.slots <= 0
                            ? 'Seats Full'
                            : 'Register Now'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedEvent(currentEvent)}
                    className="py-2.5 px-4 rounded-xl border border-white/20 text-white/85 hover:border-[#fbbf24] hover:text-[#fbbf24] font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Open Card →
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT COLUMN (7 cols): Curved/Stepped Connecting Line -> Ornate Framed Event -> Line -> Blurred Next Event */}
        <div className="lg:col-span-7 relative flex items-center justify-center lg:justify-between min-h-[260px] sm:min-h-[340px]">
          {/* Animated Stepped/Curved Circuit Connector (Drawn from left timeline down into Event Frame and out to Blurred Next!) */}
          <svg
            viewBox="0 0 700 180"
            className="pointer-events-none hidden lg:block absolute inset-0 w-full h-full z-0 overflow-visible"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="circuit-trace-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.4" />
                <stop offset="45%" stopColor="#fbbf24" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.25" />
              </linearGradient>
            </defs>
            {/* Base stepped circuit path from top-left rail down into center-right framed image, then straight out to blurred next */}
            <path
              d="M -28 24 L 6 24 L 6 95 Q 48 112 115 95 L 690 95"
              fill="none"
              stroke="url(#circuit-trace-grad)"
              strokeWidth="2.4"
            />
            {/* Animated Signal Pulse along the exact path on transition */}
            <motion.path
              key={pulseKey}
              d="M -28 24 L 6 24 L 6 95 Q 48 112 115 95 L 690 95"
              fill="none"
              stroke="#fef08a"
              strokeWidth="3.5"
              strokeLinecap="round"
              initial={{ pathLength: 0.16, pathOffset: 0, opacity: 0.95 }}
              animate={{ pathLength: 0.16, pathOffset: 0.88, opacity: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              style={{ filter: 'drop-shadow(0 0 8px #fbbf24)' }}
            />
          </svg>

          {/* Focused Single Event Image inside Ornate Gold Frame (No caption below!) */}
          <div className="relative z-10 flex-1 flex items-center justify-center lg:pl-16">
            <AnimatePresence mode="wait">
              <motion.button
                key={currentEvent.id}
                type="button"
                initial={{ opacity: 0, x: 36, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -36, scale: 0.94 }}
                transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setSelectedEvent(currentEvent)}
                className="group relative focus:outline-none cursor-pointer shrink-0"
                title="Click to inspect full event card"
              >
                <div className="relative w-52 h-52 sm:w-64 sm:h-64 md:w-72 md:h-72 bg-[#07090d] rounded-sm">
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
                </div>
              </motion.button>
            </AnimatePresence>
          </div>

          {/* Partially Blurred Next Event Peek on the Far Right Edge */}
          {nextEvent && (
            <button
              type="button"
              onClick={() => goTo(safeIdx + 1)}
              title={`Next: ${nextEvent.title}`}
              className="hidden sm:flex flex-col items-center relative z-10 shrink-0 -mr-16 md:-mr-24 focus:outline-none cursor-pointer group"
            >
              <span className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-white/45 group-hover:text-[#fbbf24] transition-colors">
                NEXT →
              </span>
              <div className="relative w-36 h-36 md:w-44 md:h-44 rounded-sm overflow-hidden border border-[#fbbf24]/25 blur-[5px] opacity-40 scale-90 group-hover:blur-[2px] group-hover:opacity-75 transition-all duration-300">
                <img
                  src={nextEvent.image || '/demo/scene_2.webp'}
                  alt={nextEvent.title}
                  className="w-full h-full object-cover logo-color"
                />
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
          {items.map((ev, idx) => {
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

      {/* Event Details Modal */}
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
              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.22 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-[#090c12] border border-[#fbbf24]/30 rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto shadow-[0_30px_90px_rgba(0,0,0,0.95)] relative"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    aria-label="Close event details"
                    className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-white/75 hover:text-white hover:border-[#fbbf24] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {selectedEvent.image && (
                    <div className="relative h-52 sm:h-60 bg-black overflow-hidden border-b border-white/10">
                      <img
                        src={selectedEvent.image}
                        alt={selectedEvent.title}
                        className={`w-full h-full object-cover logo-color ${
                          modalPhase === 'Finished' ? 'grayscale' : ''
                        }`}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090c12] via-transparent to-black/35" />
                      <div className="absolute bottom-3 left-4 flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded bg-[#fbbf24] text-[#050608] font-mono text-[10px] font-black uppercase tracking-wider">
                          {selectedEvent.type}
                        </span>
                        <span className="px-2.5 py-1 rounded bg-black/80 border border-white/15 font-mono text-[10px] uppercase text-white/85">
                          {modalPhase}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-6 space-y-4">
                    <h3 className="text-2xl font-black text-[#F4F1EA] font-['Montserrat'] leading-tight">
                      {selectedEvent.title}
                    </h3>
                    <p className="text-sm text-white/70 font-body leading-relaxed">
                      {selectedEvent.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs font-mono">
                      <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[#22d3ee] shrink-0" />
                        <span className="truncate text-white/85">{selectedEvent.date}</span>
                      </div>
                      <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-[#facc15] shrink-0" />
                        <span className="truncate text-white/85">{selectedEvent.location || 'CMR University'}</span>
                      </div>
                      <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-400/40 flex items-center gap-2 text-emerald-300 font-bold">
                        <Users className="w-4 h-4 shrink-0" />
                        <span>{selectedEvent.slots} / {selectedEvent.total} seats</span>
                      </div>
                      <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-white/85">+{selectedEvent.enrollmentXp || 0} XP</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10">
                      {onRsvp && modalPhase !== 'Finished' && (
                        <button
                          type="button"
                          disabled={isRsvpPending?.(selectedEvent.id) || (selectedEvent.slots <= 0 && !selectedEvent.enrolledByMe)}
                          onClick={() => onRsvp(selectedEvent)}
                          className={`flex-1 py-2.5 px-4 rounded-lg font-mono text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
                            selectedEvent.enrolledByMe
                              ? 'border border-red-400/50 text-red-300 hover:bg-red-500/15'
                              : 'bg-gradient-to-r from-[#fbbf24] to-[#f97316] text-[#050608] hover:brightness-110'
                          }`}
                        >
                          {isRsvpPending?.(selectedEvent.id)
                            ? 'Processing...'
                            : selectedEvent.enrolledByMe
                              ? 'Cancel RSVP'
                              : selectedEvent.slots <= 0
                                ? 'Seats Full'
                                : 'Register Now'}
                        </button>
                      )}

                      <Link
                        to={`/events/${selectedEvent.id}`}
                        className="py-2.5 px-4 rounded-lg border border-white/20 text-white/85 hover:border-[#fbbf24] hover:text-[#fbbf24] font-mono text-xs uppercase tracking-wider transition-colors"
                      >
                        Full Details →
                      </Link>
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
