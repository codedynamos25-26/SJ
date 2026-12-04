import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { sortNewestFirst } from '../lib/sortByDate'
import {
  DEMO_CHALLENGES,
  formatCountdown,
  type ArenaChallenge,
} from '../data/fallbackArena'

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard', 'Legendary'] as const
type Difficulty = typeof DIFFICULTIES[number]

const STATUS_FILTERS = ['All', 'Open', 'Closed'] as const
type StatusFilter = typeof STATUS_FILTERS[number]

const SORT_OPTIONS = ['Newest', 'Highest XP', 'Highest Prize', 'Most Active'] as const
type SortOption = typeof SORT_OPTIONS[number]

const diffStyle: Record<
  string,
  { text: string; border: string; frame: string; bg: string; icon: string }
> = {
  Legendary: {
    text: 'text-[#fbbf24]',
    border: 'border-[#fbbf24]/50',
    frame:
      'from-[#fbbf24]/85 via-[#d97706]/55 to-white/15 group-hover:from-[#fbbf24] group-hover:via-[#ef4444]/80 group-hover:to-white/30',
    bg: 'bg-[#fbbf24] text-[#07090d]',
    icon: 'military_tech',
  },
  Hard: {
    text: 'text-[#ef4444]',
    border: 'border-[#ef4444]/50',
    frame:
      'from-[#ef4444]/85 via-[#dc2626]/55 to-white/15 group-hover:from-[#ef4444] group-hover:via-[#fbbf24]/80 group-hover:to-white/30',
    bg: 'bg-[#dc2626] text-white',
    icon: 'terminal',
  },
  Medium: {
    text: 'text-amber-300',
    border: 'border-amber-400/40',
    frame:
      'from-amber-400/75 via-[#dc2626]/45 to-white/15 group-hover:from-amber-300 group-hover:via-[#fbbf24]/70 group-hover:to-white/30',
    bg: 'bg-amber-500 text-[#07090d]',
    icon: 'memory',
  },
  Easy: {
    text: 'text-emerald-300',
    border: 'border-emerald-400/40',
    frame:
      'from-emerald-400/75 via-[#fbbf24]/40 to-white/15 group-hover:from-emerald-300 group-hover:via-[#fbbf24]/70 group-hover:to-white/30',
    bg: 'bg-emerald-400 text-[#07090d]',
    icon: 'code',
  },
}

const fetchChallenges = () =>
  api
    .get<ArenaChallenge[]>('/challenges', { timeout: 10000 })
    .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_CHALLENGES))
    .catch(() => DEMO_CHALLENGES)

const ChallengesPage = () => {
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty>('All')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [sortBy, setSortBy] = useState<SortOption>('Newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)

  const { data: rawChallenges = [], isLoading } = useQuery({
    queryKey: ['challenges'],
    retry: false,
    refetchInterval: 45_000,
    queryFn: fetchChallenges,
  })

  const challenges = useMemo(
    () => sortNewestFirst(rawChallenges, (c) => c.endsAt),
    [rawChallenges],
  )

  const enrollMutation = useMutation({
    mutationFn: (challengeId: string) => api.post<{ xpAwarded?: number }>(`/challenges/${challengeId}/enroll`),
    onSuccess: (res, challengeId) => {
      const xp = res.data?.xpAwarded
      setNotice({
        type: 'ok',
        text: xp && xp > 0 ? `Sprint initialized! +${xp} XP awarded.` : 'Sprint initialized! Good luck in the arena.',
      })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || 'Could not initialize sprint. Please try again.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const unenrollMutation = useMutation({
    mutationFn: (challengeId: string) => api.delete(`/challenges/${challengeId}/enroll`),
    onSuccess: (_, challengeId) => {
      setNotice({ type: 'ok', text: 'Sprint enrollment cancelled.' })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || 'Could not cancel sprint enrollment.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const handleEnroll = (c: ArenaChallenge) => {
    if (c.id.startsWith('demo-')) {
      navigate(`/challenges/${c.id}`)
      return
    }
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/challenges' } } })
      return
    }
    if (c.enrolledByMe) {
      unenrollMutation.mutate(c.id)
      return
    }
    enrollMutation.mutate(c.id)
  }

  const telemetry = useMemo(() => {
    let openSprints = 0
    let totalPool = 0
    let totalXp = 0
    let activeBuilders = 0
    for (const c of challenges) {
      if ((c.status || 'Open') !== 'Closed') openSprints += 1
      totalPool += Number(c.pool || 0)
      totalXp += Number(c.xp || 0)
      activeBuilders += Number(c.participants || 0)
    }
    return { openSprints, totalPool, totalXp, activeBuilders }
  }, [challenges])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = challenges.filter((c) => {
      const diffMatch = difficultyFilter === 'All' || (c.difficulty || 'Medium') === difficultyFilter
      if (!diffMatch) return false

      if (statusFilter !== 'All' && (c.status || 'Open') !== statusFilter) return false

      if (!q) return true
      return (
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.difficulty || '').toLowerCase().includes(q) ||
        (c.tags || []).some((t) => t.toLowerCase().includes(q))
      )
    })

    if (sortBy === 'Highest XP') {
      return [...list].sort((a, b) => Number(b.xp || 0) - Number(a.xp || 0))
    }
    if (sortBy === 'Highest Prize') {
      return [...list].sort((a, b) => Number(b.pool || 0) - Number(a.pool || 0))
    }
    if (sortBy === 'Most Active') {
      return [...list].sort((a, b) => Number(b.participants || 0) - Number(a.participants || 0))
    }
    return list
  }, [challenges, difficultyFilter, statusFilter, sortBy, searchQuery])

  const resetFilters = () => {
    setDifficultyFilter('All')
    setStatusFilter('All')
    setSortBy('Newest')
    setSearchQuery('')
  }

  return (
    <PublicLayout noTopPadding>
      {/* Hero + Live Arena Telemetry */}
      <section className="pt-20 md:pt-24 pb-10 md:pb-12 px-4 sm:px-6 md:px-10 bg-[#07090d] border-b border-white/10 relative overflow-hidden">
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
          className="max-w-[1440px] mx-auto relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8"
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.04] border border-amber-400/25 font-mono text-[10px] font-black tracking-[0.32em] text-[#fbbf24] uppercase mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#fbbf24] animate-pulse shadow-[0_0_8px_#fbbf24]" />
              ACTIVE ALGORITHMIC SPRINTS
            </div>
            <h1 className="group relative inline-block text-3xl sm:text-5xl md:text-6xl font-black italic uppercase tracking-tighter mb-3 font-['Orbitron'] text-[#F4F1EA] overflow-hidden pr-3">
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
              className="h-1 w-28 bg-gradient-to-r from-[#fbbf24] via-[#dc2626] to-transparent mb-4 origin-left"
            />
            <p className="text-white/65 font-body max-w-xl text-xs sm:text-sm md:text-base leading-relaxed">
              Prove your engineering dominance. Tackle distributed systems bounties, high-speed algorithmic tournaments, and procedural engineering sprints.
            </p>
          </div>

          {/* Live Telemetry Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl bg-[#0b0f17] border border-white/10 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/45">Open Sprints</div>
              <div className="font-['Orbitron'] text-xl font-black text-emerald-400 mt-1">{telemetry.openSprints}</div>
            </div>
            <div className="rounded-xl bg-[#0b0f17] border border-[#fbbf24]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#fbbf24]">XP Pool</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#fbbf24] mt-1">+{telemetry.totalXp.toLocaleString()}</div>
            </div>
            <div className="rounded-xl bg-[#0b0f17] border border-[#ef4444]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#ef4444]">Prize Pool</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#F4F1EA] mt-1">₹{Math.round(telemetry.totalPool / 1000)}K</div>
            </div>
            <div className="rounded-xl bg-[#0b0f17] border border-white/10 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/45">Dynamites</div>
              <div className="font-['Orbitron'] text-xl font-black text-white mt-1">{telemetry.activeBuilders}</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Action Toast */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed bottom-6 right-6 z-[90] max-w-sm rounded-xl border px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.85)] bg-[#0b0f17] flex items-center gap-3"
            style={{ borderColor: notice.type === 'ok' ? 'rgba(251,191,36,0.6)' : 'rgba(239,68,68,0.7)' }}
          >
            <span className={`material-symbols-outlined text-lg ${notice.type === 'ok' ? 'text-[#fbbf24]' : 'text-[#ef4444]'}`}>
              {notice.type === 'ok' ? 'bolt' : 'error'}
            </span>
            <span className="font-mono text-xs text-[#F4F1EA]">{notice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Search + Filter Dock */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0f17]/95 backdrop-blur-md border border-white/10 px-4 md:px-6 py-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Live Search */}
            <div className="relative flex-1 lg:max-w-xs">
              <span className="material-symbols-outlined text-base text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search sprints, tags, tech..."
                className="w-full bg-white/[0.04] border border-white/10 focus:border-[#fbbf24]/70 rounded-full pl-10 pr-9 py-2 text-xs font-mono text-[#F4F1EA] placeholder:text-white/35 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                  aria-label="Clear search"
                >
                  <span className="material-symbols-outlined text-sm">close</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <AnimatedDropdown
                label="Status"
                value={statusFilter}
                options={STATUS_FILTERS}
                onChange={setStatusFilter}
              />
              <AnimatedDropdown
                label="Sort"
                value={sortBy}
                options={SORT_OPTIONS}
                onChange={setSortBy}
              />
            </div>

            <div className="lg:ml-auto flex items-center gap-3 shrink-0">
              <span className="font-mono text-[10px] text-[#fbbf24]/85 uppercase tracking-widest">
                {filtered.length} shown
              </span>
              {(difficultyFilter !== 'All' || statusFilter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-[9.5px] uppercase tracking-widest text-white/55 hover:text-[#fbbf24] transition-colors underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1 border-t border-white/[0.06]">
            {DIFFICULTIES.map((d) => {
              const active = difficultyFilter === d
              return (
                <button
                  key={d}
                  onClick={() => setDifficultyFilter(d)}
                  className={`relative px-4 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-colors ${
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
        </div>
      </motion.section>

      {/* Challenges Bounty Cartridge Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[510px] rounded-2xl bg-[#0b0f17] border border-white/10 p-6 flex flex-col justify-between animate-pulse"
                >
                  <div className="h-4 w-32 bg-white/10 rounded" />
                  <div className="h-40 rounded-xl bg-white/5" />
                  <div className="space-y-3">
                    <div className="h-5 w-3/4 bg-white/10 rounded" />
                    <div className="h-4 w-full bg-white/5 rounded" />
                  </div>
                  <div className="h-10 w-full bg-white/10 rounded-xl" />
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
                  isPending={
                    (enrollMutation.isPending && enrollMutation.variables === c.id) ||
                    (unenrollMutation.isPending && unenrollMutation.variables === c.id)
                  }
                  onFullscreen={() =>
                    c.image &&
                    setLightbox({ img: c.image, label: c.title, tag: 'Challenge', year: c.difficulty })
                  }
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
                    Try adjusting difficulty, status, or search keywords above.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2 rounded-full bg-[#fbbf24] text-[#07090d] font-mono text-[10px] font-bold uppercase tracking-widest hover:brightness-110 transition-all"
                  >
                    Show All Sprints
                  </button>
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
  isPending,
  onFullscreen,
}: {
  c: ArenaChallenge
  idx: number
  user: unknown
  handleEnroll: (c: ArenaChallenge) => void
  isPending: boolean
  onFullscreen: () => void
}) {
  const style = diffStyle[c.difficulty || 'Medium'] ?? diffStyle['Medium']
  const statusLabel = (c.status || 'Open').toUpperCase()
  const xpValue = Number(c.xp ?? 0)
  const poolValue = Number(c.pool ?? 0)
  const isClosed = (c.status || 'Open') === 'Closed'
  const countdown = formatCountdown(c.endsAt)
  const visibleTags = (c.tags || []).slice(0, 3)
  const extraTags = Math.max(0, (c.tags || []).length - 3)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.38, delay: Math.min(idx * 0.05, 0.2), ease: 'easeOut' }}
      whileHover={
        isClosed
          ? { y: -3, transition: { type: 'spring', stiffness: 420, damping: 24, delay: 0 } }
          : { y: -6, transition: { type: 'spring', stiffness: 440, damping: 24, delay: 0 } }
      }
      style={{
        clipPath:
          'polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))',
      }}
      className={`group relative p-[1.5px] bg-gradient-to-br ${
        isClosed ? 'from-white/15 via-white/10 to-white/5' : style.frame
      } shadow-[0_24px_65px_rgba(0,0,0,0.7)] hover:shadow-[0_28px_72px_rgba(245,158,11,0.24)] transition-all duration-300 will-change-transform ${
        isClosed ? 'opacity-80 hover:opacity-100' : ''
      }`}
    >
      {/* Inner Notched Cyber Bounty Frame */}
      <div
        style={{
          clipPath:
            'polygon(0 0, calc(100% - 19px) 0, 100% 19px, 100% 100%, 19px 100%, 0 calc(100% - 19px))',
        }}
        className="relative h-full bg-[#0b0f17] flex flex-col justify-between overflow-hidden min-h-[515px]"
      >
        {/* Metallic Katana Light Sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-28 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#fbbf24]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-20"
        />

        <div>
          {/* 1. Top Cartridge Status Rail */}
          <div className="px-4 py-2.5 bg-[#07090d]/90 border-b border-white/10 flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.2em]">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`material-symbols-outlined text-sm ${style.text}`}>{style.icon}</span>
              <span className="text-white/60 truncate">
                BOUNTY-{String(idx + 1).padStart(2, '0')} // {c.difficulty || 'MEDIUM'}
              </span>
            </div>

            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-bold ${
                isClosed
                  ? 'border-white/10 text-white/45 bg-white/[0.02]'
                  : 'border-emerald-400/40 text-emerald-300 bg-emerald-500/10'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isClosed ? 'bg-white/40' : 'bg-emerald-400 animate-pulse'
                }`}
              />
              {statusLabel}
            </span>
          </div>

          {/* 2. Inset Artwork Viewport Frame */}
          <div className="m-3.5 mb-0 relative h-40 rounded-xl overflow-hidden bg-[#07090d] border border-white/10 group-hover:border-[#fbbf24]/50 transition-colors">
            <span className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#fbbf24]/75 z-20" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#ef4444]/75 z-20" />

            {c.image ? (
              <Link to={`/challenges/${c.id}`} className="block w-full h-full relative">
                <img
                  src={c.image}
                  alt={c.title}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090d]/85 via-transparent to-black/30 pointer-events-none" />
              </Link>
            ) : (
              <Link
                to={`/challenges/${c.id}`}
                className="w-full h-full flex flex-col items-center justify-center p-5 font-mono relative"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(251,191,36,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.07) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                }}
              >
                <div className={`w-12 h-12 rounded-xl border ${style.border} bg-white/[0.03] flex items-center justify-center mb-2.5 group-hover:scale-110 group-hover:rotate-6 transition-all`}>
                  <span className={`material-symbols-outlined text-2xl ${style.text}`}>{style.icon}</span>
                </div>
                <div className="text-[9px] text-white/45 uppercase tracking-[0.25em] text-center">
                  ARENA_NODE #{(c.id || '').slice(-4).toUpperCase()}
                </div>
              </Link>
            )}

            {c.image && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onFullscreen()
                }}
                className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-lg bg-black/75 border border-white/15 text-white/75 hover:border-[#fbbf24] hover:text-[#fbbf24] flex items-center justify-center transition-all hover:scale-110"
                title="Expand Sprint Visual"
              >
                <span className="material-symbols-outlined text-sm">open_in_full</span>
              </button>
            )}

            <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
              <span className={`px-2.5 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase tracking-wider shadow-md ${style.bg}`}>
                {c.difficulty || 'Medium'}
              </span>
              {countdown && !isClosed && (
                <span className="px-2 py-0.5 rounded bg-black/80 border border-white/15 font-mono text-[9.5px] text-[#fbbf24]">
                  {countdown}
                </span>
              )}
            </div>
          </div>

          {/* 3. Title, Brief & Stack Tags */}
          <div className="px-5 pt-4 pb-3">
            <Link to={`/challenges/${c.id}`} className="block">
              <h3 className="font-['Orbitron'] text-base sm:text-lg font-black uppercase tracking-tight text-[#F4F1EA] mb-2 leading-snug group-hover:text-[#fbbf24] transition-colors line-clamp-1">
                {c.title}
              </h3>
            </Link>
            <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2 mb-3.5">
              {c.description}
            </p>

            {visibleTags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {visibleTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md text-[9px] font-mono uppercase tracking-wider bg-white/[0.04] border border-white/10 text-white/70"
                  >
                    {tag}
                  </span>
                ))}
                {extraTags > 0 && (
                  <span className="px-2 py-0.5 rounded-md text-[9px] font-mono uppercase tracking-wider bg-white/[0.03] border border-white/10 text-[#fbbf24]/80">
                    +{extraTags}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 4. Split 3-Col Telemetry Matrix + Dual Action Dock */}
        <div className="px-5 pb-5 pt-2 space-y-3.5">
          <div className="grid grid-cols-3 rounded-xl bg-[#07090d] border border-white/10 divide-x divide-white/10 overflow-hidden">
            <div className="px-2.5 py-2.5">
              <div className="text-[8.5px] font-mono text-white/45 uppercase tracking-wider">XP Reward</div>
              <div className={`text-xs sm:text-sm font-black font-mono mt-0.5 ${style.text}`}>
                +{xpValue.toLocaleString()}
              </div>
            </div>
            <div className="px-2.5 py-2.5">
              <div className="text-[8.5px] font-mono text-white/45 uppercase tracking-wider">Prize Pool</div>
              <div className="text-xs sm:text-sm font-black font-mono text-[#F4F1EA] mt-0.5">
                ₹{poolValue.toLocaleString()}
              </div>
            </div>
            <div className="px-2.5 py-2.5">
              <div className="text-[8.5px] font-mono text-white/45 uppercase tracking-wider">Builders</div>
              <div className="text-xs sm:text-sm font-black font-mono text-white/85 mt-0.5">
                {c.participants}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleEnroll(c)}
              disabled={isClosed || isPending}
              className={`flex-1 py-3 px-4 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-200 ${
                isClosed
                  ? 'bg-white/[0.04] border border-white/10 text-white/40 cursor-not-allowed'
                  : c.enrolledByMe
                  ? 'bg-[#fbbf24]/15 border border-[#fbbf24]/60 text-[#fbbf24] hover:bg-[#ef4444]/15 hover:border-[#ef4444]/60 hover:text-[#ef4444] cursor-pointer'
                  : 'bg-[#F4F1EA] text-[#07090d] hover:bg-[#fbbf24] shadow-[0_8px_24px_rgba(251,191,36,0.2)] active:scale-[0.98] cursor-pointer'
              }`}
            >
              <span>
                {isPending
                  ? 'SYNCING...'
                  : isClosed
                  ? 'SPRINT CLOSED'
                  : c.enrolledByMe
                  ? 'ENROLLED ✓'
                  : c.id.startsWith('demo-')
                  ? 'VIEW SPECS'
                  : user
                  ? 'INITIALIZE SPRINT'
                  : 'LOGIN TO JOIN'}
              </span>
              {!isClosed && !c.enrolledByMe && (
                <span className="transition-transform group-hover:translate-x-1">→</span>
              )}
            </button>

            <Link
              to={`/challenges/${c.id}`}
              className="shrink-0 py-3 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 hover:border-[#fbbf24]/60 text-white/80 hover:text-[#fbbf24] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all"
              title="Open Sprint Specs"
            >
              <span>Specs</span>
              <span className="material-symbols-outlined text-sm">north_east</span>
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default ChallengesPage
