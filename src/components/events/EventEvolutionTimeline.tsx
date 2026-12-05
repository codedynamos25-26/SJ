import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronLeft, ChevronRight, Cpu, MapPin, Users, X, Zap } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

export type TimelineEventItem = ArenaEvent

interface HardwareSpec {
  src: string
  gen: string
  eraYear: string
  name: string
  info: string
}

const COMPUTER_SPECS: HardwareSpec[] = [
  {
    src: '/components/abacus-3d.png',
    gen: 'GEN-I',
    eraYear: '1946',
    name: 'Early Calculation Frame',
    info: 'Foundational mechanical computing era representing discrete state transitions and core algorithmic logic.',
  },
  {
    src: '/components/computer-retro.png',
    gen: 'GEN-II',
    eraYear: '1984',
    name: 'Retro Desktop Computer',
    info: 'Classic personal computer uniting CRT raster graphics, tactile mechanical keys, and local memory buses.',
  },
  {
    src: '/components/computer-modern.png',
    gen: 'GEN-III',
    eraYear: '2024',
    name: 'Modern Developer Computer',
    info: 'High-speed workstation built for full-stack architectures, distributed systems, and competitive engineering.',
  },
  {
    src: '/components/laptop-modern.png',
    gen: 'GEN-IV',
    eraYear: '2026',
    name: 'Portable Systems Terminal',
    info: 'Modern mobile developer rig engineered for rapid prototyping, cloud deployment, and live team sprints.',
  },
  {
    src: '/components/robot-future.png',
    gen: 'GEN-NEXT',
    eraYear: '2027',
    name: 'Autonomous Compute Unit',
    info: 'Next-generation intelligent computing hardware bridging software systems with real-world automation.',
  },
]

const WORKSHOP_SPECS: HardwareSpec[] = [
  {
    src: '/components/keyboard-3d.png',
    gen: 'WK-I',
    eraYear: '1973',
    name: 'Mechanical Input Terminal',
    info: 'Hands-on keyboard & command-line hardware—representing terminal craftsmanship, keybindings, and shell mastery.',
  },
  {
    src: '/components/printer-3d.png',
    gen: 'WK-II',
    eraYear: '1992',
    name: 'Precision Output Printer',
    info: 'Structured hardware output system translating digital schematics, logs, and blueprints into physical deliverables.',
  },
  {
    src: '/components/laptop-modern.png',
    gen: 'WK-NEXT',
    eraYear: '2026',
    name: 'Modern Workshop Studio',
    info: 'Contemporary interactive build station for hands-on systems, embedded firmware, and fabrication labs.',
  },
]

const COMPETITION_SPECS: HardwareSpec[] = [
  {
    src: '/components/computer-retro.png',
    gen: 'ARENA-I',
    eraYear: '1984',
    name: 'Retro Arena Terminal',
    info: 'Classic battle-tested coding terminal engineered for pure algorithms, data structures, and speed execution.',
  },
  {
    src: '/components/joystick-3d.png',
    gen: 'ARENA-II',
    eraYear: '2005',
    name: 'Interactive Control Rig',
    info: 'Real-time competitive control hardware built for rapid reflexes, live brackets, and high-pressure rounds.',
  },
  {
    src: '/components/computer-modern.png',
    gen: 'ARENA-NEXT',
    eraYear: '2026',
    name: 'Flagship Hackathon Rig',
    info: 'Modern high-performance computer powering 24-hour builds, production backends, and live demo-day pitches.',
  },
]

function resolveHardwareSpec(eventType: string | undefined, idx: number, total: number): HardwareSpec {
  const lower = (eventType || '').toLowerCase()
  const pool =
    lower.includes('workshop') || lower.includes('bootcamp') || lower.includes('lab') || lower.includes('hands')
      ? WORKSHOP_SPECS
      : lower.includes('hack') || lower.includes('competition') || lower.includes('sprint')
        ? COMPETITION_SPECS
        : COMPUTER_SPECS

  if (total <= 1) return pool[Math.min(pool.length - 1, 1)] ?? pool[0]
  const ratio = idx / (total - 1)
  const mappedIdx = Math.min(pool.length - 1, Math.round(ratio * (pool.length - 1)))
  return pool[mappedIdx]
}

function extractEventYear(rawDate: string | undefined, fallbackYear: string): string {
  const match = (rawDate || '').match(/\b(19\d{2}|20\d{2})\b/)
  return match ? match[1] : fallbackYear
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

const CHAMFER_SHAPE =
  'polygon(16% 0%, 84% 0%, 100% 16%, 100% 84%, 84% 100%, 16% 100%, 0% 84%, 0% 16%)'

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
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([])
  const wheelLockRef = useRef(0)

  // Chronological oldest -> newest across 10 horizontal milestones
  const items = useMemo(() => [...events].reverse(), [events])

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

  const selectIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      setActiveIdx(clamped)
      const rail = railRef.current
      const node = nodeRefs.current[clamped]
      if (rail && node) {
        const target = Math.max(0, node.offsetLeft - rail.clientWidth * 0.36)
        rail.scrollTo({ left: target, behavior: 'smooth' })
      }
    },
    [items.length],
  )

  useEffect(() => {
    const rafId = requestAnimationFrame(() => selectIndex(initialActiveIndex))
    return () => cancelAnimationFrame(rafId)
  }, [initialActiveIndex, selectIndex])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedEvent) {
        if (e.key === 'Escape') setSelectedEvent(null)
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        selectIndex(activeIdx + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        selectIndex(activeIdx - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIdx, selectIndex, selectedEvent])

  // Horizontal scroll moves pic-to-pic along the colored cable
  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const now = Date.now()
      if (now - wheelLockRef.current < 180) return
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      if (Math.abs(delta) < 12) return
      wheelLockRef.current = now
      selectIndex(activeIdx + (delta > 0 ? 1 : -1))
    },
    [activeIdx, selectIndex],
  )

  if (items.length === 0) {
    return (
      <section className="min-h-[85dvh] bg-[#07080c] flex items-center justify-center pt-28 px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/45">
          No events published yet.
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx))
  const currentEvent = items[safeIdx]
  const currentPhase = getEventPhase(currentEvent)
  const currentSpec = resolveHardwareSpec(currentEvent.type, safeIdx, items.length)
  const bgYear = extractEventYear(currentEvent.date, currentSpec.eraYear)

  return (
    <section
      onWheel={handleWheel}
      className="relative min-h-[100dvh] bg-[#07080c] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-8 px-4 sm:px-8 md:px-14 overflow-hidden select-none"
      aria-label="Events Evolution Horizontal Timeline"
    >
      {/* Subtle Ambient Light */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 68% 48%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 68% 48%, rgba(148,163,184,0.08) 0%, transparent 55%)'
                : 'radial-gradient(circle at 22% 48%, rgba(34,211,238,0.10) 0%, transparent 40%), radial-gradient(circle at 68% 48%, rgba(250,204,21,0.10) 0%, transparent 52%)',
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
          className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-14 overflow-hidden z-0"
        >
          <span
            className={`font-serif font-black text-[clamp(8rem,26vw,23rem)] leading-none tracking-[-0.04em] transition-colors duration-500 ${
              currentPhase === 'Finished'
                ? 'text-zinc-500/20'
                : currentPhase === 'Upcoming'
                  ? 'text-white/[0.04]'
                  : 'text-[#334e68]/35'
            }`}
          >
            {bgYear}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Top Centered Title (Clear of Top-Left Club Logo) */}
      <div className="relative z-20 max-w-3xl mx-auto text-center">
        <div className="text-[10.5px] font-black tracking-[0.42em] uppercase mb-1 font-['Space_Mono'] text-[#22d3ee]">
          {String(safeIdx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} • {currentEvent.type.toUpperCase()}
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>
      </div>

      {/* Main Stage (Exact Reference Layout: Left Timeline + Info | Right Shaped 3D Component over Giant Year) */}
      <div className="relative z-10 max-w-[1400px] w-full mx-auto my-auto py-4 flex flex-col lg:grid lg:grid-cols-12 items-center gap-8">
        {/* LEFT COLUMN: Horizontal Colored Cable/Bits Line (10 Checkpoints) + Active Event Info */}
        <div className="w-full lg:col-span-6 flex flex-col gap-8">
          {/* Horizontal Scrollable Colored Cable & Bits Track */}
          <div ref={railRef} className="relative pt-10 pb-5 overflow-x-auto no-scrollbar">
            <div className="relative inline-flex items-center min-w-max gap-6 sm:gap-8 px-3">
              {/* Horizontal Colored Cable + Flowing Data Bits */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-[13px] h-[5px] flex items-center">
                <div className="w-full h-[2px] rounded-full bg-gradient-to-r from-zinc-600 via-[#22d3ee] via-[#a3e635] to-[#f97316] opacity-85 shadow-[0_0_10px_rgba(34,211,238,0.4)]" />
                <motion.div
                  animate={{ x: ['-10%', '110%'] }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
                  className="absolute left-0 w-16 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#fde047] to-[#22d3ee] shadow-[0_0_10px_#22d3ee]"
                />
                <motion.div
                  animate={{ x: ['-10%', '110%'] }}
                  transition={{ repeat: Infinity, duration: 2.8, delay: 1.4, ease: 'linear' }}
                  className="absolute left-0 w-12 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#22d3ee] to-[#f97316] shadow-[0_0_8px_#f97316]"
                />
              </div>

              {items.map((ev, idx) => {
                const phase = getEventPhase(ev)
                const isSelected = idx === safeIdx
                const pillDate = formatShortPill(ev.date)

                return (
                  <button
                    key={ev.id}
                    ref={(el) => {
                      nodeRefs.current[idx] = el
                    }}
                    type="button"
                    onClick={() => selectIndex(idx)}
                    className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
                    title={`${ev.title} (${ev.date})`}
                  >
                    {/* Pill Above Node */}
                    <div
                      className={`mb-3 px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-wider whitespace-nowrap transition-all duration-300 ${
                        phase === 'Upcoming'
                          ? isSelected
                            ? 'bg-black border border-white/50 text-white shadow-[0_0_14px_rgba(255,255,255,0.16)]'
                            : 'bg-black border border-white/15 text-white/45'
                          : phase === 'Finished'
                            ? isSelected
                              ? 'bg-zinc-600 border border-zinc-200 text-white grayscale'
                              : 'bg-zinc-800 border border-zinc-600/40 text-zinc-400 grayscale'
                            : isSelected
                              ? 'bg-[#081318] border border-[#22d3ee] text-[#fde047] shadow-[0_0_18px_rgba(34,211,238,0.5)]'
                              : 'bg-[#0b161d] border border-[#22d3ee]/45 text-[#67e8f9] hover:border-[#facc15]'
                      }`}
                    >
                      {pillDate}
                    </div>

                    {/* Concentric Blinking Node */}
                    <span className="relative z-10 flex items-center justify-center w-6 h-6">
                      {phase === 'Active' && (
                        <span
                          className={`absolute rounded-full animate-ping ${
                            isSelected ? 'w-7 h-7 bg-[#22d3ee]/50' : 'w-5 h-5 bg-[#facc15]/35'
                          }`}
                        />
                      )}
                      {isSelected && (
                        <span
                          className={`absolute w-6 h-6 rounded-full border ${
                            phase === 'Upcoming'
                              ? 'border-white/60'
                              : phase === 'Finished'
                                ? 'border-zinc-300'
                                : 'border-[#22d3ee]'
                          }`}
                        />
                      )}
                      <span
                        className={`relative rounded-full transition-all duration-300 ${
                          phase === 'Upcoming'
                            ? 'w-3 h-3 bg-black border border-white/45'
                            : phase === 'Finished'
                              ? 'w-3 h-3 bg-zinc-400 grayscale'
                              : isSelected
                                ? 'w-3.5 h-3.5 bg-gradient-to-br from-[#22d3ee] to-[#facc15] shadow-[0_0_14px_#22d3ee]'
                                : 'w-3 h-3 bg-[#22d3ee] hover:bg-[#facc15]'
                        }`}
                      />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Left-Bottom Full Event Details Block (Date, Title, Description, Slots, Location, XP, RSVP) */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.24 }}
              className="max-w-lg space-y-3.5"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`text-2xl sm:text-3xl font-black tracking-tight font-['Montserrat'] ${
                    currentPhase === 'Finished'
                      ? 'text-zinc-300 grayscale'
                      : currentPhase === 'Upcoming'
                        ? 'text-white'
                        : 'bg-gradient-to-r from-[#22d3ee] via-[#a3e635] to-[#facc15] bg-clip-text text-transparent'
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
                        : 'border-[#22d3ee]/50 bg-[#22d3ee]/10 text-[#22d3ee]'
                  }`}
                >
                  {currentPhase === 'Active' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee] animate-ping" />
                  )}
                  {currentPhase === 'Finished' ? 'PAST' : currentPhase === 'Upcoming' ? 'UPCOMING' : 'ACTIVE'}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-black text-[#F4F1EA] font-['Montserrat']">
                {currentEvent.title}
              </h2>

              <p className="text-xs sm:text-sm text-white/70 font-body leading-relaxed">
                {currentEvent.description}
              </p>

              {/* All Key Telemetry Info: Slots Available, Location, XP */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-[11px] font-mono">
                <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 inline-flex items-center gap-1.5 text-emerald-300">
                  <Users className="w-3.5 h-3.5" />
                  {currentEvent.slots} / {currentEvent.total} Slots Available
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 inline-flex items-center gap-1.5 text-white/80">
                  <MapPin className="w-3.5 h-3.5 text-[#facc15]" />
                  {currentEvent.location || 'CMR University'}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 inline-flex items-center gap-1.5 text-[#f97316]">
                  <Zap className="w-3.5 h-3.5" />
                  +{currentEvent.enrollmentXp || 0} XP
                </span>
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                {onRsvp && currentPhase !== 'Finished' && (
                  <button
                    type="button"
                    disabled={isRsvpPending?.(currentEvent.id) || (currentEvent.slots <= 0 && !currentEvent.enrolledByMe)}
                    onClick={() => onRsvp(currentEvent)}
                    className={`px-4 py-2 rounded-lg font-mono text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
                      currentEvent.enrolledByMe
                        ? 'border border-red-400/50 text-red-300 hover:bg-red-500/15'
                        : 'bg-gradient-to-r from-[#22d3ee] to-[#facc15] text-[#050608] hover:brightness-110'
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
                  className="px-4 py-2 rounded-lg border border-white/15 text-white/80 hover:border-[#22d3ee] hover:text-[#22d3ee] font-mono text-[11px] uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Open Event Card →
                </button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* RIGHT COLUMN: Chamfered Octagonal Shaped Frame with Real 3D Component (Hover Color!) */}
        <div className="w-full lg:col-span-6 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.button
              key={`${currentEvent.id}-shape`}
              type="button"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setSelectedEvent(currentEvent)}
              className="group relative flex flex-col items-center justify-center focus:outline-none cursor-pointer"
              title="Click to inspect 3D component & event photo/details"
            >
              {/* Chamfered Cyber-Octagon Border Wrapper */}
              <div
                className={`p-[2px] transition-all duration-500 group-hover:scale-[1.04] ${
                  currentPhase === 'Upcoming'
                    ? 'bg-gradient-to-br from-white/25 via-white/10 to-white/25'
                    : currentPhase === 'Finished'
                      ? 'bg-gradient-to-br from-zinc-400/50 via-zinc-600/30 to-zinc-400/50 group-hover:from-[#22d3ee] group-hover:to-[#facc15]'
                      : 'bg-gradient-to-br from-[#22d3ee] via-[#a3e635] to-[#f97316] shadow-[0_0_45px_rgba(34,211,238,0.28)]'
                }`}
                style={{ clipPath: CHAMFER_SHAPE }}
              >
                <div
                  className={`relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center overflow-hidden transition-colors duration-500 ${
                    currentPhase === 'Upcoming'
                      ? 'bg-[#050608]'
                      : 'bg-gradient-to-br from-[#0e131b] via-[#090c12] to-[#050608]'
                  }`}
                  style={{ clipPath: CHAMFER_SHAPE }}
                >
                  <img
                    src={currentSpec.src}
                    alt={currentSpec.name}
                    draggable={false}
                    className={`w-48 h-48 sm:w-60 sm:h-60 object-contain transition-all duration-500 group-hover:scale-110 logo-color drop-shadow-[0_20px_30px_rgba(0,0,0,0.85)] ${
                      currentPhase === 'Finished'
                        ? 'grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100'
                        : currentPhase === 'Upcoming'
                          ? 'grayscale brightness-[0.22] group-hover:grayscale-0 group-hover:brightness-100'
                          : 'grayscale-0'
                    }`}
                  />

                  {/* Upcoming Black Date Block Overlay inside Shape */}
                  {currentPhase === 'Upcoming' && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 group-hover:bg-black/20 transition-colors p-4 text-center">
                      <span className="text-[10px] font-mono uppercase tracking-[0.28em] text-white/50 mb-1">
                        UPCOMING DATE
                      </span>
                      <span className="text-xl sm:text-2xl font-black font-['Montserrat'] text-white">
                        {currentEvent.date}
                      </span>
                      <span className="text-[10px] font-mono text-white/60 mt-1">
                        {currentEvent.slots} / {currentEvent.total} seats
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <span className="mt-3 px-3.5 py-1 rounded-full bg-black/75 border border-white/10 font-mono text-[10px] uppercase tracking-[0.2em] text-white/65 group-hover:text-[#22d3ee] group-hover:border-[#22d3ee]/40 transition-colors">
                {currentSpec.gen} · {currentSpec.name}
              </span>
            </motion.button>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Arrow + 10 Segmented Bars (Exact Reference Footer) */}
      <div className="relative z-20 max-w-lg w-full mx-auto flex items-center justify-center gap-5 pt-2">
        <button
          type="button"
          onClick={() => selectIndex(safeIdx - 1)}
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
                onClick={() => selectIndex(idx)}
                aria-label={`Select ${ev.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? phase === 'Finished'
                      ? 'w-7 bg-zinc-300'
                      : phase === 'Upcoming'
                        ? 'w-7 bg-white/80'
                        : 'w-7 bg-[#22d3ee] shadow-[0_0_12px_#22d3ee]'
                    : 'w-4 bg-white/20 hover:bg-white/45'
                }`}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => selectIndex(safeIdx + 1)}
          disabled={safeIdx >= items.length - 1}
          aria-label="Next event"
          className="p-2 text-white/55 hover:text-white disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Split 2-Column Popup Card: LEFT = 3D Component Pic & Info | RIGHT = Event Photo & Details */}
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
              const modalIdx = Math.max(0, items.findIndex((x) => x.id === selectedEvent.id))
              const modalSpec = resolveHardwareSpec(selectedEvent.type, modalIdx, items.length)
              const modalPhase = getEventPhase(selectedEvent)
              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.22 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-[#090c12] border border-white/15 rounded-2xl max-w-3xl w-full max-h-[90dvh] overflow-y-auto shadow-[0_30px_90px_rgba(0,0,0,0.95)] relative grid grid-cols-1 md:grid-cols-12"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    aria-label="Close event details"
                    className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-white/75 hover:text-white hover:border-[#22d3ee] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* LEFT SIDE: Real 3D Component Pic & Info */}
                  <div className="md:col-span-5 bg-[#05070b] p-6 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-white/10 relative overflow-hidden">
                    <div
                      className="pointer-events-none absolute inset-0 opacity-[0.06]"
                      style={{
                        backgroundImage: 'radial-gradient(rgba(34,211,238,0.6) 1px, transparent 1px)',
                        backgroundSize: '18px 18px',
                      }}
                    />

                    <div className="w-full flex items-center justify-between relative z-10">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-[#22d3ee]">
                        <Cpu className="w-3.5 h-3.5" />
                        {modalSpec.gen} · {modalSpec.eraYear}
                      </span>
                    </div>

                    <div className="my-5 relative z-10 flex items-center justify-center">
                      <img
                        src={modalSpec.src}
                        alt={modalSpec.name}
                        className="w-44 h-44 sm:w-52 sm:h-52 object-contain logo-color drop-shadow-[0_20px_34px_rgba(0,0,0,0.9)]"
                      />
                    </div>

                    <div className="w-full relative z-10 space-y-1.5 pt-3 border-t border-white/10">
                      <h4 className="font-['Montserrat'] font-black text-base text-[#F4F1EA]">
                        {modalSpec.name}
                      </h4>
                      <p className="text-xs text-white/60 leading-relaxed font-body">
                        {modalSpec.info}
                      </p>
                    </div>
                  </div>

                  {/* RIGHT SIDE: Event Photo & Full Event Details */}
                  <div className="md:col-span-7 flex flex-col">
                    {selectedEvent.image && (
                      <div className="relative h-44 sm:h-48 bg-black overflow-hidden border-b border-white/10">
                        <img
                          src={selectedEvent.image}
                          alt={selectedEvent.title}
                          className={`w-full h-full object-cover logo-color ${
                            modalPhase === 'Finished' ? 'grayscale' : ''
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#090c12] via-transparent to-black/35" />
                        <div className="absolute bottom-3 left-4 flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded bg-[#22d3ee] text-[#050608] font-mono text-[10px] font-black uppercase tracking-wider">
                            {selectedEvent.type}
                          </span>
                          <span className="px-2.5 py-1 rounded bg-black/80 border border-white/15 font-mono text-[10px] uppercase text-white/85">
                            {modalPhase}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <h3 className="text-2xl font-black text-[#F4F1EA] font-['Montserrat'] leading-tight">
                          {selectedEvent.title}
                        </h3>
                        <p className="text-sm text-white/70 font-body leading-relaxed">
                          {selectedEvent.description}
                        </p>

                        <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs font-mono">
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#22d3ee] shrink-0" />
                            <span className="truncate text-white/85">{selectedEvent.date}</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#facc15] shrink-0" />
                            <span className="truncate text-white/85">{selectedEvent.location || 'CMR University'}</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="text-white/85">
                              {selectedEvent.slots} / {selectedEvent.total} seats
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <Zap className="w-4 h-4 text-[#f97316] shrink-0" />
                            <span className="text-white/85">+{selectedEvent.enrollmentXp || 0} XP</span>
                          </div>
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
