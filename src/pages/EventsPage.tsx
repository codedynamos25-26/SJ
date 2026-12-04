import { useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import AnimatedDropdown from '../components/ui/AnimatedDropdown'
import EventEvolutionTimeline from '../components/events/EventEvolutionTimeline'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { getCategoryColor, sortNewestFirst } from '../lib/sortByDate'

const FILTERS = ['All', 'Workshop', 'Hackathon', 'Meetup', 'Competition'] as const
type Filter = typeof FILTERS[number]
const PHASE_FILTERS = ['All', 'Active', 'Upcoming', 'Finished'] as const
type PhaseFilter = typeof PHASE_FILTERS[number]

interface Event {
  id: string; type: string; date: string; title: string
  description: string; slots: number; total: number
  status: string; location: string; accent: string; image?: string
  endsAt?: string | null
  closedByTime?: boolean
  platform?: string; externalUrl?: string
  benefits?: string[]
  schedule?: { time: string; activity: string }[]
  requirements?: string[]
  enrolledByMe?: boolean
}

const typeColor: Record<string, string> = {
  Workshop: 'bg-[#fbbf24] text-[#07090d]',
  Hackathon: 'bg-[#dc2626] text-white',
  Meetup: 'bg-[#10b981] text-[#07090d]',
  Competition: 'bg-[#0ea5e9] text-[#07090d]',
}

const accentClass: Record<string, string> = {
  '#d3ef57': 'text-[#fbbf24]',
  '#dbb8ff': 'text-[#F4F1EA]',
  '#74facb': 'text-[#fbbf24]',
  '#ffb4ab': 'text-[#ef4444]',
}

const DEMO_EVENTS: Event[] = [
  {
    id: 'demo-ev-1',
    type: 'Hackathon',
    date: 'APRIL 8–9, 2026',
    title: "Web Weave '26",
    description: 'Two-day hybrid web architecture & creative UI hackathon built for speed, craft, and clean engineering.',
    slots: 24,
    total: 120,
    status: 'Upcoming',
    location: 'CMR University • Bengaluru',
    accent: '#d3ef57',
    image: '/demo/scene_1.webp',
  },
  {
    id: 'demo-ev-2',
    type: 'Competition',
    date: 'MAY 16, 2026',
    title: 'Code Clash Showdown',
    description: 'Algorithmic knockout rounds testing data structures, dynamic programming, and time-critical logic.',
    slots: 18,
    total: 90,
    status: 'Active',
    location: 'Main Auditorium',
    accent: '#ffb4ab',
    image: '/demo/scene_2.webp',
  },
  {
    id: 'demo-ev-3',
    type: 'Workshop',
    date: 'FEB 21, 2026',
    title: 'Systems Architecture Live',
    description: 'Deep-dive practical seminar on distributed backends, container scaling, and zero-downtime APIs.',
    slots: 0,
    total: 80,
    status: 'Finished',
    location: 'Lakeside Seminar Hall',
    accent: '#74facb',
    image: '/demo/scene_3.webp',
  },
  {
    id: 'demo-ev-4',
    type: 'Meetup',
    date: 'NOV 12, 2025',
    title: 'Hardware & Embedded Lab',
    description: 'Hands-on microcontroller interfacing, sensor telemetry, and embedded firmware sprint with live hardware kits.',
    slots: 0,
    total: 60,
    status: 'Finished',
    location: 'CMRU Innovation Lab',
    accent: '#d3ef57',
    image: '/demo/scene_4.webp',
  },
]

const fetchEvents = () =>
  api
    .get<Event[]>('/events', { timeout: 10000 })
    .then((r) => (r.data && r.data.length > 0 ? r.data : DEMO_EVENTS))
    .catch(() => DEMO_EVENTS)

const parseDate = (value?: string | null) => {
  if (!value) return null
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

const isFinishedEvent = (ev: Event) => {
  const status = (ev.status || '').toLowerCase()
  if (status === 'closed' || status === 'finished') return true
  const end = parseDate(ev.endsAt)
  return !!(end && end.getTime() < Date.now())
}

const isUpcomingEvent = (ev: Event) => {
  if (isFinishedEvent(ev)) return false
  const eventDate = parseDate(ev.date)
  if (eventDate) return eventDate.getTime() > Date.now()
  const status = (ev.status || '').toLowerCase()
  return status === 'upcoming'
}

const EventsPage = () => {
  const [filter, setFilter] = useState<Filter>('All')
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('All')
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)
  const queueRef = useRef<HTMLElement | null>(null)
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const { data: rawEvents = [], isLoading } = useQuery({
    queryKey: ['events'],
    retry: false,
    queryFn: fetchEvents,
  })

  const events = sortNewestFirst(rawEvents, (e) => e.date)

  const rsvpMutation = useMutation({
    mutationFn: (eventId: string) => api.post(`/events/${eventId}/rsvp`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
  })

  const handleRsvp = (eventId: string) => {
    if (!user) {
      navigate('/login', { state: { from: { pathname: '/events' } } })
      return
    }
    rsvpMutation.mutate(eventId)
  }

  const filtered = events.filter((e) => {
    const typeMatch = filter === 'All' || e.type === filter
    if (!typeMatch) return false

    if (phaseFilter === 'All') return true
    if (phaseFilter === 'Finished') return isFinishedEvent(e)
    if (phaseFilter === 'Upcoming') return isUpcomingEvent(e)
    return !isFinishedEvent(e) && !isUpcomingEvent(e)
  })

  return (
    <PublicLayout>
      {/* Scroll-Driven Old-Computers-to-Modern-Tech Event Evolution Timeline */}
      <EventEvolutionTimeline
        events={events}
        onSelectFallback={() =>
          queueRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      />

      {/* Header */}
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
          className="max-w-[1440px] mx-auto relative z-10"
        >
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[10px] font-bold tracking-[0.28em] text-[#ef4444] uppercase mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse shadow-[0_0_8px_#ef4444]" />
            UPCOMING &amp; PAST EVENTS // CMRU
          </div>
          <h1 className="group relative inline-block text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-tight mb-4 font-['Montserrat'] text-[#F4F1EA] overflow-hidden pr-3">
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
            className="h-1 w-28 bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent mb-5 origin-left"
          />
          <p className="text-white/65 font-body max-w-xl text-sm md:text-base leading-relaxed">
            High-signal technical events curated for elite builders. Workshops, hackathons, and community sprints.
          </p>
        </motion.div>
      </section>

      {/* Floating Filter Dock */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0f17] border border-white/10 px-4 md:px-6 py-3 shadow-[0_20px_60px_rgba(0,0,0,0.65)]"
      >
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
          <AnimatedDropdown
            label="Status"
            value={phaseFilter}
            options={PHASE_FILTERS}
            onChange={setPhaseFilter}
          />

          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {FILTERS.map((f) => {
              const active = filter === f
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`relative px-4 py-2 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-colors ${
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
          <div className="sm:ml-auto flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-[#fbbf24]/80 uppercase tracking-widest">
              {filtered.length} shown
            </span>
          </div>
        </div>
      </motion.section>

      {/* Events Grid */}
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
              {filtered.map((ev, idx) => (
                <EventCard
                  key={ev.id}
                  idx={idx}
                  ev={ev}
                  user={user}
                  handleRsvp={handleRsvp}
                  rsvpMutation={rsvpMutation}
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
                    No events found in this category.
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

function EventCard({ ev, idx, user, handleRsvp, rsvpMutation, onFullscreen }: { ev: Event; idx: number; user: unknown; handleRsvp: (id: string) => void; rsvpMutation: { isPending: boolean; variables?: string }; onFullscreen: () => void }) {
  const isFull = ev.slots === 0
  const isFinished = isFinishedEvent(ev)
  const isPending = rsvpMutation.isPending && rsvpMutation.variables === ev.id
  const accentText = accentClass[ev.accent] ?? 'text-[#fbbf24]'
  const filled = Math.max(0, ev.total - ev.slots)
  const fillPct = ev.total > 0 ? Math.min(100, Math.round((filled / ev.total) * 100)) : 0
  const catColor = getCategoryColor(ev.type)

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.4, delay: Math.min(idx * 0.06, 0.24), ease: 'easeOut' }}
      whileHover={
        isFinished
          ? { y: -3, transition: { type: 'spring', stiffness: 420, damping: 24, delay: 0 } }
          : { y: -6, transition: { type: 'spring', stiffness: 440, damping: 24, delay: 0 } }
      }
      className={`group relative rounded-2xl bg-[#0b0f17] border border-white/10 hover:border-[#ef4444]/85 overflow-hidden shadow-[0_22px_65px_rgba(0,0,0,0.7)] hover:shadow-[0_26px_70px_rgba(220,38,38,0.28)] flex flex-col min-h-[455px] transition-colors transition-shadow duration-300 will-change-transform ${
        isFinished ? 'opacity-85 hover:opacity-100' : ''
      }`}
    >
      {/* Top Crimson-to-Gold Laser Accent + Hover Katana Gleam */}
      <div className="absolute top-0 left-0 right-0 h-[2px] group-hover:h-[3px] transition-all duration-300 bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent z-20" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-28 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/25 to-[#ef4444]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-10"
      />

      {/* Header Area */}
      <div className="h-48 relative overflow-hidden bg-[#07090d] border-b border-white/10">
        {ev.image ? (
          <div className="w-full h-full relative">
            <img
              src={ev.image}
              alt={ev.title}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105"
            />
            <button
              onClick={(e) => { e.stopPropagation(); onFullscreen(); }}
              className="absolute top-3.5 left-3.5 z-20 w-8 h-8 rounded-lg flex items-center justify-center transition-all border bg-black/70 text-white/75 border-white/15 hover:border-[#fbbf24] hover:text-[#fbbf24] hover:scale-110"
              title="View Event Photo"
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
                'linear-gradient(rgba(239,68,68,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.06) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          >
            <div className="w-12 h-12 rounded-xl border border-[#ef4444]/35 bg-[#dc2626]/10 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:rotate-6 group-hover:border-[#fbbf24]/75 group-hover:bg-[#dc2626]/25 group-hover:shadow-[0_0_20px_rgba(239,68,68,0.35)] transition-all duration-300">
              <span className="material-symbols-outlined text-2xl text-[#ef4444] group-hover:text-[#fbbf24] transition-colors">
                {ev.platform ? 'terminal' : 'event'}
              </span>
            </div>
            <div className="text-[9px] text-white/40 uppercase tracking-[0.28em] space-y-1 text-center">
              <div>CMRU // EVENT #{ev.id.slice(0, 4).toUpperCase()}</div>
              <div className={accentText}>{ev.location.toUpperCase()}</div>
            </div>
          </div>
        )}

        <div className={`absolute top-3.5 right-3.5 px-3 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-[0.18em] shadow-lg ${typeColor[ev.type] ?? 'bg-[#dc2626] text-white'}`}>
          {ev.type}
        </div>
      </div>

      <div className="p-7 flex flex-col flex-1 justify-between">
        <div>
          <div className="text-[10px] font-mono font-bold tracking-[0.22em] mb-3 flex flex-wrap items-center gap-1.5">
            <span className={catColor.textDarkBg}>{(ev.type || 'Event').toUpperCase()}</span>
            <span className="text-white/35">·</span>
            <span className={accentText}>{ev.date} · {ev.location} {ev.platform && `· ${ev.platform.toUpperCase()}`}</span>
          </div>
          <Link to={`/events/${ev.id}`} className="after:absolute after:inset-0 after:z-10">
            <h3 className="font-['Poppins'] text-xl font-extrabold uppercase text-[#F4F1EA] mb-2.5 leading-snug group-hover:text-[#fbbf24] transition-colors">
              {ev.title}
            </h3>
          </Link>
          <p className="text-xs md:text-[13px] text-[#c6c8b0] mb-6 font-body leading-relaxed line-clamp-3">{ev.description}</p>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-4">
          {/* Participants */}
          <div>
            <div className="flex justify-between text-[10px] font-mono uppercase tracking-wider text-white/55 mb-2">
              <span>Squad Capacity</span>
              <span className={isFull ? 'text-[#ef4444] font-bold' : 'text-[#fbbf24] font-bold'}>
                {isFull ? 'FULL' : `${filled} / ${ev.total}`}
              </span>
            </div>
            <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                whileInView={{ scaleX: fillPct / 100 }}
                viewport={{ once: true }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className={`h-full w-full origin-left ${isFull ? 'bg-[#ef4444]' : 'bg-gradient-to-r from-[#dc2626] to-[#fbbf24]'}`}
              />
            </div>
          </div>

          <button
            onClick={() => handleRsvp(ev.id)}
            disabled={isFull || isPending || isFinished || !!ev.enrolledByMe}
            className={`relative z-20 w-full py-3 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-all duration-200 ${
              isFinished
                ? 'bg-white/5 border border-white/10 text-white/40 cursor-not-allowed'
                : ev.enrolledByMe
                ? 'bg-[#fbbf24]/15 border border-[#fbbf24]/50 text-[#fbbf24] cursor-default'
                : isFull
                ? 'bg-[#dc2626]/10 border border-[#ef4444]/30 text-[#ef4444] cursor-not-allowed'
                : 'bg-gradient-to-r from-[#dc2626] to-[#991b1b] text-white border border-red-400/40 hover:brightness-115 group-hover:shadow-[0_0_26px_rgba(220,38,38,0.45)] active:scale-[0.98] cursor-pointer'
            }`}
          >
            <span>
              {isPending
                ? 'PROCESSING...'
                : isFinished
                ? 'EVENT ENDED'
                : ev.enrolledByMe
                ? 'REGISTERED ✓'
                : isFull
                ? 'QUEUE FULL'
                : user
                ? 'REGISTER NOW'
                : 'LOGIN TO REGISTER'}
            </span>
            {!isFull && !isFinished && !ev.enrolledByMe && <span className="transition-transform group-hover:translate-x-1">→</span>}
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export default EventsPage
