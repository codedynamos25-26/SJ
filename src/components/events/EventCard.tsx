import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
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
  'LIVE NOW': 'bg-[#22d3ee]/15 text-[#22d3ee] border-[#22d3ee]/50',
  'STARTING SOON': 'bg-[#f97316]/15 text-[#fb923c] border-[#f97316]/50',
  'THIS WEEK': 'bg-[#a855f7]/15 text-[#c084fc] border-[#a855f7]/45',
  UPCOMING: 'bg-[#3b82f6]/15 text-[#60a5fa] border-[#3b82f6]/40',
  COMPLETED: 'bg-white/[0.05] text-white/55 border-white/15',
  CANCELLED: 'bg-[#ef4444]/15 text-[#fca5a5] border-[#ef4444]/45',
}

const regBadgeCls: Record<string, string> = {
  OPEN: 'text-[#d3ef57] border-[#d3ef57]/40 bg-[#d3ef57]/10',
  'WAITLIST OPEN': 'text-[#fb923c] border-[#f97316]/45 bg-[#f97316]/10',
  'SOLD OUT': 'text-[#fca5a5] border-[#ef4444]/40 bg-[#ef4444]/10',
  'REGISTRATION CLOSED': 'text-white/45 border-white/10 bg-white/[0.03]',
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
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.2), ease: 'easeOut' }}
      whileHover={{ y: -5, transition: { type: 'spring', stiffness: 420, damping: 28 } }}
      className={`group relative rounded-2xl bg-[#0b1220] border border-white/10 hover:border-white/25 overflow-hidden flex flex-col justify-between transition-colors duration-200 ${
        variant === 'archive' ? 'opacity-85 hover:opacity-100' : ''
      }`}
      style={{
        boxShadow: '0 18px 46px rgba(3, 7, 18, 0.65)',
      }}
    >
      {/* Category-Coded Top Signal Accent Spine */}
      <div
        className={`h-[3px] w-full bg-gradient-to-r ${theme.gradient}`}
      />

      <div>
        {/* Telemetry Status Strip */}
        <div className="px-4 py-2.5 bg-[#070b14] border-b border-white/[0.07] flex items-center justify-between gap-2 font-mono text-[9.5px] uppercase tracking-[0.16em]">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: theme.hex }}
            />
            <span className={`font-bold truncate ${theme.text}`}>
              {theme.label}
            </span>
          </div>

          <span
            className={`shrink-0 px-2 py-0.5 rounded border font-bold ${
              lifecycleBadgeCls[lifecycle] ?? lifecycleBadgeCls.UPCOMING
            }`}
          >
            {lifecycle}
          </span>
        </div>

        {/* Cover Artwork / Poster Bay */}
        {variant !== 'compact' && (
          <div className="p-3.5 pb-0">
            <PosterFrame
              src={ev.image}
              alt={ev.title}
              variant="card"
              nodeTag={theme.label}
              subtitle={ev.location}
              icon={theme.icon}
              accentColor={ev.type === 'Robotics' ? 'volt' : 'gold'}
              onInspect={ev.image ? onFullscreen : undefined}
              onNavigate={() => navigate(`/events/${ev.id}`)}
              badgeLeft={
                <span className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase tracking-wider border ${regBadgeCls[regState]}`}>
                  {regState}
                </span>
              }
              badgeRight={
                (ev.enrollmentXp ?? 0) > 0 ? (
                  <span className="px-2 py-0.5 rounded bg-[#060913]/90 border border-[#d3ef57]/40 font-mono text-[9px] font-bold text-[#d3ef57]">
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
            <span className="text-[#dce3ee]/85 font-semibold">{formatLocalDateTime(ev)}</span>
            {countdown && (
              <span style={{ color: theme.hex }} className="font-bold">
                {countdown}
              </span>
            )}
          </div>

          <Link to={`/events/${ev.id}`} className="block">
            <h3 className="font-['Orbitron'] text-lg font-extrabold uppercase tracking-tight text-white mb-2 leading-snug group-hover:text-[#22d3ee] transition-colors line-clamp-2">
              {ev.title}
            </h3>
          </Link>

          <p className="text-xs text-[#c6c8b0]/85 font-body leading-relaxed line-clamp-2 mb-3.5">
            {ev.description}
          </p>

          {/* Meta Grid: Venue / Online & Deadline */}
          <div className="space-y-1.5 text-[10.5px] font-mono text-white/60">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm" style={{ color: theme.hex }}>
                {isOnline ? 'public' : 'location_on'}
              </span>
              <span className="truncate">{ev.location}</span>
            </div>
            {deadlineDt && !isCompletedOrCancelled && (
              <div className="flex items-center gap-1.5 text-white/50">
                <span className="material-symbols-outlined text-sm text-[#fb923c]">schedule</span>
                <span>
                  Reg closes {deadlineDt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}
          </div>

          {ev.tags && ev.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {ev.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded bg-[#070b14] border border-white/10 text-[9px] font-mono uppercase tracking-wider text-white/65"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Footer Capacity & Actions */}
      <div className="px-5 pb-5 pt-2 space-y-3">
        <div className="rounded-xl bg-[#070b14] border border-white/[0.08] p-3">
          <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider mb-1.5">
            <span className="text-white/50">
              {ev.total > 0 ? 'Seat Telemetry' : 'Registration'}
            </span>
            <span className="font-bold" style={{ color: ev.slots <= 0 ? '#fca5a5' : theme.hex }}>
              {isCompletedOrCancelled
                ? `${filled} / ${ev.total} attended`
                : ev.slots > 0
                ? `${ev.slots} of ${ev.total} left`
                : ev.waitlistEnabled !== false
                ? `Full (${ev.waitlistCount ?? 0} on waitlist)`
                : 'Sold Out'}
            </span>
          </div>
          <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${theme.gradient} transition-all duration-300`}
              style={{ width: `${fillPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/events/${ev.id}`}
            className="flex-1 py-2.5 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono text-[10px] font-black uppercase tracking-[0.16em] flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>INSPECT EVENT</span>
            <span>→</span>
          </Link>

          <button
            type="button"
            disabled={isPending || regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT'}
            onClick={() => onRegisterClick(ev)}
            className={`px-3.5 py-2.5 rounded-xl font-mono text-[10px] font-black uppercase tracking-[0.14em] transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              isRegistered
                ? 'bg-[#d3ef57]/15 border border-[#d3ef57]/50 text-[#d3ef57]'
                : regState === 'WAITLIST OPEN'
                ? 'bg-[#f97316]/20 border border-[#f97316]/60 text-[#fb923c] hover:bg-[#f97316] hover:text-[#060913]'
                : 'text-[#060913] font-black hover:brightness-110'
            }`}
            style={
              !isRegistered && regState === 'OPEN'
                ? { backgroundColor: theme.hex }
                : undefined
            }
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
    </motion.article>
  )
}

export default EventCard
