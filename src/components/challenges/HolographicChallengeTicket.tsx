/*
From Uiverse.io by dexter-st - https://uiverse.io/dexter-st/slippery-bird-76
MIT License, Copyright (c) dexter-st
*/

import { useId, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { formatCountdown, type ArenaChallenge } from '../../data/fallbackArena'
import './HolographicChallengeTicket.css'

const DIFF_BADGE_INK: Record<string, string> = {
  Legendary: 'bg-[#09090b] text-[#fbbf24] border-[#09090b]',
  Hard: 'bg-[#991b1b] text-white border-[#991b1b]',
  Medium: 'bg-[#09090b] text-[#fde68a] border-[#09090b]',
  Easy: 'bg-[#065f46] text-white border-[#065f46]',
}

interface HolographicChallengeTicketProps {
  challenge: ArenaChallenge
  index: number
  user?: unknown
  variant?: 'page' | 'home'
  isPending?: boolean
  onPrimaryAction?: (challenge: ArenaChallenge) => void
  onInspectPoster?: () => void
  primaryLabelOverride?: string
}

const HolographicChallengeTicket = ({
  challenge: c,
  index,
  user,
  variant = 'page',
  isPending = false,
  onPrimaryAction,
  onInspectPoster,
  primaryLabelOverride,
}: HolographicChallengeTicketProps) => {
  const rawUid = useId()
  const filterId = `cd-holo-bump-${rawUid.replace(/[^a-zA-Z0-9_-]/g, '')}`

  const [tilt, setTilt] = useState({ hx: '60%', hy: '50%', rx: '0deg', ry: '0deg' })

  const isClosed = (c.status || 'Open') === 'Closed'
  const statusLabel = (c.status || 'Open').toUpperCase()
  const difficultyLabel = c.difficulty || 'Medium'
  const diffInk = DIFF_BADGE_INK[difficultyLabel] ?? DIFF_BADGE_INK.Medium
  const xpValue = Number(c.xp ?? 0)
  const poolValue = Number(c.pool ?? 0)
  const countdown = formatCountdown(c.endsAt)
  const visibleTags = (c.tags || []).slice(0, 3)
  const extraTags = Math.max(0, (c.tags || []).length - 3)
  const serialCode = `S${String(index + 1).padStart(2, '0')}-${(c.id || 'ARENA').slice(-3).toUpperCase()}`

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100
    const rx = ((50 - py) / 14).toFixed(2)
    const ry = ((px - 50) / 14).toFixed(2)
    setTilt({
      hx: `${Math.round(px)}%`,
      hy: `${Math.round(py)}%`,
      rx: `${rx}deg`,
      ry: `${ry}deg`,
    })
  }

  const handleMouseLeave = () => {
    setTilt({ hx: '60%', hy: '50%', rx: '0deg', ry: '0deg' })
  }

  const primaryButtonText = primaryLabelOverride
    ? primaryLabelOverride
    : isPending
    ? 'Saving...'
    : isClosed
    ? 'Closed'
    : c.enrolledByMe
    ? 'Joined ✓'
    : c.id.startsWith('demo-')
    ? 'View Details'
    : user
    ? 'Join Challenge'
    : 'Sign In'

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        ['--hx' as string]: tilt.hx,
        ['--hy' as string]: tilt.hy,
        ['--rx' as string]: tilt.rx,
        ['--ry' as string]: tilt.ry,
        animationDelay: `${(index % 6) * 0.35}s`,
      }}
      className={`cd-holo-ticket group ${variant === 'home' ? 'cd-holo-ticket--compact' : ''} ${
        isClosed ? 'cd-holo-ticket--closed' : ''
      }`}
    >
      {/* Subtle Watermark Pattern Inside Foil */}
      <div className="cd-holo-ticket__notes opacity-40" aria-hidden="true">
        • • • •
      </div>
      <div className="cd-holo-ticket__notes opacity-30" aria-hidden="true">
        CD 2026
      </div>
      <div className="cd-holo-ticket__notes opacity-35" aria-hidden="true">
        • • • •
      </div>

      {/* Top Perforated Stub Header */}
      <div className="cd-holo-ticket__header">
        <div className="w-full flex items-center justify-between gap-2 mb-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] text-[#09090b]/80">
          <span>NO. {String(index + 1).padStart(2, '0')}</span>
          <span
            className={`px-2 py-0.5 rounded-sm text-[9px] font-bold tracking-wider ${
              isClosed ? 'bg-black/65 text-white/80' : 'bg-[#09090b] text-white'
            }`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="cd-holo-ticket__title-stamp">TICKET</div>
        <div className="cd-holo-ticket__symbol" aria-hidden="true">
          ✁
        </div>
      </div>

      {/* Main Challenge Body */}
      <div className="cd-holo-ticket__body">
        <div className="flex-1 rounded-lg bg-white/35 backdrop-blur-[2px] border border-black/15 p-3.5 flex flex-col justify-between gap-3 text-[#09090b] [text-shadow:0_1px_0_rgba(255,255,255,0.45)]">
          <div className="space-y-2.5">
            {/* Difficulty + Countdown Row */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2 py-0.5 rounded-sm text-[9.5px] font-mono font-bold uppercase tracking-wider border ${diffInk}`}
              >
                {difficultyLabel}
              </span>
              {countdown && !isClosed && (
                <span className="px-2 py-0.5 rounded-sm bg-black/80 text-white font-mono text-[9.5px] font-medium">
                  {countdown}
                </span>
              )}
            </div>

            {/* Optional Poster Thumbnail if uploaded */}
            {variant === 'page' && c.image && (
              <div className="relative h-24 rounded-md overflow-hidden border border-black/20 bg-[#09090b]">
                <img
                  src={c.image}
                  alt={c.title}
                  loading="lazy"
                  className="logo-color w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500"
                />
                {onInspectPoster && (
                  <button
                    type="button"
                    onClick={onInspectPoster}
                    className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/80 text-white font-mono text-[8.5px] uppercase tracking-wider hover:bg-white hover:text-black transition-colors"
                  >
                    Preview
                  </button>
                )}
              </div>
            )}

            {/* Title & Description */}
            <div>
              <Link to={`/challenges/${c.id}`} className="block">
                <h3 className="font-['Space_Grotesk'] text-[17px] font-bold tracking-tight text-[#09090b] hover:opacity-75 transition-opacity leading-snug line-clamp-2">
                  {c.title}
                </h3>
              </Link>
              <p className="mt-1.5 text-xs text-[#18181b]/90 font-body leading-relaxed line-clamp-3">
                {c.description}
              </p>
            </div>

            {/* Tech Tags */}
            {visibleTags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {visibleTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-sm text-[9px] font-mono font-medium uppercase tracking-wide bg-black/10 border border-black/15 text-[#09090b]"
                  >
                    {tag}
                  </span>
                ))}
                {extraTags > 0 && (
                  <span className="px-1.5 py-0.5 rounded-sm text-[9px] font-mono font-semibold bg-black/10 text-[#09090b]">
                    +{extraTags}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 3-Column Metrics + Actions */}
          <div className="space-y-2.5 pt-2 border-t border-black/15">
            <div className="grid grid-cols-3 rounded-md bg-black/[0.06] border border-black/15 divide-x divide-black/15 text-center py-1.5">
              <div className="px-1.5">
                <div className="text-[8.5px] font-mono uppercase tracking-wide text-black/60">
                  XP
                </div>
                <div className="text-xs font-mono font-bold text-[#09090b] mt-0.5">
                  +{xpValue.toLocaleString()}
                </div>
              </div>
              <div className="px-1.5">
                <div className="text-[8.5px] font-mono uppercase tracking-wide text-black/60">
                  Prize
                </div>
                <div className="text-xs font-mono font-bold text-[#09090b] mt-0.5">
                  ₹{poolValue.toLocaleString()}
                </div>
              </div>
              <div className="px-1.5">
                <div className="text-[8.5px] font-mono uppercase tracking-wide text-black/60">
                  Joined
                </div>
                <div className="text-xs font-mono font-bold text-[#09090b] mt-0.5">
                  {c.participants}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {onPrimaryAction ? (
                <button
                  type="button"
                  onClick={() => onPrimaryAction(c)}
                  disabled={isClosed || isPending}
                  className={`flex-1 py-2.5 px-3 rounded-md font-mono text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all ${
                    isClosed
                      ? 'bg-black/20 text-black/50 cursor-not-allowed'
                      : c.enrolledByMe
                      ? 'bg-emerald-900 text-white hover:bg-red-900 cursor-pointer'
                      : 'bg-[#09090b] text-white hover:bg-black/85 active:scale-[0.98] cursor-pointer shadow-sm'
                  }`}
                >
                  <span>{primaryButtonText}</span>
                  {!isClosed && !c.enrolledByMe && <span>→</span>}
                </button>
              ) : (
                <Link
                  to={`/challenges/${c.id}`}
                  className="flex-1 py-2.5 px-3 rounded-md bg-[#09090b] text-white hover:bg-black/85 font-mono text-[10px] font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-sm"
                >
                  <span>{primaryLabelOverride || 'Open Challenge'}</span>
                  <span>→</span>
                </Link>
              )}

              <Link
                to={`/challenges/${c.id}`}
                className="shrink-0 py-2.5 px-3 rounded-md bg-black/10 hover:bg-[#09090b] border border-black/20 text-[#09090b] hover:text-white font-mono text-[10px] font-semibold uppercase tracking-wide transition-all"
                title="View details"
              >
                Details
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Barcode & Serial Footer */}
      <div className="cd-holo-ticket__footer">
        <div className="cd-holo-ticket__seat font-mono">
          PASS <span className="font-bold">{serialCode}</span>
        </div>
        <div className="cd-holo-ticket__barcode" aria-hidden="true" />
      </div>

      {/* Holographic Foil & Specular Bump Filter Surface */}
      <div
        className="cd-holo-ticket__bg cd-holo-ticket__holographic"
        style={{ filter: `url(#${filterId})` }}
        aria-hidden="true"
      />
      <svg className="cd-holo-ticket__filter" aria-hidden="true">
        <filter id={filterId}>
          <feTurbulence
            result="noise"
            numOctaves={3}
            baseFrequency={0.7}
            type="fractalNoise"
          />
          <feSpecularLighting
            in="noise"
            result="specular"
            lightingColor="#fffffc"
            specularExponent={25}
            specularConstant={0.8}
            surfaceScale={0.15}
          >
            <fePointLight z={210} y={100} x={100} />
          </feSpecularLighting>
          <feComposite
            result="noise2"
            operator="in"
            in="specular"
            in2="SourceGraphic"
          />
          <feBlend mode="screen" in2="noise2" in="SourceGraphic" />
        </filter>
      </svg>
    </div>
  )
}

export default HolographicChallengeTicket
