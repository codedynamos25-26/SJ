import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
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
    { label: 'DAYS', val: String(days).padStart(2, '0') },
    { label: 'HRS', val: String(hours).padStart(2, '0') },
    { label: 'MIN', val: String(mins).padStart(2, '0') },
    { label: 'SEC', val: String(secs).padStart(2, '0') },
  ]

  return (
    <div>
      <div className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-[#707889] mb-2">
        {lifecycle === 'LIVE NOW' ? 'WINDOW CLOSES IN' : 'DEPLOYMENT COUNTDOWN (LOCAL TIME)'}
      </div>
      <div className="grid grid-cols-4 border border-[#707889]/25 divide-x divide-[#707889]/25 bg-[#070605]">
        {cells.map((c) => (
          <div key={c.label} className="px-3 py-3 text-center">
            <div className="font-['Space_Grotesk'] text-xl sm:text-2xl font-bold text-[#FEFEFE] tabular-nums leading-none">
              {c.val}
            </div>
            <div className="font-mono text-[8.5px] tracking-[0.22em] text-[#707889] mt-1.5">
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
    <div className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="inline-flex items-center gap-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.24em] text-[#D97736]">
          <span className="w-2 h-2 bg-[#B4581B]" />
          <span>PRIORITY SECTOR // {lifecycle}</span>
        </div>

        {otherCount > 0 && (
          <button
            type="button"
            onClick={onScrollToOthers}
            className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#707889] hover:text-[#FEFEFE] transition-colors inline-flex items-center gap-1.5"
          >
            <span>VIEW REMAINING {otherCount} UNITS</span>
            <span>↓</span>
          </button>
        )}
      </div>

      {/* Industrial Spec Plate Frame (Jewel Style) */}
      <div className="bg-[#0E0D0C] border border-[#707889]/30 overflow-hidden">
        <div className="h-[2px] w-full bg-[#B4581B]" />

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left 5 Cols: Poster / Brochure Bay */}
          <div className="lg:col-span-5 p-4 sm:p-6 bg-[#070605] border-b lg:border-b-0 lg:border-r border-[#707889]/25 flex flex-col justify-center">
            <PosterFrame
              src={event.image}
              alt={event.title}
              variant="detail"
              nodeTag={`PRIORITY // ${theme.label}`}
              subtitle={event.location}
              icon={theme.icon}
              onInspect={event.image ? () => onInspectPoster(event) : undefined}
              badgeLeft={
                <span className="px-2.5 py-0.5 bg-[#B4581B] text-[#FEFEFE] font-mono text-[9.5px] font-bold uppercase tracking-wider">
                  {event.type}
                </span>
              }
              badgeRight={
                (event.enrollmentXp ?? 0) > 0 ? (
                  <span className="px-2.5 py-0.5 bg-[#070605]/95 border border-[#707889]/40 font-mono text-[9.5px] font-bold text-[#FEFEFE]">
                    +{event.enrollmentXp} XP
                  </span>
                ) : undefined
              }
            />
          </div>

          {/* Right 7 Cols: Stark Spec Sheet, Coordinate Details & Actions */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono uppercase tracking-[0.2em] text-[#707889] mb-3">
                <span className="text-[#D97736] font-bold">{formatLocalDateTime(event)}</span>
                <span>//</span>
                <span className="text-[#FEFEFE]/85">{event.location}</span>
                {event.organizerName && (
                  <>
                    <span>//</span>
                    <span>{event.organizerName.toUpperCase()}</span>
                  </>
                )}
              </div>

              <Link to={`/events/${event.id}`} className="group inline-block">
                <h2 className="font-['Space_Grotesk'] font-bold uppercase tracking-tight text-2xl sm:text-4xl text-[#FEFEFE] group-hover:text-[#D97736] transition-colors mb-3 leading-[1.08]">
                  {event.title}
                </h2>
              </Link>

              <p className="text-sm text-[#9A9593] font-body leading-relaxed max-w-2xl mb-6">
                {event.description}
              </p>

              <LiveCountdownGrid ev={event} />
            </div>

            <div className="space-y-4 pt-5 border-t border-[#707889]/20">
              <div>
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider mb-1.5">
                  <span className="text-[#707889]">
                    REGISTRATION STATUS: <strong className="text-[#FEFEFE]">{regState}</strong>
                  </span>
                  <span className="font-bold text-[#D97736]">
                    {event.slots > 0
                      ? `${event.slots} / ${event.total} SLOTS OPEN`
                      : event.waitlistEnabled !== false
                      ? `FULL · ${event.waitlistCount ?? 0} WAITLISTED`
                      : 'SOLD OUT'}
                  </span>
                </div>
                <div className="w-full bg-[#1C1A18] h-1 overflow-hidden">
                  <div
                    className="h-full bg-[#B4581B] transition-all duration-500"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onRegisterClick(event)}
                  disabled={isPending || regState === 'REGISTRATION CLOSED' || regState === 'SOLD OUT'}
                  className={`px-6 py-3 font-mono text-xs font-bold uppercase tracking-[0.18em] flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                    isRegistered
                      ? 'bg-[#1C1A18] border border-[#B4581B] text-[#D97736]'
                      : 'bg-[#B4581B] hover:bg-[#D97736] text-[#FEFEFE]'
                  }`}
                >
                  <span>
                    {isPending
                      ? 'PROCESSING...'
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
                  className="px-5 py-3 bg-[#070605] border border-[#707889]/40 hover:border-[#FEFEFE] text-[#FEFEFE] font-mono text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center gap-1.5 transition-colors"
                >
                  <span>INSPECT SPECS</span>
                  <span className="material-symbols-outlined text-sm">north_east</span>
                </Link>

                <div className="ml-auto flex items-center gap-1.5">
                  <a
                    href={buildGoogleCalendarUrl(event)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2.5 bg-[#070605] border border-[#707889]/30 hover:border-[#B4581B] font-mono text-[10px] uppercase text-[#FEFEFE]/80 hover:text-[#D97736] transition-colors"
                    title="Add to Google Calendar"
                  >
                    + GCal
                  </a>
                  <button
                    type="button"
                    onClick={() => downloadEventIcs(event)}
                    className="px-3 py-2.5 bg-[#070605] border border-[#707889]/30 hover:border-[#B4581B] font-mono text-[10px] uppercase text-[#FEFEFE]/80 hover:text-[#D97736] transition-colors"
                    title="Download .ICS Calendar File"
                  >
                    .ICS
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default SpotlightEventBanner
