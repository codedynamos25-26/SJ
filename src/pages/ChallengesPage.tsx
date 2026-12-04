import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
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

const diffStyle: Record<string, { text: string; border: string; bg: string; icon: string }> = {
  Legendary: { text: 'text-[#fbbf24]', border: 'border-[#fbbf24]', bg: 'bg-[#fbbf24] text-[#07090d]', icon: 'military_tech' },
  Hard:      { text: 'text-[#ef4444]', border: 'border-[#ef4444]', bg: 'bg-[#dc2626] text-white', icon: 'terminal' },
  Medium:    { text: 'text-orange-400', border: 'border-orange-400', bg: 'bg-orange-500 text-white', icon: 'memory' },
  Easy:      { text: 'text-[#F4F1EA]', border: 'border-[#F4F1EA]', bg: 'bg-[#F4F1EA] text-[#07090d]', icon: 'code' },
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
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(245,158,11,0.16) 0%, transparent 60%)',
          }}
        />
        <div className="max-w-3xl mx-auto relative z-10 text-center">
          <div className="text-[10px] font-black tracking-[0.42em] text-[#fbbf24] uppercase mb-1.5 font-['Space_Mono']">
            ACTIVE ALGORITHMIC SPRINTS
          </div>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black italic uppercase tracking-tighter mb-3 font-['Orbitron'] text-[#F4F1EA]">
            Challenges
          </h1>
          <div className="h-0.5 w-28 mx-auto bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent mb-3" />
          <p className="text-white/65 font-body max-w-xl mx-auto text-xs sm:text-sm md:text-base leading-relaxed">
            Prove your engineering dominance. Participate in sandbox engineering tasks, speed coding tournaments, and structural design sprints.
          </p>
        </div>
      </section>

      {/* Floating Filters */}
      <section className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0f17]/92 backdrop-blur-xl border border-white/10 px-4 md:px-6 py-3 shadow-2xl">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center gap-3">
          <AnimatedDropdown
            label="Status"
            value={statusFilter}
            options={STATUS_FILTERS}
            onChange={setStatusFilter}
          />

          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {DIFFICULTIES.map((d) => (
              <button
                key={d}
                onClick={() => setDifficultyFilter(d)}
                className={`px-4 py-2 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-all ${
                  difficultyFilter === d
                    ? 'bg-[#dc2626] text-white shadow-[0_0_18px_rgba(220,38,38,0.4)]'
                    : 'border border-white/15 text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <div className="md:ml-auto flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-white/45 uppercase tracking-widest">
              {filtered.length} shown
            </span>
          </div>
        </div>
      </section>

      {/* Challenges Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <span className="font-pixel text-primary text-sm animate-pulse">LOADING SPRINTS...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((c) => (
                <ChallengeCard
                  key={c.id}
                  c={c}
                  user={user}
                  handleEnroll={handleEnroll}
                  enrollMutation={enrollMutation}
                  onFullscreen={() => setLightbox({ img: c.image!, label: c.title, tag: 'Challenge', year: c.difficulty })}
                />
              ))}
              {!isLoading && filtered.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center h-48 gap-3 text-center">
                  <span className="material-symbols-outlined text-4xl text-white/20">terminal_off</span>
                  <p className="font-mono text-on-surface-variant text-sm">No active sprints matching filter query.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[200] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            className="absolute top-6 right-6 w-10 h-10 border border-white/20 flex items-center justify-center text-white hover:border-primary hover:text-primary transition-colors"
            onClick={() => setLightbox(null)}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
          <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()}>
            <img src={lightbox.img} alt={lightbox.label} className="w-full max-h-[85vh] object-contain" />
            <div className="mt-4 flex items-center gap-4">
              <span className="text-[10px] font-mono font-black uppercase tracking-widest text-primary">{lightbox.tag} / {lightbox.year}</span>
              <span className="text-white font-headline font-bold uppercase text-sm">{lightbox.label}</span>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  )
}

function ChallengeCard({
  c,
  user,
  handleEnroll,
  enrollMutation,
  onFullscreen
}: {
  c: Challenge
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
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 420, damping: 24 } }}
      className={`lab-panel technical-border group flex flex-col relative min-h-[450px] border-t-4 ${style.border} shadow-[0_22px_55px_rgba(0,0,0,0.65)] overflow-hidden transition-colors duration-300 will-change-transform ${isClosed ? 'grayscale opacity-80 hover:grayscale-0 hover:opacity-100' : ''}`}
    >
      {/* Katana Diagonal Gleam Sweep on Hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#fbbf24]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-20"
      />
      {/* Header Area */}
      <div className="h-48 relative overflow-hidden transition-all duration-500 bg-black/40 border-b border-white/5">
        {c.image ? (
          <div className="w-full h-full relative group/img">
            <img 
              src={c.image} 
              alt={c.title} 
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-110" 
            />
            {/* Full Image Button */}
            <button 
              onClick={(e) => { e.stopPropagation(); onFullscreen(); }}
              className="absolute top-4 left-4 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all border bg-black/60 text-white/60 border-white/15 hover:border-primary hover:text-primary hover:scale-110"
              title="View Challenge Photo"
            >
              <span className="material-symbols-outlined text-sm">open_in_full</span>
            </button>
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent pointer-events-none" />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0a0a0a] p-6 font-mono overflow-hidden">
            <span className={`material-symbols-outlined text-4xl mb-2 group-hover:scale-110 transition-transform duration-500 ${style.text}`}>
              {style.icon}
            </span>
            <div className="text-[7px] text-white/20 uppercase tracking-[0.4em] space-y-1 w-full text-center opacity-50">
              <div>CHALLENGE_NODE_{(c.id || '').slice(0, 4).toUpperCase()}</div>
              <div className={style.text}>DIFF: {(c.difficulty || 'MEDIUM').toUpperCase()}</div>
            </div>
          </div>
        )}

        <div className={`absolute top-0 right-0 px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-widest ${style.bg}`}>
          {c.difficulty || 'Medium'}
        </div>
      </div>

      {/* Content Area */}
      <div className="p-8 flex flex-col flex-1 border-t border-white/5">
        <div className={`text-[10px] font-mono font-bold tracking-[0.3em] mb-3 ${style.text}`}>
          {statusLabel} · XP: +{xpValue.toLocaleString()} · POOL: ₹{poolValue.toLocaleString()}
        </div>
        <Link to={`/challenges/${c.id}`} className="after:absolute after:inset-0">
          <h3 className="text-xl font-black uppercase mb-3 leading-tight group-hover:text-primary transition-colors">
            {c.title}
          </h3>
        </Link>
        <p className="text-sm text-on-surface-variant mb-5 line-clamp-3 font-body leading-relaxed">{c.description}</p>

        {c.tags?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-5">
            {c.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="px-2 py-0.5 text-[9px] font-mono uppercase tracking-wider bg-white/5 border border-white/10 text-white/70">
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Challenge Specs */}
        <div className="grid grid-cols-2 gap-4 mb-6 border-y border-white/5 py-4 mt-auto">
          <div>
            <div className="text-[9px] font-mono text-on-surface-variant uppercase tracking-widest">XP Reward</div>
            <div className={`text-sm font-black font-mono ${style.text}`}>+{xpValue.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-[9px] font-mono text-on-surface-variant uppercase tracking-widest">Prize Pool</div>
            <div className="text-sm font-black font-mono text-white">₹{poolValue.toLocaleString()}</div>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={() => handleEnroll(c.id)}
          disabled={isClosed || isPending || c.enrolledByMe}
          className={`text-[10px] font-mono font-black uppercase tracking-[0.2em] flex items-center gap-3 transition-colors ${
            isClosed || c.enrolledByMe
              ? 'text-on-surface-variant cursor-not-allowed'
              : 'text-primary hover:text-white cursor-pointer relative z-10'
          }`}
        >
          {isPending
            ? 'PROCESSING...'
            : isClosed
            ? 'SPRINT CLOSED'
            : c.enrolledByMe
            ? 'ENROLLED'
            : user
            ? 'INITIALIZE SPRINT'
            : 'LOGIN TO INITIALIZE'}
          {!isClosed && !c.enrolledByMe && <span className="w-6 h-[1px] bg-current inline-block" />}
        </button>
      </div>
    </motion.div>
  )
}

export default ChallengesPage
