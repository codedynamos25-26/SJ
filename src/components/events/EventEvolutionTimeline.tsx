import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronLeft, ChevronRight, MapPin, Terminal, Users, X, Zap } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

export type TimelineEventItem = ArenaEvent

const CYBER_HEX_SHAPE =
  'polygon(12% 0%, 88% 0%, 100% 18%, 100% 82%, 88% 100%, 12% 100%, 0% 82%, 0% 18%)'

function extractEventYear(rawDate: string | undefined): string {
  const match = (rawDate || '').match(/\b(19\d{2}|20\d{2})\b/)
  return match ? match[1] : '2026'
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
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const dragState = useRef({ active: false, startX: 0, scrollStart: 0, moved: false })
  const hasAutoTransitioned = useRef(false)

  // Chronological order (oldest -> newest) across all events
  const items = useMemo(() => [...events].reverse(), [events])

  // Target index on page load: first Active event if one exists, else index 0
  const targetInitialIdx = useMemo(() => {
    if (items.length === 0) return 0
    const firstActive = items.findIndex((ev) => getEventPhase(ev) === 'Active')
    return firstActive !== -1 ? firstActive : 0
  }, [items])

  const [activeIdx, setActiveIdx] = useState(0)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)
  const [isDragging, setIsDragging] = useState(false)

  const scrollToEvent = useCallback(
    (idx: number, smooth = true) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      setActiveIdx(clamped)
      const rail = railRef.current
      const el = itemRefs.current[clamped]
      if (!rail || !el) return
      const targetLeft = Math.max(0, el.offsetLeft - rail.clientWidth / 2 + el.clientWidth / 2)
      rail.scrollTo({ left: targetLeft, behavior: smooth ? 'smooth' : 'auto' })
    },
    [items.length],
  )

  // On page reload: start at first event, then smoothly animate line & scroll to the Active event (if any)
  useEffect(() => {
    if (items.length === 0 || hasAutoTransitioned.current) return
    hasAutoTransitioned.current = true
    const timer = window.setTimeout(() => {
      scrollToEvent(targetInitialIdx, true)
    }, 260)
    return () => window.clearTimeout(timer)
  }, [items.length, scrollToEvent, targetInitialIdx])

  // Update active event automatically as the center line passes through each event image while scrolling
  const handleRailScroll = useCallback(() => {
    const rail = railRef.current
    if (!rail || items.length === 0) return
    const centerX = rail.getBoundingClientRect().left + rail.clientWidth / 2
    let closest = 0
    let closestDist = Infinity
    itemRefs.current.forEach((el, idx) => {
      if (!el || idx >= items.length) return
      const rect = el.getBoundingClientRect()
      const dist = Math.abs(rect.left + rect.width / 2 - centerX)
      if (dist < closestDist) {
        closestDist = dist
        closest = idx
      }
    })
    setActiveIdx((prev) => (prev !== closest ? closest : prev))
  }, [items.length])

  // Convert vertical wheel scroll into smooth horizontal scroll from event image to event image
  const handleWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    const rail = railRef.current
    if (!rail) return
    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
    if (Math.abs(delta) > 0) {
      rail.scrollLeft += delta * 1.15
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedEvent) {
        if (e.key === 'Escape') setSelectedEvent(null)
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        scrollToEvent(activeIdx + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        scrollToEvent(activeIdx - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIdx, scrollToEvent, selectedEvent])

  if (items.length === 0) {
    return (
      <section className="min-h-[85dvh] bg-[#07090d] flex items-center justify-center pt-28 px-6">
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
  const lineProgressPct =
    items.length <= 1 ? 100 : Math.max(4, Math.min(100, ((safeIdx + 0.5) / items.length) * 100))

  return (
    <section
      onWheel={handleWheel}
      className="relative min-h-[100dvh] bg-[#07090d] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-8 overflow-hidden select-none"
      aria-label="Events Interactive Coding Timeline"
    >
      {/* Subtle Coding Matrix Dot Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.055]"
        style={{
          backgroundImage: 'radial-gradient(rgba(211,239,87,0.45) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Giant Corresponding Year Watermark */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentEvent.id}-${bgYear}`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.3 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
        >
          <span className="font-serif font-black text-[clamp(8rem,26vw,22rem)] leading-none tracking-[-0.04em] text-white/[0.035]">
            {bgYear}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Top Centered Header (Clear of Top-Left Logo) */}
      <div className="relative z-20 max-w-3xl mx-auto px-4 text-center">
        <div className="inline-flex items-center gap-2 text-[10.5px] font-black tracking-[0.38em] uppercase mb-1 font-['Space_Mono'] text-primary">
          <Terminal className="w-3.5 h-3.5" />
          <span>EXECUTION BUS // {String(safeIdx + 1).padStart(2, '0')} OF {String(items.length).padStart(2, '0')}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>
      </div>

      {/* Horizontal Center-Line Connecting All Event Images */}
      <div
        ref={railRef}
        onScroll={handleRailScroll}
        onMouseDown={(e) => {
          const rail = railRef.current
          if (!rail) return
          dragState.current = { active: true, startX: e.clientX, scrollStart: rail.scrollLeft, moved: false }
          setIsDragging(true)
        }}
        onMouseMove={(e) => {
          const rail = railRef.current
          if (!dragState.current.active || !rail) return
          const dx = e.clientX - dragState.current.startX
          if (Math.abs(dx) > 5) dragState.current.moved = true
          rail.scrollLeft = dragState.current.scrollStart - dx
        }}
        onMouseUp={() => {
          dragState.current.active = false
          setIsDragging(false)
        }}
        onMouseLeave={() => {
          dragState.current.active = false
          setIsDragging(false)
        }}
        className={`relative z-10 overflow-x-auto no-scrollbar px-[35vw] sm:px-[38vw] py-6 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="relative inline-flex items-center min-w-max gap-12 sm:gap-20 py-4">
          {/* Center Coding Cable Line Physically Joining Every Event Image */}
          <div className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-8 flex flex-col justify-center z-0">
            {/* Upper subtle data lane */}
            <div className="w-full h-[1px] bg-white/10 -translate-y-2" />
            {/* Main Center Animated Coding Line */}
            <div className="w-full h-[3px] bg-white/12 relative overflow-hidden rounded-full">
              <div
                className="h-full bg-gradient-to-r from-[#71717a] via-[#d3ef57] to-[#22d3ee] transition-all duration-500 shadow-[0_0_16px_rgba(211,239,87,0.65)]"
                style={{ width: `${lineProgressPct}%` }}
              />
              {/* Animated Code Packet Pulses along the Center Line */}
              <motion.div
                animate={{ x: ['-15%', '115%'] }}
                transition={{ repeat: Infinity, duration: 2.6, ease: 'linear' }}
                className="absolute inset-y-0 left-0 w-28 bg-gradient-to-r from-transparent via-[#d3ef57] to-[#22d3ee] shadow-[0_0_12px_#d3ef57]"
              />
              <motion.div
                animate={{ x: ['-15%', '115%'] }}
                transition={{ repeat: Infinity, duration: 2.6, delay: 1.3, ease: 'linear' }}
                className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-transparent via-[#22d3ee] to-[#facc15] shadow-[0_0_10px_#22d3ee]"
              />
            </div>
            {/* Lower subtle data lane */}
            <div className="w-full h-[1px] bg-[#22d3ee]/20 translate-y-2" />
          </div>

          {items.map((ev, idx) => {
            const phase = getEventPhase(ev)
            const isFocused = idx === safeIdx
            const isPast = phase === 'Finished'
            const isUpcoming = phase === 'Upcoming'
            const isActive = phase === 'Active'
            const imgSrc = ev.image || '/demo/scene_1.webp'

            return (
              <div
                key={ev.id}
                ref={(el) => {
                  itemRefs.current[idx] = el
                }}
                className="relative z-10 flex flex-col items-center shrink-0"
              >
                {/* Date Pill Above Event Image */}
                <button
                  type="button"
                  onClick={() => scrollToEvent(idx)}
                  className={`mb-3 px-3 py-1 rounded-md font-mono text-[10px] font-bold uppercase tracking-wider transition-all duration-300 cursor-pointer ${
                    isUpcoming
                      ? isFocused
                        ? 'bg-black border border-white/55 text-white shadow-[0_0_14px_rgba(255,255,255,0.18)]'
                        : 'bg-black border border-white/15 text-white/45'
                      : isPast
                        ? isFocused
                          ? 'bg-zinc-700 border border-zinc-300 text-white'
                          : 'bg-zinc-900 border border-zinc-700 text-zinc-400'
                        : isFocused
                          ? 'bg-[#0b1318] border border-primary text-primary shadow-[0_0_18px_rgba(211,239,87,0.45)]'
                          : 'bg-[#0b1318] border border-[#22d3ee]/40 text-[#22d3ee]'
                  }`}
                >
                  {ev.date}
                </button>

                {/* Shaped Event Image Centered Directly on the Line */}
                <button
                  type="button"
                  onClick={() => {
                    if (dragState.current.moved) return
                    if (!isFocused) {
                      scrollToEvent(idx)
                    } else {
                      setSelectedEvent(ev)
                    }
                  }}
                  className={`group relative focus:outline-none cursor-pointer transition-all duration-500 ${
                    isFocused ? 'scale-110' : 'scale-90 opacity-80 hover:opacity-100 hover:scale-95'
                  }`}
                  title={`${ev.title} (${ev.date})`}
                >
                  {/* Blinking Active Beacon Halo */}
                  {isActive && isFocused && (
                    <span
                      className="pointer-events-none absolute -inset-3 opacity-60 animate-pulse bg-gradient-to-r from-primary/35 via-[#22d3ee]/35 to-primary/35 blur-md"
                      style={{ clipPath: CYBER_HEX_SHAPE }}
                    />
                  )}

                  {/* Chamfered Cyber-Hex Frame (Not a Circle!) */}
                  <div
                    className={`relative p-[2.5px] transition-all duration-500 ${
                      isUpcoming
                        ? 'bg-gradient-to-br from-white/25 via-white/10 to-white/25'
                        : isPast
                          ? 'bg-gradient-to-br from-zinc-500/60 to-zinc-700/60 group-hover:from-primary group-hover:to-[#22d3ee]'
                          : isFocused
                            ? 'bg-gradient-to-br from-primary via-[#22d3ee] to-[#facc15] shadow-[0_0_32px_rgba(211,239,87,0.35)]'
                            : 'bg-gradient-to-br from-[#22d3ee]/60 to-primary/60'
                    }`}
                    style={{ clipPath: CYBER_HEX_SHAPE }}
                  >
                    <div
                      className={`relative w-44 h-36 sm:w-56 sm:h-44 overflow-hidden bg-[#050608]`}
                      style={{ clipPath: CYBER_HEX_SHAPE }}
                    >
                      <img
                        src={imgSrc}
                        alt={ev.title}
                        draggable={false}
                        className={`w-full h-full object-cover transition-all duration-500 group-hover:scale-105 logo-color ${
                          isPast
                            ? 'grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100'
                            : isUpcoming
                              ? 'grayscale brightness-[0.22] group-hover:grayscale-0 group-hover:brightness-90'
                              : 'grayscale-0'
                        }`}
                      />

                      {/* Upcoming Dark Blocked Date Overlay */}
                      {isUpcoming && (
                        <div className="absolute inset-0 bg-black/65 group-hover:bg-black/30 transition-colors flex flex-col items-center justify-center p-3 text-center">
                          <span className="font-mono text-[9px] uppercase tracking-[0.26em] text-white/50">
                            UPCOMING
                          </span>
                          <span className="font-['Montserrat'] font-black text-sm sm:text-base text-white mt-0.5">
                            {ev.date}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </button>

                {/* Short Title Caption Below Image */}
                <span
                  className={`mt-2.5 max-w-[190px] truncate font-mono text-[10px] uppercase tracking-wider transition-colors ${
                    isFocused ? 'text-primary font-bold' : 'text-white/45'
                  }`}
                >
                  {ev.title}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Reached Event Details Panel (Displays Live When Line Reaches Event + Highlighted Slots!) */}
      <div className="relative z-20 max-w-4xl w-full mx-auto px-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentEvent.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.24 }}
            className="rounded-xl bg-[#0b0f17]/95 backdrop-blur-xl border border-white/12 p-4 sm:p-6 shadow-[0_20px_60px_rgba(0,0,0,0.85)]"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded bg-primary text-[#07090d] font-mono text-[10px] font-black uppercase tracking-wider">
                    {currentEvent.type}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
                      currentPhase === 'Finished'
                        ? 'border-zinc-500/40 bg-zinc-700/30 text-zinc-300'
                        : currentPhase === 'Upcoming'
                          ? 'border-white/20 bg-black text-white/70'
                          : 'border-primary/50 bg-primary/10 text-primary'
                    }`}
                  >
                    {currentPhase === 'Active' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-primary animate-ping" />
                    )}
                    {currentPhase === 'Finished' ? 'PAST' : currentPhase === 'Upcoming' ? 'UPCOMING' : 'ACTIVE'}
                  </span>
                  <span className="font-mono text-xs text-white/60">{currentEvent.date}</span>
                </div>

                <h2 className="font-['Montserrat'] font-black text-xl sm:text-2xl text-[#F4F1EA] truncate">
                  {currentEvent.title}
                </h2>
                <p className="text-xs sm:text-sm text-white/65 font-body line-clamp-2 leading-relaxed">
                  {currentEvent.description}
                </p>
              </div>

              {/* Highlighted Slots Badge + Location + XP + Actions */}
              <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-3 shrink-0">
                {/* Highlighting Slots Effect */}
                <div
                  className={`relative px-4 py-2 rounded-lg border flex items-center gap-2.5 font-mono text-xs font-black uppercase tracking-wider overflow-hidden ${
                    currentPhase === 'Finished'
                      ? 'border-zinc-600/40 bg-zinc-800/40 text-zinc-400'
                      : currentEvent.slots > 0
                        ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                        : 'border-red-500/50 bg-red-500/15 text-red-300'
                  }`}
                >
                  {currentPhase !== 'Finished' && currentEvent.slots > 0 && (
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
                  )}
                  <Users className="w-4 h-4 shrink-0" />
                  <span>
                    {currentPhase === 'Finished'
                      ? 'Event Completed'
                      : `${currentEvent.slots} / ${currentEvent.total} Slots Available`}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-white/65">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#facc15]" />
                    {currentEvent.location || 'CMR University'}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-primary font-bold">
                    <Zap className="w-3.5 h-3.5" />
                    +{currentEvent.enrollmentXp || 0} XP
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {onRsvp && currentPhase !== 'Finished' && (
                    <button
                      type="button"
                      disabled={isRsvpPending?.(currentEvent.id) || (currentEvent.slots <= 0 && !currentEvent.enrolledByMe)}
                      onClick={() => onRsvp(currentEvent)}
                      className={`px-4 py-2 rounded-lg font-mono text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
                        currentEvent.enrolledByMe
                          ? 'border border-red-400/50 text-red-300 hover:bg-red-500/15'
                          : 'bg-gradient-to-r from-primary to-[#22d3ee] text-[#050608] hover:brightness-110'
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
                    className="px-3.5 py-2 rounded-lg border border-white/15 text-white/85 hover:border-primary hover:text-primary font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Inspect →
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Bottom Arrow + Segmented Progress Bars */}
      <div className="relative z-20 max-w-lg w-full mx-auto flex items-center justify-center gap-5 pt-3">
        <button
          type="button"
          onClick={() => scrollToEvent(safeIdx - 1)}
          disabled={safeIdx <= 0}
          aria-label="Previous event"
          className="p-2 text-white/55 hover:text-white disabled:opacity-20 transition-colors cursor-pointer"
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
                onClick={() => scrollToEvent(idx)}
                aria-label={`Jump to ${ev.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? phase === 'Finished'
                      ? 'w-7 bg-zinc-300'
                      : phase === 'Upcoming'
                        ? 'w-7 bg-white/80'
                        : 'w-7 bg-primary shadow-[0_0_12px_#d3ef57]'
                    : 'w-4 bg-white/20 hover:bg-white/45'
                }`}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => scrollToEvent(safeIdx + 1)}
          disabled={safeIdx >= items.length - 1}
          aria-label="Next event"
          className="p-2 text-white/55 hover:text-white disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Event Details Modal when Focused Event Image is Clicked */}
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
                  className="bg-[#090c12] border border-white/15 rounded-2xl max-w-2xl w-full max-h-[90dvh] overflow-y-auto shadow-[0_30px_90px_rgba(0,0,0,0.95)] relative"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    aria-label="Close event details"
                    className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-white/75 hover:text-white hover:border-primary transition-colors"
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
                        <span className="px-2.5 py-1 rounded bg-primary text-[#050608] font-mono text-[10px] font-black uppercase tracking-wider">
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
                              : 'bg-gradient-to-r from-primary to-[#22d3ee] text-[#050608] hover:brightness-110'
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
                        className="py-2.5 px-4 rounded-lg border border-white/20 text-white/85 hover:border-primary hover:text-primary font-mono text-xs uppercase tracking-wider transition-colors"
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
