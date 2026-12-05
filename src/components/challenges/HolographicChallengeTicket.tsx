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
    ? 'SYNCING...'
    : isClosed
    ? 'SPRINT CLOSED'
    : c.enrolledByMe
    ? 'ENROLLED ✓'
    : c.id.startsWith('demo-')
    ? 'VIEW SPECS'
    : user
    ? 'INITIALIZE SPRINT'
    : 'LOGIN TO JOIN'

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
      {/* Watermark Foil Pattern Symbols */}
      <div className="cd-holo-ticket__notes" aria-hidden="true">
        ⌘⚡◆⌘
      </div>
      <div className="cd-holo-ticket__notes" aria-hidden="true">
        010101
      </div>
      <div className="cd-holo-ticket__notes" aria-hidden="true">
        &lt;/&gt;⚡◆
      </div>

      {/* Top Perforated Stub Header */}
      <div className="cd-holo-ticket__header">
        <div className="w-full flex items-center justify-between gap-2 mb-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#09090b]/85">
          <span>SPRINT // {String(index + 1).padStart(2, '0')}</span>
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black ${
              isClosed ? 'bg-black/75 text-white/75' : 'bg-[#09090b] text-[#34d399]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isClosed ? 'bg-white/50' : 'bg-[#34d399] animate-pulse'
              }`}
            />
            {statusLabel}
          </span>
        </div>

        <div className="cd-holo-ticket__title-stamp">PASS</div>
        <div className="cd-holo-ticket__symbol" aria-hidden="true">
          ✁
        </div>
      </div>

      {/* Main Challenge Body (Translucent sheen lets vivid holographic prism shine through) */}
      <div className="cd-holo-ticket__body">
        <div className="flex-1 rounded-lg bg-white/22 backdrop-blur-[1.5px] border border-black/20 p-3 sm:p-3.5 flex flex-col justify-between gap-2.5 text-[#09090b] [text-shadow:0_1px_0_rgba(255,255,255,0.45)]">
          <div className="space-y-2.5">
            {/* Difficulty + Countdown Row */}
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[9.5px] font-mono font-black uppercase tracking-wider border ${diffInk}`}
              >
                {difficultyLabel}
              </span>
              {countdown && !isClosed && (
                <span className="px-2 py-0.5 rounded bg-black/85 text-[#fbbf24] font-mono text-[9.5px] font-bold">
                  {countdown}
                </span>
              )}
            </div>

            {/* Optional Brochure / Poster Strip if challenge has image */}
            {variant === 'page' && c.image && (
              <div className="relative h-24 rounded-lg overflow-hidden border border-black/20 bg-[#07090d]">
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
                    className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-black/80 text-white font-mono text-[8.5px] uppercase tracking-wider hover:bg-[#fbbf24] hover:text-black transition-colors"
                  >
                    Inspect Poster
                  </button>
                )}
              </div>
            )}

            {/* Title & Description */}
            <div>
              <Link to={`/challenges/${c.id}`} className="block">
                <h3 className="font-['Orbitron'] text-base sm:text-[17px] font-black uppercase tracking-tight text-[#09090b] hover:text-[#9a3412] transition-colors leading-snug line-clamp-2">
                  {c.title}
                </h3>
              </Link>
              <p className="mt-1.5 text-xs text-[#18181b]/85 font-body leading-relaxed line-clamp-3">
                {c.description}
              </p>
            </div>

            {/* Tech Tags */}
            {visibleTags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {visibleTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded text-[9px] font-mono font-semibold uppercase tracking-wider bg-black/10 border border-black/15 text-[#09090b]"
                  >
                    {tag}
                  </span>
                ))}
                {extraTags > 0 && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-black/10 text-[#09090b]">
                    +{extraTags}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 3-Column Printed Ink Stats + Actions */}
          <div className="space-y-2.5 pt-2 border-t border-black/15">
            <div className="grid grid-cols-3 rounded-lg bg-black/[0.06] border border-black/15 divide-x divide-black/15 text-center py-1.5">
              <div className="px-1.5">
                <div className="text-[8px] font-mono font-bold uppercase tracking-wider text-black/60">
                  XP Reward
                </div>
                <div className="text-xs font-mono font-black text-[#09090b] mt-0.5">
                  +{xpValue.toLocaleString()}
                </div>
              </div>
              <div className="px-1.5">
                <div className="text-[8px] font-mono font-bold uppercase tracking-wider text-black/60">
                  Prize Pool
                </div>
                <div className="text-xs font-mono font-black text-[#09090b] mt-0.5">
                  ₹{poolValue.toLocaleString()}
                </div>
              </div>
              <div className="px-1.5">
                <div className="text-[8px] font-mono font-bold uppercase tracking-wider text-black/60">
                  Builders
                </div>
                <div className="text-xs font-mono font-black text-[#09090b] mt-0.5">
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
                  className={`flex-1 py-2.5 px-3 rounded-lg font-mono text-[10px] font-black uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-all ${
                    isClosed
                      ? 'bg-black/20 text-black/50 cursor-not-allowed'
                      : c.enrolledByMe
                      ? 'bg-[#065f46] text-white hover:bg-[#991b1b] cursor-pointer'
                      : 'bg-[#09090b] text-[#F4F1EA] hover:bg-[#b45309] hover:text-white active:scale-[0.98] cursor-pointer shadow-md'
                  }`}
                >
                  <span>{primaryButtonText}</span>
                  {!isClosed && !c.enrolledByMe && <span>→</span>}
                </button>
              ) : (
                <Link
                  to={`/challenges/${c.id}`}
                  className="flex-1 py-2.5 px-3 rounded-lg bg-[#09090b] text-[#F4F1EA] hover:bg-[#b45309] hover:text-white font-mono text-[10px] font-black uppercase tracking-[0.14em] flex items-center justify-center gap-1.5 transition-all shadow-md"
                >
                  <span>{primaryLabelOverride || 'Accept Challenge'}</span>
                  <span>→</span>
                </Link>
              )}

              <Link
                to={`/challenges/${c.id}`}
                className="shrink-0 py-2.5 px-3 rounded-lg bg-black/10 hover:bg-[#09090b] border border-black/25 text-[#09090b] hover:text-white font-mono text-[10px] font-bold uppercase tracking-wider transition-all"
                title="Open Sprint Specs"
              >
                Specs ↗
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Barcode & Serial Footer Stamped Directly on Foil */}
      <div className="cd-holo-ticket__footer">
        <div className="cd-holo-ticket__seat font-mono">
          PASS <span className="font-black">{serialCode}</span>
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
