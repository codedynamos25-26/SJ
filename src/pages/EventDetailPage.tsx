import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import WinnerShowcase from '../components/ui/WinnerShowcase'
import {
  formatCountdown,
  getDemoEventById,
  getEventPhase,
  type ArenaEvent,
} from '../data/fallbackArena'

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

const typeColor: Record<string, string> = {
  Workshop: 'bg-[#fbbf24] text-[#07090d]',
  Hackathon: 'bg-[#dc2626] text-white',
  Meetup: 'bg-[#10b981] text-[#07090d]',
  Competition: 'bg-[#0ea5e9] text-[#07090d]',
}

const defaultExtra = {
  highlights: ['Hands-on architectural sessions', 'Direct Core Team & mentor feedback', 'Official Club XP + Leaderboard rating', 'Certificate of participation'],
  requirements: ['Laptop with charger required', 'Pre-registration mandatory', 'Basic programming knowledge'],
  schedule: [
    { time: '09:30', activity: 'Registration & terminal check-in' },
    { time: '10:30', activity: 'Opening brief & sprint kickoff' },
    { time: '13:30', activity: 'Mid-point review & break' },
    { time: '15:00', activity: 'Build / Knockout rounds' },
    { time: '17:00', activity: 'Demos, results & XP distribution' },
  ],
}

const EventDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)
  const [isExtHovered, setIsExtHovered] = useState(false)
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)

  const demoEvent = getDemoEventById(id)

  const { data: event, isLoading, isError } = useQuery<ArenaEvent>({
    queryKey: ['event', id],
    queryFn: async () => {
      if (id?.startsWith('demo-') && demoEvent) return demoEvent
      try {
        const res = await api.get<ArenaEvent>(`/events/${id}`)
        return res.data
      } catch (err) {
        if (demoEvent) return demoEvent
        throw err
      }
    },
    enabled: !!id,
  })

  const rsvpMutation = useMutation({
    mutationFn: () => api.post<{ xpAwarded?: number }>(`/events/${id}/rsvp`),
    onSuccess: (res) => {
      const xp = res.data?.xpAwarded
      setActionMsg({
        type: 'ok',
        text: xp && xp > 0 ? `RSVP confirmed! +${xp} XP credited.` : 'RSVP confirmed!',
      })
      queryClient.invalidateQueries({ queryKey: ['event', id] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: any) => {
      setActionMsg({ type: 'err', text: err?.response?.data?.error || 'Failed to complete registration.' })
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => api.delete(`/events/${id}/rsvp`),
    onSuccess: () => {
      setActionMsg({ type: 'ok', text: 'Registration cancelled and slot released.' })
      queryClient.invalidateQueries({ queryKey: ['event', id] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: any) => {
      setActionMsg({ type: 'err', text: err?.response?.data?.error || 'Failed to cancel registration.' })
    },
  })

  const handleAction = () => {
    if (!event) return
    if (event.id.startsWith('demo-')) {
      setActionMsg({
        type: 'ok',
        text: 'Showcase preview active — live registration unlocks automatically once published from Admin.',
      })
      return
    }
    if (!user) {
      navigate('/login', { state: { from: { pathname: `/events/${id}` } } })
      return
    }
    setActionMsg(null)
    if (event.enrolledByMe) {
      cancelMutation.mutate()
    } else {
      rsvpMutation.mutate()
    }
  }

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center h-96 bg-[#07090d]">
          <span className="font-mono text-[#fbbf24] text-xs tracking-[0.3em] uppercase animate-pulse">
            LOADING EVENT NODE...
          </span>
        </div>
      </PublicLayout>
    )
  }

  if (isError || !event) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center justify-center h-96 gap-4 bg-[#07090d]">
          <span className="font-mono text-[#ef4444] text-sm">Event node not found.</span>
          <Link to="/events" className="text-[#fbbf24] font-mono text-xs uppercase tracking-widest hover:underline">
            ← Back to Event Queue
          </Link>
        </div>
      </PublicLayout>
    )
  }

  const phase = getEventPhase(event)
  const isFinished = phase === 'Finished'
  const isFull = event.slots <= 0 && !isFinished
  const isPending = rsvpMutation.isPending || cancelMutation.isPending
  const filled = Math.max(0, event.total - event.slots)
  const fillPct = event.total > 0 ? Math.min(100, Math.round((filled / event.total) * 100)) : 0
  const countdown = formatCountdown(event.endsAt)
  const accentHex = event.accent || '#ef4444'

  const benefits = event.benefits?.length ? event.benefits : defaultExtra.highlights
  const requirements = event.requirements?.length ? event.requirements : defaultExtra.requirements
  const schedule = (event.schedule?.length ? event.schedule : defaultExtra.schedule).map((s) => {
    if (typeof s === 'string') {
      const [time, activity] = (s as string).split('|')
      return { time: time?.trim() || '', activity: activity?.trim() || '' }
    }
    return s
  })

  return (
    <PublicLayout>
      {/* Breadcrumb Bar */}
      <div className="px-4 sm:px-8 py-4 bg-[#07090d] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-4">
          <Link
            to="/events"
            className="text-[10px] font-mono text-white/65 hover:text-[#fbbf24] transition-colors uppercase tracking-[0.22em] inline-flex items-center gap-2"
          >
            <span>←</span>
            <span>Back to Event Queue</span>
          </Link>
          {event.id.startsWith('demo-') && (
            <span className="px-2.5 py-0.5 rounded-full border border-[#fbbf24]/35 bg-[#fbbf24]/10 font-mono text-[9.5px] uppercase tracking-widest text-[#fbbf24]">
              Showcase Preview
            </span>
          )}
        </div>
      </div>

      {/* Framed Event Poster Banner */}
      {event.image && !event.platform && (
        <div className="bg-[#07090d] px-4 sm:px-8 pt-6">
          <div className="max-w-[1440px] mx-auto relative group rounded-2xl bg-[#0b0f17] border border-white/10 overflow-hidden h-[260px] md:h-[420px] flex items-center justify-center shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent z-20" />
            <img
              src={event.image}
              alt={event.title}
              className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#07090d] via-transparent to-black/35 pointer-events-none" />
            <button
              onClick={() => setLightbox({ img: event.image!, label: event.title, tag: event.type, year: event.date })}
              className="absolute bottom-5 right-5 w-11 h-11 rounded-xl bg-black/75 border border-white/20 flex items-center justify-center text-[#fbbf24] hover:border-[#fbbf24] hover:scale-110 transition-all z-20"
              title="View Full Poster"
            >
              <span className="material-symbols-outlined">open_in_full</span>
            </button>
          </div>
        </div>
      )}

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
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
              onClick={() => setLightbox(null)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()}>
              <img src={lightbox.img} alt={lightbox.label} className="w-full max-h-[85vh] object-contain rounded-xl border border-white/10" />
              <div className="mt-4 flex items-center gap-4">
                <span className="text-[10px] font-mono font-black uppercase tracking-widest text-[#fbbf24]">{lightbox.tag} / {lightbox.year}</span>
                <span className="text-[#F4F1EA] font-['Montserrat'] font-bold uppercase text-sm">{lightbox.label}</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Brief Header */}
      <section className="py-10 sm:py-14 px-4 sm:px-8 bg-[#07090d] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-wrap items-center gap-2.5 mb-5">
            <span className={`text-[10px] font-mono font-bold px-3 py-1 rounded uppercase tracking-widest ${typeColor[event.type] ?? 'bg-[#dc2626] text-white'}`}>
              {event.type}
            </span>
            <span
              className={`text-[10px] font-mono px-3 py-1 rounded border uppercase ${
                isFinished
                  ? 'border-white/15 text-white/50'
                  : phase === 'Upcoming'
                  ? 'border-[#fbbf24]/45 text-[#fbbf24] bg-[#fbbf24]/10'
                  : 'border-emerald-400/45 text-emerald-300 bg-emerald-500/10'
              }`}
            >
              {phase === 'Active' ? '● LIVE NOW' : phase.toUpperCase()}
            </span>
            {countdown && !isFinished && (
              <span className="text-[10px] font-mono px-3 py-1 rounded border border-[#fbbf24]/30 text-[#fbbf24]">
                {countdown}
              </span>
            )}
            {event.enrolledByMe && (
              <span className="text-[10px] font-mono px-3 py-1 rounded border border-[#fbbf24]/50 bg-[#fbbf24]/15 text-[#fbbf24] uppercase">
                Registered ✓
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-4 max-w-3xl break-words font-['Montserrat'] text-[#F4F1EA]">
            {event.title}
          </h1>
          <div className="h-1 w-28 mb-6 bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent" />

          <div className="flex flex-wrap gap-6 text-xs sm:text-sm font-mono text-white/75">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg text-[#ef4444]">calendar_month</span>
              {event.date}
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg text-[#fbbf24]">location_on</span>
              {event.location}
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg text-emerald-400">group</span>
              {event.platform ? `External (${event.platform})` : `${filled} / ${event.total} registered`}
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="py-10 sm:py-16 px-4 sm:px-8 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left Brief */}
          <div className="lg:col-span-2 space-y-8">
            <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6 sm:p-8 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-[#fbbf24] to-transparent" />
              <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#fbbf24] mb-3">Mission Brief</h2>
              <p className="text-sm sm:text-base font-body text-[#F4F1EA]/90 leading-relaxed">{event.description}</p>
            </div>

            {event.winners && event.winners.length > 0 && (
              <WinnerShowcase
                title="Hall of Fame / Event Results"
                subPrefix="Awarded"
                icon="military_tech"
                winners={event.winners}
              />
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6">
                <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#fbbf24] mb-4">What You'll Unlock</h2>
                <ul className="space-y-3">
                  {benefits.map((h) => (
                    <li key={h} className="flex items-start gap-3">
                      <span className="w-1.5 h-1.5 rounded-full mt-2 shrink-0 bg-[#ef4444]" />
                      <span className="font-body text-sm text-white/80">{h}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6">
                <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-[#ef4444] mb-4">Requirements</h2>
                <ul className="space-y-3">
                  {requirements.map((r) => (
                    <li key={r} className="flex items-start gap-3">
                      <span className="material-symbols-outlined text-sm text-[#fbbf24] mt-0.5">check_circle</span>
                      <span className="font-body text-sm text-white/75">{r}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl bg-[#0b0f17] border border-white/10 p-6 sm:p-8">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.35em] text-white/55 mb-6">Operational Schedule</h2>
              <div className="space-y-0 border-l-2 border-white/10 pl-6">
                {schedule.map((s, i) => (
                  <div key={i} className="relative pb-6 last:pb-0">
                    <div className="absolute -left-[29px] top-1 w-3 h-3 rounded-full border-2 border-[#fbbf24] bg-[#07090d]" />
                    <div className="text-[10px] font-mono uppercase tracking-widest mb-1 text-[#fbbf24]">{s.time}</div>
                    <div className="text-sm font-body text-white/85">{s.activity}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right HUD RSVP Chassis */}
          <div className="lg:sticky lg:top-28 self-start space-y-5">
            <div
              style={{
                clipPath:
                  'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px))',
              }}
              className="p-[1.5px] bg-gradient-to-br from-[#ef4444]/75 via-[#fbbf24]/50 to-white/15 shadow-[0_24px_65px_rgba(0,0,0,0.75)]"
            >
              <div
                style={{
                  clipPath:
                    'polygon(0 0, calc(100% - 17px) 0, 100% 17px, 100% 100%, 17px 100%, 0 calc(100% - 17px))',
                }}
                className="bg-[#0b0f17] p-7"
              >
                <div className="flex items-end justify-between mb-5">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-white/50 mb-1">Registered Squads</div>
                    <div className="font-['Orbitron'] text-3xl font-black text-[#F4F1EA]">
                      {filled}
                      <span className="text-sm font-mono text-white/45 ml-2">/ {event.total}</span>
                    </div>
                  </div>
                  {(event.enrollmentXp ?? 0) > 0 && (
                    <span className="px-2.5 py-1 rounded bg-[#fbbf24]/10 border border-[#fbbf24]/40 font-mono text-[10px] font-bold text-[#fbbf24]">
                      +{event.enrollmentXp} XP
                    </span>
                  )}
                </div>

                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mb-6">
                  <div
                    className="h-full bg-gradient-to-r from-[#dc2626] to-[#fbbf24] transition-all duration-300"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>

                <button
                  onClick={handleAction}
                  disabled={isPending || isFinished || (isFull && !event.enrolledByMe)}
                  className={`w-full py-3.5 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] border transition-all disabled:opacity-40 cursor-pointer ${
                    isFinished
                      ? 'bg-white/[0.03] border-white/10 text-white/40 cursor-not-allowed'
                      : event.enrolledByMe
                      ? 'border-[#ef4444]/60 text-[#ef4444] hover:bg-[#ef4444] hover:text-white'
                      : isFull
                      ? 'border-white/10 text-white/40 cursor-not-allowed'
                      : 'bg-gradient-to-r from-[#dc2626] to-[#991b1b] border-red-400/40 text-white hover:brightness-115 shadow-[0_0_24px_rgba(220,38,38,0.35)]'
                  }`}
                >
                  {isPending
                    ? 'PROCESSING...'
                    : isFinished
                    ? 'EVENT ENDED'
                    : event.enrolledByMe
                    ? 'CANCEL REGISTRATION'
                    : isFull
                    ? 'QUEUE FULL'
                    : event.id.startsWith('demo-')
                    ? 'SHOWCASE PREVIEW'
                    : !user
                    ? 'LOGIN TO REGISTER'
                    : 'REGISTER NOW →'}
                </button>

                {actionMsg && (
                  <p
                    className={`text-[11px] font-mono mt-3 text-center ${
                      actionMsg.type === 'ok' ? 'text-[#fbbf24]' : 'text-[#ef4444]'
                    }`}
                  >
                    {actionMsg.text}
                  </p>
                )}

                {event.externalUrl && (
                  <a
                    href={isFinished ? undefined : ensureAbsoluteUrl(event.externalUrl)}
                    target={isFinished ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    onMouseEnter={() => setIsExtHovered(true)}
                    onMouseLeave={() => setIsExtHovered(false)}
                    className={`w-full mt-3 py-3.5 rounded-xl text-[10px] font-mono font-black uppercase tracking-[0.2em] border transition-all text-center block ${
                      isFinished ? 'opacity-40 cursor-not-allowed pointer-events-none border-white/10 text-white/40' : ''
                    }`}
                    style={
                      isFinished
                        ? {}
                        : {
                            borderColor: accentHex,
                            color: isExtHovered ? '#07090d' : accentHex,
                            backgroundColor: isExtHovered ? accentHex : 'transparent',
                          }
                    }
                  >
                    {isFinished ? 'EVENT CLOSED' : `JOIN ON ${event.platform?.toUpperCase() || 'EXTERNAL PLATFORM'} ↗`}
                  </a>
                )}

                <div className="mt-7 pt-5 border-t border-white/10 space-y-3 text-[10px] font-mono text-white/55">
                  <div className="flex justify-between">
                    <span>Date</span><span className="text-[#F4F1EA]">{event.date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Location</span><span className="text-[#F4F1EA] text-right">{event.location}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Type</span><span className="text-[#F4F1EA]">{event.type}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Slots Free</span>
                    <span className="text-[#fbbf24] font-bold">{isFinished ? 'Closed' : `${event.slots} / ${event.total}`}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  )
}

export default EventDetailPage
