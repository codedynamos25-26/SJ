import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import PosterFrame from '../ui/PosterFrame'
import { formatCountdown, getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

export type TimelineEventItem = ArenaEvent

const MECH_UNITS = [
  { code: 'MK-01 // 1954', spec: 'VACUUM_LOGIC_RELAY' },
  { code: 'MK-02 // 1982', spec: 'PHOSPHOR_CRT_TERMINAL' },
  { code: 'MK-03 // 2004', spec: 'FIBER_CLUSTER_NODE' },
  { code: 'MK-04 // 2027', spec: 'AUTONOMOUS_MECH_CORE' },
  { code: 'MK-05 // NEXT', spec: 'TACTICAL_EDGE_ARRAY' },
  { code: 'MK-06 // APEX', spec: 'NEURAL_FOUNDRY_UNIT' },
]

function RoboUnitSvg({ idx, active }: { idx: number; active: boolean }) {
  const stroke = active ? '#d3ef57' : 'rgba(220,227,238,0.42)'
  const accent = active ? '#74facb' : 'rgba(211,239,87,0.22)'
  const variant = idx % 4
  if (variant === 0) {
    return (
      <svg viewBox="0 0 80 80" className="w-11 h-11 sm:w-12 sm:h-12">
        <rect x="24" y="12" width="32" height="44" rx="4" fill="none" stroke={stroke} strokeWidth="2.2" />
        <line x1="34" y1="36" x2="46" y2="36" stroke={accent} strokeWidth="3" />
        <path d="M35 56 V66 M40 56 V68 M45 56 V66" stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="27" r="6" fill={active ? 'rgba(211,239,87,0.18)' : 'none'} stroke={accent} strokeWidth="1.6" />
      </svg>
    )
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 80 80" className="w-11 h-11 sm:w-12 sm:h-12">
        <rect x="14" y="14" width="52" height="38" rx="3" fill="none" stroke={stroke} strokeWidth="2.2" />
        <rect x="20" y="20" width="40" height="26" rx="1.5" fill={active ? 'rgba(211,239,87,0.08)' : 'none'} stroke={accent} strokeWidth="1.6" />
        <path d="M26 30 H48 M26 36 H40" stroke={stroke} strokeWidth="2" />
        <path d="M20 58 H60 L64 66 H16 Z" fill="none" stroke={stroke} strokeWidth="2" />
      </svg>
    )
  }
  if (variant === 2) {
    return (
      <svg viewBox="0 0 80 80" className="w-11 h-11 sm:w-12 sm:h-12">
        <rect x="16" y="14" width="48" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <rect x="16" y="33" width="48" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <rect x="16" y="52" width="48" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <circle cx="24" cy="21" r="2.2" fill={accent} />
        <circle cx="24" cy="40" r="2.2" fill={stroke} />
        <circle cx="24" cy="59" r="2.2" fill={accent} />
        <line x1="34" y1="21" x2="56" y2="21" stroke={stroke} strokeWidth="1.8" />
        <line x1="34" y1="40" x2="56" y2="40" stroke={accent} strokeWidth="1.8" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 80 80" className="w-11 h-11 sm:w-12 sm:h-12">
      <rect x="22" y="22" width="36" height="36" rx="3" fill={active ? 'rgba(211,239,87,0.12)' : 'none'} stroke={stroke} strokeWidth="2.4" />
      <rect x="31" y="31" width="18" height="18" rx="1.5" fill="none" stroke={accent} strokeWidth="2" />
      <path d="M30 12 V22 M40 12 V22 M50 12 V22 M30 58 V68 M40 58 V68 M50 58 V68 M12 30 H22 M12 40 H22 M12 50 H22 M58 30 H68 M58 40 H68 M58 50 H68" stroke={stroke} strokeWidth="2" />
    </svg>
  )
}

const EventEvolutionTimeline = ({
  events,
  onSelectFallback,
  compactTopPadding = false,
}: {
  events: TimelineEventItem[]
  onSelectFallback: () => void
  compactTopPadding?: boolean
}) => {
  const railRef = useRef<HTMLDivElement | null>(null)
  const cardRefs = useRef<(HTMLDivElement | null)[]>([])
  const barFillRef = useRef<HTMLDivElement | null>(null)
  const pctRef = useRef<HTMLSpanElement | null>(null)
  const dragState = useRef({ active: false, startX: 0, scrollStart: 0, moved: false })

  const navigate = useNavigate()
  const [activeIdx, setActiveIdx] = useState(0)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(events.length > 1)
  const [isDragging, setIsDragging] = useState(false)

  const items = events.slice(0, 8)

  const syncScrollMetrics = useCallback(() => {
    const rail = railRef.current
    if (!rail) return
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)
    const ratio = maxScroll > 2 ? Math.min(1, Math.max(0, rail.scrollLeft / maxScroll)) : 0

    if (barFillRef.current) {
      barFillRef.current.style.transform = `scaleX(${Math.max(0.08, ratio)})`
    }
    if (pctRef.current) {
      pctRef.current.textContent = `${Math.round(ratio * 100)}%`
    }

    setCanPrev(rail.scrollLeft > 12)
    setCanNext(rail.scrollLeft < maxScroll - 12)

    const railRect = rail.getBoundingClientRect()
    const focusX = railRect.left + Math.min(220, railRect.width * 0.28)
    let closestIdx = 0
    let closestDist = Infinity
    cardRefs.current.forEach((el, idx) => {
      if (!el || idx >= items.length) return
      const rect = el.getBoundingClientRect()
      const cardCenter = rect.left + rect.width * 0.35
      const dist = Math.abs(cardCenter - focusX)
      if (dist < closestDist) {
        closestDist = dist
        closestIdx = idx
      }
    })
    setActiveIdx((prev) => (prev !== closestIdx ? closestIdx : prev))
  }, [items.length])

  useEffect(() => {
    syncScrollMetrics()
    window.addEventListener('resize', syncScrollMetrics, { passive: true })
    return () => window.removeEventListener('resize', syncScrollMetrics)
  }, [syncScrollMetrics])

  const scrollToIndex = useCallback(
    (idx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, idx))
      const rail = railRef.current
      const card = cardRefs.current[clamped]
      setActiveIdx(clamped)
      if (!rail || !card) return

      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)
      const targetLeft = Math.min(maxScroll, Math.max(0, card.offsetLeft - 24))
      rail.scrollTo({ left: targetLeft, behavior: 'smooth' })
    },
    [items.length],
  )

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, [role="link"]')) return
    const rail = railRef.current
    if (!rail) return
    dragState.current = {
      active: true,
      startX: e.clientX,
      scrollStart: rail.scrollLeft,
      moved: false,
    }
    setIsDragging(true)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.active || !railRef.current) return
    const delta = e.clientX - dragState.current.startX
    if (Math.abs(delta) > 6) {
      dragState.current.moved = true
    }
    railRef.current.scrollLeft = dragState.current.scrollStart - delta
  }

  const endDrag = () => {
    if (!dragState.current.active) return
    dragState.current.active = false
    setIsDragging(false)
    setTimeout(() => {
      dragState.current.moved = false
    }, 60)
  }

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const rail = railRef.current
    if (!rail) return
    if (e.shiftKey && Math.abs(e.deltaY) > 0) {
      rail.scrollLeft += e.deltaY
    }
  }

  if (items.length === 0) return null

  return (
    <section
      className={`relative ${compactTopPadding ? 'pt-12 md:pt-14' : 'pt-28 md:pt-32'} pb-10 md:pb-12 bg-[#07090d] border-b border-white/10 select-none overflow-x-clip`}
      aria-label="Robo Event Telemetry Timeline"
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') {
          e.preventDefault()
          scrollToIndex(activeIdx + 1)
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault()
          scrollToIndex(activeIdx - 1)
        }
      }}
      tabIndex={0}
    >
      {/* Subtle Circuit Dot-Matrix Matching HomePage */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(rgba(211,239,87,0.45) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />

      {/* Top HUD Command Header */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-10 mb-6">
        <div className="flex flex-col items-center text-center gap-4">
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md bg-white/[0.04] border border-white/10 font-mono text-[10px] uppercase tracking-[0.28em] text-primary mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              ARENA LOG // EVENT BUS SEQUENCE
            </div>
            <div className="flex flex-wrap items-baseline justify-center gap-4">
              <h2 className="font-['Orbitron'] font-black italic uppercase text-3xl sm:text-4xl tracking-tight text-[#dce3ee]">
                EVENT <span className="text-primary">TIMELINE</span>
              </h2>
              <button
                type="button"
                onClick={onSelectFallback}
                className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#c6c8b0]/75 hover:text-primary transition-colors inline-flex items-center gap-1"
              >
                <span>FULL QUEUE</span>
                <span>↓</span>
              </button>
            </div>
          </div>

          {/* Mech Channel Stepper + Actuator Arrows */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-[#0c1018] border border-white/10">
              {items.map((ev, idx) => {
                const isSelected = idx === activeIdx
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => scrollToIndex(idx)}
                    title={ev.title}
                    className={`px-2.5 py-1 rounded font-mono text-[10px] font-bold tracking-wider transition-colors ${
                      isSelected
                        ? 'bg-primary text-[#090b10]'
                        : 'text-white/50 hover:text-primary hover:bg-white/5'
                    }`}
                  >
                    0{idx + 1}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollToIndex(activeIdx - 1)}
                disabled={!canPrev && activeIdx === 0}
                aria-label="Previous event"
                className="w-10 h-10 rounded-lg bg-[#0c1018] border border-white/15 flex items-center justify-center text-white hover:border-primary hover:text-primary disabled:opacity-30 disabled:cursor-not-allowed transition-colors active:scale-95"
              >
                <span className="material-symbols-outlined text-lg">arrow_back</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIdx + 1)}
                disabled={!canNext && activeIdx >= items.length - 1}
                aria-label="Next event"
                className="w-10 h-10 rounded-lg bg-white text-[#090b10] border border-white hover:bg-primary hover:border-primary flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-colors active:scale-95"
              >
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Bus Rail */}
      <div className="relative z-10 max-w-[1440px] mx-auto">
        <div className="px-4 sm:px-6 md:px-10 mb-2">
          <div className="relative h-[2px] w-full bg-white/10 overflow-hidden">
            <div
              ref={barFillRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[#dc2626] via-primary to-[#74facb] transition-transform duration-100"
              style={{ transform: 'scaleX(0.08)' }}
            />
          </div>
        </div>

        {/* Desktop Side Chevron Actuators */}
        {canPrev && (
          <button
            type="button"
            onClick={() => scrollToIndex(activeIdx - 1)}
            aria-label="Scroll events left"
            className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-lg bg-[#0c1018]/95 border border-white/20 items-center justify-center text-white hover:border-primary hover:text-primary shadow-xl transition-colors"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
        )}
        {canNext && (
          <button
            type="button"
            onClick={() => scrollToIndex(activeIdx + 1)}
            aria-label="Scroll events right"
            className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-lg bg-[#0c1018]/95 border border-primary/45 items-center justify-center text-primary hover:bg-primary hover:text-[#090b10] shadow-xl transition-colors"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        )}

        <div
          ref={railRef}
          onScroll={syncScrollMetrics}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          className={`flex items-stretch gap-5 sm:gap-6 overflow-x-auto no-scrollbar px-4 sm:px-6 md:px-10 py-5 scroll-smooth ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            WebkitOverflowScrolling: 'touch',
            scrollSnapType: isDragging ? 'none' : 'x proximity',
          }}
        >
          {items.map((ev, i) => {
            const unitMeta = MECH_UNITS[i % MECH_UNITS.length]
            const isActive = i === activeIdx
            const phase = getEventPhase(ev)
            const countdown = formatCountdown(ev.endsAt)
            const filled = Math.max(0, ev.total - ev.slots)
            const fillPct = ev.total > 0 ? Math.min(100, Math.round((filled / ev.total) * 100)) : 0
            const isFull = ev.slots <= 0 && phase !== 'Finished'

            return (
              <motion.div
                key={ev.id}
                ref={(el) => {
                  cardRefs.current[i] = el
                }}
                onClick={() => {
                  if (dragState.current.moved) return
                  if (!isActive) scrollToIndex(i)
                }}
                whileHover={{
                  y: -4,
                  transition: { type: 'spring', stiffness: 420, damping: 26 },
                }}
                style={{ scrollSnapAlign: 'start' }}
                className="group shrink-0 w-[290px] sm:w-[350px] md:w-[385px] flex flex-col will-change-transform"
              >
                {/* Mech Node Header */}
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <div>
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.22em] text-primary">
                      {unitMeta.code}
                    </div>
                    <div className="font-mono text-[9.5px] text-white/45 group-hover:text-white/80 transition-colors">
                      {unitMeta.spec}
                    </div>
                  </div>
                  <RoboUnitSvg idx={i} active={isActive} />
                </div>

                {/* Bus Node Marker */}
                <div className="flex items-center mb-3 px-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      scrollToIndex(i)
                    }}
                    className={`w-3 h-3 rounded-sm border transition-all duration-200 ${
                      isActive
                        ? 'bg-primary border-primary scale-125'
                        : 'bg-[#080f16] border-white/35 group-hover:border-primary'
                    }`}
                    aria-label={`Select ${ev.title}`}
                  />
                  <div className="h-[1px] flex-1 border-b border-dashed border-white/15 group-hover:border-primary/45 transition-colors ml-2.5" />
                  <span className="ml-2.5 font-mono text-[9px] uppercase tracking-widest text-white/40">
                    UNIT 0{i + 1}
                  </span>
                </div>

                {/* Chamfered Machined Steel Chassis (#0c1018) */}
                <div
                  style={{
                    clipPath:
                      'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 16px 100%, 0 calc(100% - 16px))',
                  }}
                  className={`p-[1px] flex-1 transition-colors duration-200 ${
                    isActive
                      ? 'bg-primary/65'
                      : 'bg-white/15 group-hover:bg-primary/55'
                  }`}
                >
                  <div
                    style={{
                      clipPath:
                        'polygon(0 0, calc(100% - 15px) 0, 100% 15px, 100% 100%, 15px 100%, 0 calc(100% - 15px))',
                    }}
                    className="relative h-full bg-[#0c1018] p-4 sm:p-5 flex flex-col justify-between overflow-hidden"
                  >
                    {/* Top Hardware Accent Line matching ScrollDuelArena */}
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-primary to-transparent" />

                    <div>
                      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-white/10 font-mono text-[9.5px] uppercase tracking-widest">
                        <span
                          className={`inline-flex items-center gap-1.5 font-bold ${
                            phase === 'Finished'
                              ? 'text-white/40'
                              : phase === 'Upcoming'
                              ? 'text-primary'
                              : 'text-[#74facb]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              phase === 'Finished'
                                ? 'bg-white/35'
                                : phase === 'Upcoming'
                                ? 'bg-primary animate-pulse'
                                : 'bg-[#74facb] animate-pulse'
                            }`}
                          />
                          {phase === 'Active' ? 'ONLINE // LIVE' : phase.toUpperCase()}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/[0.04] border border-white/10 text-white/75">
                          {ev.type}
                        </span>
                      </div>

                      <div className="mb-3">
                        <PosterFrame
                          src={ev.image}
                          alt={ev.title}
                          variant="timeline"
                          nodeTag={`UNIT-0${i + 1}`}
                          subtitle={ev.location}
                          icon={ev.platform ? 'terminal' : 'precision_manufacturing'}
                          accentColor="volt"
                          onNavigate={() => navigate(`/events/${ev.id}`)}
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2 mb-1.5 font-mono text-[10px] tracking-wider">
                        <span className="text-primary font-bold">{ev.date}</span>
                        {countdown && phase !== 'Finished' && (
                          <span className="text-[#74facb]">{countdown}</span>
                        )}
                      </div>

                      <h3 className="font-['Orbitron'] font-bold text-base sm:text-lg uppercase tracking-tight text-white group-hover:text-primary transition-colors mb-1.5 line-clamp-1">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2 mb-3.5">
                        {ev.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div>
                        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-white/50 mb-1.5">
                          <span className="truncate pr-2">{ev.location}</span>
                          <span className={isFull ? 'text-[#ef4444] font-bold' : 'text-primary font-bold'}>
                            {phase === 'Finished'
                              ? `${filled} LOGGED`
                              : isFull
                              ? 'CAPACITY FULL'
                              : `${ev.slots} SLOTS FREE`}
                          </span>
                        </div>
                        <div className="h-1 w-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-300"
                            style={{ width: `${fillPct}%` }}
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/events/${ev.id}`)
                        }}
                        className="w-full py-2.5 px-3.5 rounded-lg bg-white text-[#090b10] hover:bg-primary font-mono text-[10px] font-black uppercase tracking-[0.18em] flex items-center justify-between transition-colors cursor-pointer"
                      >
                        <span>Inspect Event</span>
                        <span className="transition-transform group-hover:translate-x-1">→</span>
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Bottom Bus Readout */}
        <div className="px-4 sm:px-6 md:px-10 mt-1 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-white/50">
          <div className="flex items-center gap-3">
            <span className="text-primary font-bold">
              UNIT 0{activeIdx + 1} / 0{items.length}
            </span>
            <span className="hidden sm:inline text-white/25">//</span>
            <span className="hidden sm:inline">
              BUS SYNC <span ref={pctRef} className="text-white/80">0%</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-white/40">SWIPE SIDEWAYS · DRAG RAIL · OR USE ARROWS</span>
            <span className="text-primary font-bold">QUEUE BELOW ↓</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default EventEvolutionTimeline
