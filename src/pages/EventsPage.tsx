import { useMemo, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import EventEvolutionTimeline from '../components/events/EventEvolutionTimeline'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { getCategoryColor, sortNewestFirst } from '../lib/sortByDate'
import {
  DEMO_EVENTS,
  formatCountdown,
  getEventPhase,
  type ArenaEvent,
} from '../data/fallbackArena'

const FILTERS = ['All', 'Workshop', 'Hackathon', 'Meetup', 'Competition'] as const
type Filter = typeof FILTERS[number]

const PHASE_FILTERS = ['All', 'Active', 'Upcoming', 'Finished'] as const
type PhaseFilter = typeof PHASE_FILTERS[number]

const SORT_OPTIONS = ['Newest', 'Filling Fast', 'Most Seats'] as const
type SortOption = typeof SORT_OPTIONS[number]

const typeBadgeColor: Record<string, string> = {
  Workshop: 'bg-[#fbbf24] text-[#07090d]',
  Hackathon: 'bg-[#dc2626] text-white',
  Meetup: 'bg-[#10b981] text-[#07090d]',
  Competition: 'bg-[#0ea5e9] text-[#07090d]',
}

const fetchEvents = () =>
  api
    .get<ArenaEvent[]>('/events', { timeout: 10000 })
    .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_EVENTS))
    .catch(() => DEMO_EVENTS)

const EventsPage = () => {
  const [filter, setFilter] = useState<Filter>('All')
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('All')
  const [sortBy, setSortBy] = useState<SortOption>('Newest')
  const [searchQuery, setSearchQuery] = useState('')
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)
  const queueRef = useRef<HTMLElement | null>(null)
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: rawEvents = [], isLoading } = useQuery({
    queryKey: ['events'],
    retry: false,
    refetchInterval: 45_000,
    queryFn: fetchEvents,
  })

  const events = useMemo(() => sortNewestFirst(rawEvents, (e) => e.date), [rawEvents])

  const rsvpMutation = useMutation({
    mutationFn: (eventId: string) => api.post<{ xpAwarded?: number }>(`/events/${eventId}/rsvp`),
    onSuccess: (res) => {
      const xp = res.data?.xpAwarded
      setNotice({
        type: 'ok',
        text: xp && xp > 0 ? `Registration confirmed! +${xp} XP awarded.` : 'Registration confirmed! Seat locked.',
      })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || 'Could not complete registration. Please try again.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const cancelMutation = useMutation({
    mutationFn: (eventId: string) => api.delete(`/events/${eventId}/rsvp`),
    onSuccess: () => {
      setNotice({ type: 'ok', text: 'RSVP cancelled and seat released.' })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: any) => {
      const msg = err?.response?.data?.error || 'Could not cancel registration.'
      setNotice({ type: 'err', text: msg })
      setTimeout(() => setNotice(null), 4500)
    },
  })

  const handleRsvp = (ev: ArenaEvent) => {
    if (ev.id.startsWith('demo-')) {
      navigate(`/events/${ev.id}`)
      return
    }
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/events' } } })
      return
    }
    if (ev.enrolledByMe) {
      cancelMutation.mutate(ev.id)
      return
    }
    rsvpMutation.mutate(ev.id)
  }

  const telemetry = useMemo(() => {
    let openCount = 0
    let seatsAvailable = 0
    let registeredCount = 0
    for (const ev of events) {
      const phase = getEventPhase(ev)
      if (phase !== 'Finished') {
        openCount += 1
        seatsAvailable += Math.max(0, Number(ev.slots || 0))
      }
      if (ev.enrolledByMe) registeredCount += 1
    }
    return { total: events.length, openCount, seatsAvailable, registeredCount }
  }, [events])

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = events.filter((e) => {
      const typeMatch = filter === 'All' || e.type === filter
      if (!typeMatch) return false

      const phase = getEventPhase(e)
      if (phaseFilter !== 'All' && phase !== phaseFilter) return false

      if (!q) return true
      return (
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.type.toLowerCase().includes(q) ||
        (e.platform || '').toLowerCase().includes(q)
      )
    })

    if (sortBy === 'Filling Fast') {
      return [...list].sort((a, b) => {
        const aRatio = a.total > 0 ? (a.total - a.slots) / a.total : 0
        const bRatio = b.total > 0 ? (b.total - b.slots) / b.total : 0
        return bRatio - aRatio
      })
    }
    if (sortBy === 'Most Seats') {
      return [...list].sort((a, b) => b.slots - a.slots)
    }
    return list
  }, [events, filter, phaseFilter, sortBy, searchQuery])

  const resetFilters = () => {
    setFilter('All')
    setPhaseFilter('All')
    setSortBy('Newest')
    setSearchQuery('')
  }

  return (
    <PublicLayout>
      {/* Interactive Horizontal Hardware Event Timeline */}
      <EventEvolutionTimeline
        events={events}
        onSelectFallback={() =>
          queueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />

      {/* Queue Hero + Live Telemetry Summary */}
      <section ref={queueRef} className="py-10 md:py-14 px-4 sm:px-6 md:px-10 bg-[#07090d] border-b border-white/10 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(239,68,68,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.3) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(220,38,38,0.16) 0%, transparent 55%)',
          }}
        />

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="max-w-[1440px] mx-auto relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8"
        >
          <div>
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[10px] font-bold tracking-[0.28em] text-[#ef4444] uppercase mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse shadow-[0_0_8px_#ef4444]" />
              LIVE EVENT QUEUE // CMRU
            </div>
            <h1 className="group relative inline-block text-4xl md:text-6xl font-black uppercase tracking-tight mb-4 font-['Montserrat'] text-[#F4F1EA] overflow-hidden pr-3">
              <span>
                Event <span className="text-[#ef4444]">Queue</span>
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-16 -skew-x-12 bg-gradient-to-r from-transparent via-white/35 to-[#ef4444]/40 -translate-x-[180%] group-hover:translate-x-[700%] transition-transform duration-700 ease-in-out"
              />
            </h1>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.65, ease: 'easeOut' }}
              className="h-1 w-28 bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent mb-4 origin-left"
            />
            <p className="text-white/65 font-body max-w-xl text-sm md:text-base leading-relaxed">
              Reserve your terminal seat in workshops, hackathons, and competitive knockouts. Live capacity updates and instant XP awards.
            </p>
          </div>

          {/* Live HUD Telemetry Module */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
            <div className="rounded-xl bg-[#0b0f17] border border-white/10 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/45">Total Ops</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#F4F1EA] mt-1">{telemetry.total}</div>
            </div>
            <div className="rounded-xl bg-[#0b0f17] border border-[#ef4444]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#ef4444]">Active / Open</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#ef4444] mt-1">{telemetry.openCount}</div>
            </div>
            <div className="rounded-xl bg-[#0b0f17] border border-[#fbbf24]/30 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#fbbf24]">Seats Free</div>
              <div className="font-['Orbitron'] text-xl font-black text-[#fbbf24] mt-1">{telemetry.seatsAvailable}</div>
            </div>
            <div className="rounded-xl bg-[#0b0f17] border border-white/10 px-4 py-3">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/45">Registered</div>
              <div className="font-['Orbitron'] text-xl font-black text-emerald-400 mt-1">{telemetry.registeredCount}</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Live Action Notice */}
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
              {notice.type === 'ok' ? 'check_circle' : 'error'}
            </span>
            <span className="font-mono text-xs text-[#F4F1EA]">{notice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Filter + Search Dock */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0f17]/95 backdrop-blur-md border border-white/10 px-4 md:px-6 py-3.5 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search Box */}
            <div className="relative flex-1 lg:max-w-xs">
              <span className="material-symbols-outlined text-base text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events, venue, type..."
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
                label="Phase"
                value={phaseFilter}
                options={PHASE_FILTERS}
                onChange={setPhaseFilter}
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
              {(filter !== 'All' || phaseFilter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-[9.5px] uppercase tracking-widest text-white/55 hover:text-[#ef4444] transition-colors underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1 border-t border-white/[0.06]">
            {FILTERS.map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative px-4 py-1.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-colors ${
                    active
                      ? 'text-white'
                      : 'border border-white/15 text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="eventsFilterPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#dc2626] shadow-[0_0_18px_rgba(220,38,38,0.4)] -z-10"
                    />
                  )}
                  <span className="relative z-10">{f}</span>
                </button>
              )
            })}
          </div>
        </div>
      </motion.section>

      {/* Events HUD Frame Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[490px] rounded-2xl bg-[#0b0f17] border border-white/10 p-6 flex flex-col justify-between animate-pulse"
                >
                  <div className="h-4 w-32 bg-white/10 rounded" />
                  <div className="h-44 rounded-xl bg-white/5" />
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
              {filtered.map((ev, idx) => (
                <EventCard
                  key={ev.id}
                  idx={idx}
                  ev={ev}
                  user={user}
                  handleRsvp={handleRsvp}
                  isPending={
                    (rsvpMutation.isPending && rsvpMutation.variables === ev.id) ||
                    (cancelMutation.isPending && cancelMutation.variables === ev.id)
                  }
                  onFullscreen={() =>
                    ev.image &&
                    setLightbox({ img: ev.image, label: ev.title, tag: ev.type, year: ev.date })
                  }
                />
              ))}
              {!isLoading && filtered.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="col-span-full relative rounded-2xl bg-[#0b0f17] border border-white/10 p-12 flex flex-col items-center justify-center gap-3 text-center overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.6)]"
                >
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent" />
                  <span className="material-symbols-outlined text-4xl text-[#ef4444]/75">event_busy</span>
                  <h3 className="font-['Montserrat'] font-black uppercase text-lg text-[#F4F1EA]">
                    No Matching Operations
                  </h3>
                  <p className="font-mono text-white/55 text-xs uppercase tracking-wider">
                    Try adjusting search or filter pills to view other events.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2 rounded-full bg-[#dc2626] text-white font-mono text-[10px] font-bold uppercase tracking-widest hover:brightness-110 transition-all"
                  >
                    Show All Events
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
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444] transition-colors"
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

function EventCard({
  ev,
  idx,
  user,
  handleRsvp,
  isPending,
  onFullscreen,
}: {
  ev: ArenaEvent
  idx: number
  user: unknown
  handleRsvp: (ev: ArenaEvent) => void
  isPending: boolean
  onFullscreen: () => void
}) {
  const phase = getEventPhase(ev)
  const isFinished = phase === 'Finished'
  const isFull = ev.slots <= 0 && !isFinished
  const filled = Math.max(0, ev.total - ev.slots)
  const fillPct = ev.total > 0 ? Math.min(100, Math.round((filled / ev.total) * 100)) : 0
  const catColor = getCategoryColor(ev.type)
  const countdown = formatCountdown(ev.endsAt)
  const isLowSlots = !isFinished && !isFull && ev.slots <= 15

  const frameBorder = isFinished
    ? 'from-white/15 via-white/10 to-white/5'
    : 'from-[#ef4444]/75 via-[#fbbf24]/45 to-white/15 group-hover:from-[#fbbf24] group-hover:via-[#ef4444] group-hover:to-white/30'

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.38, delay: Math.min(idx * 0.05, 0.2), ease: 'easeOut' }}
      whileHover={
        isFinished
          ? { y: -3, transition: { type: 'spring', stiffness: 420, damping: 24, delay: 0 } }
          : { y: -6, transition: { type: 'spring', stiffness: 440, damping: 24, delay: 0 } }
      }
      style={{
        clipPath:
          'polygon(0 0, calc(100% - 20px) 0, 100% 20px, 100% 100%, 20px 100%, 0 calc(100% - 20px))',
      }}
      className={`group relative p-[1.5px] bg-gradient-to-br ${frameBorder} shadow-[0_24px_65px_rgba(0,0,0,0.7)] hover:shadow-[0_28px_72px_rgba(220,38,38,0.28)] transition-all duration-300 will-change-transform ${
        isFinished ? 'opacity-85 hover:opacity-100' : ''
      }`}
    >
      {/* Inner Chamfered Obsidian Chassis */}
      <div
        style={{
          clipPath:
            'polygon(0 0, calc(100% - 19px) 0, 100% 19px, 100% 100%, 19px 100%, 0 calc(100% - 19px))',
        }}
        className="relative h-full bg-[#0b0f17] flex flex-col justify-between overflow-hidden min-h-[495px]"
      >
        {/* Subtle Precision Katana Sweep */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-28 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#ef4444]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-20"
        />

        <div>
          {/* 1. Top Tactical Telemetry Rail */}
          <div className="px-4 py-2.5 bg-[#07090d]/90 border-b border-white/10 flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.2em]">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-2 h-2 rounded-full shrink-0 ${catColor.dot}`} />
              <span className="text-white/60 truncate">
                EV-{String(idx + 1).padStart(2, '0')} // {ev.type}
              </span>
            </div>

            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-bold ${
                isFinished
                  ? 'border-white/10 text-white/45 bg-white/[0.02]'
                  : phase === 'Upcoming'
                  ? 'border-[#fbbf24]/40 text-[#fbbf24] bg-[#fbbf24]/10'
                  : 'border-emerald-400/40 text-emerald-300 bg-emerald-500/10'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isFinished
                    ? 'bg-white/40'
                    : phase === 'Upcoming'
                    ? 'bg-[#fbbf24] animate-pulse'
                    : 'bg-emerald-400 animate-pulse'
                }`}
              />
              {phase === 'Active' ? 'LIVE NOW' : phase.toUpperCase()}
            </span>
          </div>

          {/* 2. Inset Media Frame Bay with Corner Target Brackets */}
          <div className="m-3.5 mb-0 relative h-44 rounded-xl overflow-hidden bg-[#07090d] border border-white/10 group-hover:border-[#fbbf24]/45 transition-colors">
            {/* Corner Reticles */}
            <span className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[#fbbf24]/70 z-20" />
            <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[#ef4444]/70 z-20" />

            {ev.image ? (
              <Link to={`/events/${ev.id}`} className="block w-full h-full relative">
                <img
                  src={ev.image}
                  alt={ev.title}
                  className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090d]/85 via-transparent to-black/30 pointer-events-none" />
              </Link>
            ) : (
              <Link
                to={`/events/${ev.id}`}
                className="w-full h-full flex flex-col items-center justify-center p-5 font-mono relative"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(239,68,68,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.06) 1px, transparent 1px)',
                  backgroundSize: '22px 22px',
                }}
              >
                <div className="w-12 h-12 rounded-xl border border-[#ef4444]/40 bg-[#dc2626]/10 flex items-center justify-center mb-2.5 group-hover:scale-110 group-hover:border-[#fbbf24] transition-all">
                  <span className="material-symbols-outlined text-2xl text-[#ef4444] group-hover:text-[#fbbf24]">
                    {ev.platform ? 'terminal' : 'event'}
                  </span>
                </div>
                <div className="text-[9px] text-white/45 uppercase tracking-[0.25em] text-center">
                  NODE #{ev.id.slice(-4).toUpperCase()} · {ev.location}
                </div>
              </Link>
            )}

            {/* Photo Zoom Button */}
            {ev.image && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onFullscreen()
                }}
                className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-lg bg-black/75 border border-white/15 text-white/75 hover:border-[#fbbf24] hover:text-[#fbbf24] flex items-center justify-center transition-all hover:scale-110"
                title="Expand Event Poster"
              >
                <span className="material-symbols-outlined text-sm">open_in_full</span>
              </button>
            )}

            {/* Bottom Floating Tag & XP Chips inside Frame */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
              <span className={`px-2.5 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase tracking-wider shadow-md ${typeBadgeColor[ev.type] ?? 'bg-[#dc2626] text-white'}`}>
                {ev.type}
              </span>
              {(ev.enrollmentXp ?? 0) > 0 && (
                <span className="px-2 py-0.5 rounded bg-black/80 border border-[#fbbf24]/45 font-mono text-[9.5px] font-bold text-[#fbbf24]">
                  +{ev.enrollmentXp} XP
                </span>
              )}
            </div>
          </div>

          {/* 3. Main Content */}
          <div className="px-5 pt-4 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-white/55 mb-2">
              <span className="text-[#ef4444] font-bold">{ev.date}</span>
              {countdown && !isFinished ? (
                <span className="text-[#fbbf24] font-semibold">{countdown}</span>
              ) : (
                <span>{ev.platform ? ev.platform.toUpperCase() : 'ON CAMPUS'}</span>
              )}
            </div>

            <Link to={`/events/${ev.id}`} className="block group/title">
              <h3 className="font-['Montserrat'] text-lg sm:text-xl font-black uppercase text-[#F4F1EA] mb-2 leading-snug group-hover:text-[#fbbf24] transition-colors line-clamp-1">
                {ev.title}
              </h3>
            </Link>

            <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2 mb-3">
              {ev.description}
            </p>

            <div className="flex items-center gap-1.5 text-[10.5px] font-mono text-white/50">
              <span className="material-symbols-outlined text-sm text-[#fbbf24]/80">location_on</span>
              <span className="truncate">{ev.location}</span>
            </div>
          </div>
        </div>

        {/* 4. Inset Capacity Tray & Dual Action Footer */}
        <div className="px-5 pb-5 pt-2 space-y-3.5">
          <div className="rounded-xl bg-[#07090d] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider mb-1.5">
              <span className="text-white/50">Squad Capacity</span>
              <span className={isFull ? 'text-[#ef4444] font-bold' : isLowSlots ? 'text-amber-300 font-bold' : 'text-[#fbbf24] font-bold'}>
                {isFinished
                  ? `${filled} / ${ev.total} attended`
                  : isFull
                  ? 'FULL (WAITLIST)'
                  : `${ev.slots} left · ${filled}/${ev.total}`}
              </span>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: fillPct / 100 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className={`h-full w-full origin-left ${
                  isFull ? 'bg-[#ef4444]' : 'bg-gradient-to-r from-[#dc2626] via-[#ef4444] to-[#fbbf24]'
                }`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleRsvp(ev)}
              disabled={isFull || isPending || isFinished}
              className={`flex-1 py-3 px-4 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all duration-200 ${
                isFinished
                  ? 'bg-white/[0.04] border border-white/10 text-white/40 cursor-not-allowed'
                  : ev.enrolledByMe
                  ? 'bg-[#fbbf24]/15 border border-[#fbbf24]/60 text-[#fbbf24] hover:bg-[#ef4444]/15 hover:border-[#ef4444]/60 hover:text-[#ef4444] cursor-pointer'
                  : isFull
                  ? 'bg-[#dc2626]/10 border border-[#ef4444]/30 text-[#ef4444] cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#dc2626] to-[#991b1b] text-white border border-red-400/40 hover:brightness-115 shadow-[0_0_22px_rgba(220,38,38,0.3)] active:scale-[0.98] cursor-pointer'
              }`}
            >
              <span>
                {isPending
                  ? 'SYNCING...'
                  : isFinished
                  ? 'EVENT ENDED'
                  : ev.enrolledByMe
                  ? 'REGISTERED ✓'
                  : isFull
                  ? 'QUEUE FULL'
                  : ev.id.startsWith('demo-')
                  ? 'PREVIEW BRIEF'
                  : user
                  ? 'REGISTER NOW'
                  : 'LOGIN TO JOIN'}
              </span>
              {!isFull && !isFinished && !ev.enrolledByMe && (
                <span className="transition-transform group-hover:translate-x-1">→</span>
              )}
            </button>

            <Link
              to={`/events/${ev.id}`}
              className="shrink-0 py-3 px-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 hover:border-[#fbbf24]/60 text-white/80 hover:text-[#fbbf24] font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-all"
              title="Open Full Event Brief"
            >
              <span>Brief</span>
              <span className="material-symbols-outlined text-sm">north_east</span>
            </Link>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

export default EventsPage
