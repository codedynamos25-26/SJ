import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import PosterFrame from '../ui/PosterFrame'
import {
  buildGoogleCalendarUrl,
  downloadEventIcs,
  formatCountdownParts,
  formatLocalDateTime,
  getCategoryTheme,
  getLifecycleState,
  getRegistrationState,
  getStartDate,
  parseEventTimestamp,
  type PlatformEvent,
} from '../../lib/eventsPlatform'

const LiveCountdownGrid = ({ ev }: { ev: PlatformEvent }) => {
  const [nowMs, setNowMs] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const lifecycle = getLifecycleState(ev, nowMs)
  const target =
    lifecycle === 'LIVE NOW'
      ? parseEventTimestamp(ev.endsAt) ?? getStartDate(ev)
      : getStartDate(ev)

  const targetMs = target?.getTime() ?? nowMs
  const { days, hours, mins, secs } = formatCountdownParts(targetMs, nowMs)

  const cells = [
    { label: 'DAYS', val: String(days).padStart(2, '0'), color: '#22d3ee' },
    { label: 'HRS', val: String(hours).padStart(2, '0'), color: '#a855f7' },
    { label: 'MIN', val: String(mins).padStart(2, '0'), color: '#d3ef57' },
    { label: 'SEC', val: String(secs).padStart(2, '0'), color: '#f97316' },
  ]

  return (
    <div>
      <div className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-white/50 mb-2">
        {lifecycle === 'LIVE NOW' ? 'SESSION ENDS IN' : 'LAUNCH COUNTDOWN (LOCAL TIME)'}
      </div>
      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {cells.map((c) => (
          <div
            key={c.label}
            className="rounded-xl bg-[#070b14] border border-white/10 px-3 py-2.5 text-center"
          >
            <div
              className="font-['Orbitron'] text-xl sm:text-2xl font-black tabular-nums leading-none"
              style={{ color: c.color }}
            >
              {c.val}
            </div>
            <div className="font-mono text-[8.5px] tracking-[0.22em] text-white/45 mt-1.5">
              {c.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

interface SpotlightEventBannerProps {
  event: PlatformEvent
  isPending: boolean
  onRegisterClick: (ev: PlatformEvent) => void
  onInspectPoster: (ev: PlatformEvent) => void
  onScrollToOthers: () => void
  otherCount: number
}

const SpotlightEventBanner = ({
  event,
  isPending,
  onRegisterClick,
  onInspectPoster,
  onScrollToOthers,
  otherCount,
}: SpotlightEventBannerProps) => {
  const theme = getCategoryTheme(event.type)
  const lifecycle = getLifecycleState(event)
  const regState = getRegistrationState(event)
  const filled = Math.max(0, event.total - event.slots)
  const fillPct = event.total > 0 ? Math.min(100, Math.round((filled / event.total) * 100)) : 0
  const myStatus = event.myRegistration?.regStatus
  const isRegistered = myStatus === 'confirmed' || myStatus === 'pending' || myStatus === 'waitlisted'

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#10192b] border border-[#22d3ee]/40 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-[#22d3ee]">
          <span className="w-2 h-2 rounded-full bg-[#22d3ee] animate-pulse" />
          FEATURED NEXT OPERATION // {lifecycle}
        </div>

        {otherCount > 0 && (
          <button
            type="button"
            onClick={onScrollToOthers}
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-white/60 hover:text-[#22d3ee] transition-colors inline-flex items-center gap-1.5"
          >
            <span>EXPLORE ALL {otherCount} OTHER EVENTS</span>
            <span>↓</span>
          </button>
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="rounded-2xl bg-[#0b1220] border border-white/15 overflow-hidden shadow-[0_28px_75px_rgba(3,7,18,0.75)]"
      >
        <div className={`h-1 w-full bg-gradient-to-r ${theme.gradient}`} />

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left 5 Cols: Cover Artwork / Poster Bay */}
          <div className="lg:col-span-5 p-4 sm:p-6 bg-[#070b14] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-center">
            <PosterFrame
              src={event.image}
              alt={event.title}
              variant="detail"
              nodeTag={`PRIORITY // ${theme.label}`}
              subtitle={event.location}
              icon={theme.icon}
              accentColor={event.type === 'Robotics' ? 'volt' : 'gold'}
              onInspect={event.image ? () => onInspectPoster(event) : undefined}
              badgeLeft={
                <span className={`px-2.5 py-0.5 rounded font-mono text-[9.5px] font-black uppercase tracking-wider ${theme.badge}`}>
                  {event.type}
                </span>
              }
              badgeRight={
                (event.enrollmentXp ?? 0) > 0 ? (
                  <span className="px-2.5 py-0.5 rounded bg-[#060913]/90 border border-[#d3ef57]/45 font-mono text-[9.5px] font-bold text-[#d3ef57]">
                    +{event.enrollmentXp} XP
                  </span>
                ) : undefined
              }
            />
          </div>

          {/* Right 7 Cols: Command Info, Countdown & Actions */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono uppercase tracking-[0.2em] mb-3">
                <span className="text-[#22d3ee] font-bold">{formatLocalDateTime(event)}</span>
                <span className="text-white/25">//</span>
                <span className="text-white/80">{event.location}</span>
                {event.organizerName && (
                  <>
                    <span className="text-white/25">//</span>
                    <span className="text-[#c084fc]">BY {event.organizerName.toUpperCase()}</span>
                  </>
                )}
              </div>

              <Link to={`/events/${event.id}`} className="group inline-block">
                <h2 className="font-['Orbitron'] font-black uppercase tracking-tight text-2xl sm:text-4xl text-white group-hover:text-[#22d3ee] transition-colors mb-3 leading-tight">
                  {event.title}
                </h2>
              </Link>

              <p className="text-sm text-[#c6c8b0] font-body leading-relaxed max-w-2xl mb-5">
                {event.description}
              </p>

              <LiveCountdownGrid ev={event} />
            </div>

            <div className="space-y-4 pt-5 border-t border-white/10">
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider mb-1.5">
                  <span className="text-white/55">
                    STATUS: <strong className="text-white">{regState}</strong>
                  </span>
                  <span style={{ color: event.slots <= 0 ? '#fca5a5' : theme.hex }} className="font-bold">
                    {event.slots > 0
                      ? `${event.slots} / ${event.total} seats open`
                      : event.waitlistEnabled !== false
                      ? `Capacity full · ${event.waitlistCount ?? 0} waitlisted`
                      : 'Sold Out'}
                  </span>
                </div>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${theme.gradient} transition-all duration-500`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onRegisterClick(event)}
                  disabled={isPending || regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT'}
                  className={`px-6 py-3 rounded-xl font-mono text-xs font-black uppercase tracking-[0.18em] flex items-center gap-2 transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isRegistered
                      ? 'bg-[#d3ef57]/15 border border-[#d3ef57]/55 text-[#d3ef57]'
                      : regState === 'WAITLIST OPEN'
                      ? 'bg-[#f97316] text-[#060913] hover:brightness-110'
                      : 'bg-gradient-to-r from-[#22d3ee] to-[#3b82f6] text-[#060913] hover:brightness-110'
                  }`}
                >
                  <span>
                    {isPending
                      ? 'SYNCING...'
                      : myStatus === 'confirmed'
                      ? 'REGISTERED ✓'
                      : myStatus === 'waitlisted'
                      ? 'ON WAITLIST ✓'
                      : myStatus === 'pending'
                      ? 'APPROVAL PENDING'
                      : regState === 'WAITLIST OPEN'
                      ? 'JOIN WAITLIST'
                      : regState === 'REGISTRATION CLOSED'
                      ? 'REG CLOSED'
                      : regState === 'SOLD OUT'
                      ? 'SOLD OUT'
                      : 'REGISTER NOW →'}
                  </span>
                </button>

                <Link
                  to={`/events/${event.id}`}
                  className="px-5 py-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white font-mono text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>INSPECT EVENT</span>
                  <span className="material-symbols-outlined text-sm">north_east</span>
                </Link>

                <div className="ml-auto flex items-center gap-1.5">
                  <a
                    href={buildGoogleCalendarUrl(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 rounded-xl bg-[#070b14] border border-white/10 hover:border-[#22d3ee] font-mono text-[10px] uppercase text-white/75 hover:text-[#22d3ee] transition-colors"
                    title="Add to Google Calendar"
                  >
                    + GCal
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadEventIcs(event)}
                    className="px-3 py-2.5 rounded-xl bg-[#070b14] border border-white/10 hover:border-[#d3ef57] font-mono text-[10px] uppercase text-white/75 hover:text-[#d3ef57] transition-colors"
                    title="Download .ICS Calendar File"
                  >
                    .ICS
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

export default SpotlightEventBanner
