import { useRef, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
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
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(circle at 20% 20%, rgba(220,38,38,0.16) 0%, transparent 55%)',
          }}
        />
        <div className="max-w-[1440px] mx-auto relative z-10">
          <div className="text-[10.5px] font-black tracking-[0.42em] text-[#ef4444] uppercase mb-3 font-['Space_Mono']">
            UPCOMING &amp; PAST EVENTS // CMRU
          </div>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-tight mb-4 font-['Montserrat'] text-[#F4F1EA]">
            Event Queue
          </h1>
          <div className="h-1 w-28 bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent mb-5" />
          <p className="text-white/65 font-body max-w-xl text-sm md:text-base leading-relaxed">
            High-signal technical events curated for elite builders. Workshops, hackathons, and community sprints.
          </p>
        </div>
      </section>

      {/* Floating Filter Dock */}
      <section className="sticky top-3 z-30 mx-3 sm:mx-4 md:mx-10 mt-4 rounded-2xl bg-[#0b0f17]/92 backdrop-blur-xl border border-white/10 px-4 md:px-6 py-3 shadow-2xl">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
          <AnimatedDropdown
            label="Status"
            value={phaseFilter}
            options={PHASE_FILTERS}
            onChange={setPhaseFilter}
          />

          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-all ${
                  filter === f
                    ? 'bg-[#dc2626] text-white shadow-[0_0_18px_rgba(220,38,38,0.4)]'
                    : 'border border-white/15 text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="sm:ml-auto flex items-center gap-2 shrink-0">
            <span className="font-mono text-[10px] text-white/45 uppercase tracking-widest">
              {filtered.length} shown
            </span>
          </div>
        </div>
      </section>

      {/* Events Grid */}
      <section className="py-10 md:py-16 px-4 md:px-8">
        <div className="max-w-[1440px] mx-auto">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <span className="font-pixel text-primary text-sm animate-pulse">LOADING EVENTS...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((ev) => <EventCard key={ev.id} ev={ev} user={user} handleRsvp={handleRsvp} rsvpMutation={rsvpMutation} onFullscreen={() => setLightbox({ img: ev.image!, label: ev.title, tag: ev.type, year: ev.date })} />)}
              {!isLoading && filtered.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center h-48 gap-3 text-center">
                  <span className="material-symbols-outlined text-4xl text-white/20">event_busy</span>
                  <p className="font-mono text-on-surface-variant text-sm">No events found in this category.</p>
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

function EventCard({ ev, user, handleRsvp, rsvpMutation, onFullscreen }: { ev: Event; user: unknown; handleRsvp: (id: string) => void; rsvpMutation: { isPending: boolean; variables?: string }; onFullscreen: () => void }) {
  const isFull = ev.slots === 0
  const isFinished = isFinishedEvent(ev)
  const isPending = rsvpMutation.isPending && rsvpMutation.variables === ev.id
  const accentText = accentClass[ev.accent] ?? 'text-primary'

  const catColor = getCategoryColor(ev.type)

  return (
    <motion.div
      whileHover={{ y: -6, transition: { type: 'spring', stiffness: 420, damping: 24 } }}
      className={`rounded-2xl bg-[#0c0f17] border border-white/10 hover:border-[#ef4444]/60 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.65)] group flex flex-col relative min-h-[450px] transition-colors duration-300 will-change-transform ${isFinished ? 'opacity-85 hover:opacity-100' : ''}`}
    >
      {/* Katana Diagonal Gleam Sweep on Hover */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-24 -skew-x-12 bg-gradient-to-r from-transparent via-[#F4F1EA]/20 to-[#ef4444]/15 -translate-x-[160%] group-hover:translate-x-[480%] transition-transform duration-700 ease-out z-20"
      />
      {/* Header Area */}
      <div className={`h-52 relative overflow-hidden transition-all duration-500 bg-black/40 border-b border-white/10`}>
        {ev.image ? (
          <div className="w-full h-full relative group/img">
            <img 
              src={ev.image} 
              alt={ev.title} 
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700 group-hover:scale-105" 
            />
            {/* Full Image Button */}
            <button 
              onClick={(e) => { e.stopPropagation(); onFullscreen(); }}
              className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full flex items-center justify-center transition-all border bg-black/60 text-white/40 border-white/10 hover:border-primary hover:text-primary hover:scale-110"
              title="View Event Photo"
            >
              <span className="material-symbols-outlined text-sm">open_in_full</span>
            </button>
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent pointer-events-none" />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[#0a0a0a] p-6 font-mono overflow-hidden">
            <span className="material-symbols-outlined text-4xl text-white/10 mb-2 group-hover:scale-110 transition-transform duration-500">
              {ev.platform ? 'terminal' : 'event'}
            </span>
            <div className="text-[7px] text-white/20 uppercase tracking-[0.4em] space-y-1 w-full text-center opacity-50">
              <div>CMRU // EVENT #{ev.id.slice(0,4).toUpperCase()}</div>
              <div className={accentText}>{ev.location.toUpperCase()}</div>
            </div>
          </div>
        )}

        <div className={`absolute top-0 right-0 px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-widest ${typeColor[ev.type] ?? 'bg-primary text-on-primary'}`}>
          {ev.type}
        </div>
      </div>

      <div className="p-8 flex flex-col flex-1 border-t border-white/5">
        <div className="text-[10px] font-mono font-bold tracking-[0.26em] mb-3 flex flex-wrap items-center gap-1.5">
          <span className={catColor.textDarkBg}>{(ev.type || 'Event').toUpperCase()}</span>
          <span className="text-white/35">·</span>
          <span className={accentText}>{ev.date} · {ev.location} {ev.platform && `· ${ev.platform.toUpperCase()}`}</span>
        </div>
        <Link to={`/events/${ev.id}`} className="after:absolute after:inset-0">
          <h3 className="text-xl font-black uppercase mb-3 leading-tight group-hover:text-primary transition-colors">
            {ev.title}
          </h3>
        </Link>
        <p className="text-sm text-on-surface-variant mb-6 flex-1 font-body leading-relaxed">{ev.description}</p>

        {/* Participants */}
        <div className="mb-6">
          <div className="flex justify-between text-[10px] font-mono text-on-surface-variant mb-2">
            <span>PARTICIPANTS</span>
            <span className={isFull ? 'text-error' : 'text-primary'}>
              {isFull ? 'FULL' : `${ev.total - ev.slots} / ${ev.total}`}
            </span>
          </div>
          <div className="w-full bg-white/5 h-0.5">
            <div
              className={`h-full transition-all ${isFull ? 'bg-error' : 'bg-primary'}`}
              style={{ width: `${((ev.total - ev.slots) / ev.total) * 100}%` }}
            />
          </div>
        </div>

        <button
          onClick={() => handleRsvp(ev.id)}
          disabled={isFull || isPending || isFinished || !!ev.enrolledByMe}
          className={`text-[10px] font-mono font-black uppercase tracking-[0.2em] flex items-center gap-3 transition-colors ${
            isFinished || isFull || ev.enrolledByMe
              ? 'text-on-surface-variant cursor-not-allowed'
              : 'text-primary hover:text-white cursor-pointer relative z-10'
          }`}
        >
          {isPending
            ? 'PROCESSING...'
            : isFinished
            ? 'EVENT ENDED'
            : ev.enrolledByMe
            ? 'REGISTERED'
            : isFull
            ? 'QUEUE FULL'
            : user
            ? 'REGISTER'
            : 'LOGIN TO REGISTER'}
          {!isFull && !isFinished && !ev.enrolledByMe && <span className="w-6 h-[1px] bg-current inline-block" />}
        </button>
      </div>
    </motion.div>
  )
}

export default EventsPage
