import type { ReactNode } from 'react'

interface PosterFrameProps {
  src?: string | null
  alt: string
  nodeTag: string
  subtitle?: string
  icon?: string
  variant?: 'card' | 'timeline' | 'detail'
  badgeLeft?: ReactNode
  badgeRight?: ReactNode
  onInspect?: () => void
  onNavigate?: () => void
  accentColor?: 'crimson' | 'gold'
}

const variantClasses: Record<NonNullable<PosterFrameProps['variant']>, string> = {
  timeline: 'h-36 rounded-xl',
  card: 'h-48 rounded-xl',
  detail: 'min-h-[260px] max-h-[520px] rounded-2xl',
}

/**
 * Framed poster / brochure viewport.
 * Renders full uncropped brochures/posters via ambient backdrop + object-contain,
 * and preserves a clean reserved architectural slot when no brochure is uploaded yet.
 */
const PosterFrame = ({
  src,
  alt,
  nodeTag,
  subtitle,
  icon = 'photo_library',
  variant = 'card',
  badgeLeft,
  badgeRight,
  onInspect,
  onNavigate,
  accentColor = 'gold',
}: PosterFrameProps) => {
  const heightCls = variantClasses[variant]
  const isDetail = variant === 'detail'
  const cornerA = accentColor === 'crimson' ? 'border-[#ef4444]/75' : 'border-[#fbbf24]/75'
  const cornerB = accentColor === 'crimson' ? 'border-[#fbbf24]/75' : 'border-[#ef4444]/75'

  const content = src ? (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#06080c]">
      {/* Soft ambient blurred frame fill so portrait A4 brochures & wide banners both look crisp */}
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-30 pointer-events-none select-none"
      />
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`relative z-10 w-full h-full object-contain transition-transform duration-700 ${
          isDetail ? 'max-h-[500px] p-2 sm:p-4' : 'p-1.5 group-hover:scale-[1.03]'
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#07090d]/80 via-transparent to-black/25 pointer-events-none z-10" />
    </div>
  ) : (
    <div
      className={`w-full h-full flex flex-col items-center justify-center font-mono relative overflow-hidden ${
        isDetail ? 'p-8 sm:p-12 min-h-[260px]' : 'p-4'
      }`}
      style={{
        backgroundImage:
          'linear-gradient(rgba(251,191,36,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.06) 1px, transparent 1px)',
        backgroundSize: '22px 22px',
      }}
    >
      {/* Dashed inner brochure placement frame */}
      <div
        className={`w-full h-full rounded-lg border border-dashed border-white/15 group-hover:border-[#fbbf24]/45 transition-colors flex flex-col items-center justify-center text-center ${
          isDetail ? 'p-6 sm:p-10' : 'p-3'
        }`}
      >
        <div
          className={`${
            isDetail ? 'w-14 h-14' : 'w-10 h-10'
          } rounded-xl border border-white/15 bg-white/[0.03] flex items-center justify-center mb-2.5 group-hover:scale-110 group-hover:border-[#fbbf24]/70 transition-all`}
        >
          <span
            className={`material-symbols-outlined ${
              isDetail ? 'text-2xl' : 'text-xl'
            } text-[#fbbf24]/80 group-hover:text-[#fbbf24]`}
          >
            {icon}
          </span>
        </div>
        <div className="text-[9.5px] font-bold uppercase tracking-[0.26em] text-white/65">
          {isDetail ? 'OFFICIAL BROCHURE / POSTER SLOT' : 'POSTER / BROCHURE SLOT'}
        </div>
        <div className="text-[9px] text-white/40 uppercase tracking-[0.2em] mt-1 max-w-xs line-clamp-1">
          {subtitle ? `${nodeTag} · ${subtitle}` : nodeTag}
        </div>
        {isDetail && (
          <div className="mt-3 text-[10px] text-white/45 max-w-md leading-relaxed">
            Space reserved for event brochure or poster artwork (upload via Admin Dashboard or place image in <code className="text-[#fbbf24]/80">public/posters/</code>).
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#07090d] border border-white/10 group-hover:border-[#fbbf24]/45 transition-colors ${heightCls}`}
    >
      {/* HUD Corner Reticle Brackets */}
      <span className={`pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t-2 border-l-2 ${cornerA} z-20`} />
      <span className={`pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b-2 border-r-2 ${cornerB} z-20`} />

      {onNavigate ? (
        <div
          role="link"
          tabIndex={0}
          onClick={onNavigate}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              onNavigate()
            }
          }}
          className="w-full h-full cursor-pointer"
        >
          {content}
        </div>
      ) : (
        content
      )}

      {/* Inspect / Full Brochure Zoom Button */}
      {src && onInspect && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onInspect()
          }}
          className={`absolute top-2.5 right-2.5 z-30 rounded-lg bg-black/80 border border-white/20 text-white/85 hover:border-[#fbbf24] hover:text-[#fbbf24] flex items-center justify-center gap-1.5 transition-all hover:scale-105 cursor-pointer ${
            isDetail ? 'px-3 py-2 text-[10px] font-mono font-bold uppercase tracking-wider' : 'w-8 h-8'
          }`}
          title="View Full Brochure / Poster"
        >
          <span className="material-symbols-outlined text-sm">open_in_full</span>
          {isDetail && <span>Full Brochure</span>}
        </button>
      )}

      {(badgeLeft || badgeRight) && (
        <div className="absolute bottom-2.5 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div>{badgeLeft}</div>
          <div>{badgeRight}</div>
        </div>
      )}
    </div>
  )
}

export default PosterFrame
