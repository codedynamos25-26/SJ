import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import PosterFrame from '../ui/PosterFrame'
import { formatCountdown, getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

export type TimelineEventItem = ArenaEvent

const COMPUTE_ERAS = [
  { era: 'ERA 01 // 1954', tech: 'Vacuum Tube & Punchcard' },
  { era: 'ERA 02 // 1982', tech: 'Phosphor CRT Microcomputer' },
  { era: 'ERA 03 // 2004', tech: 'Fiber Rack & Cloud Cluster' },
  { era: 'ERA 04 // 2027', tech: 'Neural Silicon Arena Core' },
  { era: 'ERA 05 // NEXT', tech: 'Quantum Edge Mesh' },
  { era: 'ERA 06 // APEX', tech: 'Autonomous Code Foundry' },
]

function EraHardwareSvg({ idx, active }: { idx: number; active: boolean }) {
  const stroke = active ? '#fbbf24' : 'rgba(244,241,234,0.42)'
  const glow = active ? '#ef4444' : 'rgba(239,68,68,0.22)'
  const variant = idx % 4
  if (variant === 0) {
    return (
      <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14">
        <rect x="24" y="12" width="32" height="44" rx="16" fill="none" stroke={stroke} strokeWidth="2.2" />
        <line x1="34" y1="36" x2="46" y2="36" stroke={glow} strokeWidth="3" />
        <path d="M35 56 V66 M40 56 V68 M45 56 V66" stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="30" r="6" fill={active ? 'rgba(251,191,36,0.35)' : 'none'} stroke={glow} strokeWidth="1.5" />
      </svg>
    )
  }
  if (variant === 1) {
    return (
      <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14">
        <rect x="14" y="14" width="52" height="38" rx="5" fill="none" stroke={stroke} strokeWidth="2.2" />
        <rect x="20" y="20" width="40" height="26" rx="2" fill={active ? 'rgba(245,158,11,0.12)' : 'none'} stroke={glow} strokeWidth="1.6" />
        <path d="M26 30 H48 M26 36 H40" stroke={stroke} strokeWidth="2" />
        <path d="M20 58 H60 L64 66 H16 Z" fill="none" stroke={stroke} strokeWidth="2" />
      </svg>
    )
  }
  if (variant === 2) {
    return (
      <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14">
        <rect x="16" y="14" width="48" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <rect x="16" y="33" width="48" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <rect x="16" y="52" width="48" height="14" rx="2" fill="none" stroke={stroke} strokeWidth="2" />
        <circle cx="24" cy="21" r="2.2" fill={glow} />
        <circle cx="24" cy="40" r="2.2" fill={stroke} />
        <circle cx="24" cy="59" r="2.2" fill={glow} />
        <line x1="34" y1="21" x2="56" y2="21" stroke={stroke} strokeWidth="1.8" />
        <line x1="34" y1="40" x2="56" y2="40" stroke={glow} strokeWidth="1.8" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 80 80" className="w-12 h-12 sm:w-14 sm:h-14">
      <rect x="22" y="22" width="36" height="36" rx="4" fill={active ? 'rgba(239,68,68,0.18)' : 'none'} stroke={stroke} strokeWidth="2.4" />
      <rect x="31" y="31" width="18" height="18" rx="2" fill="none" stroke={glow} strokeWidth="2" />
      <path d="M30 12 V22 M40 12 V22 M50 12 V22 M30 58 V68 M40 58 V68 M50 58 V68 M12 30 H22 M12 40 H22 M12 50 H22 M58 30 H68 M58 40 H68 M58 50 H68" stroke={stroke} strokeWidth="2" />
    </svg>
  )
}

const EventEvolutionTimeline = ({
  events,
  onSelectFallback,
}: {
  events: TimelineEventItem[]
  onSelectFallback: () => void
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

    // Detect card closest to rail leading focus anchor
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
    // Allow interactive buttons/links inside cards without stealing click
    if ((e.target as HTMLElement).closest('button, a')) return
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

  // Allow Shift+Wheel or horizontal trackpad swipe to scroll horizontally smoothly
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
      className="relative pt-20 md:pt-24 pb-10 md:pb-14 bg-[#07090d] border-b border-white/10 select-none overflow-x-clip"
      aria-label="Live Horizontal Event Timeline"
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
      {/* Subtle Blueprint Grid + Warm Horizon Glow */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(251,191,36,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-55"
        style={{
          background:
            'radial-gradient(circle at 18% 15%, rgba(220,38,38,0.16) 0%, transparent 50%), radial-gradient(circle at 82% 85%, rgba(251,191,36,0.1) 0%, transparent 45%)',
        }}
      />

      {/* Header + Tactile Lateral Navigation Controls */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-10 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-white/[0.04] border border-amber-400/25 font-mono text-[10px] uppercase tracking-[0.28em] text-[#fbbf24] mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse shadow-[0_0_8px_#ef4444]" />
              INTERACTIVE HARDWARE TIMELINE // SWIPE OR USE ARROWS →
            </div>
            <div className="flex flex-wrap items-baseline gap-4">
              <h2 className="font-['Montserrat'] font-black uppercase text-3xl sm:text-5xl tracking-tight text-[#F4F1EA]">
                Event <span className="text-[#ef4444]">Timeline</span>
              </h2>
              <button
                type="button"
                onClick={onSelectFallback}
                className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/55 hover:text-[#fbbf24] transition-colors inline-flex items-center gap-1"
              >
                <span>Jump to Full Queue</span>
                <span>↓</span>
              </button>
            </div>
          </div>

          {/* Right Controls: Era Step Pills + Prev/Next Buttons */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0b0f17] border border-white/10">
              {items.map((ev, idx) => {
                const isSelected = idx === activeIdx
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => scrollToIndex(idx)}
                    title={ev.title}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold tracking-wider transition-all ${
                      isSelected
                        ? 'bg-[#dc2626] text-white shadow-[0_0_16px_rgba(220,38,38,0.5)]'
                        : 'text-white/50 hover:text-[#fbbf24] hover:bg-white/5'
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
                className="w-10 h-10 rounded-xl bg-[#0b0f17] border border-white/15 flex items-center justify-center text-[#F4F1EA] hover:border-[#fbbf24] hover:text-[#fbbf24] disabled:opacity-35 disabled:cursor-not-allowed transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-lg">arrow_back</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIdx + 1)}
                disabled={!canNext && activeIdx >= items.length - 1}
                aria-label="Next event"
                className="w-10 h-10 rounded-xl bg-[#dc2626] border border-red-400/50 flex items-center justify-center text-white hover:brightness-115 disabled:opacity-35 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(220,38,38,0.35)] active:scale-95"
              >
                <span className="material-symbols-outlined text-lg">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Horizontally Scrollable Rail Container */}
      <div className="relative z-10 max-w-[1440px] mx-auto">
        {/* Continuous Hardware Signal Bus Line Behind Nodes */}
        <div className="px-4 sm:px-6 md:px-10 mb-2">
          <div className="relative h-[3px] w-full bg-white/10 rounded-full overflow-hidden">
            <div
              ref={barFillRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[#d97706] via-[#ef4444] to-[#fbbf24] shadow-[0_0_16px_rgba(239,68,68,0.65)] transition-transform duration-100"
              style={{ transform: 'scaleX(0.08)' }}
            />
          </div>
        </div>

        {/* Floating Side Edge Controls on Desktop */}
        {canPrev && (
          <button
            type="button"
            onClick={() => scrollToIndex(activeIdx - 1)}
            aria-label="Scroll events left"
            className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#0b0f17]/95 border border-white/20 items-center justify-center text-white hover:border-[#fbbf24] hover:text-[#fbbf24] shadow-[0_12px_32px_rgba(0,0,0,0.85)] transition-all"
          >
            <span className="material-symbols-outlined">chevron_left</span>
          </button>
        )}
        {canNext && (
          <button
            type="button"
            onClick={() => scrollToIndex(activeIdx + 1)}
            aria-label="Scroll events right"
            className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-[#0b0f17]/95 border border-[#fbbf24]/50 items-center justify-center text-[#fbbf24] hover:bg-[#dc2626] hover:border-[#ef4444] hover:text-white shadow-[0_12px_32px_rgba(0,0,0,0.85)] transition-all"
          >
            <span className="material-symbols-outlined">chevron_right</span>
          </button>
        )}

        {/* Genuine Scrollable Track: supports Trackpad deltaX, Touch Swipe, Mouse Drag, and Button Smooth Scroll */}
        <div
          ref={railRef}
          onScroll={syncScrollMetrics}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          className={`flex items-stretch gap-5 sm:gap-7 overflow-x-auto no-scrollbar px-4 sm:px-6 md:px-10 py-5 scroll-smooth ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            WebkitOverflowScrolling: 'touch',
            scrollSnapType: isDragging ? 'none' : 'x proximity',
          }}
        >
          {items.map((ev, i) => {
            const eraMeta = COMPUTE_ERAS[i % COMPUTE_ERAS.length]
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
                  if (!isActive) {
                    scrollToIndex(i)
                  }
                }}
                whileHover={{
                  y: -6,
                  transition: { type: 'spring', stiffness: 420, damping: 24 },
                }}
                style={{ scrollSnapAlign: 'start' }}
                className="group shrink-0 w-[290px] sm:w-[355px] md:w-[390px] flex flex-col will-change-transform"
              >
                {/* Top Era Hardware Telemetry Header */}
                <div className="flex items-center justify-between mb-3 px-1">
                  <div>
                    <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.24em] text-[#fbbf24]">
                      {eraMeta.era}
                    </div>
                    <div className="font-mono text-[10px] text-white/55 group-hover:text-white/90 transition-colors">
                      {eraMeta.tech}
                    </div>
                  </div>
                  <div className="transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                    <EraHardwareSvg idx={i} active={isActive} />
                  </div>
                </div>

                {/* Bus Node Anchor */}
                <div className="flex items-center mb-3 px-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      scrollToIndex(i)
                    }}
                    className={`w-3.5 h-3.5 rounded-full border-2 transition-all duration-300 ${
                      isActive
                        ? 'bg-[#fbbf24] border-white scale-125 shadow-[0_0_16px_#fbbf24]'
                        : 'bg-[#07090d] border-white/40 group-hover:border-[#ef4444] group-hover:bg-[#ef4444]'
                    }`}
                    aria-label={`Focus ${ev.title}`}
                  />
                  <div className="h-[1px] flex-1 border-b border-dashed border-white/20 group-hover:border-[#fbbf24]/55 transition-colors ml-2.5" />
                  <span className="ml-2.5 font-mono text-[9px] uppercase tracking-widest text-white/45">
                    NODE 0{i + 1}
                  </span>
                </div>

                {/* New Chamfered Double-Bezel HUD Dossier Frame */}
                <div
                  style={{
                    clipPath:
                      'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px))',
                  }}
                  className={`p-[1.5px] flex-1 transition-all duration-300 ${
                    isActive
                      ? 'bg-gradient-to-br from-[#fbbf24]/85 via-[#ef4444]/65 to-white/15 shadow-[0_24px_65px_rgba(239,68,68,0.28)]'
                      : 'bg-gradient-to-br from-white/20 via-white/10 to-white/5 group-hover:from-[#ef4444]/80 group-hover:via-[#fbbf24]/50 group-hover:to-white/15'
                  }`}
                >
                  <div
                    style={{
                      clipPath:
                        'polygon(0 0, calc(100% - 17px) 0, 100% 17px, 100% 100%, 17px 100%, 0 calc(100% - 17px))',
                    }}
                    className="relative h-full bg-[#0b0f17] p-5 flex flex-col justify-between overflow-hidden"
                  >
                    {/* Katana Sweep + Subtle Corner Brackets */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#ef4444]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-10"
                    />

                    <div>
                      {/* Top Micro Telemetry Strip */}
                      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10 font-mono text-[9.5px] uppercase tracking-widest">
                        <span
                          className={`inline-flex items-center gap-1.5 font-bold ${
                            phase === 'Finished'
                              ? 'text-white/45'
                              : phase === 'Upcoming'
                              ? 'text-[#fbbf24]'
                              : 'text-emerald-400'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              phase === 'Finished'
                                ? 'bg-white/35'
                                : phase === 'Upcoming'
                                ? 'bg-[#fbbf24] animate-pulse'
                                : 'bg-emerald-400 animate-pulse shadow-[0_0_8px_#34d399]'
                            }`}
                          />
                          {phase === 'Active' ? 'LIVE NOW' : phase.toUpperCase()}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-white/[0.05] border border-white/10 text-white/75">
                          {ev.type}
                        </span>
                      </div>

                      {/* Event Poster / Brochure Slot */}
                      <div className="mb-3.5">
                        <PosterFrame
                          src={ev.image}
                          alt={ev.title}
                          variant="timeline"
                          nodeTag={`EV-0${i + 1}`}
                          subtitle={ev.location}
                          icon={ev.platform ? 'terminal' : 'event'}
                          accentColor="crimson"
                          onNavigate={() => navigate(`/events/${ev.id}`)}
                        />
                      </div>

                      {/* Date + Countdown */}
                      <div className="flex items-center justify-between gap-2 mb-2 font-mono text-[10px] tracking-wider">
                        <span className="text-[#ef4444] font-bold">{ev.date}</span>
                        {countdown && phase !== 'Finished' && (
                          <span className="text-[#fbbf24]/85">{countdown}</span>
                        )}
                      </div>

                      <h3 className="font-['Montserrat'] font-black text-lg sm:text-xl uppercase tracking-tight text-[#F4F1EA] group-hover:text-[#fbbf24] transition-colors mb-2 line-clamp-1">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2 mb-4">
                        {ev.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      {/* Capacity Mini Bar */}
                      <div>
                        <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-wider text-white/50 mb-1.5">
                          <span className="truncate pr-2">{ev.location}</span>
                          <span className={isFull ? 'text-[#ef4444] font-bold' : 'text-[#fbbf24] font-bold'}>
                            {phase === 'Finished'
                              ? `${filled} attended`
                              : isFull
                              ? 'FULL'
                              : `${ev.slots} slots left`}
                          </span>
                        </div>
                        <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#dc2626] to-[#fbbf24] transition-all duration-300"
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
                        className="w-full py-2.5 px-3.5 rounded-xl bg-white/[0.05] hover:bg-[#dc2626] border border-white/10 hover:border-[#ef4444] font-mono text-[10px] font-black uppercase tracking-[0.2em] text-[#F4F1EA] flex items-center justify-between transition-all cursor-pointer"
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

        {/* Bottom Interactive Status Footer */}
        <div className="px-4 sm:px-6 md:px-10 mt-2 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-white/55">
          <div className="flex items-center gap-3">
            <span className="text-[#fbbf24] font-bold">
              EVENT 0{activeIdx + 1} / 0{items.length}
            </span>
            <span className="hidden sm:inline text-white/25">•</span>
            <span className="hidden sm:inline">
              TRACK PROGRESS <span ref={pctRef} className="text-white/85">0%</span>
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-white/40">SWIPE SIDEWAYS · DRAG · OR USE ARROWS</span>
            <span className="text-[#ef4444] font-bold">ALL EVENTS ↓</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default EventEvolutionTimeline
