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
        text: xp && xp > 0 ? `Sprint initialized! +${xp} XP awarded.` : 'Sprint initialized! Good luck in the arena.',
      })
      queryClient.invalidateQueries({ queryKey: ['challenges'] })
      queryClient.invalidateQueries({ queryKey: ['challenge', challengeId] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not initialize sprint. Please try again.'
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
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not cancel sprint enrollment.'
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
      <section className="pt-28 md:pt-32 pb-10 md:pb-12 px-4 sm:px-6 md:px-10 bg-[#07080d] border-b border-white/10 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.045]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(0,249,248,0.28) 1px, transparent 1px), linear-gradient(90deg, rgba(255,107,254,0.28) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-60"
          style={{
            background:
              'radial-gradient(circle at 38% 0%, rgba(0,129,253,0.18) 0%, transparent 55%), radial-gradient(circle at 68% 12%, rgba(255,107,254,0.14) 0%, transparent 50%)',
          }}
        />
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="max-w-[1440px] mx-auto relative z-10 flex flex-col items-center text-center gap-7"
        >
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/[0.04] border border-[#00f9f8]/30 font-mono text-[10px] font-black tracking-[0.32em] text-[#00f9f8] uppercase mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-[#00f9f8] animate-pulse shadow-[0_0_8px_#00f9f8]" />
              ACTIVE ALGORITHMIC SPRINTS
            </div>
            <h1 className="group relative inline-block text-3xl sm:text-5xl md:text-6xl font-black italic uppercase tracking-tighter mb-3 font-['Orbitron'] text-[#F4F1EA] overflow-hidden px-3">
              <span>
                Arena{' '}
                <span className="bg-gradient-to-r from-[#00f9f8] via-[#eef0bc] to-[#ff6bfe] bg-clip-text text-transparent">
                  Challenges
                </span>
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-[#00f9f8]/45 -translate-x-[180%] group-hover:translate-x-[700%] transition-transform duration-700 ease-in-out"
              />
            </h1>
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="h-1 w-32 mx-auto bg-gradient-to-r from-[#00f9f8] via-[#0081fd] to-[#ff6bfe] mb-4"
            />
            <p className="text-[#cbd5e1] font-body max-w-xl mx-auto text-xs sm:text-sm md:text-base leading-relaxed">
              Prove your engineering dominance. Tackle distributed systems bounties, high-speed algorithmic tournaments, and procedural engineering sprints.
            </p>
          </div>

          {/* Live Telemetry Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl bg-[#0b0e16] border border-[#00f9f8]/25 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#00f9f8]/80">Open Sprints</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#00f9f8] mt-1">{telemetry.openSprints}</div>
            </div>
            <div className="rounded-xl bg-[#0b0e16] border border-[#eef0bc]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#eef0bc]">XP Pool</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#eef0bc] mt-1">+{telemetry.totalXp.toLocaleString()}</div>
            </div>
            <div className="rounded-xl bg-[#0b0e16] border border-[#ff6bfe]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#ff6bfe]">Prize Pool</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#f5d0fe] mt-1">₹{Math.round(telemetry.totalPool / 1000)}K</div>
            </div>
            <div className="rounded-xl bg-[#0b0e16] border border-[#0081fd]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#7dd3fc]">Dynamites</div>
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
            className="fixed bottom-6 right-6 z-[90] max-w-sm rounded-xl border px-4 py-3 shadow-[0_20px_50px_rgba(0,0,0,0.85)] bg-[#0b0e16] flex items-center gap-3"
            style={{ borderColor: notice.type === 'ok' ? 'rgba(0,249,248,0.6)' : 'rgba(255,107,254,0.7)' }}
          >
            <span className={`material-symbols-outlined text-lg ${notice.type === 'ok' ? 'text-[#00f9f8]' : 'text-[#ff6bfe]'}`}>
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
        className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0e16]/95 backdrop-blur-md border border-white/10 px-4 md:px-6 py-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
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
                className="w-full bg-white/[0.04] border border-white/10 focus:border-[#00f9f8]/70 rounded-full pl-10 pr-9 py-2 text-xs font-mono text-[#F4F1EA] placeholder:text-white/35 outline-none transition-colors"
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
              <span className="font-mono text-[10px] text-[#00f9f8]/90 uppercase tracking-widest">
                {filtered.length} shown
              </span>
              {(difficultyFilter !== 'All' || statusFilter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-[9.5px] uppercase tracking-widest text-white/55 hover:text-[#00f9f8] transition-colors underline"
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
                      ? 'text-[#07080d]'
                      : 'border border-white/15 text-white/65 hover:border-[#00f9f8]/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="challengesDifficultyPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-r from-[#00f9f8] via-[#e2e8f0] to-[#ff6bfe] shadow-[0_0_18px_rgba(0,249,248,0.35)] -z-10"
                    />
                  )}
                  <span className="relative z-10">{d}</span>
                </button>
              )
            })}
          </div>
        </div>
      </motion.section>

      {/* Challenges Holographic Ticket Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8 bg-[#07080d] relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/3 w-[520px] h-[520px] rounded-full bg-[#0081fd]/10 blur-[150px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-1/4 w-[460px] h-[460px] rounded-full bg-[#ff6bfe]/10 blur-[150px]"
        />
        <div className="max-w-[1440px] mx-auto relative z-10">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[510px] rounded-2xl bg-[#0b0e16] border border-white/10 p-6 flex flex-col justify-between animate-pulse"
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
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="col-span-full relative rounded-2xl bg-[#0b0e16] border border-[#00f9f8]/25 p-12 flex flex-col items-center justify-center gap-3 text-center overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.6)]"
                >
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#00f9f8] via-[#0081fd] to-[#ff6bfe]" />
                  <span className="material-symbols-outlined text-4xl text-[#00f9f8]/80">terminal</span>
                  <h3 className="font-['Montserrat'] font-black uppercase text-lg text-[#F4F1EA]">
                    No Sprints Matching Filter
                  </h3>
                  <p className="font-mono text-white/55 text-xs uppercase tracking-wider">
                    Try adjusting difficulty, status, or search keywords above.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2 rounded-full bg-gradient-to-r from-[#00f9f8] to-[#ff6bfe] text-[#07080d] font-mono text-[10px] font-bold uppercase tracking-widest hover:brightness-110 transition-all"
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
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#00f9f8] hover:text-[#00f9f8] transition-colors"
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
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#00f9f8]">{lightbox.tag} / {lightbox.year}</span>
                <span className="text-[#F4F1EA] font-['Montserrat'] font-bold uppercase text-sm">{lightbox.label}</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicLayout>
  )
}

export default ChallengesPage
