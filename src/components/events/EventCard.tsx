import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import PosterFrame from '../ui/PosterFrame'
import {
  formatCompactCountdown,
  formatLocalDateTime,
  getCategoryTheme,
  getLifecycleState,
  getRegistrationState,
  parseEventTimestamp,
  type PlatformEvent,
} from '../../lib/eventsPlatform'

interface EventCardProps {
  ev: PlatformEvent
  idx: number
  isPending?: boolean
  onRegisterClick: (ev: PlatformEvent) => void
  onFullscreen?: () => void
  variant?: 'default' | 'compact' | 'archive'
}

const lifecycleBadgeCls: Record<string, string> = {
  'LIVE NOW': 'bg-[#B4581B] text-[#FEFEFE] border-[#B4581B]',
  'STARTING SOON': 'bg-[#141311] text-[#D97736] border-[#B4581B]/60',
  'THIS WEEK': 'bg-[#141311] text-[#FEFEFE] border-[#707889]/50',
  UPCOMING: 'bg-[#070605] text-[#9A9593] border-[#707889]/35',
  COMPLETED: 'bg-[#070605] text-[#707889] border-[#707889]/25',
  CANCELLED: 'bg-[#2a1212] text-[#fca5a5] border-[#991b1b]',
}

const regBadgeCls: Record<string, string> = {
  OPEN: 'text-[#FEFEFE] border-[#707889]/45 bg-[#070605]/95',
  'WAITLIST OPEN': 'text-[#D97736] border-[#B4581B]/60 bg-[#070605]/95',
  'SOLD OUT': 'text-[#fca5a5] border-[#991b1b]/60 bg-[#070605]/95',
  'REGISTRATION CLOSED': 'text-[#707889] border-[#707889]/30 bg-[#070605]/95',
}

const EventCard = ({
  ev,
  idx,
  isPending = false,
  onRegisterClick,
  onFullscreen,
  variant = 'default',
}: EventCardProps) => {
  const navigate = useNavigate()
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30_000)
    return () => window.clearInterval(id)
  }, [])

  const theme = getCategoryTheme(ev.type)
  const lifecycle = getLifecycleState(ev, nowMs)
  const regState = getRegistrationState(ev, nowMs)
  const countdown = formatCompactCountdown(ev, nowMs)
  const filled = Math.max(0, ev.total - ev.slots)
  const fillPct = ev.total > 0 ? Math.min(100, Math.round((filled / ev.total) * 100)) : 0
  const deadlineDt = parseEventTimestamp(ev.registrationDeadline)
  const isCompletedOrCancelled = lifecycle === 'COMPLETED' || lifecycle === 'CANCELLED'
  const isOnline =
    Boolean(ev.platform) ||
    ev.location.toLowerCase().includes('online') ||
    ev.location.toLowerCase().includes('hybrid') ||
    ev.location.toLowerCase().includes('discord')

  const myStatus = ev.myRegistration?.regStatus
  const isRegistered = myStatus === 'confirmed' || myStatus === 'pending' || myStatus === 'waitlisted'

  return (
    <article
      className={`group relative bg-[#0E0D0C] border border-[#707889]/25 hover:border-[#B4581B]/75 overflow-hidden flex flex-col justify-between transition-colors duration-200 ${
        variant === 'archive' ? 'opacity-85 hover:opacity-100' : ''
      }`}
    >
      {/* Top Industrial Precision Spec Bar */}
      <div className="h-[2px] w-full bg-[#707889]/30 group-hover:bg-[#B4581B] transition-colors" />

      <div>
        {/* Coordinate Header Strip */}
        <div className="px-4 py-2.5 bg-[#070605] border-b border-[#707889]/20 flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.18em]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#707889] font-bold">
              [ {String(idx + 1).padStart(2, '0')} ]
            </span>
            <span className="text-[#FEFEFE]/85 font-bold truncate">
              {theme.label}
            </span>
          </div>

          <span
            className={`shrink-0 px-2 py-0.5 border font-bold ${
              lifecycleBadgeCls[lifecycle] ?? lifecycleBadgeCls.UPCOMING
            }`}
          >
            {lifecycle}
          </span>
        </div>

        {/* Cover Artwork / Brochure Bay */}
        {variant !== 'compact' && (
          <div className="p-3.5 pb-0">
            <PosterFrame
              src={ev.image}
              alt={ev.title}
              variant="card"
              nodeTag={theme.label}
              subtitle={ev.location}
              icon={theme.icon}
              onInspect={ev.image ? onFullscreen : undefined}
              onNavigate={() => navigate(`/events/${ev.id}`)}
              badgeLeft={
                <span className={`px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider border ${regBadgeCls[regState]}`}>
                  {regState}
                </span>
              }
              badgeRight={
                (ev.enrollmentXp ?? 0) > 0 ? (
                  <span className="px-2 py-0.5 bg-[#070605]/95 border border-[#707889]/40 font-mono text-[9px] font-bold text-[#D97736]">
                    +{ev.enrollmentXp} XP
                  </span>
                ) : undefined
              }
            />
          </div>
        )}

        {/* Body Content */}
        <div className="p-5 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-[0.14em] mb-2">
            <span className="text-[#707889] font-semibold">{formatLocalDateTime(ev)}</span>
            {countdown && (
              <span className="font-bold text-[#D97736]">
                {countdown}
              </span>
            )}
          </div>

          <Link to={`/events/${ev.id}`} className="block">
            <h3 className="font-['Space_Grotesk'] text-lg font-bold uppercase tracking-tight text-[#FEFEFE] mb-2 leading-snug group-hover:text-[#D97736] transition-colors line-clamp-2">
              {ev.title}
            </h3>
          </Link>

          <p className="text-xs text-[#9A9593] font-body leading-relaxed line-clamp-2 mb-3.5">
            {ev.description}
          </p>

          {/* Meta Grid */}
          <div className="space-y-1.5 text-[10.5px] font-mono text-[#707889]">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm text-[#B4581B]">
                {isOnline ? 'public' : 'location_on'}
              </span>
              <span className="truncate text-[#FEFEFE]/80">{ev.location}</span>
            </div>
            {deadlineDt && !isCompletedOrCancelled && (
              <div className="flex items-center gap-1.5">
                <span className="material-symbols-outlined text-sm text-[#707889]">schedule</span>
                <span>
                  Deadline {deadlineDt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}
          </div>

          {ev.tags && ev.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {ev.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-[#070605] border border-[#707889]/25 text-[9px] font-mono uppercase tracking-wider text-[#9A9593]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Telemetry & Actions */}
      <div className="px-5 pb-5 pt-2 space-y-3">
        <div className="bg-[#070605] border border-[#707889]/20 p-3">
          <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider mb-1.5">
            <span className="text-[#707889]">
              {ev.total > 0 ? 'CAPACITY' : 'REGISTRATION'}
            </span>
            <span className="font-bold text-[#FEFEFE]">
              {isCompletedOrCancelled
                ? `${filled} / ${ev.total} ATTENDED`
                : ev.slots > 0
                ? `${ev.slots} / ${ev.total} LEFT`
                : ev.waitlistEnabled !== false
                ? `FULL (${ev.waitlistCount ?? 0} WAITLIST)`
                : 'SOLD OUT'}
            </span>
          </div>
          <div className="w-full bg-[#1C1A18] h-1 overflow-hidden">
            <div
              className="h-full bg-[#B4581B] transition-all duration-300"
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/events/${ev.id}`}
            className="flex-1 py-2.5 px-3.5 bg-[#141311] hover:bg-[#1C1A18] border border-[#707889]/35 hover:border-[#FEFEFE] text-[#FEFEFE] font-mono text-[10px] font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>INSPECT EVENT</span>
            <span>→</span>
          </Link>

          <button
            type="button"
            disabled={isPending || regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT'}
            onClick={() => onRegisterClick(ev)}
            className={`px-4 py-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isRegistered
                ? 'bg-[#141311] border border-[#B4581B] text-[#D97736]'
                : 'bg-[#B4581B] hover:bg-[#D97736] text-[#FEFEFE]'
            }`}
          >
            {isPending
              ? '...'
              : myStatus === 'confirmed'
              ? 'Registered'
              : myStatus === 'waitlisted'
              ? 'Waitlisted'
              : myStatus === 'pending'
              ? 'Pending'
              : regState === 'WAITLIST OPEN'
              ? 'Waitlist'
              : regState === 'SOLD OUT'
              ? 'Full'
              : regState === 'REGISTRATION CLOSED'
              ? 'Closed'
              : 'Register'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default EventCard
