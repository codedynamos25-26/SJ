import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import PosterFrame from '../ui/PosterFrame'
import type { ArenaEvent, ClosestEventMatch } from '../../data/fallbackArena'

interface LiveClock {
  days: number
  hours: number
  mins: number
  secs: number
  started: boolean
}

const computeLiveClock = (targetMs: number): LiveClock => {
  const diff = targetMs - Date.now()
  if (diff <= 0) {
    return { days: 0, hours: 0, mins: 0, secs: 0, started: true }
  }
  const totalSecs = Math.floor(diff / 1000)
  const days = Math.floor(totalSecs / 86400)
  const hours = Math.floor((totalSecs % 86400) / 3600)
  const mins = Math.floor((totalSecs % 3600) / 60)
  const secs = totalSecs % 60
  return { days, hours, mins, secs, started: false }
}

const LiveCountdownGrid = ({ targetMs }: { targetMs: number }) => {
  const [clock, setClock] = useState<LiveClock>(() => computeLiveClock(targetMs))

  useEffect(() => {
    setClock(computeLiveClock(targetMs))
    const timer = window.setInterval(() => {
      setClock(computeLiveClock(targetMs))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [targetMs])

  const cells = [
    { label: 'DAYS', val: String(clock.days).padStart(2, '0') },
    { label: 'HRS', val: String(clock.hours).padStart(2, '0') },
    { label: 'MIN', val: String(clock.mins).padStart(2, '0') },
    { label: 'SEC', val: String(clock.secs).padStart(2, '0') },
  ]

  return (
    <div className="grid grid-cols-4 gap-2 sm:gap-3">
      {cells.map((c) => (
        <div
          key={c.label}
          className="rounded-lg bg-[#080f16] border border-white/10 px-3 py-2.5 text-center"
        >
          <div className="font-['Orbitron'] text-xl sm:text-2xl font-black text-primary tabular-nums leading-none">
            {c.val}
          </div>
          <div className="font-mono text-[8.5px] tracking-[0.22em] text-white/45 mt-1.5">
            {c.label}
          </div>
        </div>
      ))}
    </div>
  )
}

interface SpotlightEventBannerProps {
  match: ClosestEventMatch
  user: unknown
  isPending: boolean
  onRsvp: (ev: ArenaEvent) => void
  onInspectPoster: (ev: ArenaEvent) => void
  onScrollToOthers: () => void
  otherCount: number
}

const SpotlightEventBanner = ({
  match,
  user,
  isPending,
  onRsvp,
  onInspectPoster,
  onScrollToOthers,
  otherCount,
}: SpotlightEventBannerProps) => {
  const { event, targetMs, daysAway, isImminent } = match
  const isFull = event.slots <= 0
  const filled = Math.max(0, event.total - event.slots)
  const fillPct = event.total > 0 ? Math.min(100, Math.round((filled / event.total) * 100)) : 0

  const badgeText =
    daysAway === 0
      ? 'HAPPENING TODAY // LIVE BROADCAST'
      : daysAway === 1
      ? 'TOMORROW // IMMINENT DISPATCH'
      : isImminent
      ? `INCOMING IN ${daysAway} DAYS // PRIORITY DISPATCH`
      : `NEXT EVENT // IN ${daysAway} DAYS`

  return (
    <section
      className="relative pt-24 md:pt-28 pb-10 px-4 sm:px-6 md:px-10 bg-[#07090d] border-b border-white/10 overflow-hidden"
      aria-label="Next Upcoming Event Big Screen Spotlight"
    >
      {/* Subtle Robo Dot-Matrix + Masked Arena Frame Backdrop */}
      <img
        src="/frames/seq_159.webp"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-[0.12] pointer-events-none select-none"
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(rgba(211,239,87,0.5) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
      <div className="scanline" />

      <div className="max-w-[1440px] mx-auto relative z-10">
        {/* Top Broadcast Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-md bg-[#0c1018] border border-primary/40 font-mono text-[10px] font-bold uppercase tracking-[0.26em] text-primary">
            <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
            {badgeText}
          </div>

          {otherCount > 0 && (
            <button
              type="button"
              onClick={onScrollToOthers}
              className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/60 hover:text-primary transition-colors inline-flex items-center gap-1.5"
            >
              <span>VIEW OTHER {otherCount} EVENTS</span>
              <span>↓</span>
            </button>
          )}
        </div>

        {/* Giant Widescreen Chamfered Robo Billboard */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          style={{
            clipPath:
              'polygon(0 0, calc(100% - 24px) 0, 100% 24px, 100% 100%, 24px 100%, 0 calc(100% - 24px))',
          }}
          className="p-[1px] bg-primary/55 shadow-[0_28px_80px_rgba(0,0,0,0.85)]"
        >
          <div
            style={{
              clipPath:
                'polygon(0 0, calc(100% - 23px) 0, 100% 23px, 100% 100%, 23px 100%, 0 calc(100% - 23px))',
            }}
            className="relative bg-[#0c1018] overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-primary to-[#74facb] z-20" />

            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              {/* Left 5 Cols: Giant Uncropped Event Brochure / Poster Billboard */}
              <div className="lg:col-span-5 p-4 sm:p-6 bg-[#080f16] border-b lg:border-b-0 lg:border-r border-white/10 flex flex-col justify-center">
                <PosterFrame
                  src={event.image}
                  alt={event.title}
                  variant="detail"
                  nodeTag={`FEATURED // ${event.type.toUpperCase()}`}
                  subtitle={event.location}
                  icon={event.platform ? 'terminal' : 'campaign'}
                  accentColor="volt"
                  onInspect={event.image ? () => onInspectPoster(event) : undefined}
                  badgeLeft={
                    <span className="px-2.5 py-0.5 rounded bg-primary text-[#090b10] font-mono text-[9.5px] font-black uppercase tracking-wider">
                      {event.type}
                    </span>
                  }
                  badgeRight={
                    (event.enrollmentXp ?? 0) > 0 ? (
                      <span className="px-2.5 py-0.5 rounded bg-[#080f16]/95 border border-primary/45 font-mono text-[9.5px] font-bold text-primary">
                        +{event.enrollmentXp} XP
                      </span>
                    ) : undefined
                  }
                />
              </div>

              {/* Right 7 Cols: Big-Screen Telemetry, Live Clock & Primary Registration CTA */}
              <div className="lg:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono uppercase tracking-[0.22em] mb-3">
                    <span className="text-primary font-bold">{event.date}</span>
                    <span className="text-white/25">//</span>
                    <span className="text-[#74facb]">{event.location}</span>
                    {event.platform && (
                      <>
                        <span className="text-white/25">//</span>
                        <span className="text-white/70">{event.platform.toUpperCase()}</span>
                      </>
                    )}
                  </div>

                  <Link to={`/events/${event.id}`} className="group inline-block">
                    <h1 className="font-['Orbitron'] font-black italic uppercase tracking-tight text-3xl sm:text-4xl md:text-5xl text-white group-hover:text-primary transition-colors mb-3 leading-[1.05]">
                      {event.title}
                    </h1>
                  </Link>

                  <p className="text-sm sm:text-base text-[#c6c8b0] font-body leading-relaxed max-w-2xl mb-6">
                    {event.description}
                  </p>

                  {/* Live Digital Countdown */}
                  <div className="mb-6">
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.26em] text-white/50 mb-2">
                      LAUNCH COUNTDOWN TELEMETRY
                    </div>
                    <LiveCountdownGrid targetMs={targetMs} />
                  </div>
                </div>

                {/* Bottom Capacity Bar + Dual High-Contrast CTAs */}
                <div className="space-y-4 pt-5 border-t border-white/10">
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider mb-1.5">
                      <span className="text-white/55">SQUAD ALLOCATION</span>
                      <span className={isFull ? 'text-[#ef4444] font-bold' : 'text-primary font-bold'}>
                        {isFull
                          ? 'FULL (WAITLIST)'
                          : `${event.slots} SLOTS REMAINING · ${filled}/${event.total} LOCKED`}
                      </span>
                    </div>
                    <div className="w-full bg-white/10 h-1.5 overflow-hidden">
                      <div
                        className={`h-full transition-all duration-500 ${isFull ? 'bg-[#ef4444]' : 'bg-primary'}`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onRsvp(event)}
                      disabled={isFull || isPending}
                      className={`px-7 py-3.5 rounded-lg font-mono text-xs font-black uppercase tracking-[0.2em] flex items-center gap-2.5 transition-colors cursor-pointer ${
                        event.enrolledByMe
                          ? 'bg-primary/15 border border-primary/55 text-primary hover:bg-[#ef4444]/15 hover:border-[#ef4444] hover:text-[#ef4444]'
                          : isFull
                          ? 'bg-white/[0.04] border border-white/10 text-white/40 cursor-not-allowed'
                          : 'bg-white text-[#090b10] hover:bg-primary active:scale-[0.98]'
                      }`}
                    >
                      <span>
                        {isPending
                          ? 'SYNCING...'
                          : event.enrolledByMe
                          ? 'REGISTERED ✓'
                          : isFull
                          ? 'QUEUE FULL'
                          : event.id.startsWith('demo-')
                          ? 'OPEN EVENT BRIEF'
                          : user
                          ? 'CLAIM SEAT NOW'
                          : 'LOGIN TO REGISTER'}
                      </span>
                      {!isFull && !event.enrolledByMe && <span>→</span>}
                    </button>

                    <Link
                      to={`/events/${event.id}`}
                      className="px-6 py-3.5 rounded-lg bg-[#080f16] border border-white/20 hover:border-primary text-white hover:text-primary font-mono text-xs font-bold uppercase tracking-[0.18em] flex items-center gap-2 transition-colors"
                    >
                      <span>FULL BRIEF &amp; SCHEDULE</span>
                      <span className="material-symbols-outlined text-base">north_east</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}

export default SpotlightEventBanner
