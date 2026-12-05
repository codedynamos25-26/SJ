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
    info: 'Foundational mechanical computing era—representing manual logic, discrete state transitions, and core algorithmic thinking.',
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
    info: 'Hands-on keyboard & command-line hardware—representing direct terminal craftsmanship, keybindings, and shell mastery.',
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

function formatDayAndRest(rawDate: string): { day: string; rest: string } {
  const trimmed = (rawDate || '').trim()
  const numMatch = trimmed.match(/\b(\d{1,2}(?:-\d{1,2})?)\b/)
  if (numMatch) {
    const day = numMatch[1].length === 1 ? `0${numMatch[1]}` : numMatch[1]
    const rest = trimmed.replace(numMatch[0], '').replace(/^[\s,-]+|[\s,-]+$/g, '').trim() || 'Code Dynamos'
    return { day, rest }
  }
  const parts = trimmed.split(/\s+/)
  return {
    day: (parts[0] || 'EV').slice(0, 4).toUpperCase(),
    rest: parts.slice(1).join(' ') || 'CMRU',
  }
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
  const nodeRefs = useRef<(HTMLDivElement | null)[]>([])
  const dragState = useRef({ active: false, startX: 0, scrollStart: 0, moved: false })

  // Chronological oldest -> newest so scrolling left-to-right advances from past -> active -> upcoming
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
  const [scrollPct, setScrollPct] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      setActiveIdx(clamped)
      const rail = railRef.current
      const node = nodeRefs.current[clamped]
      if (!rail || !node) return
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)
      const targetLeft = Math.min(maxScroll, Math.max(0, node.offsetLeft - rail.clientWidth * 0.32))
      rail.scrollTo({ left: targetLeft, behavior: 'smooth' })
    },
    [items.length],
  )

  const syncScrollMetrics = useCallback(() => {
    const rail = railRef.current
    if (!rail || items.length === 0) return

    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)
    const ratio = maxScroll > 2 ? Math.min(1, Math.max(0, rail.scrollLeft / maxScroll)) : 0
    setScrollPct(Math.round(ratio * 100))

    const railRect = rail.getBoundingClientRect()
    const focusX = railRect.left + railRect.width * 0.38
    let closestIdx = 0
    let closestDist = Infinity
    nodeRefs.current.forEach((el, idx) => {
      if (!el || idx >= items.length) return
      const rect = el.getBoundingClientRect()
      const center = rect.left + rect.width * 0.5
      const dist = Math.abs(center - focusX)
      if (dist < closestDist) {
        closestDist = dist
        closestIdx = idx
      }
    })
    setActiveIdx(closestIdx)
  }, [items.length])

  useEffect(() => {
    const rafId = requestAnimationFrame(() => {
      scrollToIndex(initialActiveIndex)
    })
    return () => cancelAnimationFrame(rafId)
  }, [initialActiveIndex, scrollToIndex])

  useEffect(() => {
    window.addEventListener('resize', syncScrollMetrics, { passive: true })
    return () => window.removeEventListener('resize', syncScrollMetrics)
  }, [syncScrollMetrics])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedEvent) {
        if (e.key === 'Escape') setSelectedEvent(null)
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        scrollToIndex(activeIdx + 1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        scrollToIndex(activeIdx - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeIdx, scrollToIndex, selectedEvent])

  // Vertical mouse wheel over the timeline scrolls horizontally pic-to-pic
  const handleWheelScroll = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    const rail = railRef.current
    if (!rail) return
    if (Math.abs(e.deltaY) > 0 || Math.abs(e.deltaX) > 0) {
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX
      rail.scrollLeft += delta * 1.15
    }
  }, [])

  if (items.length === 0) {
    return (
      <section className="min-h-[85dvh] bg-[#070709] flex items-center justify-center pt-28 px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/45">
          No events published yet.
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx))
  const currentEvent = items[safeIdx]
  const currentSpec = resolveHardwareSpec(currentEvent.type, safeIdx, items.length)
  const bgYear = extractEventYear(currentEvent.date, currentSpec.eraYear)
  const signalPct = items.length <= 1 ? 100 : Math.max(scrollPct, Math.round(((safeIdx + 1) / items.length) * 100))

  return (
    <section
      className="relative min-h-[100dvh] bg-[#070709] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-6 overflow-hidden select-none"
      aria-label="Events Hardware Evolution Circuit Timeline"
      onWheel={handleWheelScroll}
    >
      {/* Subtle Circuit Dot Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage: 'radial-gradient(rgba(249,115,22,0.55) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Giant Corresponding Year Watermark in Backdrop */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${currentEvent.id}-${bgYear}`}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.3 }}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden z-0"
        >
          <span className="font-serif font-black text-[clamp(8rem,26vw,23rem)] leading-none tracking-[-0.04em] text-[#2a394a]/25">
            {bgYear}
          </span>
        </motion.div>
      </AnimatePresence>

      {/* Top Centered Header (Clear of Top-Left Logo) */}
      <div className="relative z-20 max-w-3xl mx-auto px-4 text-center mb-2">
        <div className="text-[10.5px] font-black tracking-[0.42em] uppercase mb-1 font-['Space_Mono'] text-[#f97316]">
          SIGNAL BUS // SCROLL HORIZONTALLY PIC TO PIC
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Timeline
        </h1>
      </div>

      {/* Horizontal Scrollable Cable & Bits Track (Like Image 2) */}
      <div
        ref={railRef}
        onScroll={syncScrollMetrics}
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
        className={`relative z-10 flex-1 flex items-center overflow-x-auto no-scrollbar px-8 sm:px-20 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="relative inline-flex items-center min-w-max gap-10 sm:gap-16 py-4">
          {/* Continuous Horizontal Multi-Lane Colored Cable & Flowing Bits */}
          <div className="pointer-events-none absolute left-0 right-0 top-1/2 -translate-y-1/2 h-14 flex flex-col justify-center">
            {/* Upper blue data bus cable */}
            <div className="w-full h-[1.5px] bg-[#2563eb]/45 -translate-y-2.5" />
            {/* Main glowing colored signal cable */}
            <div className="w-full h-[2.5px] bg-white/15 relative overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#f97316] via-[#fbbf24] to-[#22d3ee] transition-all duration-300 shadow-[0_0_14px_#f97316]"
                style={{
                  width: `${items.length <= 1 ? 100 : Math.max(12, ((safeIdx + 0.5) / items.length) * 100)}%`,
                }}
              />
              {/* Animated Moving Data Bits along the Cable */}
              <motion.div
                animate={{ x: ['-10%', '110%'] }}
                transition={{ repeat: Infinity, duration: 3.2, ease: 'linear' }}
                className="absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-transparent via-[#fde047] to-[#22d3ee] shadow-[0_0_12px_#fde047]"
              />
              <motion.div
                animate={{ x: ['-10%', '110%'] }}
                transition={{ repeat: Infinity, duration: 3.2, delay: 1.6, ease: 'linear' }}
                className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-transparent via-[#22d3ee] to-[#f97316] shadow-[0_0_10px_#22d3ee]"
              />
            </div>
            {/* Lower copper/cyan bus cable */}
            <div className="w-full h-[1.5px] bg-[#38bdf8]/30 translate-y-2.5" />
          </div>

          {items.map((ev, idx) => {
            const phase = getEventPhase(ev)
            const isSelected = idx === safeIdx
            const isActiveEvent = phase === 'Active'
            const isPastEvent = phase === 'Finished'
            const isUpcomingEvent = phase === 'Upcoming'
            const spec = resolveHardwareSpec(ev.type, idx, items.length)
            const { day, rest } = formatDayAndRest(ev.date)
            const checkpointNo = String(idx + 1).padStart(2, '0')
            const isCardTop = idx % 2 === 1

            // Checkpoint Card (Matching Image 2: Active orange header, Past muted, Upcoming dark black date block!)
            const cardEl = isUpcomingEvent ? (
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  if (!dragState.current.moved) setSelectedEvent(ev)
                }}
                className={`w-[285px] sm:w-[320px] rounded-md overflow-hidden border transition-all duration-300 cursor-pointer bg-[#050608] ${
                  isSelected ? 'border-white/35 shadow-[0_0_24px_rgba(255,255,255,0.08)]' : 'border-white/10 hover:border-white/30'
                }`}
              >
                <div className="px-3.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] bg-[#090a0f] text-white/40 border-b border-white/10">
                  <span>CHECKPOINT {checkpointNo}</span>
                  <span>NEXT SIGNAL •••</span>
                </div>
                <div className="p-5 flex flex-col items-center justify-center text-center min-h-[138px]">
                  <div className="text-[10px] font-mono uppercase tracking-[0.28em] text-white/35 mb-1">
                    UPCOMING DATE
                  </div>
                  <div className="text-xl sm:text-2xl font-black font-['Montserrat'] text-white/90">
                    {ev.date}
                  </div>
                  <div className="text-xs font-mono text-white/45 mt-1 truncate max-w-full">
                    {ev.title}
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={(e) => {
                  e.stopPropagation()
                  if (!dragState.current.moved) setSelectedEvent(ev)
                }}
                className={`w-[285px] sm:w-[320px] rounded-md overflow-hidden border transition-all duration-300 cursor-pointer bg-[#0d0e12]/95 backdrop-blur-md ${
                  isActiveEvent && isSelected
                    ? 'border-[#f97316] shadow-[0_0_30px_rgba(249,115,22,0.25)]'
                    : isActiveEvent
                      ? 'border-[#f97316]/60 hover:border-[#f97316]'
                      : 'border-white/15 hover:border-white/35'
                } ${isPastEvent ? 'opacity-80' : ''}`}
              >
                <div
                  className={`px-3.5 py-1.5 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.18em] ${
                    isActiveEvent
                      ? 'bg-[#f97316] text-[#08080a] font-black'
                      : 'bg-[#16181f] text-zinc-400'
                  }`}
                >
                  <span>CHECKPOINT {checkpointNo}</span>
                  <span>{isActiveEvent ? 'SIGNAL ACTIVE •••' : 'PASSED •••'}</span>
                </div>

                <div className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`px-2 py-1 rounded border font-mono text-sm font-black leading-none shrink-0 ${
                          isActiveEvent
                            ? 'border-[#f97316]/70 bg-[#f97316]/15 text-[#fbbf24]'
                            : 'border-white/15 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {day}
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono text-white/50 truncate">{ev.type}</div>
                        <div className="text-xs text-white/80 truncate">{rest}</div>
                      </div>
                    </div>

                    <span
                      className={`px-2 py-0.5 rounded border font-mono text-[9px] font-bold uppercase tracking-wider shrink-0 ${
                        isPastEvent
                          ? 'border-zinc-500/40 text-zinc-300 bg-zinc-700/30'
                          : 'border-[#f97316]/50 text-[#fbbf24] bg-[#f97316]/10'
                      }`}
                    >
                      {isPastEvent ? 'PASSED' : 'OPEN'}
                    </span>
                  </div>

                  <h3 className="font-['Montserrat'] font-black text-base text-[#F4F1EA] leading-snug line-clamp-1">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-white/60 font-body line-clamp-2 leading-relaxed">
                    {ev.description}
                  </p>

                  <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] font-mono uppercase text-white/45">
                    <span className="truncate">{ev.location || 'CMR University'}</span>
                    <span className={isActiveEvent ? 'text-[#f97316] font-bold' : 'text-white/55'}>DETAILS ↗</span>
                  </div>
                </div>
              </div>
            )

            // Real Transparent 3D Component Pic (NO background! Hover brings color!)
            const componentEl = (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (!dragState.current.moved) {
                    scrollToIndex(idx)
                    setSelectedEvent(ev)
                  }
                }}
                className="group relative flex flex-col items-center justify-center focus:outline-none cursor-pointer"
                title={`${ev.title} — Click to view component & event details`}
              >
                {/* Radiating PCB trace connector line to main bus */}
                <span
                  className={`w-[1.5px] h-6 transition-colors ${
                    isActiveEvent
                      ? 'bg-gradient-to-b from-[#f97316] to-[#22d3ee]'
                      : 'bg-white/20 group-hover:bg-[#22d3ee]'
                  } ${isCardTop ? 'order-first mb-1' : 'order-last mt-1'}`}
                />

                <img
                  src={spec.src}
                  alt={spec.name}
                  draggable={false}
                  className={`w-36 h-36 sm:w-44 sm:h-44 object-contain transition-all duration-500 group-hover:scale-110 logo-color drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)] ${
                    isPastEvent
                      ? 'grayscale opacity-65 group-hover:grayscale-0 group-hover:opacity-100'
                      : isUpcomingEvent
                        ? 'grayscale brightness-[0.3] group-hover:grayscale-0 group-hover:brightness-100'
                        : 'grayscale-0 drop-shadow-[0_0_24px_rgba(249,115,22,0.28)]'
                  }`}
                />

                <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.2em] text-white/45 group-hover:text-[#fbbf24] transition-colors">
                  {spec.gen} // {spec.name}
                </span>
              </button>
            )

            return (
              <div
                key={ev.id}
                ref={(el) => {
                  nodeRefs.current[idx] = el
                }}
                className="relative flex flex-col items-center w-[285px] sm:w-[320px] shrink-0"
              >
                {/* TOP SLOT */}
                <div className="h-[220px] flex items-end justify-center pb-4 w-full">
                  {isCardTop ? cardEl : componentEl}
                </div>

                {/* CENTRAL NODE ON COLORED CABLE (Blinking beacon when Active!) */}
                <button
                  type="button"
                  onClick={() => scrollToIndex(idx)}
                  aria-label={`Jump to ${ev.title}`}
                  className="relative z-20 flex items-center justify-center my-1 focus:outline-none cursor-pointer"
                >
                  {isActiveEvent && (
                    <span className="absolute w-9 h-9 rounded-full bg-[#f97316]/45 animate-ping" />
                  )}
                  <span
                    className={`relative w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                      isActiveEvent
                        ? 'border-[#f97316] bg-[#070709] shadow-[0_0_20px_#f97316]'
                        : isUpcomingEvent
                          ? 'border-white/25 bg-black'
                          : 'border-zinc-400/50 bg-[#070709]'
                    }`}
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        isActiveEvent
                          ? 'bg-[#fde047]'
                          : isUpcomingEvent
                            ? 'bg-white/25'
                            : 'bg-zinc-400'
                      }`}
                    />
                  </span>
                </button>

                {/* BOTTOM SLOT */}
                <div className="h-[220px] flex items-start justify-center pt-4 w-full">
                  {isCardTop ? componentEl : cardEl}
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Bottom Signal HUD Bar (Matches Image 2!) */}
      <div className="relative z-20 max-w-[1440px] w-full mx-auto px-4 sm:px-8 pt-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-widest">
          <span className="w-2 h-2 rounded-full bg-[#f97316] animate-pulse shadow-[0_0_8px_#f97316]" />
          <span className="text-white/45 hidden sm:inline">SIGNAL {String(safeIdx + 1).padStart(3, '0')}</span>
          <span className="text-white font-bold">{signalPct}%</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => scrollToIndex(safeIdx - 1)}
            disabled={safeIdx <= 0}
            aria-label="Previous checkpoint"
            className="w-8 h-8 rounded-full border border-white/15 bg-white/[0.03] flex items-center justify-center text-white/75 hover:border-[#f97316] hover:text-[#f97316] disabled:opacity-25 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 px-2">
            {items.map((ev, idx) => (
              <button
                key={ev.id}
                type="button"
                onClick={() => scrollToIndex(idx)}
                aria-label={`Jump to ${ev.title}`}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  idx === safeIdx
                    ? 'w-7 bg-[#f97316] shadow-[0_0_10px_#f97316]'
                    : 'w-2 bg-white/25 hover:bg-white/50'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => scrollToIndex(safeIdx + 1)}
            disabled={safeIdx >= items.length - 1}
            aria-label="Next checkpoint"
            className="w-8 h-8 rounded-full border border-white/15 bg-white/[0.03] flex items-center justify-center text-white/75 hover:border-[#f97316] hover:text-[#f97316] disabled:opacity-25 transition-all cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="font-mono text-[11px] uppercase tracking-widest text-white/60">
          <span className="text-white font-black text-sm">{String(safeIdx + 1).padStart(2, '0')}</span>
          <span className="mx-1 text-white/30">/</span>
          <span>{String(items.length).padStart(2, '0')} CHECKPOINTS</span>
        </div>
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
                    className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-white/75 hover:text-white hover:border-[#f97316] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* LEFT SIDE: Real 3D Component Pic & Hardware Info */}
                  <div className="md:col-span-5 bg-[#05070b] p-6 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-white/10 relative overflow-hidden">
                    <div
                      className="pointer-events-none absolute inset-0 opacity-[0.06]"
                      style={{
                        backgroundImage: 'radial-gradient(rgba(249,115,22,0.6) 1px, transparent 1px)',
                        backgroundSize: '18px 18px',
                      }}
                    />

                    <div className="w-full flex items-center justify-between relative z-10">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-[#f97316]">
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
                          <span className="px-2.5 py-1 rounded bg-[#f97316] text-[#050608] font-mono text-[10px] font-black uppercase tracking-wider">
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
                                : 'bg-gradient-to-r from-[#f97316] to-[#facc15] text-[#050608] hover:brightness-110'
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
                          className="py-2.5 px-4 rounded-lg border border-white/20 text-white/85 hover:border-[#f97316] hover:text-[#f97316] font-mono text-xs uppercase tracking-wider transition-colors"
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
