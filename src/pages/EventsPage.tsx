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
      {/* ── INDUSTRIAL NAVIGATION BAR ─────────────────────────────────────── */}
      <div className="pt-20 md:pt-24 bg-[#070605] border-b border-[#707889]/25">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Link
              to="/events"
              className="px-3.5 py-1.5 bg-[#B4581B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FEFEFE]"
            >
              Events
            </Link>
            <Link
              to="/challenges"
              className="px-3.5 py-1.5 bg-[#0E0D0C] border border-[#707889]/30 hover:border-[#B4581B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FEFEFE]/80 hover:text-[#D97736] transition-colors"
            >
              Competitions
            </Link>
            <button
              type="button"
              onClick={() => {
                applyFilterChip('Workshops')
                discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
              className="px-3.5 py-1.5 bg-[#0E0D0C] border border-[#707889]/30 hover:border-[#B4581B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FEFEFE]/80 hover:text-[#D97736] transition-colors"
            >
              Workshops
            </button>
            <Link
              to="/leaderboard"
              className="px-3.5 py-1.5 bg-[#0E0D0C] border border-[#707889]/30 hover:border-[#B4581B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FEFEFE]/80 hover:text-[#D97736] transition-colors"
            >
              Leaderboard
            </Link>
            <Link
              to="/projects"
              className="px-3.5 py-1.5 bg-[#0E0D0C] border border-[#707889]/30 hover:border-[#B4581B] font-mono text-[10px] font-bold uppercase tracking-wider text-[#FEFEFE]/80 hover:text-[#D97736] transition-colors"
            >
              Community
            </Link>
            {isAdmin && (
              <Link
                to="/admin"
                className="px-3.5 py-1.5 bg-[#141311] border border-[#B4581B]/60 font-mono text-[10px] font-bold uppercase tracking-wider text-[#D97736] hover:bg-[#B4581B] hover:text-[#FEFEFE] transition-colors"
              >
                Organizer Console ↗
              </Link>
            )}
          </div>

          {/* Grid vs Calendar Mode */}
          <div className="flex items-center border border-[#707889]/35 bg-[#0E0D0C]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                viewMode === 'grid' ? 'bg-[#B4581B] text-[#FEFEFE]' : 'text-[#707889] hover:text-[#FEFEFE]'
              }`}
            >
              <span className="material-symbols-outlined text-sm">grid_view</span>
              <span>Grid</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors ${
                viewMode === 'calendar' ? 'bg-[#B4581B] text-[#FEFEFE]' : 'text-[#707889] hover:text-[#FEFEFE]'
              }`}
            >
              <span className="material-symbols-outlined text-sm">calendar_month</span>
              <span>Calendar</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── STARK EDITORIAL HERO + FEATURED NEAREST EVENT SPOTLIGHT ────────── */}
      <section className="relative py-12 md:py-16 px-4 sm:px-6 md:px-10 bg-[#070605] border-b border-[#707889]/25 overflow-hidden">
        {/* Subtle Architectural Drafting Hairline Grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(rgba(112,120,137,0.14) 1px, transparent 1px), linear-gradient(90deg, rgba(112,120,137,0.14) 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />

        <div className="max-w-[1440px] mx-auto relative z-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-8 border-b border-[#707889]/25">
            <div className="max-w-2xl">
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-[#707889] mb-3">
                CODE DYNAMOS // CMR UNIVERSITY · FIELD OPERATIONS
              </div>
              <h1 className="font-['Space_Grotesk'] font-bold uppercase tracking-tight text-4xl sm:text-5xl lg:text-6xl text-[#FEFEFE] leading-[1.02] mb-4">
                ENGINEERED TO{' '}
                <span className="text-[#B4581B]">COMPETE.</span>
              </h1>
              <p className="text-sm sm:text-base text-[#9A9593] font-body leading-relaxed max-w-xl">
                Hackathons, robotics hardware labs, coding brackets, and technical workshops — mapped chronologically with live capacities, waitlists, and instant verification passes.
              </p>
            </div>

            {/* Clean Spec-Table Telemetry */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[#707889]/30 divide-x divide-[#707889]/25 bg-[#0E0D0C] shrink-0">
              <div className="px-5 py-3.5">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#707889]">Live Now</div>
                <div className="font-['Space_Grotesk'] text-2xl font-bold text-[#D97736] mt-1 tabular-nums">{metrics.liveCount}</div>
              </div>
              <div className="px-5 py-3.5">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#707889]">Upcoming</div>
                <div className="font-['Space_Grotesk'] text-2xl font-bold text-[#FEFEFE] mt-1 tabular-nums">{metrics.upcomingCount}</div>
              </div>
              <div className="px-5 py-3.5">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#707889]">Open Seats</div>
                <div className="font-['Space_Grotesk'] text-2xl font-bold text-[#FEFEFE] mt-1 tabular-nums">{metrics.openSeats}</div>
              </div>
              <div className="px-5 py-3.5">
                <div className="font-mono text-[9px] uppercase tracking-widest text-[#707889]">Registered</div>
                <div className="font-['Space_Grotesk'] text-2xl font-bold text-[#FEFEFE] mt-1 tabular-nums">{metrics.totalConfirmed}</div>
              </div>
            </div>
          </div>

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

      {/* ── LIVE EVENTS SECTOR ──────────────────────────────────────────────── */}
      {liveEvents.length > 0 && (
        <section className="py-12 px-4 sm:px-6 md:px-10 bg-[#0B0A09] border-b border-[#707889]/25">
          <div className="max-w-[1440px] mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#D97736] mb-1">
                  <span className="w-2 h-2 bg-[#B4581B]" />
                  <span>ACTIVE DEPLOYMENT</span>
                </div>
                <h2 className="font-['Space_Grotesk'] font-bold uppercase text-2xl sm:text-3xl text-[#FEFEFE]">
                  LIVE <span className="text-[#B4581B]">SESSIONS</span>
                </h2>
              </div>
              <span className="font-mono text-xs text-[#707889] uppercase">
                {liveEvents.length} ACTIVE UNIT{liveEvents.length > 1 ? 'S' : ''}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

      {/* ── INTERACTIVE OPERATIONS ROUTE MAP TIMELINE ──────────────────────── */}
      <EventEvolutionTimeline
        events={chronologicalTimelineEvents}
        compactTopPadding
        onSelectFallback={() =>
          discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />

      {/* ── SPEC GRID & CALENDAR DISCOVERY ────────────────────────────────── */}
      <section ref={discoveryRef} className="py-14 px-4 sm:px-6 md:px-10 bg-[#070605]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.28em] text-[#707889] mb-1.5">
                SPECIFICATION DIRECTORY
              </div>
              <h2 className="font-['Space_Grotesk'] font-bold uppercase text-3xl sm:text-4xl text-[#FEFEFE]">
                {viewMode === 'calendar'
                  ? 'SCHEDULE MATRIX'
                  : isDefaultAll && featuredEvent
                  ? 'OTHER SCHEDULED EVENTS'
                  : 'ALL OPERATIONS'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => archiveRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="font-mono text-[10px] uppercase tracking-widest text-[#707889] hover:text-[#D97736] transition-colors"
            >
              Previous Missions ({completedEvents.length}) ↓
            </button>
          </div>

          {/* Search & Filter Dock */}
          <div className="sticky top-3 z-30 bg-[#0E0D0C]/95 backdrop-blur-md border border-[#707889]/30 p-4 mb-8">
            <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-3">
              <div className="relative flex-1 lg:max-w-sm">
                <span className="material-symbols-outlined text-base text-[#707889] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none">
                  search
                </span>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events, categories, tags..."
                  className="w-full bg-[#070605] border border-[#707889]/35 focus:border-[#B4581B] pl-10 pr-9 py-2.5 text-xs font-mono text-[#FEFEFE] placeholder:text-[#5F5858] outline-none"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#707889] hover:text-[#FEFEFE]"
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
                <span className="font-mono text-[10px] text-[#D97736] uppercase tracking-widest">
                  {viewMode === 'calendar' ? `${events.length} UNITS` : `${otherEvents.length} SHOWN`}
                </span>
                {(activeFilter !== 'All Events' || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      applyFilterChip('All Events')
                      setSearchQuery('')
                    }}
                    className="font-mono text-[10px] uppercase tracking-wider text-[#707889] hover:text-[#FEFEFE] underline"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pt-2 border-t border-[#707889]/20">
              {FILTER_OPTIONS.map((f) => {
                const active = activeFilter === f
                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => applyFilterChip(f)}
                    className={`px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-[#B4581B] text-[#FEFEFE]'
                        : 'bg-[#070605] border border-[#707889]/30 text-[#9A9593] hover:border-[#B4581B] hover:text-[#FEFEFE]'
                    }`}
                  >
                    {f}
                  </button>
                )
              })}
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[460px] bg-[#0E0D0C] border border-[#707889]/25 p-5 animate-pulse flex flex-col justify-between"
                >
                  <div className="h-44 bg-white/5" />
                  <div className="space-y-3">
                    <div className="h-5 w-3/4 bg-white/10" />
                    <div className="h-4 w-full bg-white/5" />
                  </div>
                  <div className="h-10 bg-white/10" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="bg-[#0E0D0C] border border-[#991b1b] p-10 text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-[#fca5a5]">cloud_off</span>
              <h3 className="font-['Space_Grotesk'] font-bold uppercase text-lg text-[#FEFEFE]">
                Failed to load live events
              </h3>
              <button
                type="button"
                onClick={() => refetch()}
                className="px-5 py-2.5 bg-[#B4581B] text-[#FEFEFE] font-mono text-xs font-bold uppercase tracking-wider"
              >
                Retry Sync
              </button>
            </div>
          ) : viewMode === 'calendar' ? (
            <EventCalendarView events={filteredEvents} />
          ) : otherEvents.length === 0 ? (
            <div className="bg-[#0E0D0C] border border-[#707889]/25 p-12 text-center space-y-3">
              <span className="material-symbols-outlined text-4xl text-[#707889]">event_busy</span>
              <h3 className="font-['Space_Grotesk'] font-bold uppercase text-lg text-[#FEFEFE]">
                No Matching Events Found
              </h3>
              <p className="font-mono text-xs text-[#707889]">
                Adjust search terms or category filters to inspect scheduled units.
              </p>
              {(activeFilter !== 'All Events' || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    applyFilterChip('All Events')
                    setSearchQuery('')
                  }}
                  className="mt-2 px-5 py-2 bg-[#B4581B] text-[#FEFEFE] font-mono text-[10px] font-bold uppercase tracking-wider"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

      {/* ── PREVIOUS MISSIONS — BUILT BY OUR COMMUNITY ──────────────────────── */}
      <section ref={archiveRef} className="py-14 px-4 sm:px-6 md:px-10 bg-[#0B0A09] border-t border-[#707889]/25">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8 pb-5 border-b border-[#707889]/20">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#707889] mb-2">
                ARCHIVED OPERATIONS LOG
              </div>
              <h2 className="font-['Space_Grotesk'] font-bold uppercase text-2xl sm:text-4xl text-[#FEFEFE]">
                PREVIOUS MISSIONS — <span className="text-[#B4581B]">BUILT BY OUR COMMUNITY</span>
              </h2>
            </div>

            <Link
              to="/projects"
              className="font-mono text-xs font-bold uppercase tracking-wider text-[#D97736] hover:text-[#FEFEFE] inline-flex items-center gap-1.5"
            >
              <span>Browse Community Projects</span>
              <span>→</span>
            </Link>
          </div>

          {completedEvents.length === 0 ? (
            <div className="bg-[#0E0D0C] border border-[#707889]/25 p-8 text-center font-mono text-xs text-[#707889]">
              Completed events will archive here automatically once they conclude.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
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

      {/* ── EVENT DISPATCH SUBSCRIPTION ─────────────────────────────────────── */}
      <section className="py-12 px-4 sm:px-6 md:px-10 bg-[#070605] border-t border-[#707889]/25">
        <div className="max-w-[1100px] mx-auto bg-[#0E0D0C] border border-[#707889]/30 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <div className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#D97736] mb-1.5">
              FIELD DISPATCH SUBSCRIPTION
            </div>
            <h3 className="font-['Space_Grotesk'] font-bold uppercase text-xl sm:text-2xl text-[#FEFEFE] mb-1.5">
              Subscribe to Event &amp; Hackathon Bulletins
            </h3>
            <p className="text-xs sm:text-sm text-[#9A9593] font-body">
              Receive verified dispatches for upcoming robotics sprints, hackathons, and workshops at Code Dynamos.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (subEmail.trim()) subscribeMutation.mutate(subEmail.trim())
            }}
            className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto lg:min-w-[380px]"
          >
            <input
              type="email"
              required
              value={subEmail}
              onChange={(e) => setSubEmail(e.target.value)}
              placeholder="you@cmru.edu.in"
              className="flex-1 bg-[#070605] border border-[#707889]/40 focus:border-[#B4581B] px-4 py-3 text-xs font-mono text-[#FEFEFE] outline-none"
            />
            <button
              type="submit"
              disabled={subscribeMutation.isPending}
              className="px-6 py-3 bg-[#B4581B] hover:bg-[#D97736] text-[#FEFEFE] font-mono text-[10px] font-bold uppercase tracking-widest transition-colors disabled:opacity-50"
            >
              {subscribeMutation.isPending ? 'Saving...' : 'Subscribe'}
            </button>
          </form>
        </div>
        {subFeedback && (
          <p
            className={`max-w-[1100px] mx-auto mt-3 text-right font-mono text-xs ${
              subFeedback.ok ? 'text-[#D97736]' : 'text-[#fca5a5]'
            }`}
          >
            {subFeedback.msg}
          </p>
        )}
      </section>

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

      <AnimatePresence>
        {notice && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-6 right-6 z-[190] max-w-sm border px-4 py-3 shadow-2xl bg-[#0E0D0C] flex items-center gap-3"
            style={{ borderColor: notice.type === 'ok' ? '#B4581B' : '#991b1b' }}
          >
            <span className={`material-symbols-outlined text-lg ${notice.type === 'ok' ? 'text-[#D97736]' : 'text-[#fca5a5]'}`}>
              {notice.type === 'ok' ? 'check_circle' : 'error'}
            </span>
            <span className="font-mono text-xs text-[#FEFEFE]">{notice.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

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
              className="absolute top-6 right-6 w-10 h-10 border border-[#707889]/40 flex items-center justify-center text-[#FEFEFE] hover:border-[#B4581B]"
              onClick={() => setLightbox(null)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()}>
              <img src={lightbox.img} alt={lightbox.label} className="w-full max-h-[85vh] object-contain border border-[#707889]/30" />
              <div className="mt-4 flex items-center gap-4">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-[#D97736]">{lightbox.tag} / {lightbox.year}</span>
                <span className="text-[#FEFEFE] font-['Space_Grotesk'] font-bold uppercase text-sm">{lightbox.label}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicLayout>
  )
}

export default EventsPage
