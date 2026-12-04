import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { sortNewestFirst } from '../lib/sortByDate'

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard', 'Legendary'] as const
type Difficulty = typeof DIFFICULTIES[number]

const STATUS_FILTERS = ['All', 'Open', 'Closed'] as const
type StatusFilter = typeof STATUS_FILTERS[number]

interface Challenge {
  id: string
  title: string
  difficulty: string
  xp: number
  pool: number
  completions: number
  tags: string[]
  description: string
  requirements?: string[]
  timeline?: string[]
  prizes?: string[]
  status: string
  endsAt: string | null
  externalUrl?: string | null
  participants: number
  enrolledByMe: boolean
  image?: string | null
}

const diffStyle: Record<string, { text: string; border: string; bg: string; bar: string; icon: string }> = {
  Legendary: { text: 'text-[#fbbf24]', border: 'border-[#fbbf24]/50', bg: 'bg-[#fbbf24] text-[#07090d]', bar: 'from-[#fbbf24] via-[#d97706] to-transparent', icon: 'military_tech' },
  Hard:      { text: 'text-[#ef4444]', border: 'border-[#ef4444]/50', bg: 'bg-[#dc2626] text-white', bar: 'from-[#dc2626] via-[#ef4444] to-transparent', icon: 'terminal' },
  Medium:    { text: 'text-amber-300', border: 'border-amber-400/40', bg: 'bg-amber-500 text-[#07090d]', bar: 'from-amber-400 via-[#dc2626] to-transparent', icon: 'memory' },
  Easy:      { text: 'text-[#F4F1EA]', border: 'border-white/25', bg: 'bg-[#F4F1EA] text-[#07090d]', bar: 'from-[#F4F1EA] via-[#fbbf24] to-transparent', icon: 'code' },
}

const DEMO_CHALLENGES: Challenge[] = [
  {
    id: 'demo-ch-1',
    title: 'Zero-Latency Rate Limiter',
    difficulty: 'Legendary',
    xp: 2500,
    pool: 15000,
    completions: 14,
    tags: ['System Design', 'Distributed', 'Redis'],
    description: 'Architect a distributed token-bucket rate limiter sustaining 100k+ requests/sec with strict memory isolation.',
    status: 'Open',
    endsAt: null,
    participants: 68,
    enrolledByMe: false,
    image: '/demo/scene_2.webp',
  },
  {
    id: 'demo-ch-2',
    title: 'Graph Shortest-Path Engine',
    difficulty: 'Hard',
    xp: 1600,
    pool: 10000,
    completions: 29,
    tags: ['Algorithms', 'C++', 'Rust'],
    description: 'Optimize multi-source shortest path queries across dense weighted road networks under 200ms.',
    status: 'Open',
    endsAt: null,
    participants: 112,
    enrolledByMe: false,
    image: '/demo/scene_1.webp',
  },
  {
    id: 'demo-ch-3',
    title: 'Realtime Canvas Shader Duel',
    difficulty: 'Medium',
    xp: 950,
    pool: 5000,
    completions: 46,
    tags: ['WebGL', 'TypeScript', 'Canvas'],
    description: 'Build an interactive fluid-physics cursor & high-FPS procedural shader scene from scratch.',
    status: 'Open',
    endsAt: null,
    participants: 84,
    enrolledByMe: false,
    image: '/frames/seq_159.webp',
  },
]

const fetchChallenges = () =>
  api
    .get<Challenge[]>('/challenges', { timeout: 10000 })
    .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_CHALLENGES))
    .catch(() => DEMO_CHALLENGES)

const ChallengesPage = () => {
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty>('All')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)

  const { data: rawChallenges = [], isLoading } = useQuery({
    queryKey: ['challenges'],
    retry: false,
    queryFn: fetchChallenges,
  })

  const challenges = sortNewestFirst(rawChallenges, (c) => c.endsAt)

  const enrollMutation = useMutation({
    mutationFn: (challengeId: string) => api.post(`/challenges/${challengeId}/enroll`),
    onSuccess: (_, challengeId) => {
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
  })

  const handleEnroll = (challengeId: string) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/challenges' } } })
      return
    }
    enrollMutation.mutate(challengeId)
  }

  const filtered = challenges.filter((c) => {
    const diffMatch = difficultyFilter === 'All' || (c.difficulty || 'Medium') === difficultyFilter
    if (!diffMatch) return false

    if (statusFilter === 'All') return true
    return (c.status || 'Open') === statusFilter
  })

  return (
    <PublicLayout noTopPadding>
      {/* Header: Text div aligned straight at top */}
      <section className="pt-20 md:pt-7 pb-8 md:pb-10 px-4 sm:px-6 md:px-10 bg-[#07090d] border-b border-white/10 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(251,191,36,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.35) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(245,158,11,0.16) 0%, transparent 60%)',
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="max-w-3xl mx-auto relative z-10 text-center"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/[0.04] border border-amber-400/25 font-mono text-[10px] font-black tracking-[0.32em] text-[#fbbf24] uppercase mb-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#fbbf24] animate-pulse shadow-[0_0_8px_#fbbf24]" />
            ACTIVE ALGORITHMIC SPRINTS
          </div>
          <h1 className="group relative inline-block text-3xl sm:text-5xl md:text-6xl font-black italic uppercase tracking-tighter mb-3 font-['Orbitron'] text-[#F4F1EA] overflow-hidden px-3">
            <span>
              Arena <span className="text-[#fbbf24]">Challenges</span>
            </span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-[#fbbf24]/45 -translate-x-[180%] group-hover:translate-x-[700%] transition-transform duration-700 ease-in-out"
            />
          </h1>
          <motion.div
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="h-0.5 w-28 mx-auto bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent mb-3"
          />
          <p className="text-white/65 font-body max-w-xl mx-auto text-xs sm:text-sm md:text-base leading-relaxed">
            Prove your engineering dominance. Participate in sandbox engineering tasks, speed coding tournaments, and structural design sprints.
          </p>
        </motion.div>
      </section>

      {/* Floating Filters */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0f17] border border-white/10 px-4 md:px-6 py-3 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center gap-3">
          <AnimatedDropdown
            label="Status"
            value={statusFilter}
            options={STATUS_FILTERS}
            onChange={setStatusFilter}
          />

          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {DIFFICULTIES.map((d) => {
              const active = difficultyFilter === d
              return (
                <button
                  key={d}
                  onClick={() => setDifficultyFilter(d)}
                  className={`relative px-4 py-2 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-colors ${
                    active
                      ? 'text-white'
                      : 'border border-white/15 text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="challengesDifficultyPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#dc2626] shadow-[0_0_18px_rgba(220,38,38,0.4)] -z-10"
                    />
                  )}
                  <span className="relative z-10">{d}</span>
                </button>
              )
            })}
          </div>
          <div className="md:ml-auto flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-[#fbbf24]/80 uppercase tracking-widest">
              {filtered.length} shown
            </span>
          </div>
        </div>
      </motion.section>

      {/* Challenges Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[450px] rounded-2xl bg-[#0b0f17] border border-white/10 p-7 flex flex-col justify-between animate-pulse"
                >
                  <div className="h-44 rounded-xl bg-white/5" />
                  <div className="space-y-3">
                    <div className="h-5 w-3/4 bg-white/10 rounded" />
                    <div className="h-4 w-full bg-white/5 rounded" />
                  </div>
                  <div className="h-9 w-full bg-white/10 rounded-xl" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((c, idx) => (
                <ChallengeCard
                  key={c.id}
                  idx={idx}
                  c={c}
                  user={user}
                  handleEnroll={handleEnroll}
                  enrollMutation={enrollMutation}
                  onFullscreen={() => c.image && setLightbox({ img: c.image, label: c.title, tag: 'Challenge', year: c.difficulty })}
                />
              ))}
              {!isLoading && filtered.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="col-span-full relative rounded-2xl bg-[#0b0f17] border border-amber-400/20 p-12 flex flex-col items-center justify-center gap-3 text-center overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.6)]"
                >
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#fbbf24] via-[#dc2626] to-transparent" />
                  <span className="material-symbols-outlined text-4xl text-[#fbbf24]/75">terminal</span>
                  <h3 className="font-['Montserrat'] font-black uppercase text-lg text-[#F4F1EA]">
                    No Sprints Matching Filter
                  </h3>
                  <p className="font-mono text-white/55 text-xs uppercase tracking-wider">
                    Try another difficulty or status filter above — new duel sprints drop soon.
                  </p>
                </motion.div>
              )}
            </div>
          )}
        </div>
      </section>
      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <button
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
              onClick={() => setLightbox(null)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="max-w-6xl w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <img src={lightbox.img} alt={lightbox.label} className="w-full max-h-[85vh] object-contain rounded-xl border border-white/10" />
              <div className="mt-4 flex items-center gap-4">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#fbbf24]">{lightbox.tag} / {lightbox.year}</span>
                <span className="text-[#F4F1EA] font-['Montserrat'] font-bold uppercase text-sm">{lightbox.label}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicLayout>
  )
}

function ChallengeCard({
  c,
  idx,
  user,
  handleEnroll,
  enrollMutation,
  onFullscreen
}: {
  c: Challenge
  idx: number
  user: unknown
  handleEnroll: (id: string) => void
  enrollMutation: { isPending: boolean; variables?: string }
  onFullscreen: () => void
}) {
  const style = diffStyle[c.difficulty || 'Medium'] ?? diffStyle['Medium']
  const statusLabel = (c.status || 'Open').toUpperCase()
  const xpValue = Number(c.xp ?? 0)
  const poolValue = Number(c.pool ?? 0)
  const isClosed = (c.status || 'Open') === 'Closed'
  const isPending = enrollMutation.isPending && enrollMutation.variables === c.id

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.24), ease: 'easeOut' }}
      whileHover={
        isClosed
          ? { y: -3, transition: { type: 'spring', stiffness: 420, damping: 24, delay: 0 } }
          : { y: -6, transition: { type: 'spring', stiffness: 440, damping: 24, delay: 0 } }
      }
      className={`group relative rounded-2xl bg-[#0b0f17] border border-white/10 hover:border-[#fbbf24]/80 flex flex-col min-h-[455px] overflow-hidden shadow-[0_22px_65px_rgba(0,0,0,0.7)] hover:shadow-[0_26px_70px_rgba(245,158,11,0.24)] transition-colors transition-shadow duration-300 will-change-transform ${
        isClosed ? 'opacity-80 hover:opacity-100' : ''
      }`}
    >
      {/* Top Difficulty-Coded Laser Accent + Hover Katana Gleam */}
      <div className={`absolute top-0 left-0 right-0 h-[2px] group-hover:h-[3px] transition-all duration-300 bg-gradient-to-r ${style.bar} z-20`} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-28 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/25 to-[#fbbf24]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-10"
      />

      {/* Header Area */}
      <div className="h-48 relative overflow-hidden bg-[#07090d] border-b border-white/10">
        {c.image ? (
          <div className="w-full h-full relative">
            <img
              src={c.image}
              alt={c.title}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
            />
            <button
              onClick={(e) => { e.stopPropagation(); onFullscreen(); }}
              className="absolute top-3.5 left-3.5 z-20 w-8 h-8 rounded-lg flex items-center justify-center transition-all border bg-black/70 text-white/75 border-white/15 hover:border-[#fbbf24] hover:text-[#fbbf24] hover:scale-110"
              title="View Challenge Photo"
            >
              <span className="material-symbols-outlined text-sm">open_in_full</span>
            </button>
            <div className="absolute inset-0 bg-gradient-to-t from-[#0b0f17] via-transparent to-black/35 pointer-events-none" />
          </div>
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-6 font-mono overflow-hidden relative"
            style={{
              backgroundImage:
                'linear-gradient(rgba(251,191,36,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.07) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            <div className={`w-12 h-12 rounded-xl border ${style.border} bg-white/[0.03] flex items-center justify-center mb-3 group-hover:scale-110 group-hover:rotate-6 group-hover:border-[#fbbf24]/80 group-hover:bg-[#fbbf24]/15 group-hover:shadow-[0_0_20px_rgba(251,191,36,0.3)] transition-all duration-300`}>
              <span className={`material-symbols-outlined text-2xl ${style.text}`}>
                {style.icon}
              </span>
            </div>
            <div className="text-[9px] text-white/40 uppercase tracking-[0.28em] space-y-1 text-center">
              <div>CHALLENGE_NODE_{(c.id || '').slice(0, 4).toUpperCase()}</div>
              <div className={style.text}>DIFF: {(c.difficulty || 'MEDIUM').toUpperCase()}</div>
            </div>
          </div>
        )}

        <div className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-[0.18em] shadow-lg ${style.bg}`}>
          {c.difficulty || 'Medium'}
        </div>
      </div>

      {/* Content Area */}
      <div className="p-7 flex flex-col flex-1 justify-between">
        <div>
          <div className={`flex items-center justify-between gap-2 text-[10px] font-mono font-bold tracking-[0.22em] mb-3 ${style.text}`}>
            <span>● {statusLabel}</span>
            <span className="text-white/55">{c.participants} dynamites</span>
          </div>
          <Link to={`/challenges/${c.id}`} className="after:absolute after:inset-0 after:z-10">
            <h3 className="font-['Poppins'] text-xl font-extrabold uppercase text-[#F4F1EA] mb-2.5 leading-snug group-hover:text-[#fbbf24] transition-colors">
              {c.title}
            </h3>
          </Link>
          <p className="text-xs md:text-[13px] text-[#c6c8b0] mb-5 line-clamp-3 font-body leading-relaxed">{c.description}</p>

          {c.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-5">
              {c.tags.slice(0, 3).map((tag) => (
                <span key={tag} className="px-2 py-0.5 rounded-md text-[9px] font-mono uppercase tracking-wider bg-white/[0.04] border border-white/10 text-white/70">
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* Challenge Telemetry Specs */}
          <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3.5">
            <div className="bg-white/[0.03] rounded-lg px-3 py-2 border border-white/5">
              <div className="text-[9px] font-mono text-white/50 uppercase tracking-widest">XP Reward</div>
              <div className={`text-sm font-black font-mono mt-0.5 ${style.text}`}>+{xpValue.toLocaleString()}</div>
            </div>
            <div className="bg-white/[0.03] rounded-lg px-3 py-2 border border-white/5">
              <div className="text-[9px] font-mono text-white/50 uppercase tracking-widest">Prize Pool</div>
              <div className="text-sm font-black font-mono text-[#F4F1EA] mt-0.5">₹{poolValue.toLocaleString()}</div>
            </div>
          </div>

          {/* Action Button */}
          <button
            onClick={() => handleEnroll(c.id)}
            disabled={isClosed || isPending || c.enrolledByMe}
            className={`relative z-20 w-full py-3 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-200 ${
              isClosed
                ? 'bg-white/5 border border-white/10 text-white/40 cursor-not-allowed'
                : c.enrolledByMe
                ? 'bg-[#fbbf24]/15 border border-[#fbbf24]/50 text-[#fbbf24] cursor-default'
                : 'bg-[#F4F1EA] text-[#07090d] hover:bg-[#fbbf24] group-hover:shadow-[0_8px_24px_rgba(251,191,36,0.28)] active:scale-[0.98] cursor-pointer'
            }`}
          >
            <span>
              {isPending
                ? 'PROCESSING...'
                : isClosed
                ? 'SPRINT CLOSED'
                : c.enrolledByMe
                ? 'ENROLLED ✓'
                : user
                ? 'INITIALIZE SPRINT'
                : 'LOGIN TO INITIALIZE'}
            </span>
            {!isClosed && !c.enrolledByMe && <span className="transition-transform group-hover:translate-x-1">→</span>}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export default ChallengesPage
