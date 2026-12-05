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
  blurred?: boolean
}

const variantClasses: Record<NonNullable<PosterFrameProps['variant']>, string> = {
  timeline: 'h-36 rounded-lg',
  card: 'h-48 rounded-lg',
  detail: 'min-h-[260px] max-h-[520px] rounded-xl',
}

/**
 * Robo-HUD Optical Media Bay for event/challenge brochures and posters.
 * Renders full uncropped artwork via ambient backdrop + object-contain,
 * and keeps an architectural blueprint slot when no image is uploaded yet.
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
  accentColor = 'volt',
  blurred = false,
}: PosterFrameProps) => {
  const heightCls = variantClasses[variant]
  const isDetail = variant === 'detail'

  const cornerA =
    accentColor === 'crimson'
      ? 'border-[#ef4444]/80'
      : accentColor === 'gold'
      ? 'border-[#fbbf24]/80'
      : 'border-primary/80'
  const cornerB =
    accentColor === 'crimson'
      ? 'border-primary/70'
      : accentColor === 'gold'
      ? 'border-primary/70'
      : 'border-[#74facb]/70'

  const content = src ? (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#06090e]">
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-25 pointer-events-none select-none"
      />
      <img
        src={src}
        alt={alt}
        loading="lazy"
        className={`relative z-10 w-full h-full object-contain transition-all duration-500 ${
          isDetail ? 'max-h-[500px] p-2 sm:p-4' : 'p-1.5 group-hover:scale-[1.03]'
        } ${
          blurred ? 'grayscale blur-[2.5px] opacity-75 group-hover:grayscale-0 group-hover:blur-0 group-hover:opacity-100' : ''
        }`}
      />
      <div className="absolute inset-0 bg-gradient-to-t from-[#080f16]/85 via-transparent to-black/25 pointer-events-none z-10" />
    </div>
  ) : (
    <div
      className={`w-full h-full flex flex-col items-center justify-center font-mono relative overflow-hidden ${
        isDetail ? 'p-8 sm:p-12 min-h-[260px]' : 'p-3.5'
      }`}
      style={{
        backgroundImage:
          'linear-gradient(rgba(211,239,87,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(211,239,87,0.06) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      <div
        className={`w-full h-full rounded border border-dashed border-white/15 group-hover:border-primary/50 transition-colors flex flex-col items-center justify-center text-center ${
          isDetail ? 'p-6 sm:p-10' : 'p-3'
        }`}
      >
        <div
          className={`${
            isDetail ? 'w-14 h-14' : 'w-10 h-10'
          } rounded-lg border border-primary/30 bg-primary/5 flex items-center justify-center mb-2.5 group-hover:border-primary/80 transition-colors`}
        >
          <span
            className={`material-symbols-outlined ${
              isDetail ? 'text-2xl' : 'text-xl'
            } text-primary/85 group-hover:text-primary`}
          >
            {icon}
          </span>
        </div>
        <div className="text-[9.5px] font-bold uppercase tracking-[0.26em] text-[#dce3ee]/80">
          {isDetail ? 'OFFICIAL BROCHURE / POSTER BAY' : 'BROCHURE / POSTER SLOT'}
        </div>
        <div className="text-[9px] text-white/40 uppercase tracking-[0.2em] mt-1 max-w-xs line-clamp-1">
          {subtitle ? `${nodeTag} · ${subtitle}` : nodeTag}
        </div>
        {isDetail && (
          <div className="mt-3 text-[10px] text-[#c6c8b0]/65 max-w-md leading-relaxed">
            Optical bay reserved for event poster or brochure artwork (upload in Admin or place file in <code className="text-primary">public/posters/</code>).
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div
      className={`relative w-full overflow-hidden bg-[#080f16] border border-white/10 group-hover:border-primary/45 transition-colors ${heightCls}`}
    >
      {/* Square Robo Optical Corner Brackets */}
      <span className={`pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 ${cornerA} z-20`} />
      <span className={`pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 ${cornerB} z-20`} />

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
          className={`absolute top-2.5 right-2.5 z-30 rounded bg-[#080f16]/90 border border-white/20 text-white/85 hover:border-primary hover:text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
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
