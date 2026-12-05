import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronLeft, ChevronRight, MapPin, Users, X, Zap } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

export type TimelineEventItem = ArenaEvent

interface HardwareAsset {
  src: string
  eraYear: string
  label: string
}

const COMPUTER_EVOLUTION: HardwareAsset[] = [
  { src: '/components/gen1-computer.jpg', eraYear: '1946', label: 'ENIAC Vacuum Mainframe' },
  { src: '/components/gen2-computer.jpg', eraYear: '1977', label: 'Retro Desktop Computer' },
  { src: '/components/gen3-modern-computer.jpg', eraYear: '2024', label: 'Modern Cyber Workstation' },
  { src: '/components/gen4-quantum-core.jpg', eraYear: '2028', label: 'Quantum Computing Core' },
]

const WORKSHOP_EVOLUTION: HardwareAsset[] = [
  { src: '/components/workshop-typewriter.jpg', eraYear: '1973', label: 'Electro-Mechanical Typewriter' },
  { src: '/components/workshop-printer.jpg', eraYear: '1988', label: 'Dot-Matrix Impact Printer' },
  { src: '/components/workshop-3d-printer.jpg', eraYear: '2025', label: 'Precision 3D Extruder Rig' },
]

const CHIP_EVOLUTION: HardwareAsset[] = [
  { src: '/components/chip-ic-gold.jpg', eraYear: '1978', label: 'Silicon Microprocessor IC' },
  { src: '/components/gen4-quantum-core.jpg', eraYear: '2026', label: 'Neural Quantum Array' },
]

function resolveHardwareAsset(eventType: string | undefined, idx: number, total: number): HardwareAsset {
  const lower = (eventType || '').toLowerCase()
  const pool =
    lower.includes('workshop') || lower.includes('bootcamp') || lower.includes('lab') || lower.includes('hands')
      ? WORKSHOP_EVOLUTION
      : lower.includes('hack') || lower.includes('sprint') || lower.includes('contest')
        ? CHIP_EVOLUTION
        : COMPUTER_EVOLUTION

  if (total <= 1) return pool[Math.min(pool.length - 1, 1)] ?? pool[0]
  const ratio = idx / (total - 1)
  const mappedIdx = Math.min(pool.length - 1, Math.round(ratio * (pool.length - 1)))
  return pool[mappedIdx]
}

function extractEventYear(rawDate: string | undefined, fallbackYear: string): string {
  const match = (rawDate || '').match(/\b(19\d{2}|20\d{2})\b/)
  return match ? match[1] : fallbackYear
}

function formatShortDatePill(rawDate: string): string {
  const trimmed = (rawDate || '').trim()
  if (!trimmed) return 'TBA'
  const parts = trimmed.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 3)} ${parts[1].replace(',', '')}`
  }
  return trimmed.slice(0, 10)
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
  // Chronological order (oldest -> newest) so early events start with 1st-gen hardware and new events unlock modern hardware
  const items = useMemo(() => [...events].reverse(), [events])

  // Default focus to the first Active event (or latest if none active)
  const initialActiveIndex = useMemo(() => {
    if (items.length === 0) return 0
    const firstActive = items.findIndex((ev) => getEventPhase(ev) === 'Active')
    if (firstActive !== -1) return firstActive
    const firstUpcoming = items.findIndex((ev) => getEventPhase(ev) === 'Upcoming')
    if (firstUpcoming !== -1) return firstUpcoming
    return items.length - 1
  }, [items])

  const [activeIdx, setActiveIdx] = useState(initialActiveIndex)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)

  useEffect(() => {
    setActiveIdx(initialActiveIndex)
  }, [initialActiveIndex])

  const stepBy = useCallback(
    (delta: number) => {
      setActiveIdx((prev) => Math.max(0, Math.min(items.length - 1, prev + delta)))
    },
    [items.length],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedEvent) {
        if (e.key === 'Escape') setSelectedEvent(null)
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepBy(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepBy(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedEvent, stepBy])

  if (items.length === 0) {
    return (
      <section className="min-h-[85dvh] bg-[#050608] flex items-center justify-center pt-28 px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/45">
          No events published yet.
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx))
  const currentEvent = items[safeIdx]
  const currentPhase = getEventPhase(currentEvent)
  const currentHardware = resolveHardwareAsset(currentEvent.type, safeIdx, items.length)
  const bgYear = extractEventYear(currentEvent.date, currentHardware.eraYear)

  return (
    <section
      className="relative min-h-[100dvh] bg-[#050608] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-12 px-4 sm:px-8 md:px-14 overflow-hidden select-none"
      aria-label="Computing Evolution Events Timeline"
    >
      {/* Subtle Ambient Cyan / Amber Radial Atmosphere */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 65% 48%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 65% 48%, rgba(148,163,184,0.08) 0%, transparent 55%)'
                : 'radial-gradient(circle at 22% 48%, rgba(34,211,238,0.11) 0%, transparent 40%), radial-gradient(circle at 68% 48%, rgba(250,204,21,0.10) 0%, transparent 52%)',
        }}
      />

      {/* Top Centered Header (Clear of Top-Left Club Logo) */}
      <div className="relative z-20 max-w-3xl mx-auto text-center">
        <div className="text-[10.5px] font-black tracking-[0.42em] uppercase mb-1.5 font-['Space_Mono'] text-[#22d3ee]">
          TIMELINE // {currentEvent.type?.toUpperCase() || 'EVENT'} ARCHIVE
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Evolution
        </h1>
      </div>

      {/* Main Stage: Giant Year Watermark + Horizontal Timeline Rail + 3D Component */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto my-auto py-8 flex flex-col lg:grid lg:grid-cols-12 items-center gap-8">
        {/* Giant Background Corresponding Year Watermark */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentEvent.id}-${bgYear}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-10 overflow-hidden z-0"
          >
            <span
              className={`font-serif font-black text-[clamp(7.5rem,24vw,21rem)] leading-none tracking-[-0.04em] transition-colors duration-500 ${
                currentPhase === 'Finished'
                  ? 'text-zinc-500/20'
                  : currentPhase === 'Upcoming'
                    ? 'text-white/[0.04]'
                    : 'text-[#334e68]/40'
              }`}
            >
              {bgYear}
            </span>
          </motion.div>
        </AnimatePresence>

        {/* Left Column: Horizontal Checkpoint Rail + Active Event Info */}
        <div className="w-full lg:col-span-6 relative z-10 flex flex-col gap-10">
          {/* Horizontal Rail & Date Pills */}
          <div className="relative pt-10 pb-4 overflow-x-auto no-scrollbar">
            <div className="relative inline-flex items-center min-w-max gap-5 sm:gap-7 px-2">
              {/* Thin Horizontal Timeline Line */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-[13px] h-[1px] bg-white/20" />

              {items.map((ev, idx) => {
                const phase = getEventPhase(ev)
                const isSelected = idx === safeIdx
                const pillDate = formatShortDatePill(ev.date)

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
                    title={`${ev.title} (${ev.date})`}
                  >
                    {/* Date Pill above Node */}
                    <div
                      className={`mb-3 px-3 py-1 rounded-lg text-[10px] font-mono font-bold tracking-wider whitespace-nowrap transition-all duration-300 ${
                        phase === 'Upcoming'
                          ? isSelected
                            ? 'bg-[#090a0f] border border-white/35 text-white shadow-[0_0_16px_rgba(255,255,255,0.12)]'
                            : 'bg-[#07080c] border border-white/10 text-white/40'
                          : phase === 'Finished'
                            ? isSelected
                              ? 'bg-zinc-600/50 border border-zinc-300/60 text-zinc-100 grayscale'
                              : 'bg-zinc-700/40 border border-zinc-500/25 text-zinc-400 grayscale'
                            : isSelected
                              ? 'bg-[#091318] border border-[#22d3ee] text-[#fde047] shadow-[0_0_20px_rgba(34,211,238,0.45)]'
                              : 'bg-[#0d161d] border border-[#22d3ee]/35 text-[#67e8f9]/85 hover:border-[#facc15]/60'
                      }`}
                    >
                      {pillDate}
                    </div>

                    {/* Circular Checkpoint Node */}
                    <span
                      className={`relative z-10 w-3.5 h-3.5 rounded-full transition-all duration-300 ${
                        phase === 'Upcoming'
                          ? isSelected
                            ? 'w-4 h-4 bg-zinc-900 border-2 border-white/60'
                            : 'bg-zinc-800 border border-white/20'
                          : phase === 'Finished'
                            ? isSelected
                              ? 'w-4 h-4 bg-zinc-300 ring-4 ring-zinc-400/25 grayscale'
                              : 'bg-zinc-500 grayscale'
                            : isSelected
                              ? 'w-5 h-5 bg-gradient-to-br from-[#22d3ee] to-[#facc15] ring-4 ring-[#22d3ee]/30 shadow-[0_0_22px_rgba(34,211,238,0.8)]'
                              : 'bg-[#22d3ee]/70 hover:bg-[#facc15]'
                      }`}
                    />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Bottom-Left Info Block (Matches "October/1973" + description in screenshot) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="max-w-md space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`text-2xl sm:text-3xl font-black tracking-tight font-['Montserrat'] ${
                    currentPhase === 'Finished'
                      ? 'text-zinc-300 grayscale'
                      : currentPhase === 'Upcoming'
                        ? 'text-white/75'
                        : 'bg-gradient-to-r from-[#22d3ee] via-[#a3e635] to-[#facc15] bg-clip-text text-transparent'
                  }`}
                >
                  {currentEvent.date}
                </span>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest border ${
                    currentPhase === 'Finished'
                      ? 'border-zinc-500/40 bg-zinc-700/30 text-zinc-300'
                      : currentPhase === 'Upcoming'
                        ? 'border-white/15 bg-black text-white/55'
                        : 'border-[#22d3ee]/45 bg-[#22d3ee]/10 text-[#22d3ee]'
                  }`}
                >
                  {currentPhase === 'Finished' ? 'PAST // ARCHIVED' : currentPhase === 'Upcoming' ? 'UPCOMING // BLOCKED' : 'ACTIVE'}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA] font-['Montserrat']">
                {currentPhase === 'Upcoming' ? `${currentEvent.date} — Scheduled Event` : currentEvent.title}
              </h2>

              <p className="text-xs sm:text-sm text-white/65 font-body leading-relaxed line-clamp-3">
                {currentPhase === 'Upcoming'
                  ? `Blocked until launch on ${currentEvent.date}. Click the component to preview event details and reserve your spot.`
                  : currentEvent.description}
              </p>

              <button
                type="button"
                onClick={() => setSelectedEvent(currentEvent)}
                className={`inline-flex items-center gap-2 pt-1 text-[11px] font-mono uppercase tracking-[0.22em] transition-colors ${
                  currentPhase === 'Finished'
                    ? 'text-zinc-400 hover:text-white'
                    : currentPhase === 'Upcoming'
                      ? 'text-white/65 hover:text-white'
                      : 'text-[#22d3ee] hover:text-[#facc15]'
                }`}
              >
                <span>Click component for details</span>
                <span>→</span>
              </button>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column: Real 3D Hardware Component Showcase */}
        <div className="w-full lg:col-span-6 relative z-10 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.button
              key={`${currentEvent.id}-hw`}
              type="button"
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setSelectedEvent(currentEvent)}
              className="group relative flex flex-col items-center justify-center focus:outline-none cursor-pointer"
              title="Click component to open event details"
            >
              {/* Soft radial edge mask so photo blends cleanly into #050608 and over the giant Year */}
              <div
                className={`relative w-[260px] h-[220px] sm:w-[370px] sm:h-[300px] md:w-[440px] md:h-[350px] flex items-center justify-center transition-all duration-500 group-hover:scale-[1.04] ${
                  currentPhase === 'Finished'
                    ? 'grayscale opacity-65 contrast-110'
                    : currentPhase === 'Upcoming'
                      ? 'brightness-[0.18] contrast-125 grayscale'
                      : 'drop-shadow-[0_22px_50px_rgba(34,211,238,0.22)]'
                }`}
                style={{
                  WebkitMaskImage:
                    'radial-gradient(ellipse 74% 72% at 50% 50%, black 48%, rgba(0,0,0,0.65) 72%, transparent 98%)',
                  maskImage:
                    'radial-gradient(ellipse 74% 72% at 50% 50%, black 48%, rgba(0,0,0,0.65) 72%, transparent 98%)',
                }}
              >
                <img
                  src={currentHardware.src}
                  alt={currentHardware.label}
                  className="w-full h-full object-cover rounded-2xl logo-color"
                />
              </div>

              {/* Upcoming Black Date Block Overlay */}
              {currentPhase === 'Upcoming' && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="px-6 py-4 rounded-xl bg-[#07080c]/95 border border-white/15 shadow-2xl text-center">
                    <div className="text-[10px] font-mono uppercase tracking-[0.3em] text-white/45 mb-1">
                      UPCOMING DATE
                    </div>
                    <div className="text-xl sm:text-2xl font-black font-['Montserrat'] text-white">
                      {currentEvent.date}
                    </div>
                  </div>
                </div>
              )}

              <div className="mt-2 px-3 py-1 rounded-full bg-black/70 border border-white/10 font-mono text-[10px] uppercase tracking-[0.22em] text-white/60 group-hover:text-[#22d3ee] group-hover:border-[#22d3ee]/40 transition-colors">
                {currentHardware.label} · {currentEvent.type || 'Event'}
              </div>
            </motion.button>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Arrow + Segmented Bars (Matches Screenshot) */}
      <div className="relative z-20 max-w-md w-full mx-auto flex items-center justify-center gap-5 pt-4">
        <button
          type="button"
          onClick={() => stepBy(-1)}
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
                onClick={() => setActiveIdx(idx)}
                aria-label={`Select ${ev.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? phase === 'Finished'
                      ? 'w-7 bg-zinc-300'
                      : phase === 'Upcoming'
                        ? 'w-7 bg-white/70'
                        : 'w-7 bg-[#22d3ee] shadow-[0_0_12px_#22d3ee]'
                    : 'w-4 bg-white/20 hover:bg-white/40'
                }`}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => stepBy(1)}
          disabled={safeIdx >= items.length - 1}
          aria-label="Next event"
          className="p-2 text-white/55 hover:text-white disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Event Details Popup Card Modal (Opened When Clicking Any Component) */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setSelectedEvent(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0b0e14] border border-white/15 rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto shadow-[0_30px_90px_rgba(0,0,0,0.95)] relative"
            >
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                aria-label="Close event details"
                className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/75 border border-white/20 flex items-center justify-center text-white/75 hover:text-white hover:border-[#22d3ee] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Event Poster / Hardware Visual */}
              <div className="relative h-52 bg-black overflow-hidden border-b border-white/10">
                <img
                  src={
                    selectedEvent.image ||
                    resolveHardwareAsset(
                      selectedEvent.type,
                      items.findIndex((x) => x.id === selectedEvent.id),
                      items.length,
                    ).src
                  }
                  alt={selectedEvent.title}
                  className={`w-full h-full object-cover logo-color ${
                    getEventPhase(selectedEvent) === 'Finished' ? 'grayscale' : ''
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e14] via-transparent to-black/40" />
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded bg-[#22d3ee] text-[#050608] font-mono text-[10px] font-black uppercase tracking-wider">
                    {selectedEvent.type}
                  </span>
                  <span className="px-2.5 py-1 rounded bg-black/80 border border-white/15 font-mono text-[10px] uppercase text-white/85">
                    {getEventPhase(selectedEvent)}
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 space-y-4">
                <h3 className="text-2xl font-black text-[#F4F1EA] font-['Montserrat'] leading-tight">
                  {selectedEvent.title}
                </h3>
                <p className="text-sm text-white/70 font-body leading-relaxed">
                  {selectedEvent.description}
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2 text-xs font-mono">
                  <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#22d3ee] shrink-0" />
                    <span className="truncate text-white/85">{selectedEvent.date}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-[#facc15] shrink-0" />
                    <span className="truncate text-white/85">{selectedEvent.location || 'CMR University'}</span>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                    <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-white/85">
                      {selectedEvent.slots} / {selectedEvent.total} seats
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-[#f97316] shrink-0" />
                    <span className="text-white/85">+{selectedEvent.enrollmentXp || 0} XP</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10">
                  {onRsvp && getEventPhase(selectedEvent) !== 'Finished' && (
                    <button
                      type="button"
                      disabled={isRsvpPending?.(selectedEvent.id) || (selectedEvent.slots <= 0 && !selectedEvent.enrolledByMe)}
                      onClick={() => onRsvp(selectedEvent)}
                      className={`flex-1 py-2.5 px-4 rounded-lg font-mono text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
                        selectedEvent.enrolledByMe
                          ? 'border border-red-400/50 text-red-300 hover:bg-red-500/15'
                          : 'bg-gradient-to-r from-[#22d3ee] to-[#facc15] text-[#050608] hover:brightness-110'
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
                    className="py-2.5 px-4 rounded-lg border border-white/20 text-white/85 hover:border-[#22d3ee] hover:text-[#22d3ee] font-mono text-xs uppercase tracking-wider transition-colors"
                  >
                    Full Details →
                  </Link>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default EventEvolutionTimeline
