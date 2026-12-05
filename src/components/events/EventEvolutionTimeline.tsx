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

/**
 * Ornate Metallic Gold Filigree Corner Frame matching the user's reference border image.
 */
function GoldOrnateFrame({ uid, muted = false }: { uid: string; muted?: boolean }) {
  return (
    <svg
      viewBox="0 0 320 320"
      className={`pointer-events-none absolute -inset-3.5 w-[calc(100%+28px)] h-[calc(100%+28px)] z-20 ${
        muted ? 'opacity-55 grayscale' : 'opacity-100 drop-shadow-[0_0_16px_rgba(251,191,36,0.35)]'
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

      {/* Outer Main Gold Border */}
      <rect
        x="24"
        y="24"
        width="272"
        height="272"
        rx="4"
        stroke={`url(#gold-rim-${uid})`}
        strokeWidth="2.8"
      />
      <rect
        x="30"
        y="30"
        width="260"
        height="260"
        rx="2"
        stroke={`url(#gold-rim-${uid})`}
        strokeWidth="1.1"
        strokeOpacity="0.65"
      />

      {/* Four Ornate Looped Filigree Corners */}
      {[
        '',
        'translate(320, 0) scale(-1, 1)',
        'translate(0, 320) scale(1, -1)',
        'translate(320, 320) scale(-1, -1)',
      ].map((transform, i) => (
        <g key={i} transform={transform} stroke={`url(#gold-rim-${uid})`} strokeLinecap="round" strokeLinejoin="round">
          {/* Outer corner loop */}
          <path d="M24 58 C12 58, 10 42, 24 38 C16 24, 16 12, 24 14 C34 16, 34 26, 24 24" strokeWidth="2.4" />
          <path d="M58 24 C58 12, 42 10, 38 24 C24 16, 12 16, 14 24 C16 34, 26 34, 24 24" strokeWidth="2.4" />
          {/* Sweeping inner scroll */}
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
  const wheelLockRef = useRef(0)
  const hasAutoTransitioned = useRef(false)

  // Strict Order: 1st Upcoming -> Next Active -> Last Past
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

  // Mouse wheel controls event transition only (page itself never scrolls)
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
      aria-label="Events Interactive Single-Focus Timeline"
    >
      {/* Subtle Ambient Gold/Cyan Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 66% 50%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 66% 50%, rgba(148,163,184,0.07) 0%, transparent 55%)'
                : 'radial-gradient(circle at 20% 50%, rgba(211,239,87,0.08) 0%, transparent 45%), radial-gradient(circle at 66% 50%, rgba(251,191,36,0.10) 0%, transparent 55%)',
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

      {/* Top Centered Header */}
      <div className="relative z-20 max-w-3xl mx-auto text-center shrink-0">
        <div className="text-[10px] font-black tracking-[0.4em] uppercase font-['Space_Mono'] text-[#fbbf24]">
          SCROLL TO STEP EVENTS • {String(safeIdx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
        </div>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>
      </div>

      {/* Balanced 12-Column Stage: LEFT = Details | RIGHT = Single Ornate Framed Event + Blurred Next Peek */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto my-auto flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 items-center gap-6 lg:gap-10 py-2">
        {/* LEFT SIDE (Proper Ratio: 5 cols): Full Event Details */}
        <div className="lg:col-span-5 flex flex-col justify-center min-w-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, x: -18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 14 }}
              transition={{ duration: 0.28, ease: 'easeOut' }}
              className="rounded-2xl bg-[#0b0f17]/90 backdrop-blur-xl border border-white/12 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.8)] space-y-3.5"
            >
              {/* Status & Type Pills */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-[#fbbf24] text-[#07090d] font-mono text-[10px] font-black uppercase tracking-wider">
                    {currentEvent.type}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
                      currentPhase === 'Finished'
                        ? 'border-zinc-500/40 bg-zinc-700/30 text-zinc-300'
                        : currentPhase === 'Upcoming'
                          ? 'border-white/20 bg-black text-white/75'
                          : 'border-emerald-400/50 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    {currentPhase === 'Active' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                    )}
                    {currentPhase === 'Finished' ? 'PAST' : currentPhase === 'Upcoming' ? 'UPCOMING' : 'ACTIVE'}
                  </span>
                </div>

                <span className="font-mono text-[11px] text-white/55 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#fbbf24]" />
                  {currentEvent.date}
                </span>
              </div>

              {/* Event Title & Description */}
              <div>
                <h2 className="font-['Montserrat'] font-black text-xl sm:text-2xl md:text-[1.65rem] text-[#F4F1EA] leading-tight">
                  {currentEvent.title}
                </h2>
                <p className="text-xs sm:text-sm text-white/68 font-body leading-relaxed mt-2 line-clamp-3">
                  {currentEvent.description}
                </p>
              </div>

              {/* Highlighted Slots Banner */}
              <div
                className={`px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2 font-mono text-xs ${
                  currentPhase === 'Finished'
                    ? 'border-zinc-600/40 bg-zinc-800/40 text-zinc-300'
                    : currentEvent.slots > 0
                      ? 'border-emerald-400/60 bg-emerald-500/12 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
                      : 'border-red-500/45 bg-red-500/12 text-red-300'
                }`}
              >
                <span className="inline-flex items-center gap-2 font-black uppercase tracking-wider">
                  {currentPhase !== 'Finished' && currentEvent.slots > 0 && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  )}
                  <Users className="w-4 h-4 shrink-0" />
                  <span>
                    {currentPhase === 'Finished'
                      ? 'Completed Event'
                      : `${currentEvent.slots} / ${currentEvent.total} Slots Available`}
                  </span>
                </span>
                <span className="text-[10px] uppercase tracking-widest opacity-80">
                  {currentEvent.slots > 0 && currentPhase !== 'Finished' ? 'OPEN' : ''}
                </span>
              </div>

              {/* Meta Grid: Location & XP */}
              <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2 min-w-0">
                  <MapPin className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" />
                  <span className="truncate text-white/80">{currentEvent.location || 'CMR University'}</span>
                </div>
                <div className="px-3 py-2 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                  <Zap className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-primary font-bold">+{currentEvent.enrollmentXp || 0} XP</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {onRsvp && currentPhase !== 'Finished' && (
                  <button
                    type="button"
                    disabled={isRsvpPending?.(currentEvent.id) || (currentEvent.slots <= 0 && !currentEvent.enrolledByMe)}
                    onClick={() => onRsvp(currentEvent)}
                    className={`flex-1 py-2.5 px-4 rounded-lg font-mono text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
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
                  className="py-2.5 px-4 rounded-lg border border-white/20 text-white/85 hover:border-[#fbbf24] hover:text-[#fbbf24] font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer"
                >
                  View Card →
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT SIDE (7 cols): Animated Center Connecting Line + ONE Ornate Framed Event + Partially Blurred Next Event */}
        <div className="lg:col-span-7 relative flex items-center justify-center lg:justify-start lg:pl-8 min-h-[260px] sm:min-h-[340px]">
          {/* Horizontal Animated Gold/Cyan Connecting Line Behind Focused Event & Reaching Blurred Next Event */}
          <div className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[3px] bg-white/10 z-0 overflow-hidden rounded-full">
            <div className="w-full h-full bg-gradient-to-r from-transparent via-[#fbbf24]/55 to-white/10" />
            {/* Smooth Animated Pulse Beam on Every Transition */}
            <motion.div
              key={pulseKey}
              initial={{ x: '-35%', opacity: 0.9 }}
              animate={{ x: '120%', opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-y-0 left-0 w-44 bg-gradient-to-r from-transparent via-[#fef08a] to-[#22d3ee] shadow-[0_0_18px_#fbbf24]"
            />
          </div>

          {/* Focused Single Event Image inside Ornate Gold Frame */}
          <div className="relative z-10 flex items-center gap-8 sm:gap-12">
            <AnimatePresence mode="wait">
              <motion.button
                key={currentEvent.id}
                type="button"
                initial={{ opacity: 0, x: 40, scale: 0.94 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -40, scale: 0.94 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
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

            {/* Partially Blurred Next Event Peek on the Right */}
            {nextEvent && (
              <button
                type="button"
                onClick={() => goTo(safeIdx + 1)}
                title={`Next: ${nextEvent.title}`}
                className="hidden sm:block relative shrink-0 -mr-20 md:-mr-28 focus:outline-none cursor-pointer group"
              >
                <div className="relative w-40 h-40 md:w-48 md:h-48 rounded-sm overflow-hidden border border-white/15 blur-[5px] opacity-35 scale-90 group-hover:blur-[2px] group-hover:opacity-65 transition-all duration-300">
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
