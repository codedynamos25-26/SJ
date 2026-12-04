import { useMemo, useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import PosterFrame from '../components/ui/PosterFrame'
import EventEvolutionTimeline from '../components/events/EventEvolutionTimeline'
import SpotlightEventBanner from '../components/events/SpotlightEventBanner'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { sortNewestFirst } from '../lib/sortByDate'
import {
  DEMO_EVENTS,
  formatCountdown,
  getClosestUpcomingEvent,
  getEventPhase,
  type ArenaEvent,
} from '../data/fallbackArena'

const FILTERS = ['All', 'Workshop', 'Hackathon', 'Meetup', 'Competition'] as const
type Filter = typeof FILTERS[number]

const PHASE_FILTERS = ['All', 'Active', 'Upcoming', 'Finished'] as const
type PhaseFilter = typeof PHASE_FILTERS[number]

const SORT_OPTIONS = ['Newest', 'Filling Fast', 'Most Seats'] as const
type SortOption = typeof SORT_OPTIONS[number]

const typeChipStyle: Record<string, string> = {
  Workshop: 'bg-primary text-[#090b10]',
  Hackathon: 'bg-[#dc2626] text-white',
  Meetup: 'bg-[#74facb] text-[#090b10]',
  Competition: 'bg-[#dbb8ff] text-[#090b10]',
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

  const spotlightMatch = useMemo(() => getClosestUpcomingEvent(events, 30), [events])
  const otherEventsCount = useMemo(
    () => (spotlightMatch ? events.filter((e) => e.id !== spotlightMatch.event.id).length : events.length),
    [events, spotlightMatch],
  )

  const rsvpMutation = useMutation({
    mutationFn: (eventId: string) => api.post<{ xpAwarded?: number }>(`/events/${eventId}/rsvp`),
    onSuccess: (res) => {
      const xp = res.data?.xpAwarded
      setNotice({
        type: 'ok',
        text: xp && xp > 0 ? `Registration confirmed. +${xp} XP synced.` : 'Registration confirmed.',
      })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
      setTimeout(() => setNotice(null), 4000)
    },
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not complete registration. Please try again.'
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
    onError: (err: unknown) => {
      const apiErr = err as { response?: { data?: { error?: string } } }
      const msg = apiErr?.response?.data?.error || 'Could not cancel registration.'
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

  const isDefaultView = filter === 'All' && phaseFilter === 'All' && !searchQuery.trim()
  const hideSpotlightInQueue = Boolean(spotlightMatch && isDefaultView && otherEventsCount > 0)

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = events.filter((e) => {
      if (hideSpotlightInQueue && spotlightMatch && e.id === spotlightMatch.event.id) {
        return false
      }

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
  }, [events, filter, phaseFilter, sortBy, searchQuery, hideSpotlightInQueue, spotlightMatch])

  const resetFilters = () => {
    setFilter('All')
    setPhaseFilter('All')
    setSortBy('Newest')
    setSearchQuery('')
  }

  return (
    <PublicLayout noTopPadding>
      {/* Big-Screen Priority Advertisement when a close upcoming event exists */}
      {spotlightMatch && (
        <SpotlightEventBanner
          match={spotlightMatch}
          user={user}
          otherCount={otherEventsCount}
          isPending={
            (rsvpMutation.isPending && rsvpMutation.variables === spotlightMatch.event.id) ||
            (cancelMutation.isPending && cancelMutation.variables === spotlightMatch.event.id)
          }
          onRsvp={handleRsvp}
          onInspectPoster={(ev) =>
            ev.image &&
            setLightbox({ img: ev.image, label: ev.title, tag: ev.type, year: ev.date })
          }
          onScrollToOthers={() =>
            queueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
        />
      )}

      {/* Interactive Horizontal Robo Timeline */}
      <EventEvolutionTimeline
        events={events}
        compactTopPadding={Boolean(spotlightMatch)}
        onSelectFallback={() =>
          queueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />

      {/* Event Queue Header — Matched to ScrollDuelArena Mech Steel Theme */}
      <section ref={queueRef} className="py-12 md:py-16 px-4 sm:px-6 md:px-10 bg-[#080a10] border-b border-white/10 relative overflow-hidden">
        {/* Masked Mech Silhouette Watermark from Homepage Arena */}
        <img
          src="/frames/seq_065.webp"
          alt=""
          aria-hidden="true"
          className="absolute right-0 top-0 h-full w-full md:w-2/3 object-cover opacity-[0.14] pointer-events-none select-none"
          style={{
            WebkitMaskImage: 'linear-gradient(to right, transparent 5%, black 60%)',
            maskImage: 'linear-gradient(to right, transparent 5%, black 60%)',
          }}
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.045]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="scanline" />

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
          className="max-w-[1440px] mx-auto relative z-10 flex flex-col items-center text-center gap-6"
        >
          <div className="flex flex-col items-center">
            <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md bg-white/[0.04] border border-white/10 font-mono text-[10px] font-bold tracking-[0.28em] text-primary uppercase mb-4">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse" />
              {hideSpotlightInQueue ? 'SECTOR // OTHER EVENTS · CMRU' : 'SECTOR // EVENT QUEUE · CMRU'}
            </div>
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black italic uppercase tracking-tight mb-4 font-['Orbitron'] text-[#dce3ee]">
              {hideSpotlightInQueue ? (
                <>
                  OTHER <span className="text-primary">EVENTS</span>
                </>
              ) : (
                <>
                  EVENT <span className="text-primary">QUEUE</span>
                </>
              )}
            </h2>
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="h-[2px] w-28 bg-gradient-to-r from-[#dc2626] via-primary to-transparent mb-4 origin-left"
            />
            <p className="text-[#c6c8b0] font-body max-w-xl text-sm md:text-base leading-relaxed border-l-2 border-primary/60 pl-4">
              High-signal technical sessions, competitive brackets, and workshops. Reserve terminal slots and inspect event brochures below.
            </p>
          </div>

          {/* Machined Steel Telemetry Readout Block matching ScrollDuelArena Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#0c1018]/90 border border-white/10 rounded-xl p-4 shrink-0 technical-border">
            <div className="px-2">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/45">Total Ops</div>
              <div className="font-['Poppins'] text-xl md:text-2xl font-black text-white tabular-nums mt-0.5">{telemetry.total}</div>
            </div>
            <div className="px-2">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-primary">Online</div>
              <div className="font-['Poppins'] text-xl md:text-2xl font-black text-primary tabular-nums mt-0.5">{telemetry.openCount}</div>
            </div>
            <div className="px-2">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-[#74facb]">Slots Free</div>
              <div className="font-['Poppins'] text-xl md:text-2xl font-black text-[#74facb] tabular-nums mt-0.5">{telemetry.seatsAvailable}</div>
            </div>
            <div className="px-2">
              <div className="font-mono text-[9px] uppercase tracking-[0.22em] text-white/45">Synced</div>
              <div className="font-['Poppins'] text-xl md:text-2xl font-black text-white tabular-nums mt-0.5">{telemetry.registeredCount}</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Action Notification */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed bottom-6 right-6 z-[90] max-w-sm rounded-lg border px-4 py-3 shadow-2xl bg-[#0c1018] flex items-center gap-3"
            style={{ borderColor: notice.type === 'ok' ? 'rgba(211,239,87,0.65)' : 'rgba(239,68,68,0.75)' }}
          >
            <span className={`material-symbols-outlined text-lg ${notice.type === 'ok' ? 'text-primary' : 'text-[#ef4444]'}`}>
              {notice.type === 'ok' ? 'check_circle' : 'error'}
            </span>
            <span className="font-mono text-xs text-[#dce3ee]">{notice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Command Dock: Search + Phase + Type */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-xl bg-[#0c1018]/95 backdrop-blur-md border border-white/10 px-4 md:px-6 py-3.5 shadow-[0_18px_50px_rgba(0,0,0,0.7)]"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col gap-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1 lg:max-w-xs">
              <span className="material-symbols-outlined text-base text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                search
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, venue, category..."
                className="w-full bg-[#080f16] border border-white/10 focus:border-primary/70 rounded-lg pl-10 pr-9 py-2 text-xs font-mono text-white placeholder:text-white/35 outline-none transition-colors"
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
              <span className="font-mono text-[10px] text-primary uppercase tracking-widest">
                {filtered.length} UNITS
              </span>
              {(filter !== 'All' || phaseFilter !== 'All' || searchQuery) && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="font-mono text-[9.5px] uppercase tracking-widest text-white/55 hover:text-primary transition-colors underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar pt-1.5 border-t border-white/[0.06]">
            {FILTERS.map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative px-4 py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-colors ${
                    active
                      ? 'text-[#090b10]'
                      : 'border border-white/12 text-white/65 hover:border-primary/60 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="eventsFilterPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-primary -z-10"
                    />
                  )}
                  <span className="relative z-10">{f}</span>
                </button>
              )
            })}
          </div>
        </div>
      </motion.section>

      {/* Events Robo Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-[490px] rounded-xl bg-[#0c1018] border border-white/10 p-6 flex flex-col justify-between animate-pulse"
                >
                  <div className="h-4 w-32 bg-white/10 rounded" />
                  <div className="h-44 rounded-lg bg-white/5" />
                  <div className="space-y-3">
                    <div className="h-5 w-3/4 bg-white/10 rounded" />
                    <div className="h-4 w-full bg-white/5 rounded" />
                  </div>
                  <div className="h-10 w-full bg-white/10 rounded-lg" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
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
                  className="col-span-full relative rounded-xl bg-[#0c1018] border border-white/10 p-12 flex flex-col items-center justify-center gap-3 text-center overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-primary to-transparent" />
                  <span className="material-symbols-outlined text-4xl text-primary/75">event_busy</span>
                  <h3 className="font-['Orbitron'] font-black uppercase text-lg text-white">
                    No Matching Units
                  </h3>
                  <p className="font-mono text-white/55 text-xs uppercase tracking-wider">
                    Reset filters or adjust search terms to view all operations.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-2 px-5 py-2 rounded-lg bg-white text-[#090b10] hover:bg-primary font-mono text-[10px] font-black uppercase tracking-widest transition-colors"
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
              className="absolute top-6 right-6 w-10 h-10 rounded-lg border border-white/20 flex items-center justify-center text-white hover:border-primary hover:text-primary transition-colors"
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
              <img src={lightbox.img} alt={lightbox.label} className="w-full max-h-[85vh] object-contain rounded-lg border border-white/10" />
              <div className="mt-4 flex items-center gap-4">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-primary">{lightbox.tag} / {lightbox.year}</span>
                <span className="text-white font-['Orbitron'] font-bold uppercase text-sm">{lightbox.label}</span>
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
  const navigate = useNavigate()
  const phase = getEventPhase(ev)
  const isFinished = phase === 'Finished'
  const isFull = ev.slots <= 0 && !isFinished
  const filled = Math.max(0, ev.total - ev.slots)
  const fillPct = ev.total > 0 ? Math.min(100, Math.round((filled / ev.total) * 100)) : 0
  const countdown = formatCountdown(ev.endsAt)
  const isLowSlots = !isFinished && !isFull && ev.slots <= 15

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.2), ease: 'easeOut' }}
      whileHover={
        isFinished
          ? { y: -3, transition: { type: 'spring', stiffness: 420, damping: 26, delay: 0 } }
          : { y: -5, transition: { type: 'spring', stiffness: 440, damping: 26, delay: 0 } }
      }
      style={{
        clipPath:
          'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px))',
      }}
      className={`group relative p-[1px] bg-white/15 hover:bg-primary/65 transition-colors duration-200 will-change-transform ${
        isFinished ? 'opacity-80 hover:opacity-100' : ''
      }`}
    >
      <div
        style={{
          clipPath:
            'polygon(0 0, calc(100% - 17px) 0, 100% 17px, 100% 100%, 17px 100%, 0 calc(100% - 17px))',
        }}
        className="relative h-full bg-[#0c1018] flex flex-col justify-between overflow-hidden min-h-[495px]"
      >
        {/* Top Accent Line matching ScrollDuelArena */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-primary to-transparent z-20" />
        <div
          className="absolute inset-0 opacity-[0.04] group-hover:opacity-[0.07] transition-opacity pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />

        <div className="relative z-10">
          {/* 1. Machined Telemetry Strip */}
          <div className="px-4 py-2.5 bg-[#080f16] border-b border-white/10 flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.2em]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-1.5 h-1.5 rounded-sm bg-primary shrink-0" />
              <span className="text-white/60 truncate">
                UNIT-{String(idx + 1).padStart(2, '0')} // {ev.type}
              </span>
            </div>

            <span
              className={`shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded border font-bold ${
                isFinished
                  ? 'border-white/10 text-white/40 bg-white/[0.02]'
                  : phase === 'Upcoming'
                  ? 'border-primary/40 text-primary bg-primary/10'
                  : 'border-[#74facb]/40 text-[#74facb] bg-[#74facb]/10'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  isFinished
                    ? 'bg-white/35'
                    : phase === 'Upcoming'
                    ? 'bg-primary animate-pulse'
                    : 'bg-[#74facb] animate-pulse'
                }`}
              />
              {phase === 'Active' ? 'LIVE' : phase.toUpperCase()}
            </span>
          </div>

          {/* 2. Reserved Poster / Brochure Optical Bay */}
          <div className="m-3.5 mb-0">
            <PosterFrame
              src={ev.image}
              alt={ev.title}
              variant="card"
              nodeTag={`NODE #${ev.id.slice(-4).toUpperCase()}`}
              subtitle={ev.location}
              icon={ev.platform ? 'terminal' : 'precision_manufacturing'}
              accentColor="volt"
              onInspect={onFullscreen}
              onNavigate={() => navigate(`/events/${ev.id}`)}
              badgeLeft={
                <span className={`px-2 py-0.5 rounded text-[9.5px] font-mono font-bold uppercase tracking-wider ${typeChipStyle[ev.type] ?? 'bg-primary text-[#090b10]'}`}>
                  {ev.type}
                </span>
              }
              badgeRight={
                (ev.enrollmentXp ?? 0) > 0 ? (
                  <span className="px-2 py-0.5 rounded bg-[#080f16]/95 border border-primary/45 font-mono text-[9.5px] font-bold text-primary">
                    +{ev.enrollmentXp} XP
                  </span>
                ) : undefined
              }
            />
          </div>

          {/* 3. Unit Telemetry Body */}
          <div className="px-5 pt-4 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.16em] text-white/50 mb-2">
              <span className="text-primary font-bold">{ev.date}</span>
              {countdown && !isFinished ? (
                <span className="text-[#74facb] font-semibold">{countdown}</span>
              ) : (
                <span>{ev.platform ? ev.platform.toUpperCase() : 'ON CAMPUS'}</span>
              )}
            </div>

            <Link to={`/events/${ev.id}`} className="block">
              <h3 className="font-['Orbitron'] text-lg font-black uppercase tracking-tight text-white mb-2 leading-snug group-hover:text-primary transition-colors line-clamp-1">
                {ev.title}
              </h3>
            </Link>

            <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2 mb-3">
              {ev.description}
            </p>

            <div className="flex items-center gap-1.5 text-[10px] font-mono text-white/50">
              <span className="material-symbols-outlined text-sm text-primary/80">location_on</span>
              <span className="truncate">{ev.location}</span>
            </div>
          </div>
        </div>

        {/* 4. Capacity Telemetry & Action Dock */}
        <div className="relative z-10 px-5 pb-5 pt-2 space-y-3.5">
          <div className="rounded-lg bg-[#080f16] border border-white/10 p-3">
            <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider mb-1.5">
              <span className="text-white/50">Squad Capacity</span>
              <span className={isFull ? 'text-[#ef4444] font-bold' : isLowSlots ? 'text-[#fbbf24] font-bold' : 'text-primary font-bold'}>
                {isFinished
                  ? `${filled} / ${ev.total} LOGGED`
                  : isFull
                  ? 'FULL'
                  : `${ev.slots} FREE · ${filled}/${ev.total}`}
              </span>
            </div>
            <div className="w-full bg-white/10 h-1 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: fillPct / 100 }}
                viewport={{ once: true }}
                transition={{ duration: 0.55, ease: 'easeOut' }}
                className={`h-full w-full origin-left ${isFull ? 'bg-[#ef4444]' : 'bg-primary'}`}
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => handleRsvp(ev)}
              disabled={isFull || isPending || isFinished}
              className={`flex-1 py-3 px-4 rounded-lg text-[10px] font-mono font-black uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors duration-200 ${
                isFinished
                  ? 'bg-white/[0.04] border border-white/10 text-white/40 cursor-not-allowed'
                  : ev.enrolledByMe
                  ? 'bg-primary/15 border border-primary/55 text-primary hover:bg-[#ef4444]/15 hover:border-[#ef4444]/60 hover:text-[#ef4444] cursor-pointer'
                  : isFull
                  ? 'bg-[#dc2626]/10 border border-[#ef4444]/30 text-[#ef4444] cursor-not-allowed'
                  : 'bg-white text-[#090b10] hover:bg-primary active:scale-[0.98] cursor-pointer'
              }`}
            >
              <span>
                {isPending
                  ? 'SYNCING...'
                  : isFinished
                  ? 'ARCHIVED'
                  : ev.enrolledByMe
                  ? 'REGISTERED ✓'
                  : isFull
                  ? 'QUEUE FULL'
                  : ev.id.startsWith('demo-')
                  ? 'OPEN BRIEF'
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
              className="shrink-0 py-3 px-3.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/15 hover:border-primary text-white/80 hover:text-primary font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 transition-colors"
              title="Open Event Specs & Brochure"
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
