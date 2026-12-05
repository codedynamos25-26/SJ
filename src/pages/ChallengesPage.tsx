import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import HolographicChallengeTicket from '../components/challenges/HolographicChallengeTicket'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { sortNewestFirst } from '../lib/sortByDate'
import {
  DEMO_CHALLENGES,
  type ArenaChallenge,
} from '../data/fallbackArena'

const DIFFICULTIES = ['All', 'Easy', 'Medium', 'Hard', 'Legendary'] as const
type Difficulty = typeof DIFFICULTIES[number]

const STATUS_FILTERS = ['All', 'Open', 'Closed'] as const
type StatusFilter = typeof STATUS_FILTERS[number]

const SORT_OPTIONS = ['Newest', 'Highest XP', 'Highest Prize', 'Most Active'] as const
type SortOption = typeof SORT_OPTIONS[number]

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
        text: xp && xp > 0 ? `Challenge joined (+${xp} XP synced).` : 'Challenge joined.',
      })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not join challenge. Please try again.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const unenrollMutation = useMutation({
    mutationFn: (challengeId: string) => api.delete(`/challenges/${challengeId}/enroll`),
    onSuccess: (_, challengeId) => {
      setNotice({ type: 'ok', text: 'Challenge entry cancelled.' })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not cancel challenge entry.'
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
      {/* Challenges Section Header & Metrics */}
      <section className="pt-28 md:pt-32 pb-12 md:pb-14 px-4 sm:px-6 md:px-10 bg-[#0B0D12] border-b border-[#272C36]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="max-w-5xl mx-auto flex flex-col items-center text-center"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#12151D] border border-[#272C36] font-mono text-[11px] font-medium tracking-[0.18em] text-[#38D6C5] uppercase mb-4">
            COMPETE • BUILD • LEVEL UP
          </span>

          <h1 className="font-['Space_Grotesk'] text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#F1F3F5] leading-[1.1] mb-4">
            Challenges
          </h1>

          <p className="text-[#969EAC] font-body max-w-2xl mx-auto text-sm sm:text-base leading-relaxed mb-9">
            Take on real-world engineering challenges, sharpen your problem-solving skills, and compete with developers to earn XP and rewards.
          </p>

          {/* Four Equally Sized Product Dashboard Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 w-full max-w-4xl">
            <div className="rounded-xl bg-[#12151D] border border-[#272C36] hover:border-[#38D6C5]/45 hover:-translate-y-0.5 transition-all duration-200 px-5 py-4 text-left flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#969EAC]">
                  OPEN CHALLENGES
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#38D6C5]" />
              </div>
              <div className="font-['Space_Grotesk'] text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#F1F3F5]">
                {String(telemetry.openSprints).padStart(2, '0')}
              </div>
            </div>

            <div className="rounded-xl bg-[#12151D] border border-[#272C36] hover:border-[#A78BFA]/45 hover:-translate-y-0.5 transition-all duration-200 px-5 py-4 text-left flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#969EAC]">
                  XP AVAILABLE
                </span>
                <span className="w-1.5 h-1.5 rounded-full bg-[#A78BFA]" />
              </div>
              <div className="font-['Space_Grotesk'] text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#F1F3F5]">
                +{telemetry.totalXp.toLocaleString()}
              </div>
            </div>

            <div className="rounded-xl bg-[#12151D] border border-[#272C36] hover:border-[#38D6C5]/45 hover:-translate-y-0.5 transition-all duration-200 px-5 py-4 text-left flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#969EAC]">
                  TOTAL PRIZE POOL
                </span>
              </div>
              <div className="font-['Space_Grotesk'] text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#F1F3F5]">
                ₹{Math.round(telemetry.totalPool / 1000)}K
              </div>
            </div>

            <div className="rounded-xl bg-[#12151D] border border-[#272C36] hover:border-[#38D6C5]/45 hover:-translate-y-0.5 transition-all duration-200 px-5 py-4 text-left flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#969EAC]">
                  PARTICIPANTS
                </span>
              </div>
              <div className="font-['Space_Grotesk'] text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-[#F1F3F5]">
                {telemetry.activeBuilders.toLocaleString()}
              </div>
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
            className="fixed bottom-6 right-6 z-[90] max-w-sm rounded-xl border border-[#272C36] px-4 py-3 shadow-2xl bg-[#12151D] flex items-center gap-3"
          >
            <span className={`material-symbols-outlined text-lg ${notice.type === 'ok' ? 'text-[#38D6C5]' : 'text-red-400'}`}>
              {notice.type === 'ok' ? 'check_circle' : 'error'}
            </span>
            <span className="font-mono text-xs text-[#F1F3F5]">{notice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search & Filter Bar */}
      <section className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-6 rounded-xl bg-[#12151D]/95 backdrop-blur-md border border-[#272C36] px-4 md:px-6 py-3.5 shadow-xl">
        <div className="max-w-[1440px] mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search */}
            <div className="relative flex-1 lg:max-w-xs">
              <span className="material-symbols-outlined text-base text-[#969EAC] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search challenges, tags..."
                className="w-full bg-[#0B0D12] border border-[#272C36] focus:border-[#38D6C5] rounded-lg pl-10 pr-9 py-2 text-xs font-mono text-[#F1F3F5] placeholder:text-[#969EAC]/60 outline-none transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#969EAC] hover:text-[#F1F3F5]"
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
              <span className="font-mono text-[10px] text-[#969EAC] uppercase tracking-widest">
                {filtered.length} shown
              </span>
              {(difficultyFilter !== 'All' || statusFilter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-[10px] uppercase tracking-wider text-[#38D6C5] hover:text-[#F1F3F5] transition-colors underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-[#272C36]">
            {DIFFICULTIES.map((d) => {
              const active = difficultyFilter === d
              return (
                <button
                  key={d}
                  onClick={() => setDifficultyFilter(d)}
                  className={`relative px-4 py-1.5 rounded-lg text-[10.5px] font-mono font-semibold uppercase tracking-wider whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[#0B0D12]'
                      : 'border border-[#272C36] text-[#969EAC] hover:border-[#38D6C5]/45 hover:text-[#F1F3F5]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="challengesDifficultyPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#38D6C5] -z-10"
                    />
                  )}
                  <span className="relative z-10">{d}</span>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Challenges Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8 bg-[#0B0D12]">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[490px] rounded-xl bg-[#12151D] border border-[#272C36] p-6 flex flex-col justify-between animate-pulse"
                >
                  <div className="h-4 w-32 bg-white/10 rounded" />
                  <div className="space-y-3">
                    <div className="h-5 w-3/4 bg-white/10 rounded" />
                    <div className="h-4 w-full bg-white/5 rounded" />
                  </div>
                  <div className="h-10 w-full bg-white/10 rounded-lg" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((c, idx) => (
                <HolographicChallengeTicket
                  key={c.id}
                  challenge={c}
                  index={idx}
                  user={user}
                  variant="page"
                  isPending={
                    (enrollMutation.isPending && enrollMutation.variables === c.id) ||
                    (unenrollMutation.isPending && unenrollMutation.variables === c.id)
                  }
                  onPrimaryAction={handleEnroll}
                  onInspectPoster={() =>
                    c.image &&
                    setLightbox({ img: c.image, label: c.title, tag: 'Challenge', year: c.difficulty })
                  }
                />
              ))}
              {!isLoading && filtered.length === 0 && (
                <div className="col-span-full rounded-xl bg-[#12151D] border border-[#272C36] p-12 flex flex-col items-center justify-center gap-3 text-center">
                  <span className="material-symbols-outlined text-4xl text-[#969EAC]">terminal</span>
                  <h3 className="font-['Space_Grotesk'] font-bold text-lg text-[#F1F3F5]">
                    No matching challenges
                  </h3>
                  <p className="font-mono text-[#969EAC] text-xs">
                    Try clearing your search or changing filters above.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2 rounded-lg bg-[#38D6C5] text-[#0B0D12] font-mono text-[10px] font-bold uppercase tracking-wider hover:opacity-90 transition-opacity"
                  >
                    Reset Filters
                  </button>
                </div>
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
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-white transition-colors"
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
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">{lightbox.tag} · {lightbox.year}</span>
                <span className="text-zinc-100 font-['Space_Grotesk'] font-semibold text-sm">{lightbox.label}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicLayout>
  )
}

export default ChallengesPage
