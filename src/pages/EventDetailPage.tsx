import { useEffect, useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'framer-motion'
import PublicLayout from '../components/layouts/PublicLayout'
import PosterFrame from '../components/ui/PosterFrame'
import WinnerShowcase from '../components/ui/WinnerShowcase'
import HackathonModule from '../components/events/HackathonModule'
import EventRegistrationModal from '../components/events/EventRegistrationModal'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import {
  buildGoogleCalendarUrl,
  downloadEventIcs,
  formatCompactCountdown,
  formatLocalDateTime,
  getCategoryTheme,
  getLifecycleState,
  getRegistrationState,
  isHackathonOrComp,
  parseEventTimestamp,
  type PlatformEvent,
} from '../lib/eventsPlatform'

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

/** Deterministic SVG QR-like pass matrix seeded from ticketCode for check-in scanning */
const TicketMatrixQr = ({ code }: { code: string }) => {
  const size = 11
  let hash = 2166136261
  for (let i = 0; i < code.length; i++) {
    hash ^= code.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  const cells: boolean[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const inFinder =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3)
      if (inFinder) return r === 0 || c === 0 || r === size - 1 || c === size - 1 || (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1)
      const bit = ((hash >> ((r * size + c) % 31)) ^ (r * 7 + c * 13)) & 1
      return bit === 1
    }),
  )

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="w-24 h-24 rounded-lg bg-white p-1.5 shrink-0">
      {cells.flatMap((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#060913" /> : null,
        ),
      )}
    </svg>
  )
}

const EventDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [lightbox, setLightbox] = useState(false)
  const [regModalOpen, setRegModalOpen] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0)
  const [actionMsg, setActionMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null)
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const t = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(t)
  }, [])

  const { data: event, isLoading, isError } = useQuery<PlatformEvent>({
    queryKey: ['event', id],
    queryFn: () => api.get<PlatformEvent>(`/events/${id}`).then((r) => r.data),
    enabled: !!id,
  })

  const notify = (type: 'ok' | 'err', text: string) => {
    setActionMsg({ type, text })
    window.setTimeout(() => setActionMsg((prev) => (prev?.text === text ? null : prev)), 5000)
  }

  const rsvpMutation = useMutation({
    mutationFn: (payload: { college: string; department: string; notes: string }) =>
      api.post<{ message: string; xpAwarded?: number }>(`/events/${id}/rsvp`, payload),
    onSuccess: (res) => {
      setRegModalOpen(false)
      const xpNote = res.data.xpAwarded ? ` (+${res.data.xpAwarded} XP)` : ''
      notify('ok', `${res.data.message}${xpNote}`)
      queryClient.invalidateQueries({ queryKey: ['event', id] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: any) => {
      notify('err', err?.response?.data?.error || 'Failed to complete registration.')
    },
  })

  const cancelMutation = useMutation({
    mutationFn: () => api.delete(`/events/${id}/rsvp`),
    onSuccess: () => {
      notify('ok', 'Registration cancelled and seat released.')
      queryClient.invalidateQueries({ queryKey: ['event', id] })
      queryClient.invalidateQueries({ queryKey: ['events'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
      queryClient.invalidateQueries({ queryKey: ['leaderboard'] })
    },
    onError: (err: any) => {
      notify('err', err?.response?.data?.error || 'Failed to cancel registration.')
    },
  })

  const handleShare = async () => {
    const shareUrl = window.location.href
    if (navigator.share && event) {
      try {
        await navigator.share({ title: event.title, text: event.description, url: shareUrl })
        return
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl)
      setShareCopied(true)
      setTimeout(() => setShareCopied(false), 2500)
    } catch {
      // ignore
    }
  }

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="flex items-center justify-center h-96 bg-[#060913]">
          <span className="font-mono text-[#22d3ee] text-xs tracking-[0.3em] uppercase animate-pulse">
            LOADING EVENT DETAILS...
          </span>
        </div>
      </PublicLayout>
    )
  }

  if (isError || !event) {
    return (
      <PublicLayout>
        <div className="flex flex-col items-center justify-center h-96 gap-4 bg-[#060913]">
          <span className="font-mono text-[#fca5a5] text-sm">Event not found or unpublished.</span>
          <Link to="/events" className="text-[#22d3ee] font-mono text-xs uppercase tracking-widest hover:underline">
            ← Back to Events
          </Link>
        </div>
      </PublicLayout>
    )
  }

  const theme = getCategoryTheme(event.type)
  const lifecycle = getLifecycleState(event, nowMs)
  const regState = getRegistrationState(event, nowMs)
  const countdown = formatCompactCountdown(event, nowMs)
  const filled = Math.max(0, event.total - event.slots)
  const fillPct = event.total > 0 ? Math.min(100, Math.round((filled / event.total) * 100)) : 0
  const deadlineDt = parseEventTimestamp(event.registrationDeadline)
  const isCompletedOrCancelled = lifecycle === 'COMPLETED' || lifecycle === 'CANCELLED'
  const myReg = event.myRegistration
  const hasActiveReg = Boolean(
    myReg && myReg.regStatus !== 'cancelled' && myReg.regStatus !== 'rejected',
  )

  const schedule = (event.schedule ?? []).map((s) => {
    if (typeof s === 'string') {
      const [time, activity] = s.split('|')
      return { time: time?.trim() || '', activity: activity?.trim() || '' }
    }
    return s
  })

  const prizes = (event.prizes ?? []).map((p) => {
    const [place, reward] = p.split('|')
    return { place: (place || '').trim(), reward: (reward || '').trim() }
  })

  const faqs = (event.faqs ?? []).map((f) => {
    const [q, a] = f.split('|')
    return { q: (q || '').trim(), a: (a || '').trim() }
  })

  return (
    <PublicLayout>
      {/* Top Breadcrumb + Social Share + Add to Calendar Bar */}
      <div className="px-4 sm:px-8 py-4 bg-[#060913] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/events"
            className="text-[10px] font-mono text-white/70 hover:text-[#22d3ee] transition-colors uppercase tracking-[0.22em] inline-flex items-center gap-2"
          >
            <span>←</span>
            <span>All Events</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildGoogleCalendarUrl(event)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded-lg bg-[#0b1220] border border-white/15 hover:border-[#22d3ee] font-mono text-[10px] uppercase tracking-wider text-white/80 hover:text-[#22d3ee] transition-colors"
            >
              + Google Calendar
            </a>
            <button
              type="button"
              onClick={() => downloadEventIcs(event)}
              className="px-3 py-1.5 rounded-lg bg-[#0b1220] border border-white/15 hover:border-[#d3ef57] font-mono text-[10px] uppercase tracking-wider text-white/80 hover:text-[#d3ef57] transition-colors"
            >
              Download .ICS
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="px-3 py-1.5 rounded-lg bg-[#0b1220] border border-white/15 hover:border-[#a855f7] font-mono text-[10px] uppercase tracking-wider text-white/80 hover:text-[#c084fc] transition-colors"
            >
              {shareCopied ? 'Link Copied ✓' : 'Share ↗'}
            </button>
          </div>
        </div>
      </div>

      {/* Cover Artwork / Official Brochure */}
      <div className="bg-[#060913] px-4 sm:px-8 pt-6">
        <div className="max-w-[1440px] mx-auto group">
          <PosterFrame
            src={event.image}
            alt={event.title}
            variant="detail"
            nodeTag={theme.label}
            subtitle={event.location}
            icon={theme.icon}
            accentColor={event.type === 'Robotics' ? 'volt' : 'gold'}
            onInspect={event.image ? () => setLightbox(true) : undefined}
          />
        </div>
      </div>

      {/* Hero Metadata Section */}
      <section className="py-10 sm:py-12 px-4 sm:px-8 bg-[#060913] border-b border-white/10">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-wrap items-center gap-2.5 mb-4">
            <span className={`text-[10px] font-mono font-bold px-3 py-1 rounded uppercase tracking-widest ${theme.badge}`}>
              {event.type}
            </span>
            <span className="text-[10px] font-mono px-3 py-1 rounded border border-white/15 bg-[#0b1220] text-[#22d3ee] font-bold uppercase">
              {lifecycle}
            </span>
            <span className="text-[10px] font-mono px-3 py-1 rounded border border-white/15 bg-[#0b1220] text-[#d3ef57] uppercase">
              {regState}
            </span>
            {countdown && (
              <span className="text-[10px] font-mono px-3 py-1 rounded border border-[#f97316]/40 bg-[#f97316]/10 text-[#fb923c] font-bold">
                {countdown}
              </span>
            )}
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight mb-4 max-w-4xl font-['Orbitron'] text-white">
            {event.title}
          </h1>

          <div className="flex flex-wrap gap-5 text-xs sm:text-sm font-mono text-[#c6c8b0]">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg" style={{ color: theme.hex }}>calendar_month</span>
              <span>{formatLocalDateTime(event)}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-lg text-[#22d3ee]">location_on</span>
              {event.venueUrl ? (
                <a href={ensureAbsoluteUrl(event.venueUrl)} target="_blank" rel="noopener noreferrer" className="underline hover:text-[#22d3ee]">
                  {event.location} ↗
                </a>
              ) : (
                <span>{event.location}</span>
              )}
            </div>
            {event.organizerName && (
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-lg text-[#c084fc]">shield_person</span>
                <span>Organizer: {event.organizerName}</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-10 sm:py-14 px-4 sm:px-8 bg-[#060913]">
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-3 gap-10">
          {/* Left 2 Cols */}
          <div className="lg:col-span-2 space-y-8">
            {/* Event Announcements (from Organizer Command Center) */}
            {event.announcements && event.announcements.length > 0 && (
              <div className="rounded-2xl bg-[#0b1220] border border-[#22d3ee]/40 p-6 space-y-3">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-[#22d3ee]">
                  ORGANIZER DISPATCHES
                </div>
                {event.announcements.map((a) => (
                  <div key={a.id} className="rounded-xl bg-[#070b14] border border-white/10 p-4">
                    <div className="font-bold text-sm text-white">{a.title}</div>
                    <p className="text-xs text-[#c6c8b0] mt-1 font-body">{a.message}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Full Description */}
            <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6 sm:p-8">
              <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#22d3ee] mb-3">
                About This Event
              </h2>
              <p className="text-sm sm:text-base font-body text-[#dce3ee] leading-relaxed whitespace-pre-line">
                {event.description}
              </p>
            </div>

            {/* Winners if completed */}
            {event.winners && event.winners.length > 0 && (
              <WinnerShowcase
                title="Official Event Results"
                subPrefix="Awarded"
                icon="military_tech"
                winners={event.winners}
              />
            )}

            {/* Hackathon & Competition Workspace (Only shown for Hackathons, Robotics, Competitions) */}
            {isHackathonOrComp(event.type) && (
              <HackathonModule
                event={event}
                onRequireLogin={() =>
                  navigate('/login', { state: { from: { pathname: `/events/${event.id}` } } })
                }
                onFeedback={notify}
              />
            )}

            {/* Prizes & Benefits */}
            {(prizes.length > 0 || (event.benefits?.length ?? 0) > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {prizes.length > 0 && (
                  <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6">
                    <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#d3ef57] mb-4">
                      Prizes &amp; Rewards
                    </h2>
                    <div className="space-y-3">
                      {prizes.map((p, i) => (
                        <div key={i} className="flex items-center justify-between gap-3 py-2 border-b border-white/[0.06] last:border-0">
                          <span className="font-mono text-xs font-bold text-[#d3ef57]">{p.place}</span>
                          <span className="font-body text-sm text-white text-right">{p.reward}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {event.benefits && event.benefits.length > 0 && (
                  <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6">
                    <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#22d3ee] mb-4">
                      Perks &amp; Deliverables
                    </h2>
                    <ul className="space-y-2.5">
                      {event.benefits.map((b) => (
                        <li key={b} className="flex items-start gap-2.5 text-sm font-body text-[#c6c8b0]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee] mt-2 shrink-0" />
                          <span>{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Interactive Schedule / Milestones */}
            {schedule.length > 0 && (
              <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6 sm:p-8">
                <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#c084fc] mb-6">
                  {isHackathonOrComp(event.type) ? 'Hackathon Schedule & Milestones' : 'Event Schedule'}
                </h2>
                <div className="space-y-0 border-l-2 border-[#a855f7]/35 pl-6">
                  {schedule.map((s, i) => (
                    <div key={i} className="relative pb-6 last:pb-0">
                      <div className="absolute -left-[29px] top-1 w-3 h-3 rounded-full border-2 border-[#22d3ee] bg-[#060913]" />
                      <div className="text-[10px] font-mono uppercase tracking-widest mb-1 text-[#22d3ee]">{s.time}</div>
                      <div className="text-sm font-body text-white">{s.activity}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Eligibility & Rules */}
            {((event.requirements?.length ?? 0) > 0 || (event.rules?.length ?? 0) > 0) && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {event.requirements && event.requirements.length > 0 && (
                  <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6">
                    <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#fb923c] mb-4">
                      Eligibility &amp; Requirements
                    </h2>
                    <ul className="space-y-2.5">
                      {event.requirements.map((r) => (
                        <li key={r} className="flex items-start gap-2.5 text-sm font-body text-[#c6c8b0]">
                          <span className="material-symbols-outlined text-sm text-[#d3ef57] mt-0.5">check_circle</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {event.rules && event.rules.length > 0 && (
                  <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6">
                    <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-[#f472b6] mb-4">
                      Rules &amp; Guidelines
                    </h2>
                    <ul className="space-y-2.5">
                      {event.rules.map((r) => (
                        <li key={r} className="flex items-start gap-2.5 text-sm font-body text-[#c6c8b0]">
                          <span className="material-symbols-outlined text-sm text-[#f472b6] mt-0.5">gavel</span>
                          <span>{r}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* FAQs Accordion */}
            {faqs.length > 0 && (
              <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6 sm:p-8">
                <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-white/60 mb-4">
                  Frequently Asked Questions
                </h2>
                <div className="space-y-2.5">
                  {faqs.map((faq, idx) => {
                    const open = openFaqIdx === idx
                    return (
                      <div key={idx} className="rounded-xl bg-[#070b14] border border-white/10 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setOpenFaqIdx(open ? null : idx)}
                          className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 text-sm font-bold text-white"
                        >
                          <span>{faq.q}</span>
                          <span className="material-symbols-outlined text-base text-[#22d3ee]">
                            {open ? 'expand_less' : 'expand_more'}
                          </span>
                        </button>
                        {open && (
                          <div className="px-4 pb-3.5 text-xs text-[#c6c8b0] font-body leading-relaxed border-t border-white/[0.06] pt-2.5">
                            {faq.a}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Sponsors Strip */}
            {event.sponsors && event.sponsors.length > 0 && (
              <div className="rounded-2xl bg-[#0b1220] border border-white/10 p-6">
                <h2 className="text-[10px] font-mono uppercase tracking-[0.32em] text-white/50 mb-3">
                  Partners &amp; Sponsors
                </h2>
                <div className="flex flex-wrap gap-2.5">
                  {event.sponsors.map((sp) => (
                    <span key={sp} className="px-3.5 py-2 rounded-xl bg-[#070b14] border border-white/10 font-mono text-xs font-bold text-white">
                      {sp}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Sticky Registration & Ticket Pass Sidebar */}
          <div className="lg:sticky lg:top-24 self-start space-y-5">
            <div className="rounded-2xl bg-[#0b1220] border border-white/15 overflow-hidden shadow-[0_24px_65px_rgba(3,7,18,0.75)]">
              <div className={`h-1.5 w-full bg-gradient-to-r ${theme.gradient}`} />
              <div className="p-6 sm:p-7">
                <div className="flex items-end justify-between mb-4">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-white/50 mb-1">
                      Capacity Status
                    </div>
                    <div className="font-['Orbitron'] text-3xl font-black text-white">
                      {filled}
                      <span className="text-sm font-mono text-white/45 ml-2">/ {event.total}</span>
                    </div>
                  </div>
                  {(event.enrollmentXp ?? 0) > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-[#d3ef57]/15 border border-[#d3ef57]/40 font-mono text-[10px] font-bold text-[#d3ef57]">
                      +{event.enrollmentXp} XP
                    </span>
                  )}
                </div>

                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden mb-5">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${theme.gradient}`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>

                {/* Registration Action Controls */}
                {!hasActiveReg ? (
                  <button
                    type="button"
                    disabled={regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT' || rsvpMutation.isPending}
                    onClick={() => {
                      if (!user) {
                        navigate('/login', { state: { from: { pathname: `/events/${id}` } } })
                        return
                      }
                      setRegModalOpen(true)
                    }}
                    className="w-full py-3.5 rounded-xl font-mono text-xs font-black uppercase tracking-[0.2em] text-[#060913] transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                    style={{
                      backgroundColor:
                        regState === 'WAITLIST OPEN'
                          ? '#f97316'
                          : regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT'
                          ? '#334155'
                          : theme.hex,
                      color:
                        regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT' ? '#94a3b8' : '#060913',
                    }}
                  >
                    {regState === 'WAITLIST OPEN'
                      ? 'JOIN WAITLIST →'
                      : regState === 'SOLD OUT'
                      ? 'SOLD OUT'
                      : regState === 'REGISTRATION CLOSED'
                      ? 'REGISTRATION CLOSED'
                      : !user
                      ? 'LOGIN TO REGISTER →'
                      : 'REGISTER NOW →'}
                  </button>
                ) : (
                  <div className="space-y-4">
                    {/* Live QR Check-in Ticket */}
                    {myReg?.ticketCode && (
                      <div className="rounded-xl bg-[#070b14] border border-[#22d3ee]/40 p-4 flex items-center gap-4">
                        <TicketMatrixQr code={myReg.ticketCode} />
                        <div className="min-w-0">
                          <div className="font-mono text-[9px] uppercase tracking-widest text-[#22d3ee]">
                            EVENT ENTRY PASS
                          </div>
                          <div className="font-mono text-sm font-black text-white mt-0.5 select-all">
                            {myReg.ticketCode}
                          </div>
                          <div className="font-mono text-[9.5px] uppercase mt-1 text-[#d3ef57]">
                            Status: {myReg.regStatus} {myReg.checkedIn ? '· CHECKED IN ✓' : ''}
                          </div>
                        </div>
                      </div>
                    )}

                    {!isCompletedOrCancelled && (
                      <button
                        type="button"
                        onClick={() => cancelMutation.mutate()}
                        disabled={cancelMutation.isPending}
                        className="w-full py-3 rounded-xl border border-[#ef4444]/50 text-[#fca5a5] hover:bg-[#ef4444] hover:text-white font-mono text-[10px] font-black uppercase tracking-[0.18em] transition-colors"
                      >
                        {cancelMutation.isPending ? 'Cancelling...' : 'Cancel Registration'}
                      </button>
                    )}
                  </div>
                )}

                {actionMsg && (
                  <p className={`text-xs font-mono mt-3 text-center ${actionMsg.type === 'ok' ? 'text-[#22d3ee]' : 'text-[#fca5a5]'}`}>
                    {actionMsg.text}
                  </p>
                )}

                {event.externalUrl && (
                  <a
                    href={isCompletedOrCancelled ? undefined : ensureAbsoluteUrl(event.externalUrl)}
                    target={isCompletedOrCancelled ? undefined : '_blank'}
                    rel="noopener noreferrer"
                    className={`w-full mt-3 py-3 rounded-xl border border-[#22d3ee]/45 text-[#22d3ee] hover:bg-[#22d3ee] hover:text-[#060913] font-mono text-[10px] font-black uppercase tracking-[0.18em] text-center block transition-colors ${
                      isCompletedOrCancelled ? 'opacity-40 pointer-events-none' : ''
                    }`}
                  >
                    JOIN ONLINE / EXTERNAL LINK ↗
                  </a>
                )}

                {/* Meta Telemetry */}
                <div className="mt-6 pt-5 border-t border-white/10 space-y-2.5 text-[10.5px] font-mono text-white/60">
                  <div className="flex justify-between gap-2">
                    <span>Available Seats</span>
                    <span className="text-white font-bold">{event.slots} / {event.total}</span>
                  </div>
                  {deadlineDt && (
                    <div className="flex justify-between gap-2">
                      <span>Reg Deadline</span>
                      <span className="text-[#fb923c] text-right">
                        {deadlineDt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  )}
                  {(event.waitlistCount ?? 0) > 0 && (
                    <div className="flex justify-between gap-2">
                      <span>Waitlist Queue</span>
                      <span className="text-[#fb923c]">{event.waitlistCount} waiting</span>
                    </div>
                  )}
                  {event.organizerContact && (
                    <div className="flex justify-between gap-2">
                      <span>Contact</span>
                      <span className="text-[#22d3ee] truncate">{event.organizerContact}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Registration Modal */}
      <EventRegistrationModal
        event={regModalOpen ? event : null}
        user={user}
        isPending={rsvpMutation.isPending}
        onClose={() => setRegModalOpen(false)}
        onSubmit={(payload) => rsvpMutation.mutate(payload)}
      />

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && event.image && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4"
            onClick={() => setLightbox(false)}
          >
            <button
              className="absolute top-6 right-6 w-10 h-10 rounded-xl border border-white/20 flex items-center justify-center text-white hover:border-[#22d3ee]"
              onClick={() => setLightbox(false)}
            >
              <span className="material-symbols-outlined">close</span>
            </button>
            <div className="max-w-6xl w-full" onClick={(e) => e.stopPropagation()}>
              <img src={event.image} alt={event.title} className="w-full max-h-[85vh] object-contain rounded-xl border border-white/10" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </PublicLayout>
  )
}

export default EventDetailPage
