import { useMemo, useRef, useState } from 'react'
import { useNavigate, Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import SpotlightEventBanner from '../components/events/SpotlightEventBanner'
import EventEvolutionTimeline from '../components/events/EventEvolutionTimeline'
import EventCard from '../components/events/EventCard'
import EventCalendarView from '../components/events/EventCalendarView'
import EventRegistrationModal from '../components/events/EventRegistrationModal'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import {
  getLifecycleState,
  getNearestUpcomingEvent,
  getStartDate,
  type PlatformEvent,
} from '../lib/eventsPlatform'

const FILTER_OPTIONS = [
  'All Events',
  'Live',
  'Starting Soon',
  'Upcoming',
  'Workshops',
  'Hackathons',
  'Coding Competitions',
  'Robotics',
  'Technical Seminars',
  'Completed',
] as const
type EventFilter = typeof FILTER_OPTIONS[number]

const SORT_OPTIONS = ['Nearest First', 'Recently Added', 'Latest First'] as const
type SortMode = typeof SORT_OPTIONS[number]

const fetchEvents = () =>
  api.get<PlatformEvent[]>('/events', { timeout: 10000 }).then((r) => r.data ?? [])

const EventsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const initialFilter = (searchParams.get('filter') as EventFilter) || 'All Events'
  const [activeFilter, setActiveFilter] = useState<EventFilter>(
    FILTER_OPTIONS.includes(initialFilter) ? initialFilter : 'All Events',
  )
  const [sortMode, setSortMode] = useState<SortMode>('Nearest First')
  const [searchQuery, setSearchQuery] = useState('')
  const [viewMode, setViewMode] = useState<'grid' | 'calendar'>('grid')
  const [regModalEvent, setRegModalEvent] = useState<PlatformEvent | null>(null)
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)
  const [subEmail, setSubEmail] = useState('')
  const [subFeedback, setSubFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  const discoveryRef = useRef<HTMLElement | null>(null)
  const archiveRef = useRef<HTMLElement | null>(null)
  const { user, isAdmin } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: events = [], isLoading, isError, refetch } = useQuery<PlatformEvent[]>({
    queryKey: ['events'],
    retry: 1,
    refetchInterval: 45_000,
    queryFn: fetchEvents,
  })

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setNotice({ type, text })
    window.setTimeout(() => setNotice((prev) => (prev?.text === text ? null : prev)), 4500)
  }

  const rsvpMutation = useMutation({
    mutationFn: ({
      eventId,
      college,
      department,
      notes,
    }: {
      eventId: string
      college: string
      department: string
      notes: string
    }) =>
      api.post<{ message: string; regStatus: string; ticketCode: string; xpAwarded?: number }>(
        `/events/${eventId}/rsvp`,
        { college, department, notes },
      ),
    onSuccess: (res) => {
      setRegModalEvent(null)
      const xpNote = res.data.xpAwarded ? ` (+${res.data.xpAwarded} XP)` : ''
      showNotice('ok', `${res.data.message}${xpNote} · Ticket ${res.data.ticketCode}`)
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: any) => {
      showNotice('err', err?.response?.data?.error || 'Could not complete registration.')
    },
  })

  const subscribeMutation = useMutation({
    mutationFn: (email: string) =>
      api.post<{ message: string }>('/events/newsletter/subscribe', { email }),
    onSuccess: (res) => {
      setSubFeedback({ ok: true, msg: res.data.message })
      setSubEmail('')
    },
    onError: (err: any) => {
      setSubFeedback({
        ok: false,
        msg: err?.response?.data?.error || 'Subscription failed. Please verify email.',
      })
    },
  })

  const handleOpenRegistration = (ev: PlatformEvent) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/events' } } })
      return
    }
    const myStatus = ev.myRegistration?.regStatus
    if (myStatus === 'confirmed' || myStatus === 'waitlisted' || myStatus === 'pending') {
      navigate(`/events/${ev.id}`)
      return
    }
    setRegModalEvent(ev)
  }

  const applyFilterChip = (next: EventFilter) => {
    setActiveFilter(next)
    if (next === 'All Events') {
      setSearchParams({})
    } else {
      setSearchParams({ filter: next })
    }
  }

  const featuredEvent = useMemo(() => getNearestUpcomingEvent(events), [events])

  // Real platform metrics derived purely from live backend data
  const metrics = useMemo(() => {
    let liveCount = 0
    let upcomingCount = 0
    let completedCount = 0
    let openSeats = 0
    let totalConfirmed = 0

    for (const ev of events) {
      const state = getLifecycleState(ev)
      if (state === 'LIVE NOW') liveCount += 1
      if (state === 'STARTING SOON' || state === 'THIS WEEK' || state === 'UPCOMING') upcomingCount += 1
      if (state === 'COMPLETED') completedCount += 1
      if (state !== 'COMPLETED' && state !== 'CANCELLED') {
        openSeats += Math.max(0, Number(ev.slots || 0))
      }
      totalConfirmed += Number(ev.confirmedCount ?? Math.max(0, ev.total - ev.slots))
    }
    return { total: events.length, liveCount, upcomingCount, completedCount, openSeats, totalConfirmed }
  }, [events])

  const liveEvents = useMemo(
    () => events.filter((e) => getLifecycleState(e) === 'LIVE NOW'),
    [events],
  )

  const completedEvents = useMemo(
    () =>
      events
        .filter((e) => getLifecycleState(e) === 'COMPLETED')
        .sort((a, b) => (getStartDate(b)?.getTime() ?? 0) - (getStartDate(a)?.getTime() ?? 0)),
    [events],
  )

  const chronologicalTimelineEvents = useMemo(() => {
    const activeFuture = events
      .filter((e) => {
        const s = getLifecycleState(e)
        return s !== 'CANCELLED' && s !== 'COMPLETED'
      })
      .sort((a, b) => (getStartDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER) - (getStartDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER))
    return [...activeFuture, ...completedEvents]
  }, [events, completedEvents])

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matching = events.filter((ev) => {
      const state = getLifecycleState(ev)
      const typeLower = (ev.type || '').toLowerCase()

      if (activeFilter === 'Live' && state !== 'LIVE NOW') return false
      if (activeFilter === 'Starting Soon' && state !== 'STARTING SOON') return false
      if (
        activeFilter === 'Upcoming' &&
        !(state === 'STARTING SOON' || state === 'THIS WEEK' || state === 'UPCOMING')
      ) {
        return false
      }
      if (activeFilter === 'Completed' && state !== 'COMPLETED') return false
      if (activeFilter !== 'Completed' && activeFilter === 'All Events' && state === 'CANCELLED') {
        return false
      }
      if (activeFilter === 'Workshops' && !typeLower.includes('workshop')) return false
      if (activeFilter === 'Hackathons' && !typeLower.includes('hackathon')) return false
      if (activeFilter === 'Coding Competitions' && !typeLower.includes('competition')) return false
      if (activeFilter === 'Robotics' && !typeLower.includes('robotics')) return false
      if (activeFilter === 'Technical Seminars' && !typeLower.includes('seminar')) return false

      // Hide cancelled from upcoming-oriented categories
      if (
        (activeFilter === 'Upcoming' || activeFilter === 'Starting Soon' || activeFilter === 'Live') &&
        state === 'CANCELLED'
      ) {
        return false
      }

      if (!q) return true
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.type.toLowerCase().includes(q) ||
        ev.description.toLowerCase().includes(q) ||
        ev.location.toLowerCase().includes(q) ||
        (ev.tags || []).some((t) => t.toLowerCase().includes(q))
      )
    })

    if (sortMode === 'Nearest First') {
      return [...matching].sort((a, b) => {
        const aState = getLifecycleState(a)
        const bState = getLifecycleState(b)
        const rank = (s: string) =>
          s === 'LIVE NOW' ? 0 : s === 'STARTING SOON' ? 1 : s === 'THIS WEEK' ? 2 : s === 'UPCOMING' ? 3 : 4
        if (rank(aState) !== rank(bState)) return rank(aState) - rank(bState)
        const aMs = getStartDate(a)?.getTime() ?? Number.MAX_SAFE_INTEGER
        const bMs = getStartDate(b)?.getTime() ?? Number.MAX_SAFE_INTEGER
        return aMs - bMs
      })
    }

    if (sortMode === 'Recently Added') {
      return [...matching].sort((a, b) => {
        const aMs = a.createdAt ? Date.parse(a.createdAt) : 0
        const bMs = b.createdAt ? Date.parse(b.createdAt) : 0
        if (aMs !== bMs) return bMs - aMs
        return b.id.localeCompare(a.id)
      })
    }

    // Latest First
    return [...matching].sort(
      (a, b) => (getStartDate(b)?.getTime() ?? 0) - (getStartDate(a)?.getTime() ?? 0),
    )
  }, [events, activeFilter, searchQuery, sortMode])

  const isDefaultAll = activeFilter === 'All Events' && !searchQuery.trim()
  const otherEvents = useMemo(() => {
    if (!featuredEvent || !isDefaultAll) return filteredEvents
    const withoutFeatured = filteredEvents.filter((e) => e.id !== featuredEvent.id && getLifecycleState(e) !== 'COMPLETED')
    return withoutFeatured.length > 0 ? withoutFeatured : filteredEvents
  }, [filteredEvents, featuredEvent, isDefaultAll])

  return (
    <PublicLayout noTopPadding>
      {/* ── TOP COMMAND NAVIGATION BAR (Verified Live Routes Only) ─────────── */}
      <div className="pt-20 md:pt-24 bg-[#060913] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Link
              to="/events"
              className="px-3 py-1.5 rounded-lg bg-[#22d3ee]/15 border border-[#22d3ee]/45 font-mono text-[10px] font-bold uppercase tracking-wider text-[#22d3ee]"
            >
              Events
            </Link>
            <Link
              to="/challenges"
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-[#a855f7]/60 font-mono text-[10px] font-bold uppercase tracking-wider text-white/75 hover:text-[#c084fc] transition-colors"
            >
              Competitions
            </Link>
            <button
              type="button"
              onClick={() => {
                applyFilterChip('Workshops')
                discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-[#3b82f6]/60 font-mono text-[10px] font-bold uppercase tracking-wider text-white/75 hover:text-[#60a5fa] transition-colors"
            >
              Workshops
            </button>
            <Link
              to="/leaderboard"
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-[#d3ef57]/60 font-mono text-[10px] font-bold uppercase tracking-wider text-white/75 hover:text-[#d3ef57] transition-colors"
            >
              Leaderboard
            </Link>
            <Link
              to="/projects"
              className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 hover:border-[#ec4899]/60 font-mono text-[10px] font-bold uppercase tracking-wider text-white/75 hover:text-[#f472b6] transition-colors"
            >
              Community
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="px-3 py-1.5 rounded-lg bg-[#f97316]/15 border border-[#f97316]/45 font-mono text-[10px] font-bold uppercase tracking-wider text-[#fb923c] hover:bg-[#f97316] hover:text-[#060913] transition-colors"
              >
                Organizer Center ↗
              </Link>
            )}
          </div>

          {/* Grid vs Calendar Mode Toggle */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0b1220] border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3 py-1 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-[#22d3ee] text-[#060913]' : 'text-white/60 hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-sm">grid_view</span>
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3 py-1 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                viewMode === 'calendar' ? 'bg-[#a855f7] text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <span className="material-symbols-outlined text-sm">calendar_month</span>
              <span>Calendar</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── FUTURISTIC HERO + FEATURED NEAREST UPCOMING SPOTLIGHT ────────── */}
      <section className="relative py-10 md:py-14 px-4 sm:px-6 md:px-10 bg-gradient-to-b from-[#070b14] via-[#091020] to-[#060913] border-b border-white/10 overflow-hidden">
        {/* Subtle PCB Circuit Grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(34,211,238,0.45) 1px, transparent 1px), linear-gradient(90deg, rgba(168,85,247,0.35) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />

        <div className="max-w-[1440px] mx-auto relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#10192b] border border-[#22d3ee]/35 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#22d3ee] mb-4">
                <span className="w-2 h-2 rounded-full bg-[#d3ef57]" />
                CODE DYNAMOS // AUTONOMOUS EVENT COMMAND
              </div>
              <h1 className="font-['Orbitron'] font-black uppercase tracking-tight text-4xl sm:text-5xl lg:text-6xl text-white leading-[1.03] mb-4">
                BUILD. COMPETE.{' '}
                <span className="bg-gradient-to-r from-[#22d3ee] via-[#a855f7] to-[#f97316] bg-clip-text text-transparent">
                  DEPLOY LIVE.
                </span>
              </h1>
              <p className="text-sm sm:text-base text-[#c6c8b0] font-body leading-relaxed">
                Hackathons, robotics prototyping labs, knockout coding duels, and systems seminars — unified with real-time seat waitlists, team matchmaking, judging rubrics, and QR passes.
              </p>
            </div>

            {/* Authentic Community Telemetry Metrics (100% Backend Derived) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
              <div className="rounded-xl bg-[#0b1220] border border-white/10 px-4 py-3">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#22d3ee]">Live Now</div>
                <div className="font-['Orbitron'] text-2xl font-black text-white mt-1 tabular-nums">{metrics.liveCount}</div>
              </div>
              <div className="rounded-xl bg-[#0b1220] border border-white/10 px-4 py-3">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#c084fc]">Upcoming</div>
                <div className="font-['Orbitron'] text-2xl font-black text-white mt-1 tabular-nums">{metrics.upcomingCount}</div>
              </div>
              <div className="rounded-xl bg-[#0b1220] border border-white/10 px-4 py-3">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#d3ef57]">Open Seats</div>
                <div className="font-['Orbitron'] text-2xl font-black text-white mt-1 tabular-nums">{metrics.openSeats}</div>
              </div>
              <div className="rounded-xl bg-[#0b1220] border border-white/10 px-4 py-3">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#fb923c]">Registered</div>
                <div className="font-['Orbitron'] text-2xl font-black text-white mt-1 tabular-nums">{metrics.totalConfirmed}</div>
              </div>
            </div>
          </div>

          {/* Featured Nearest Upcoming / Live Event */}
          {featuredEvent && (
            <SpotlightEventBanner
              event={featuredEvent}
              otherCount={Math.max(0, otherEvents.length)}
              isPending={rsvpMutation.isPending && rsvpMutation.variables?.eventId === featuredEvent.id}
              onRegisterClick={handleOpenRegistration}
              onInspectPoster={(ev) =>
                ev.image && setLightbox({ img: ev.image, label: ev.title, tag: ev.type, year: ev.date })
              }
              onScrollToOthers={() =>
                discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            />
          )}
        </div>
      </section>

      {/* ── LIVE EVENTS DEDICATED BAND (Shown when live events are running) ── */}
      {liveEvents.length > 0 && (
        <section className="py-10 px-4 sm:px-6 md:px-10 bg-[#080e1a] border-b border-white/10">
          <div className="max-w-[1440px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#22d3ee] mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#22d3ee] animate-pulse" />
                  HAPPENING RIGHT NOW
                </div>
                <h2 className="font-['Orbitron'] font-black uppercase text-2xl sm:text-3xl text-white">
                  LIVE <span className="text-[#22d3ee]">ARENAS</span>
                </h2>
              </div>
              <span className="font-mono text-xs text-white/60 uppercase">
                {liveEvents.length} Active Session{liveEvents.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {liveEvents.map((ev, idx) => (
                <EventCard
                  key={`live-${ev.id}`}
                  ev={ev}
                  idx={idx}
                  isPending={rsvpMutation.isPending && rsvpMutation.variables?.eventId === ev.id}
                  onRegisterClick={handleOpenRegistration}
                  onFullscreen={() =>
                    ev.image && setLightbox({ img: ev.image, label: ev.title, tag: ev.type, year: ev.date })
                  }
                />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── SMART CHRONOLOGICAL TIMELINE ───────────────────────────────────── */}
      <EventEvolutionTimeline
        events={chronologicalTimelineEvents}
        compactTopPadding
        onSelectFallback={() =>
          discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />

      {/* ── EVENT DISCOVERY, SEARCH, FILTERS & CALENDAR / GRID ─────────────── */}
      <section ref={discoveryRef} className="py-12 md:py-16 px-4 sm:px-6 md:px-10 bg-[#060913]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#f97316] mb-1.5">
                DISCOVERY ENGINE // ALL OPERATIONS
              </div>
              <h2 className="font-['Orbitron'] font-black uppercase text-3xl sm:text-4xl text-white">
                {viewMode === 'calendar'
                  ? 'EVENT CALENDAR'
                  : isDefaultAll && featuredEvent
                  ? 'UPCOMING & OTHER EVENTS'
                  : 'EXPLORE EVENTS'}
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => archiveRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                className="font-mono text-[10px] uppercase tracking-widest text-white/60 hover:text-[#ec4899] transition-colors"
              >
                Previous Missions ({completedEvents.length}) ↓
              </button>
            </div>
          </div>

          {/* Search & Sort Dock */}
          <div className="sticky top-3 z-30 rounded-2xl bg-[#0b1220]/95 backdrop-blur-md border border-white/10 p-4 mb-8 shadow-[0_20px_55px_rgba(3,7,18,0.75)]">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-3">
              <div className="relative flex-1 lg:max-w-sm">
                <span className="material-symbols-outlined text-base text-white/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events by name, category, tags..."
                  className="w-full rounded-xl bg-[#070b14] border border-white/10 focus:border-[#22d3ee] pl-10 pr-9 py-2.5 text-xs font-mono text-white placeholder:text-white/35 outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                    aria-label="Clear search"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <AnimatedDropdown
                  label="Sort"
                  value={sortMode}
                  options={SORT_OPTIONS}
                  onChange={setSortMode}
                />
              </div>

              <div className="lg:ml-auto flex items-center gap-3">
                <span className="font-mono text-[10px] text-[#22d3ee] uppercase tracking-widest">
                  {viewMode === 'calendar' ? `${events.length} scheduled` : `${otherEvents.length} shown`}
                </span>
                {(activeFilter !== 'All Events' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      applyFilterChip('All Events')
                      setSearchQuery('')
                    }}
                    className="font-mono text-[10px] uppercase tracking-wider text-white/60 hover:text-[#d3ef57] underline"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>

            {/* Category & State Filter Chips */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-white/[0.07]">
              {FILTER_OPTIONS.map((f) => {
                const active = activeFilter === f
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => applyFilterChip(f)}
                    className={`px-3.5 py-1.5 rounded-lg font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#22d3ee] text-[#060913]'
                        : 'bg-[#070b14] border border-white/10 text-white/65 hover:border-[#a855f7]/60 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Content Area: Loading / Error / Calendar / Grid */}
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[460px] rounded-2xl bg-[#0b1220] border border-white/10 p-5 animate-pulse flex flex-col justify-between"
                >
                  <div className="h-44 rounded-xl bg-white/5" />
                  <div className="space-y-3">
                    <div className="h-5 w-3/4 bg-white/10 rounded" />
                    <div className="h-4 w-full bg-white/5 rounded" />
                  </div>
                  <div className="h-10 rounded-xl bg-white/10" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="rounded-2xl bg-[#0b1220] border border-[#ef4444]/40 p-10 text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-[#ef4444]">cloud_off</span>
              <h3 className="font-['Orbitron'] font-bold uppercase text-lg text-white">
                Failed to load live events
              </h3>
              <p className="font-mono text-xs text-white/60">
                Ensure the API backend is reachable and try refreshing.
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-5 py-2.5 rounded-xl bg-[#22d3ee] text-[#060913] font-mono text-xs font-black uppercase tracking-wider"
              >
                Retry Sync
              </button>
            </div>
          ) : viewMode === 'calendar' ? (
            <EventCalendarView events={filteredEvents} />
          ) : otherEvents.length === 0 ? (
            <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-12 text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-[#a855f7]">event_busy</span>
              <h3 className="font-['Orbitron'] font-bold uppercase text-lg text-white">
                No Matching Events Found
              </h3>
              <p className="font-mono text-xs text-white/55">
                Adjust search keywords or category filters, or inspect upcoming events in the calendar.
              </p>
              {(activeFilter !== 'All Events' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    applyFilterChip('All Events')
                    setSearchQuery('')
                  }}
                  className="mt-2 px-5 py-2 rounded-xl bg-[#22d3ee] text-[#060913] font-mono text-[10px] font-black uppercase tracking-wider"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {otherEvents.map((ev, idx) => (
                <EventCard
                  key={ev.id}
                  ev={ev}
                  idx={idx}
                  isPending={rsvpMutation.isPending && rsvpMutation.variables?.eventId === ev.id}
                  onRegisterClick={handleOpenRegistration}
                  onFullscreen={() =>
                    ev.image && setLightbox({ img: ev.image, label: ev.title, tag: ev.type, year: ev.date })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── PREVIOUS MISSIONS — BUILT BY OUR COMMUNITY (Completed Archive) ──── */}
      <section ref={archiveRef} className="py-14 px-4 sm:px-6 md:px-10 bg-[#070b14] border-t border-white/10">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#f472b6] mb-2">
                <span className="w-2 h-2 rounded-full bg-[#ec4899]" />
                HALL OF ARCHIVED SPRINTS
              </div>
              <h2 className="font-['Orbitron'] font-black uppercase text-2xl sm:text-4xl text-white">
                PREVIOUS MISSIONS — <span className="text-[#c084fc]">BUILT BY OUR COMMUNITY</span>
              </h2>
            </div>

            <Link
              to="/projects"
              className="font-mono text-xs font-bold uppercase tracking-wider text-[#22d3ee] hover:underline inline-flex items-center gap-1.5"
            >
              <span>Browse Community Projects Showcase</span>
              <span>→</span>
            </Link>
          </div>

          {completedEvents.length === 0 ? (
            <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-8 text-center font-mono text-xs text-white/50">
              Completed events will archive here automatically once they conclude.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
              {completedEvents.map((ev, idx) => (
                <EventCard
                  key={`archive-${ev.id}`}
                  ev={ev}
                  idx={idx}
                  variant="archive"
                  onRegisterClick={handleOpenRegistration}
                  onFullscreen={() =>
                    ev.image && setLightbox({ img: ev.image, label: ev.title, tag: ev.type, year: ev.date })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── EVENT DISPATCH NEWSLETTER SUBSCRIPTION (Real DB Persistence) ────── */}
      <section className="py-12 px-4 sm:px-6 md:px-10 bg-gradient-to-r from-[#0b1220] via-[#10192b] to-[#0b1220] border-t border-white/10">
        <div className="max-w-[1100px] mx-auto rounded-2xl bg-[#060913]/90 border border-[#a855f7]/35 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#d3ef57] mb-1.5">
              DISPATCH ALERTS // NEVER MISS A DROP
            </div>
            <h3 className="font-['Orbitron'] font-black uppercase text-xl sm:text-2xl text-white mb-1.5">
              Subscribe to Event &amp; Hackathon Announcements
            </h3>
            <p className="text-xs sm:text-sm text-[#c6c8b0]/85 font-body">
              Receive instant alerts for upcoming robotics builds, hackathon registrations, and prize drops at Code Dynamos.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (subEmail.trim()) subscribeMutation.mutate(subEmail.trim())
            }}
            className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto lg:min-w-[380px]"
          >
            <input
              type="email"
              required
              value={subEmail}
              onChange={(e) => setSubEmail(e.target.value)}
              placeholder="you@cmru.edu.in"
              className="flex-1 rounded-xl bg-[#0b1220] border border-white/15 focus:border-[#22d3ee] px-4 py-3 text-xs font-mono text-white outline-none"
            />
            <button
              type="submit"
              disabled={subscribeMutation.isPending}
              className="px-5 py-3 rounded-xl bg-gradient-to-r from-[#a855f7] to-[#22d3ee] text-white font-mono text-[10px] font-black uppercase tracking-widest hover:brightness-110 transition-all disabled:opacity-50"
            >
              {subscribeMutation.isPending ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
        </div>
        {subFeedback && (
          <p
            className={`max-w-[1100px] mx-auto mt-3 text-right font-mono text-xs ${
              subFeedback.ok ? 'text-[#d3ef57]' : 'text-[#fca5a5]'
            }`}
          >
            {subFeedback.msg}
          </p>
        )}
      </section>

      {/* Registration Modal */}
      <EventRegistrationModal
        event={regModalEvent}
        user={user}
        isPending={rsvpMutation.isPending}
        onClose={() => setRegModalEvent(null)}
        onSubmit={(payload) => {
          if (!regModalEvent) return
          rsvpMutation.mutate({ eventId: regModalEvent.id, ...payload })
        }}
      />

      {/* Toast Notice */}
      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 right-6 z-[190] max-w-sm rounded-xl border px-4 py-3 shadow-2xl bg-[#0b1220] flex items-center gap-3"
            style={{ borderColor: notice.type === 'ok' ? '#22d3ee' : '#ef4444' }}
          >
            <span className={`material-symbols-outlined text-lg ${notice.type === 'ok' ? 'text-[#22d3ee]' : 'text-[#ef4444]'}`}>
              {notice.type === 'ok' ? 'check_circle' : 'error'}
            </span>
            <span className="font-mono text-xs text-white">{notice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setLightbox(null)}
          >
            <button
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#22d3ee]"
              onClick={() => setLightbox(null)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()}>
              <img src={lightbox.img} alt={lightbox.label} className="w-full max-h-[85vh] object-contain rounded-xl border border-white/10" />
              <div className="mt-4 flex items-center gap-4">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#22d3ee]">{lightbox.tag} / {lightbox.year}</span>
                <span className="text-white font-['Orbitron'] font-bold uppercase text-sm">{lightbox.label}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicLayout>
  )
}

export default EventsPage
