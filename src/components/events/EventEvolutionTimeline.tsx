import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Users, Zap, X } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'
import { UiverseFloralRegisterButton } from '../ui/UiverseElements'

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
 * Ornate Metallic Gold Filigree Corner Frame
 */
function GoldOrnateFrame({ uid, muted = false }: { uid: string; muted?: boolean }) {
  return (
    <svg
      viewBox="0 0 320 320"
      className={`pointer-events-none absolute -inset-[5px] w-[calc(100%+10px)] h-[calc(100%+10px)] z-20 ${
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

      <rect x="8" y="8" width="304" height="304" rx="4" stroke={`url(#gold-rim-${uid})`} strokeWidth="2.8" />
      <rect x="13" y="13" width="294" height="294" rx="2" stroke={`url(#gold-rim-${uid})`} strokeWidth="1.1" strokeOpacity="0.65" />

      {[
        '',
        'translate(320, 0) scale(-1, 1)',
        'translate(0, 320) scale(1, -1)',
        'translate(320, 320) scale(-1, -1)',
      ].map((transform, i) => (
        <g key={i} transform={transform} stroke={`url(#gold-rim-${uid})`} strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 42 C2 42, 1 28, 10 24 C4 14, 4 4, 10 6 C18 8, 18 16, 10 14" strokeWidth="2.2" />
          <path d="M42 8 C42 2, 28 1, 24 10 C14 4, 4 4, 6 10 C8 18, 16 18, 14 10" strokeWidth="2.2" />
          <circle cx="8" cy="8" r="2.6" fill="#fef08a" />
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
  const wheelLockRef = useRef(0)

  // Strict Sort Order: 1st Upcoming -> Next Active -> Last Closed
  const items = useMemo(() => {
    const upcoming: TimelineEventItem[] = []
    const active: TimelineEventItem[] = []
    const closed: TimelineEventItem[] = []
    for (const ev of events) {
      const phase = getEventPhase(ev)
      if (phase === 'Upcoming') upcoming.push(ev)
      else if (phase === 'Active') active.push(ev)
      else closed.push(ev)
    }
    return [...upcoming, ...active, ...closed]
  }, [events])

  // On page load/reload: start immediately on first Active event, else first Upcoming (index 0)
  const targetInitialIdx = useMemo(() => {
    if (items.length === 0) return 0
    const firstActive = items.findIndex((ev) => getEventPhase(ev) === 'Active')
    if (firstActive !== -1) return firstActive
    const firstUpcoming = items.findIndex((ev) => getEventPhase(ev) === 'Upcoming')
    return firstUpcoming !== -1 ? firstUpcoming : 0
  }, [items])

  const [activeIdx, setActiveIdx] = useState<number>(() => targetInitialIdx)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)

  const goTo = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      setActiveIdx(clamped)
    },
    [items.length],
  )

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLElement>) => {
      const now = Date.now()
      if (now - wheelLockRef.current < 220) return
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
      <section className="min-h-[100dvh] bg-[#07090d] flex items-center justify-center pt-24 px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/45">
          No events published yet.
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx))
  const currentEvent = items[safeIdx]
  const currentPhase = getEventPhase(currentEvent)
  const bgYear = extractEventYear(currentEvent.date)

  // Strictly show 5 rolling dates emerging from behind the right screen edge
  const MAX_VISIBLE_DOTS = 5
  const windowStart = Math.max(
    0,
    Math.min(items.length - MAX_VISIBLE_DOTS, safeIdx - Math.floor(MAX_VISIBLE_DOTS / 2)),
  )
  const visibleItems = items.slice(windowStart, windowStart + MAX_VISIBLE_DOTS)

  return (
    <section
      onWheel={handleWheel}
      className="relative min-h-[100dvh] bg-[#07090d] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-8 px-4 sm:px-8 md:px-14 overflow-hidden select-none"
      aria-label="Events Interactive Timeline"
    >
      {/* Subtle Ambient Crimson/Gold Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 52% 52%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 52% 52%, rgba(148,163,184,0.06) 0%, transparent 55%)'
                : 'radial-gradient(circle at 20% 50%, rgba(220,38,38,0.10) 0%, transparent 45%), radial-gradient(circle at 52% 52%, rgba(251,191,36,0.09) 0%, transparent 55%)',
        }}
      />

      {/* Top Centered Heading */}
      <div className="relative z-20 max-w-3xl mx-auto text-center shrink-0">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>
      </div>

      {/* Main 12-Column Stage: LEFT Details | CENTER Single Framed Image + Big Year BG | RIGHT Semi-Circle Dialer */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto my-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-4 py-2">
        {/* LEFT COLUMN (4 cols): Free-Floating Event Details */}
        <div className="lg:col-span-4 flex flex-col justify-center min-w-0 relative z-20">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.22 }}
              className="max-w-lg space-y-3.5"
            >
              <h2 className="text-2xl sm:text-3xl font-black text-[#F4F1EA] font-['Montserrat'] leading-tight">
                {currentEvent.title}
              </h2>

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
                        ? 'border-white/25 bg-black text-white/75'
                        : 'border-[#ef4444]/55 bg-[#dc2626]/15 text-[#ef4444]'
                  }`}
                >
                  {currentPhase === 'Active' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-ping" />
                  )}
                  {currentPhase === 'Finished' ? 'CLOSED' : currentPhase === 'Upcoming' ? 'UPCOMING' : 'ACTIVE'}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-[#c6c8b0] font-body leading-relaxed line-clamp-3">
                {currentEvent.description}
              </p>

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

              {onRsvp && currentPhase === 'Active' && (
                <div className="pt-2">
                  <UiverseFloralRegisterButton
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
                  </UiverseFloralRegisterButton>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* CENTER COLUMN (5 cols): Single Center Framed Image + Big Year BG + M2 Glow (No Left/Right Side Images) */}
        <div className="lg:col-span-5 relative flex flex-col items-center justify-center min-h-[320px] sm:min-h-[400px]">
          {/* Big Year Background Watermark */}
          <AnimatePresence mode="wait">
            <motion.div
              key={`${currentEvent.id}-${bgYear}`}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.03 }}
              transition={{ duration: 0.28 }}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center z-0"
            >
              <span className="font-serif font-black text-[clamp(10rem,26vw,23rem)] leading-none tracking-[-0.05em] text-white/[0.055]">
                {bgYear}
              </span>
            </motion.div>
          </AnimatePresence>

          {/* Event / Workshop Text Above Frame */}
          <button
            type="button"
            onClick={() => setSelectedEvent(currentEvent)}
            className="relative z-20 mb-3 inline-flex items-center px-3.5 py-1 rounded-full bg-[#0b0f17]/90 border border-[#fbbf24]/45 text-[#F4F1EA] hover:border-[#ef4444] hover:text-[#fbbf24] font-mono text-[10px] font-bold uppercase tracking-[0.22em] transition-colors cursor-pointer"
          >
            {currentEvent.type}
          </button>

          {/* Single Center Main Event Image */}
          <AnimatePresence mode="wait">
            <motion.button
              key={currentEvent.id}
              type="button"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setSelectedEvent(currentEvent)}
              className="group relative z-20 focus:outline-none cursor-pointer shrink-0"
              title="Click to inspect event card"
            >
              <div className="relative w-56 h-56 sm:w-64 sm:h-64 md:w-72 md:h-72 bg-[#07090d] rounded-sm shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
                {/* M2-Style Multi-Corner Ambient Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 rounded-2xl blur-2xl opacity-75 -z-10 transition-opacity duration-500 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(circle at 12% 14%, rgba(249,115,22,0.58), transparent 46%), radial-gradient(circle at 88% 14%, rgba(56,189,248,0.55), transparent 46%), radial-gradient(circle at 14% 88%, rgba(236,72,153,0.55), transparent 46%), radial-gradient(circle at 88% 88%, rgba(99,102,241,0.55), transparent 46%)',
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

        {/* RIGHT COLUMN (3 cols): 5-Item Semi-Circle Dialer Emerging from Right Screen Edge */}
        <div className="lg:col-span-3 relative flex items-center justify-end min-h-[280px] sm:min-h-[360px] -mr-4 sm:-mr-8 md:-mr-14 overflow-hidden">
          <div className="relative w-[250px] h-[340px] shrink-0">
            {/* True Semi-Circle Dialer Arc Track anchored to right screen edge */}
            <svg
              viewBox="0 0 250 340"
              className="pointer-events-none absolute inset-0 w-full h-full"
              aria-hidden="true"
            >
              <path
                d="M 248 20 A 150 150 0 0 0 248 320"
                fill="none"
                stroke="rgba(255,255,255,0.18)"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
            </svg>

            {/* Turning Semi-Circle Dialer Date Nodes (5 visible; new dates roll out from behind right screen edge) */}
            <AnimatePresence initial={false}>
              {visibleItems.map((ev, vIdx) => {
                const idx = windowStart + vIdx
                const phase = getEventPhase(ev)
                const isSelected = idx === safeIdx
                const offset = idx - safeIdx
                const angleRad = (offset * 26 * Math.PI) / 180
                const radius = 148
                const xPos = 248 - Math.cos(angleRad) * radius
                const yPos = 170 + Math.sin(angleRad) * radius

                return (
                  <motion.button
                    key={ev.id}
                    type="button"
                    onClick={() => goTo(idx)}
                    initial={{ left: 280, top: offset >= 0 ? 330 : 10, opacity: 0, scale: 0.75 }}
                    animate={{
                      left: xPos,
                      top: yPos,
                      x: '-12%',
                      y: '-50%',
                      scale: isSelected ? 1.08 : Math.max(0.84, 1 - Math.abs(offset) * 0.06),
                      opacity: isSelected ? 1 : Math.max(0.38, 0.85 - Math.abs(offset) * 0.16),
                    }}
                    exit={{ left: 280, opacity: 0, scale: 0.75 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 24 }}
                    style={{ position: 'absolute' }}
                    className="group flex items-center gap-2.5 focus:outline-none cursor-pointer whitespace-nowrap"
                    title={`${ev.title} (${ev.date})`}
                  >
                    <span className="relative flex items-center justify-center w-4 h-4 shrink-0">
                      {phase === 'Active' && (
                        <span className="absolute -inset-1 rounded-full border border-[#fbbf24]/80 animate-ping" />
                      )}
                      <span
                        className={`w-2.5 h-2.5 rounded-full transition-colors ${
                          isSelected
                            ? 'bg-[#ef4444] shadow-[0_0_12px_#ef4444]'
                            : phase === 'Finished'
                              ? 'bg-zinc-500'
                              : 'bg-white/60 group-hover:bg-[#fbbf24]'
                        }`}
                      />
                    </span>
                    <span
                      className={`font-['Montserrat'] font-black uppercase tracking-tight leading-none ${
                        isSelected
                          ? 'text-base sm:text-lg text-[#fbbf24]'
                          : 'text-xs sm:text-sm text-white/60 group-hover:text-white'
                      }`}
                    >
                      {formatShortPill(ev.date)}
                    </span>
                  </motion.button>
                )
              })}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Bottom Arrow + 6-Item Segmented Bars */}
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
                        {onRsvp && modalPhase === 'Active' && (
                          <UiverseFloralRegisterButton
                            disabled={isRsvpPending?.(selectedEvent.id) || (isFull && !selectedEvent.enrolledByMe)}
                            onClick={() => onRsvp(selectedEvent)}
                          >
                            {isRsvpPending?.(selectedEvent.id)
                              ? 'PROCESSING...'
                              : selectedEvent.enrolledByMe
                                ? 'CANCEL RSVP'
                                : isFull
                                  ? 'QUEUE FULL'
                                  : 'REGISTER NOW'}
                          </UiverseFloralRegisterButton>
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
