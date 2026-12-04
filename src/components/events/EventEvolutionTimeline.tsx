import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'

export interface TimelineEventItem {
  id: string
  type: string
  date: string
  title: string
  description: string
  location: string
  status: string
}

const FALLBACK_EVENTS: TimelineEventItem[] = [
  {
    id: 'era-1',
    type: 'Workshop',
    date: 'SEP 2025',
    title: 'Code Dynamos Origin Boot',
    description: 'First logic assemblies, pointer fundamentals, and club foundation at CMRU.',
    location: 'CMR University Lab 01',
    status: 'Finished',
  },
  {
    id: 'era-2',
    type: 'Competition',
    date: 'NOV 2025',
    title: 'Terminal Clash',
    description: 'Low-level algorithmic problem solving under strict memory & clock constraints.',
    location: 'Arena Auditorium',
    status: 'Finished',
  },
  {
    id: 'era-3',
    type: 'Hackathon',
    date: 'FEB 2026',
    title: 'Systems Forged',
    description: 'Full-stack architecture sprints deploying live distributed APIs & tools.',
    location: 'Lakeside Hub',
    status: 'Upcoming',
  },
  {
    id: 'era-4',
    type: 'Hackathon',
    date: 'APR 2026',
    title: "Web Weave '26",
    description: 'Flagship two-day hybrid web engineering & cyber UI championship.',
    location: 'Hybrid // Bengaluru',
    status: 'Active',
  },
]

const COMPUTE_ERAS = [
  { era: 'ERA 01 // 1954', tech: 'Vacuum Tube & Punchcard', color: '#d97706' },
  { era: 'ERA 02 // 1982', tech: 'Phosphor CRT Microcomputer', color: '#f59e0b' },
  { era: 'ERA 03 // 2004', tech: 'Fiber Rack & Cloud Cluster', color: '#ef4444' },
  { era: 'ERA 04 // 2026', tech: 'Modern Neural Silicon Core', color: '#F4F1EA' },
]

function EraHardwareSvg({ idx, active }: { idx: number; active: boolean }) {
  const stroke = active ? '#fbbf24' : 'rgba(244,241,234,0.45)'
  const glow = active ? '#ef4444' : 'rgba(239,68,68,0.2)'
  if (idx === 0) {
    // 1954 Vacuum Tube + Punchcard
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16">
        <rect x="24" y="12" width="32" height="44" rx="16" fill="none" stroke={stroke} strokeWidth="2.2" />
        <line x1="34" y1="36" x2="46" y2="36" stroke={glow} strokeWidth="3" />
        <path d="M35 56 V66 M40 56 V68 M45 56 V66" stroke={stroke} strokeWidth="2" />
        <circle cx="40" cy="30" r="6" fill={active ? 'rgba(251,191,36,0.35)' : 'none'} stroke={glow} strokeWidth="1.5" />
      </svg>
    )
  }
  if (idx === 1) {
    // 1982 CRT Microcomputer
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16">
        <rect x="14" y="14" width="52" height="38" rx="5" fill="none" stroke={stroke} strokeWidth="2.2" />
        <rect x="20" y="20" width="40" height="26" rx="2" fill={active ? 'rgba(245,158,11,0.12)' : 'none'} stroke={glow} strokeWidth="1.6" />
        <path d="M26 30 H48 M26 36 H40" stroke={stroke} strokeWidth="2" />
        <path d="M20 58 H60 L64 66 H16 Z" fill="none" stroke={stroke} strokeWidth="2" />
      </svg>
    )
  }
  if (idx === 2) {
    // 2004 Fiber Rack Server
    return (
      <svg viewBox="0 0 80 80" className="w-16 h-16">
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
  // 2026 Modern Multi-Core Processor
  return (
    <svg viewBox="0 0 80 80" className="w-16 h-16">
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
  const timelineRef = useRef<HTMLElement | null>(null)
  const pctRef = useRef<HTMLSpanElement | null>(null)
  const navigate = useNavigate()
  const [activeIdx, setActiveIdx] = useState(0)

  const items = events.length >= 2 ? events.slice(0, 6) : FALLBACK_EVENTS

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start start', 'end end'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 24,
    mass: 0.25,
  })

  // Horizontal pan distance adapts cleanly with node count
  const trackShift = useTransform(
    smoothProgress,
    [0, 1],
    ['4%', `-${Math.max(35, (items.length - 1) * 28)}%`],
  )
  const busFill = smoothProgress

  useMotionValueEvent(smoothProgress, 'change', (v) => {
    const clamped = Math.max(0, Math.min(1, v))
    if (pctRef.current) {
      pctRef.current.textContent = `${Math.round(clamped * 100)}%`
    }
    const idx = Math.min(
      items.length - 1,
      Math.floor(clamped * items.length * 0.99),
    )
    setActiveIdx((prev) => (prev !== idx ? idx : prev))
  })

  return (
    <section
      ref={timelineRef}
      className="relative h-[250vh] bg-[#07090d] border-b border-white/10 select-none"
      aria-label="Event Computing Evolution Timeline"
    >
      <div className="sticky top-0 h-[100dvh] overflow-hidden flex flex-col justify-between pt-20 sm:pt-24 pb-20 sm:pb-16">
        {/* Subtle Era Warm Grid Background */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(rgba(251,191,36,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.08) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />

        {/* Header Row */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 md:px-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.38em] text-[#fbbf24] mb-2">
                1954 VACUUM TUBE → 2026 NEURAL CORE // SCROLL TO TRACE
              </div>
              <h2 className="font-['Montserrat'] font-black uppercase text-3xl sm:text-5xl tracking-tight text-[#F4F1EA]">
                Event Timeline
              </h2>
            </div>
            <div className="font-mono text-xs text-white/60 uppercase tracking-widest">
              Era 0{activeIdx + 1} / 0{items.length}
            </div>
          </div>
        </div>

        {/* Smooth Scroll-Driven Horizontal Evolution Rail */}
        <div className="relative z-10 w-full my-auto py-8 overflow-visible">
          {/* Continuous Animated Hardware Signal Bus (GPU scaleX) */}
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[3px] bg-white/10 overflow-hidden">
            <motion.div
              style={{ scaleX: busFill }}
              className="h-full w-full origin-left bg-gradient-to-r from-[#d97706] via-[#ef4444] to-[#fbbf24] shadow-[0_0_20px_rgba(239,68,68,0.65)]"
            />
          </div>

          <motion.div
            style={{ x: trackShift }}
            className="flex items-center gap-6 sm:gap-12 px-4 sm:px-8 md:px-16 will-change-transform"
          >
            {items.map((ev, i) => {
              const eraMeta = COMPUTE_ERAS[i % COMPUTE_ERAS.length]
              const isActive = i === activeIdx
              const isFallback = ev.id.startsWith('era-')

              return (
                <motion.div
                  key={ev.id}
                  onClick={() =>
                    isFallback ? onSelectFallback() : navigate(`/events/${ev.id}`)
                  }
                  whileHover={{
                    y: -8,
                    scale: isActive ? 1.07 : 1.01,
                    opacity: 1,
                    transition: { type: 'spring', stiffness: 420, damping: 24 },
                  }}
                  className={`group shrink-0 w-[260px] sm:w-[340px] md:w-[360px] cursor-pointer transition-opacity duration-300 will-change-transform ${
                    isActive ? 'scale-105 opacity-100' : 'scale-95 opacity-70 hover:opacity-100'
                  }`}
                >
                  {/* Top Era Hardware Node Badge */}
                  <div className="flex items-center justify-between mb-3 px-2">
                    <div>
                      <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.26em] text-[#fbbf24]">
                        {eraMeta.era}
                      </div>
                      <div className="font-mono text-[10px] text-white/60 group-hover:text-white/90 transition-colors">
                        {eraMeta.tech}
                      </div>
                    </div>
                    <div className="transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      <EraHardwareSvg idx={i % COMPUTE_ERAS.length} active={isActive} />
                    </div>
                  </div>

                  {/* Signal Bus Pin Node */}
                  <div className="flex items-center mb-4">
                    <div
                      className={`w-4 h-4 rounded-full border-2 transition-all duration-300 ${
                        isActive
                          ? 'bg-[#fbbf24] border-white scale-125 shadow-[0_0_18px_#fbbf24]'
                          : 'bg-[#07090d] border-white/40 group-hover:border-[#ef4444] group-hover:bg-[#ef4444] group-hover:shadow-[0_0_14px_#ef4444]'
                      }`}
                    />
                    <div className="h-[1px] flex-1 border-b border-dashed border-white/25 group-hover:border-[#fbbf24]/60 transition-colors ml-2" />
                  </div>

                  {/* Event Card */}
                  <div
                    className={`relative overflow-hidden rounded-2xl border p-5 sm:p-6 transition-all duration-300 ${
                      isActive
                        ? 'bg-[#121016] border-[#fbbf24]/70 shadow-[0_24px_70px_rgba(239,68,68,0.25)] group-hover:border-[#ef4444] group-hover:shadow-[0_26px_75px_rgba(220,38,38,0.38)]'
                        : 'bg-[#0b0e16] border-white/10 group-hover:bg-[#10141f] group-hover:border-[#ef4444]/75 group-hover:shadow-[0_22px_65px_rgba(220,38,38,0.28)]'
                    }`}
                  >
                    <div className="absolute top-0 left-0 right-0 h-[2px] group-hover:h-[3px] transition-all duration-300 bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent z-20" />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#ef4444]/15 -translate-x-[160%] group-hover:translate-x-[460%] transition-transform duration-700 ease-out z-10"
                    />
                    <div className="flex items-center justify-between gap-2 mb-3 font-mono text-[9.5px] uppercase tracking-widest">
                      <span className="text-[#ef4444] font-bold">{ev.date}</span>
                      <span className="px-2 py-0.5 rounded-full border border-white/15 group-hover:border-[#fbbf24]/50 group-hover:text-[#fbbf24] transition-colors text-white/75">
                        {ev.type}
                      </span>
                    </div>
                    <h3 className="font-['Montserrat'] font-black text-xl text-[#F4F1EA] group-hover:text-[#fbbf24] transition-colors mb-2">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-white/65 font-body leading-relaxed line-clamp-2 mb-4">
                      {ev.description}
                    </p>
                    <div className="flex items-center justify-between pt-3 border-t border-white/10 font-mono text-[9.5px] uppercase tracking-wider text-white/50">
                      <span className="truncate">{ev.location}</span>
                      <span className="text-[#fbbf24] font-bold shrink-0 inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                        {isFallback ? 'Browse Queue ↓' : 'Open Node →'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        </div>

        {/* Bottom Progress Indicator */}
        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-6 md:px-10 flex items-center justify-between font-mono text-[10px] text-white/55">
          <span>
            TIMELINE PROGRESS // <span ref={pctRef}>0%</span>
          </span>
          <span>KEEP SCROLLING ↓</span>
        </div>
      </div>
    </section>
  )
}

export default EventEvolutionTimeline
