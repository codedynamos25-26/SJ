import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import { api } from '../lib/api'
import { sortNewestFirst } from '../lib/sortByDate'
import PublicLayout from '../components/layouts/PublicLayout'
import { useAuth } from '../context/AuthContext'
import ScrollDuelArena from '../components/home/ScrollDuelArena'
import HolographicChallengeTicket from '../components/challenges/HolographicChallengeTicket'
import { DEMO_CHALLENGES, type ArenaChallenge } from '../data/fallbackArena'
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

  const { data: rawChallenges = DEMO_CHALLENGES, isLoading: isChallengesLoading } = useQuery<ArenaChallenge[]>({
    queryKey: ['challenges'],
    retry: false,
    queryFn: () =>
      api
        .get<ArenaChallenge[]>('/challenges', { timeout: 10000 })
        .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_CHALLENGES))
        .catch(() => DEMO_CHALLENGES),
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

          {/* 2. Active Operations / Current Sprints — Holographic Prism Arena UI */}
          <section
            ref={sprintsRef}
            id="sprints"
            className="relative py-20 md:py-28 px-4 sm:px-6 md:px-10 bg-[#07080d] border-t border-white/10 overflow-hidden"
          >
            {/* Atmospheric Iridescent Cyan / Cobalt / Magenta Backdrop Accents */}
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-[#00f9f8]/70 to-[#ff6bfe]/60 pointer-events-none" />
            <div className="absolute -top-32 left-1/4 w-96 h-96 bg-[#0081fd]/14 rounded-full blur-[140px] pointer-events-none" />
            <div className="absolute -bottom-32 right-1/4 w-96 h-96 bg-[#ff6bfe]/12 rounded-full blur-[140px] pointer-events-none" />
            <div
              className="absolute inset-0 opacity-[0.045] pointer-events-none"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(0,249,248,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(255,107,254,0.22) 1px, transparent 1px)',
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
                  <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-[#00f9f8]/25 mb-4">
                    <span className="w-2 h-2 rounded-full bg-[#00f9f8] animate-pulse shadow-[0_0_8px_#00f9f8]" />
                    <span className="text-[10px] font-mono tracking-[0.35em] text-[#e2e8f0] uppercase">
                      ARENA OPERATIONS // LIVE SPRINTS
                    </span>
                  </div>
                  <h2 className="font-['Orbitron'] text-4xl md:text-5xl font-black italic uppercase tracking-tight text-white">
                    Current{' '}
                    <span className="bg-gradient-to-r from-[#00f9f8] via-[#eef0bc] to-[#ff6bfe] bg-clip-text text-transparent">
                      Sprints
                    </span>
                  </h2>
                </div>
                <p className="text-sm text-[#cbd5e1] max-w-md leading-relaxed font-body border-l-2 border-[#00f9f8]/60 pl-4">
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
                <div className="rounded-2xl bg-[#0e131d]/90 backdrop-blur-xl p-12 flex flex-col justify-center items-center h-64 border border-white/10 text-center">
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
                  {challenges.slice(0, 3).map((ch, idx) => (
                    <HolographicChallengeTicket
                      key={ch.id}
                      challenge={ch}
                      index={idx}
                      user={user}
                      variant="home"
                      primaryLabelOverride="Accept Challenge"
                    />
                  ))}
                </div>
              )}

              <div className="mt-14 flex flex-wrap items-center justify-center gap-4">
                <Link
                  to="/challenges"
                  className="bg-gradient-to-r from-[#00f9f8] via-[#e2e8f0] to-[#ff6bfe] text-[#07080d] border border-white/40 px-9 py-4 rounded-xl text-xs font-black uppercase tracking-[0.24em] hover:brightness-110 active:scale-[0.98] transition-all shadow-[0_0_32px_rgba(0,249,248,0.28)] flex items-center gap-3"
                >
                  <span>View All Active Sprints</span>
                  <span>→</span>
                </Link>
                <Link
                  to="/events"
                  className="bg-white/[0.04] backdrop-blur-md border border-[#00f9f8]/35 px-9 py-4 rounded-xl text-xs font-black uppercase tracking-[0.24em] text-[#00f9f8] hover:border-[#00f9f8] hover:bg-[#00f9f8]/10 active:scale-[0.98] transition-all flex items-center gap-2.5"
                >
                  <span>Explore Events</span>
                  <span>→</span>
                </Link>
                <Link
                  to="/leaderboard"
                  className="bg-white/[0.04] backdrop-blur-md border border-white/20 px-9 py-4 rounded-xl text-xs font-black uppercase tracking-[0.24em] text-white hover:border-[#ff6bfe]/70 hover:text-[#f5d0fe] active:scale-[0.98] transition-all"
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
