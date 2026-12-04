import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../lib/api'
import { sortNewestFirst } from '../lib/sortByDate'
import PublicLayout from '../components/layouts/PublicLayout'
import { useAuth } from '../context/AuthContext'
import ScrollDuelArena from '../components/home/ScrollDuelArena'
import logoImg from '../assets/logo.jpeg'

const FALLING_BIT_STREAMS = Array.from({ length: 28 }, (_, i) => {
  const left = 2 + i * 3.55
  const duration = 1.15 + (i % 5) * 0.24
  const delay = -((i * 0.19) % 1.4)
  const chars = Array.from(
    { length: 7 },
    (__, j) => ((i * 7 + j * 3) % 2 === 0 ? '1' : '0')
  )
  const tone =
    i % 7 === 0
      ? 'text-[#fbbf24]/85'
      : i % 3 === 0
        ? 'text-primary/80'
        : 'text-white/45'
  return { id: i, left, duration, delay, chars, tone }
})

interface HomeStats {
  totalUsers: number
  totalEvents: number
  totalChallenges: number
  totalProjects: number
}

interface Challenge {
  id: string
  title: string
  difficulty: string
  xp: number
  participants: number
  pool: number
  description: string
}

const DIFFICULTY_ACCENT: Record<string, string> = {
  Legendary: 'text-primary border-primary/40 bg-primary/10',
  Hard: 'text-error border-error/40 bg-error/10',
  Medium: 'text-secondary border-secondary/40 bg-secondary/10',
  Easy: 'text-tertiary-fixed border-tertiary-fixed/40 bg-tertiary-fixed/10',
}

const DEMO_SPRINTS: Challenge[] = [
  {
    id: 'demo-ch-1',
    title: 'Zero-Latency Rate Limiter',
    difficulty: 'Legendary',
    xp: 2500,
    participants: 68,
    pool: 15000,
    description: 'Architect a distributed token-bucket rate limiter sustaining 100k+ requests/sec with strict memory isolation.',
  },
  {
    id: 'demo-ch-2',
    title: 'Graph Shortest-Path Engine',
    difficulty: 'Hard',
    xp: 1600,
    participants: 112,
    pool: 10000,
    description: 'Optimize multi-source shortest path queries across dense weighted road networks under 200ms.',
  },
  {
    id: 'demo-ch-3',
    title: 'Realtime Canvas Shader Duel',
    difficulty: 'Medium',
    xp: 950,
    participants: 84,
    pool: 5000,
    description: 'Build an interactive fluid-physics cursor & high-FPS procedural shader scene from scratch.',
  },
]

const HomePage = () => {
  const { user } = useAuth()
  const sprintsRef = useRef<HTMLElement | null>(null)
  const [showSplash, setShowSplash] = useState(true)
  const [isZooming, setIsZooming] = useState(false)

  useEffect(() => {
    const zoomTimer = setTimeout(() => setIsZooming(true), 950)
    const hideTimer = setTimeout(() => setShowSplash(false), 1500)
    return () => {
      clearTimeout(zoomTimer)
      clearTimeout(hideTimer)
    }
  }, [])

  const {
    data: stats = {
      totalUsers: 240,
      totalEvents: 18,
      totalChallenges: 32,
      totalProjects: 24,
    },
  } = useQuery<HomeStats>({
    queryKey: ['homeStats'],
    retry: false,
    queryFn: () =>
      api
        .get<HomeStats>('/stats/home', { timeout: 10000 })
        .then((r) => r.data)
        .catch(() => ({
          totalUsers: 240,
          totalEvents: 18,
          totalChallenges: 32,
          totalProjects: 24,
        })),
  })

  const { data: rawChallenges = DEMO_SPRINTS, isLoading: isChallengesLoading } = useQuery<Challenge[]>({
    queryKey: ['challenges'],
    retry: false,
    queryFn: () =>
      api
        .get<Challenge[]>('/challenges', { timeout: 10000 })
        .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_SPRINTS))
        .catch(() => DEMO_SPRINTS),
  })
  const challenges = sortNewestFirst(rawChallenges)

  const scrollToSprints = () => {
    sprintsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      {/* Zoom-Out Brand Intro Overlay */}
      <AnimatePresence>
        {showSplash && (
          <motion.div
            initial={{ opacity: 1 }}
            animate={{ opacity: isZooming ? 0 : 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55, ease: [0.6, 0.05, -0.01, 0.9] }}
            className={`fixed inset-0 z-[9999] bg-[#07090d] flex flex-col items-center justify-center overflow-hidden ${isZooming ? 'pointer-events-none' : ''
              }`}
          >
            <div
              className="absolute inset-0 opacity-[0.06] pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(211,239,87,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(211,239,87,0.14) 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }}
            />
            <motion.div
              animate={{ scale: [0.8, 2.5], opacity: [0.35, 0] }}
              transition={{ repeat: Infinity, duration: 2.8, ease: 'easeOut' }}
              className="absolute w-60 h-60 border border-primary/25 rounded-full pointer-events-none"
            />
            <motion.div
              animate={{ scale: [0.8, 3.4], opacity: [0.2, 0] }}
              transition={{ repeat: Infinity, duration: 4, ease: 'easeOut', delay: 1.2 }}
              className="absolute w-60 h-60 border border-primary/15 rounded-full pointer-events-none"
            />
            <div className="scanline" />

            {/* Falling Binary Bits Rain during Page Load */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
              {FALLING_BIT_STREAMS.map((stream) => (
                <div
                  key={stream.id}
                  className={`absolute top-0 flex flex-col items-center gap-1.5 font-mono text-[11px] sm:text-xs font-bold leading-none select-none will-change-transform ${stream.tone}`}
                  style={{
                    left: `${stream.left}%`,
                    animation: `fallBit ${stream.duration}s linear ${stream.delay}s infinite`,
                  }}
                >
                  {stream.chars.map((bit, idx) => (
                    <span
                      key={idx}
                      style={{ opacity: Math.max(0.2, 1 - idx * 0.12) }}
                    >
                      {bit}
                    </span>
                  ))}
                </div>
              ))}
            </div>

            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{
                scale: isZooming ? 18 : 1,
                opacity: isZooming ? 0 : 1,
              }}
              transition={{
                duration: isZooming ? 0.55 : 0.45,
                ease: isZooming ? [0.6, 0.05, -0.01, 0.9] : 'easeOut',
              }}
              className="text-center relative z-10 flex flex-col items-center max-w-sm px-6"
            >
              <div className="relative mb-6">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
                  className="absolute -inset-4 rounded-full border border-dashed border-primary/35"
                />
                <motion.div
                  animate={{ rotate: -360 }}
                  transition={{ repeat: Infinity, duration: 12, ease: 'linear' }}
                  className="absolute -inset-2 rounded-full border border-dotted border-white/15"
                />
                <div className="w-36 h-36 rounded-full border border-white/20 overflow-hidden shadow-2xl p-1.5 bg-black/50">
                  <img
                    src={logoImg}
                    alt="Code Dynamos Logo"
                    className="w-full h-full object-cover rounded-full logo-color"
                  />
                </div>
              </div>

              <h2 className="font-['Orbitron'] font-black text-2xl md:text-3xl tracking-wider text-white uppercase italic">
                CODE DYNAMOS
              </h2>
              <div className="font-mono text-[9px] text-primary uppercase tracking-[0.3em] mt-2 flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-primary rounded-full animate-pulse" />
                CMR University • Code Dynamos
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <PublicLayout fullBleed>
        <main className="relative bg-[#07090d]">
          {/* 1. Scroll-Driven High-Res Duel Arena (with Wrap-Up Legacy integrated into scroll cards) */}
          <ScrollDuelArena
            stats={stats}
            isAuthenticated={Boolean(user)}
            onExploreSprints={scrollToSprints}
          />

          {/* 2. Active Operations / Current Sprints — Redesigned Cyber Obsidian Arena UI */}
          <section
            ref={sprintsRef}
            id="sprints"
            className="relative py-20 md:py-28 px-4 sm:px-6 md:px-10 bg-[#080a10] border-t border-white/10 overflow-hidden"
          >
            {/* Atmospheric Crimson & Amber Backdrop Accents */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#ef4444]/65 to-transparent pointer-events-none" />
            <div className="absolute -top-32 left-1/4 w-96 h-96 bg-[#dc2626]/10 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute -bottom-32 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[140px] pointer-events-none" />
            <div
              className="absolute inset-0 opacity-[0.035] pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.22) 1px, transparent 1px)',
                backgroundSize: '48px 48px',
              }}
            />

            <div className="max-w-[1440px] mx-auto relative z-10">
              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
              >
                <div>
                  <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 mb-4">
                    <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse shadow-[0_0_8px_#ef4444]" />
                    <span className="text-[10px] font-mono tracking-[0.35em] text-white/85 uppercase">
                      ARENA OPERATIONS // LIVE SPRINTS
                    </span>
                  </div>
                  <h2 className="font-['Orbitron'] text-4xl md:text-5xl font-black italic uppercase tracking-tight text-[#F4F1EA]">
                    Current <span className="text-[#fbbf24]">Sprints</span>
                  </h2>
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6, ease: 'easeOut' }}
                    className="h-1 w-28 bg-gradient-to-r from-[#fbbf24] via-[#dc2626] to-transparent mt-4 origin-left"
                  />
                </div>
                <p className="text-sm text-on-surface-variant max-w-md leading-relaxed font-body border-l-2 border-[#ef4444]/60 pl-4">
                  Step into the arena. Pick an active sprint, engineer your solution under constraint, and climb the Code Dynamos leaderboard.
                </p>
              </motion.div>

              {isChallengesLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="h-72 rounded-2xl bg-[#0e131d] border border-white/10 p-8 flex flex-col justify-between animate-pulse"
                    >
                      <div className="h-3 w-28 bg-white/10 rounded" />
                      <div className="space-y-3">
                        <div className="h-6 w-3/4 bg-white/10 rounded" />
                        <div className="h-4 w-full bg-white/5 rounded" />
                      </div>
                      <div className="h-10 w-full bg-white/10 rounded-xl" />
                    </div>
                  ))}
                </div>
              ) : challenges.length === 0 ? (
                <div className="rounded-2xl bg-[#0e131d] p-12 flex flex-col justify-center items-center h-64 border border-white/10 text-center">
                  <span className="material-symbols-outlined text-4xl text-primary/70 mb-3">
                    terminal
                  </span>
                  <h3 className="text-lg font-black uppercase tracking-widest text-white mb-1">
                    No Active Sprints Right Now
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Check upcoming events or register to get notified when the next duel opens.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 items-stretch">
                  {challenges.slice(0, 3).map((ch, idx) => {
                    const badgeStyle =
                      DIFFICULTY_ACCENT[ch.difficulty] ||
                      'text-primary border-primary/40 bg-primary/10'
                    const borderGradient =
                      ch.difficulty === 'Legendary'
                        ? 'from-[#fbbf24]/80 via-primary/70 to-white/15'
                        : ch.difficulty === 'Hard'
                          ? 'from-[#ef4444]/85 via-[#fbbf24]/60 to-white/15'
                          : 'from-secondary/80 via-primary/70 to-white/15'
                    const glowColor =
                      ch.difficulty === 'Legendary'
                        ? 'rgba(251,191,36,0.22)'
                        : ch.difficulty === 'Hard'
                          ? 'rgba(239,68,68,0.22)'
                          : 'rgba(116,250,203,0.18)'
                    const sprintUrl = ch.id.startsWith('demo-') ? '/challenges' : `/challenges/${ch.id}`

                    return (
                      <motion.div
                        key={ch.id}
                        initial={{ opacity: 0, y: 24 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.2 }}
                        transition={{ duration: 0.45, delay: idx * 0.08 }}
                        whileHover={{ y: -6, transition: { type: 'spring', stiffness: 420, damping: 24, delay: 0 } }}
                        style={{
                          clipPath:
                            'polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))',
                        }}
                        className={`p-[1.5px] bg-gradient-to-br ${borderGradient} group transition-colors duration-300 will-change-transform`}
                      >
                        <div
                          style={{
                            clipPath:
                              'polygon(0 0, calc(100% - 19px) 0, 100% 19px, 100% 100%, 19px 100%, 0 calc(100% - 19px))',
                            boxShadow: `0 24px 60px ${glowColor}`,
                          }}
                          className="relative bg-[#0c1018] h-full p-7 flex flex-col justify-between overflow-hidden"
                        >
                          {/* Subtle Diagonal Circuit Sheen + Katana Slash Gleam */}
                          <div
                            className="absolute inset-0 opacity-[0.04] group-hover:opacity-[0.08] transition-opacity pointer-events-none"
                            style={{
                              backgroundImage:
                                'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)',
                              backgroundSize: '18px 18px',
                            }}
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#fbbf24]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-10"
                          />
                          <div
                            className="absolute -right-14 -top-14 w-44 h-44 rounded-full pointer-events-none"
                            style={{ background: 'radial-gradient(circle, rgba(211,239,87,0.10) 0%, transparent 70%)' }}
                          />

                          <div className="relative">
                            {/* Top Telemetry Header */}
                            <div className="flex items-center justify-between gap-2 pb-4 mb-5 border-b border-white/10">
                              <div className="flex items-center gap-2.5">
                                <span className="font-mono text-[10px] font-bold tracking-[0.22em] text-white/45">
                                  SPRINT // 0{idx + 1}
                                </span>
                                <span
                                  className={`inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-[0.18em] px-2.5 py-0.5 rounded-full border ${badgeStyle}`}
                                >
                                  <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
                                  {ch.difficulty}
                                </span>
                              </div>
                              <div className="inline-flex items-center gap-1 bg-primary/12 border border-primary/35 px-2.5 py-1 rounded-md">
                                <span className="material-symbols-outlined text-[13px] text-primary">bolt</span>
                                <span className="text-[11px] font-mono font-black text-primary">
                                  +{ch.xp} XP
                                </span>
                              </div>
                            </div>

                            <h3 className="font-['Orbitron'] text-lg sm:text-xl font-black uppercase tracking-tight text-white mb-3 group-hover:text-primary transition-colors leading-snug">
                              {ch.title}
                            </h3>
                            <p className="text-xs sm:text-sm text-[#c6c8b0]/85 leading-relaxed line-clamp-3 mb-6 font-body">
                              {ch.description}
                            </p>
                          </div>

                          <div className="relative space-y-4">
                            {/* Split Arena Telemetry Bar */}
                            <div className="grid grid-cols-2 rounded-xl bg-black/45 border border-white/10 divide-x divide-white/10 overflow-hidden">
                              <div className="px-3.5 py-2.5 flex items-center gap-2.5">
                                <span className="material-symbols-outlined text-base text-white/55">groups</span>
                                <div>
                                  <div className="font-mono text-xs font-bold text-white leading-none">
                                    {ch.participants}
                                  </div>
                                  <div className="font-mono text-[8.5px] uppercase tracking-widest text-white/45 mt-1">
                                    Builders
                                  </div>
                                </div>
                              </div>
                              <div className="px-3.5 py-2.5 flex items-center gap-2.5">
                                <span className="material-symbols-outlined text-base text-amber-400">emoji_events</span>
                                <div>
                                  <div className="font-mono text-xs font-black text-amber-300 leading-none">
                                    ₹{Math.round(ch.pool / 1000)}K
                                  </div>
                                  <div className="font-mono text-[8.5px] uppercase tracking-widest text-white/45 mt-1">
                                    Prize Pool
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Chamfered Kinetic Launch Button */}
                            <Link
                              to={sprintUrl}
                              className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-white/[0.08] to-white/[0.03] border border-white/15 group-hover:from-primary group-hover:to-[#bef264] group-hover:text-[#090b10] group-hover:border-primary flex items-center justify-between text-[11px] font-black uppercase tracking-[0.22em] text-white transition-all duration-300 shadow-lg"
                            >
                              <span>Accept Challenge</span>
                              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-white/10 group-hover:bg-black/15 group-hover:translate-x-1 transition-all">
                                →
                              </span>
                            </Link>
                          </div>
                        </div>
                      </motion.div>
                    )
                  })}
                </div>
              )}

              <div className="mt-14 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/challenges"
                  className="bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#b91c1c] text-white border border-red-300/40 px-9 py-4 rounded-xl text-xs font-black uppercase tracking-[0.24em] hover:brightness-115 active:scale-[0.98] transition-all shadow-[0_0_32px_rgba(220,38,38,0.45)] flex items-center gap-3"
                >
                  <span>View All Active Sprints</span>
                  <span>→</span>
                </Link>
                <Link
                  to="/leaderboard"
                  className="bg-white/[0.04] backdrop-blur-md border border-white/20 px-9 py-4 rounded-xl text-xs font-black uppercase tracking-[0.24em] text-white hover:border-amber-400/70 hover:text-amber-300 active:scale-[0.98] transition-all"
                >
                  View Leaderboard
                </Link>
              </div>
            </div>
          </section>
        </main>
      </PublicLayout>
    </>
  )
}

export default HomePage
