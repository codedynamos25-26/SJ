import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import PosterFrame from '../ui/PosterFrame'
import {
  formatCompactCountdown,
  getCategoryTheme,
  getLifecycleState,
  type PlatformEvent,
} from '../../lib/eventsPlatform'

export type TimelineEventItem = PlatformEvent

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
      className={`relative ${compactTopPadding ? 'pt-12 md:pt-14' : 'pt-24 md:pt-28'} pb-10 bg-[#060913] border-b border-white/10 select-none overflow-x-clip`}
      aria-label="Smart Event Timeline"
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
      <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-10 mb-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#0b1220] border border-[#a855f7]/35 font-mono text-[10px] uppercase tracking-[0.24em] text-[#c084fc] mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee]" />
              SMART CHRONOLOGICAL TIMELINE
            </div>
            <div className="flex flex-wrap items-baseline gap-4">
              <h2 className="font-['Orbitron'] font-black uppercase text-2xl sm:text-3xl tracking-tight text-white">
                EVENT <span className="text-[#22d3ee]">TIMELINE</span>
              </h2>
              <button
                type="button"
                onClick={onSelectFallback}
                className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/55 hover:text-[#d3ef57] transition-colors inline-flex items-center gap-1"
              >
                <span>Jump to Grid</span>
                <span>↓</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1 p-1 rounded-xl bg-[#0b1220] border border-white/10">
              {items.map((ev, idx) => {
                const isSelected = idx === activeIdx
                const t = getCategoryTheme(ev.type)
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => scrollToIndex(idx)}
                    title={ev.title}
                    className={`px-2.5 py-1 rounded-lg font-mono text-[10px] font-bold tracking-wider transition-colors ${
                      isSelected ? 'text-[#060913]' : 'text-white/50 hover:text-white hover:bg-white/5'
                    }`}
                    style={isSelected ? { backgroundColor: t.hex } : undefined}
                  >
                    {String(idx + 1).padStart(2, '0')}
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
                className="w-9 h-9 rounded-xl bg-[#0b1220] border border-white/15 flex items-center justify-center text-white hover:border-[#22d3ee] hover:text-[#22d3ee] disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <span className="material-symbols-outlined text-base">arrow_back</span>
              </button>
              <button
                type="button"
                onClick={() => scrollToIndex(activeIdx + 1)}
                disabled={!canNext && activeIdx >= items.length - 1}
                aria-label="Next event"
                className="w-9 h-9 rounded-xl bg-[#22d3ee] text-[#060913] flex items-center justify-center hover:brightness-110 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto">
        <div className="px-4 sm:px-6 md:px-10 mb-2">
          <div className="relative h-[2px] w-full bg-white/10 overflow-hidden rounded-full">
            <div
              ref={barFillRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[#22d3ee] via-[#a855f7] to-[#f97316] transition-transform duration-100"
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
          className={`flex items-stretch gap-5 overflow-x-auto no-scrollbar px-4 sm:px-6 md:px-10 py-4 scroll-smooth ${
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
                whileHover={{ y: -4 }}
                style={{ scrollSnapAlign: 'start' }}
                className="group shrink-0 w-[285px] sm:w-[340px] flex flex-col will-change-transform"
              >
                <div className="flex items-center mb-2.5 px-1">
                  <span
                    className={`w-2.5 h-2.5 rounded-full transition-transform ${
                      isActive ? 'scale-125' : ''
                    }`}
                    style={{ backgroundColor: theme.hex }}
                  />
                  <div className="h-[1px] flex-1 border-b border-dashed border-white/15 ml-2.5" />
                  <span className="ml-2.5 font-mono text-[9.5px] font-bold uppercase tracking-widest" style={{ color: theme.hex }}>
                    {ev.date}
                  </span>
                </div>

                <div
                  className={`flex-1 rounded-2xl bg-[#0b1220] border transition-colors overflow-hidden flex flex-col justify-between ${
                    isActive ? 'border-white/30' : 'border-white/10 group-hover:border-white/25'
                  }`}
                >
                  <div className={`h-[2px] w-full bg-gradient-to-r ${theme.gradient}`} />
                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3 font-mono text-[9px] uppercase tracking-widest">
                        <span className={theme.text}>{ev.type}</span>
                        <span className="px-2 py-0.5 rounded bg-[#070b14] border border-white/10 text-white/75">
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
                          accentColor={ev.type === 'Robotics' ? 'volt' : 'gold'}
                          onNavigate={() => navigate(`/events/${ev.id}`)}
                        />
                      </div>

                      <h3 className="font-['Orbitron'] font-bold text-base uppercase text-white group-hover:text-[#22d3ee] transition-colors mb-1.5 line-clamp-1">
                        {ev.title}
                      </h3>
                      <p className="text-xs text-[#c6c8b0]/80 font-body line-clamp-2 mb-3">
                        {ev.description}
                      </p>
                    </div>

                    <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                      <span className="font-mono text-[9.5px] text-white/55 truncate">
                        {countdown || ev.location}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/events/${ev.id}`)
                        }}
                        className="font-mono text-[10px] font-black uppercase tracking-wider hover:underline shrink-0"
                        style={{ color: theme.hex }}
                      >
                        INSPECT →
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        <div className="px-4 sm:px-6 md:px-10 mt-1 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] text-white/50">
          <span>
            NODE {String(activeIdx + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')} · PROGRESS{' '}
            <span ref={pctRef} className="text-white/80">0%</span>
          </span>
          <span className="hidden sm:inline text-white/40">SWIPE SIDEWAYS · DRAG · OR USE ARROWS</span>
        </div>
      </div>
    </section>
  )
}

export default EventEvolutionTimeline
