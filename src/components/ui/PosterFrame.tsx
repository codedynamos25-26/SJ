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
  accentColor?: 'volt' | 'crimson' | 'gold'
}

const variantClasses: Record<NonNullable<PosterFrameProps['variant']>, string> = {
  timeline: 'h-36 rounded-md',
  card: 'h-48 rounded-md',
  detail: 'min-h-[260px] max-h-[520px] rounded-md',
}

/**
 * Architectural Heavy-Equipment Spec Media Bay for event/challenge brochures.
 * Uses uncropped object-contain over matte charcoal backdrop and preserves
 * a clean technical slot when no poster is uploaded yet.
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
}: PosterFrameProps) => {
  const heightCls = variantClasses[variant]
  const isDetail = variant === 'detail'

  const content = src ? (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#070605]">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover scale-105 blur-xl opacity-20 pointer-events-none select-none"
      />
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`relative z-10 w-full h-full object-contain transition-transform duration-500 ${
          isDetail ? 'max-h-[500px] p-2 sm:p-4' : 'p-1.5 group-hover:scale-[1.02]'
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#070605]/80 via-transparent to-black/20 pointer-events-none z-10" />
    </div>
  ) : (
    <div
      className={`w-full h-full flex flex-col items-center justify-center font-mono relative overflow-hidden bg-[#0B0A09] ${
        isDetail ? 'p-8 sm:p-12 min-h-[260px]' : 'p-3.5'
      }`}
      style={{
        backgroundImage:
          'linear-gradient(rgba(112,120,137,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(112,120,137,0.08) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }}
    >
      <div
        className={`w-full h-full border border-dashed border-[#707889]/30 group-hover:border-[#B4581B]/70 transition-colors flex flex-col items-center justify-center text-center ${
          isDetail ? 'p-6 sm:p-10' : 'p-3'
        }`}
      >
        <div
          className={`${
            isDetail ? 'w-14 h-14' : 'w-10 h-10'
          } border border-[#707889]/35 bg-[#141311] flex items-center justify-center mb-2.5 group-hover:border-[#B4581B] transition-colors`}
        >
          <span
            className={`material-symbols-outlined ${
              isDetail ? 'text-2xl' : 'text-xl'
            } text-[#B4581B]`}
          >
            {icon}
          </span>
        </div>
        <div className="text-[9.5px] font-bold uppercase tracking-[0.26em] text-[#FEFEFE]/80">
          {isDetail ? 'POSTER / BROCHURE PLATE' : 'BROCHURE SLOT'}
        </div>
        <div className="text-[9px] text-[#707889] uppercase tracking-[0.2em] mt-1 max-w-xs line-clamp-1">
          {subtitle ? `${nodeTag} · ${subtitle}` : nodeTag}
        </div>
        {isDetail && (
          <div className="mt-3 text-[10px] text-[#9A9593] max-w-md leading-relaxed">
            Reserved specification frame for event poster or brochure image (upload via Organizer Console or place in <code className="text-[#D97736]">public/posters/</code>).
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#070605] border border-[#707889]/25 group-hover:border-[#B4581B]/65 transition-colors ${heightCls}`}
    >
      {/* Crisp Architectural Hairline Corner Reticles */}
      <span className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[#707889]/70 group-hover:border-[#B4581B] z-20 transition-colors" />
      <span className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b border-r border-[#707889]/70 group-hover:border-[#B4581B] z-20 transition-colors" />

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

      {src && onInspect && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onInspect()
          }}
          className={`absolute top-2.5 right-2.5 z-30 bg-[#070605]/90 border border-[#707889]/40 text-[#FEFEFE]/85 hover:border-[#B4581B] hover:text-[#D97736] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
            isDetail ? 'px-3 py-1.5 text-[10px] font-mono font-bold uppercase tracking-wider' : 'w-8 h-8'
          }`}
          title="View Full Brochure / Poster"
        >
          <span className="material-symbols-outlined text-sm">open_in_full</span>
          {isDetail && <span>Full Brochure</span>}
        </button>
      )}

      {(badgeLeft || badgeRight) && (
        <div className="absolute bottom-2 left-2.5 right-2.5 z-20 flex items-center justify-between gap-2 pointer-events-none">
          <div>{badgeLeft}</div>
          <div>{badgeRight}</div>
        </div>
      )}
    </div>
  )
}

export default PosterFrame
