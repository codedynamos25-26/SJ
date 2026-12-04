import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PosterFrame from '../ui/PosterFrame'
import {
  formatCompactCountdown,
  getCategoryTheme,
  getLifecycleState,
  type PlatformEvent,
} from '../../lib/eventsPlatform'

export type TimelineEventItem = PlatformEvent

const MAP_COORDS = [
  '13.0827° N · SEC-01',
  '13.1154° N · LAB-02',
  '13.0991° N · HUB-03',
  '13.0742° N · AUD-04',
  '13.0618° N · ARC-05',
  '13.0885° N · SYS-06',
]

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

  const items = events.slice(0, 10)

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
      className={`relative ${compactTopPadding ? 'pt-12 md:pt-14' : 'pt-24 md:pt-28'} pb-12 bg-[#070605] border-b border-[#707889]/25 select-none overflow-x-clip`}
      aria-label="Event Deployment Sector Map"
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
      {/* Topographic Engineering Blueprint Grid Background */}
      <div
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(112,120,137,0.16) 1px, transparent 1px), linear-gradient(90deg, rgba(112,120,137,0.16) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Sector Header + Coordinate Node Controls */}
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-10 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#707889]/25">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#707889] mb-2">
              SECTOR DEPLOYMENT MAP // CHRONOLOGICAL WAYPOINTS
            </div>
            <div className="flex flex-wrap items-baseline gap-4">
              <h2 className="font-['Space_Grotesk'] font-bold uppercase text-2xl sm:text-3xl tracking-tight text-[#FEFEFE]">
                OPERATIONS <span className="text-[#B4581B]">ROUTE MAP</span>
              </h2>
              <button
                type="button"
                onClick={onSelectFallback}
                className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#707889] hover:text-[#FEFEFE] transition-colors inline-flex items-center gap-1"
              >
                <span>Spec Table Below</span>
                <span>↓</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden sm:flex items-center border border-[#707889]/30 bg-[#0E0D0C]">
              {items.map((ev, idx) => {
                const isSelected = idx === activeIdx
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => scrollToIndex(idx)}
                    title={ev.title}
                    className={`px-3 py-1.5 font-mono text-[10px] font-bold tracking-wider border-r border-[#707889]/25 last:border-r-0 transition-colors ${
                      isSelected
                        ? 'bg-[#B4581B] text-[#FEFEFE]'
                        : 'text-[#707889] hover:text-[#FEFEFE] hover:bg-[#141311]'
                    }`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => scrollToIndex(activeIdx - 1)}
                disabled={!canPrev && activeIdx === 0}
                aria-label="Previous waypoint"
                className="w-9 h-9 bg-[#0E0D0C] border border-[#707889]/35 flex items-center justify-center text-[#FEFEFE] hover:border-[#B4581B] hover:text-[#D97736] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIdx + 1)}
                disabled={!canNext && activeIdx >= items.length - 1}
                aria-label="Next waypoint"
                className="w-9 h-9 bg-[#B4581B] hover:bg-[#D97736] text-[#FEFEFE] flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Horizontal Map Track */}
      <div className="relative z-10 max-w-[1440px] mx-auto">
        <div className="px-4 sm:px-6 md:px-10 mb-2">
          <div className="relative h-[2px] w-full bg-[#707889]/20 overflow-hidden">
            <div
              ref={barFillRef}
              className="h-full w-full origin-left bg-[#B4581B] transition-transform duration-100"
              style={{ transform: 'scaleX(0.08)' }}
            />
          </div>
        </div>

        <div
          ref={railRef}
          onScroll={syncScrollMetrics}
          onWheel={handleWheel}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onPointerLeave={endDrag}
          className={`flex items-stretch gap-5 overflow-x-auto no-scrollbar px-4 sm:px-6 md:px-10 py-5 scroll-smooth ${
            isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            WebkitOverflowScrolling: 'touch',
            scrollSnapType: isDragging ? 'none' : 'x proximity',
          }}
        >
          {items.map((ev, i) => {
            const theme = getCategoryTheme(ev.type)
            const isActive = i === activeIdx
            const lifecycle = getLifecycleState(ev)
            const countdown = formatCompactCountdown(ev)
            const coord = MAP_COORDS[i % MAP_COORDS.length]

            return (
              <div
                key={ev.id}
                ref={(el) => {
                  cardRefs.current[i] = el
                }}
                onClick={() => {
                  if (dragState.current.moved) return
                  if (!isActive) scrollToIndex(i)
                }}
                style={{ scrollSnapAlign: 'start' }}
                className="group shrink-0 w-[290px] sm:w-[345px] flex flex-col"
              >
                {/* Waypoint Header Coordinates */}
                <div className="flex items-center justify-between mb-2 px-1 font-mono text-[9.5px]">
                  <span className={isActive ? 'text-[#D97736] font-bold' : 'text-[#707889]'}>
                    [ {coord} ]
                  </span>
                  <span className="text-[#9A9593] uppercase">{ev.date}</span>
                </div>

                {/* Connected Route Pin Vector */}
                <div className="flex items-center mb-3 px-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      scrollToIndex(i)
                    }}
                    className={`w-3 h-3 border transition-all ${
                      isActive
                        ? 'bg-[#B4581B] border-[#FEFEFE] scale-110'
                        : 'bg-[#070605] border-[#707889] group-hover:border-[#B4581B]'
                    }`}
                    aria-label={`Focus ${ev.title}`}
                  />
                  <div className="h-[1px] flex-1 border-b border-dashed border-[#707889]/40 group-hover:border-[#B4581B]/60 transition-colors ml-2.5" />
                  <span className="ml-2.5 font-mono text-[9px] text-[#707889]">
                    WP-{String(i + 1).padStart(2, '0')}
                  </span>
                </div>

                {/* Sharp Architectural Waypoint Panel */}
                <div
                  className={`flex-1 bg-[#0E0D0C] border transition-colors overflow-hidden flex flex-col justify-between ${
                    isActive
                      ? 'border-[#B4581B]'
                      : 'border-[#707889]/25 group-hover:border-[#B4581B]/65'
                  }`}
                >
                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#707889]/20 font-mono text-[9px] uppercase tracking-widest">
                        <span className="text-[#D97736] font-bold">{ev.type}</span>
                        <span className="px-2 py-0.5 bg-[#070605] border border-[#707889]/30 text-[#FEFEFE]/85">
                          {lifecycle}
                        </span>
                      </div>

                      <div className="mb-3">
                        <PosterFrame
                          src={ev.image}
                          alt={ev.title}
                          variant="timeline"
                          nodeTag={theme.label}
                          subtitle={ev.location}
                          icon={theme.icon}
                          onNavigate={() => navigate(`/events/${ev.id}`)}
                        />
                      </div>

                      <h3 className="font-['Space_Grotesk'] font-bold text-base uppercase text-[#FEFEFE] group-hover:text-[#D97736] transition-colors mb-1.5 line-clamp-1">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#9A9593] font-body line-clamp-2 mb-3">
                        {ev.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-[#707889]/20 flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] text-[#707889] truncate">
                        {countdown || ev.location}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/events/${ev.id}`)
                        }}
                        className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FEFEFE] hover:text-[#D97736] shrink-0"
                      >
                        INSPECT →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="px-4 sm:px-6 md:px-10 mt-1 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-[#707889]">
          <span>
            WAYPOINT {String(activeIdx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} · ROUTE PROGRESS{' '}
            <span ref={pctRef} className="text-[#FEFEFE]">0%</span>
          </span>
          <span className="hidden sm:inline">DRAG ROUTE · SWIPE HORIZONTALLY · OR STEP WITH ARROWS</span>
        </div>
      </div>
    </section>
  )
}

export default EventEvolutionTimeline
