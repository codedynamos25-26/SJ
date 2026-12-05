/*
 * Uiverse.io UI Elements adapted for Code Dynamos
 *
 * Credits:
 * 1. Explore Button — From Uiverse.io by Creatlydev - https://uiverse.io/Creatlydev/silly-cat-86
 *    MIT License, Copyright (c) Creatlydev (Samir Yangua Ruiz)
 * 2. Filter / Action Pill Button — From Uiverse.io by elijahgummer - https://uiverse.io/elijahgummer/hard-turkey-58
 *    MIT License, Copyright (c) Farrel Putra - https://x.com/farrelput/status/1772222462329287156
 * 3. Delete Button — From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/smart-emu-83
 *    MIT License, Copyright (c) vinodjangid07 (Vinod Jangid)
 * 4. 3D Push Button — From Uiverse.io by cssbuttons-io - https://uiverse.io/cssbuttons-io/evil-monkey-41
 *    MIT License, Copyright (c) cssbuttons-io (cssbuttons.io)
 * 5. Join Now Button — From Uiverse.io by barisdogansutcu - https://uiverse.io/barisdogansutcu/big-moose-69
 *    MIT License, Copyright (c) barisdogansutcu (Barış Doğan Sütçü)
 * 6. Splash Mask Button — From Uiverse.io by barisdogansutcu - https://uiverse.io/barisdogansutcu/average-chipmunk-44
 *    MIT License, Copyright (c) barisdogansutcu (Barış Doğan Sütçü)
 * 7. EVA Robot Error Loader — From Uiverse.io by Subaashbala - https://uiverse.io/Subaashbala/polite-newt-9
 *    MIT License, Copyright (c) Subaashbala (Subaash)
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react'

/** 1. Enter Infinity / Explore All Pill (Creatlydev/silly-cat-86) */
export function UiverseExploreButton({
  children = 'Enter Infinity',
  accentColor = '#dc2626',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { accentColor?: string }) {
  return (
    <button
      type="button"
      style={{ '--cd-clr': accentColor } as React.CSSProperties}
      className={`cd-uiverse-explore ${className}`}
      {...props}
    >
      <span className="cd-uiverse-explore__icon-wrap">
        <svg viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg" className="cd-uiverse-explore__svg" width="10">
          <path
            d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z"
            fill="currentColor"
          />
        </svg>
        <svg viewBox="0 0 14 15" fill="none" width="10" xmlns="http://www.w3.org/2000/svg" className="cd-uiverse-explore__svg cd-uiverse-explore__svg--copy">
          <path
            d="M13.376 11.552l-.264-10.44-10.44-.24.024 2.28 6.96-.048L.2 12.56l1.488 1.488 9.432-9.432-.048 6.912 2.304.024z"
            fill="currentColor"
          />
        </svg>
      </span>
      <span>{children}</span>
    </button>
  )
}

/** 2. Filter Pill Button (elijahgummer/hard-turkey-58) */
export function UiverseFilterPillButton({
  children,
  active = false,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={`cd-uiverse-turkey ${active ? 'cd-uiverse-turkey--active' : ''} ${className}`}
      {...props}
    >
      <span>{children}</span>
      <div className="cd-uiverse-turkey__inner">
        <svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg" height="18px" width="18px" className="cd-uiverse-turkey__icon">
          <path
            fill="currentColor"
            d="M4 15a1 1 0 0 0 1 1h19.586l-4.292 4.292a1 1 0 0 0 1.414 1.414l6-6a.99.99 0 0 0 .292-.702V15c0-.13-.026-.26-.078-.382a.99.99 0 0 0-.216-.324l-6-6a1 1 0 0 0-1.414 1.414L24.586 14H5a1 1 0 0 0-1 1z"
          />
        </svg>
      </div>
    </button>
  )
}

/** 3. Admin Delete Button (vinodjangid07/smart-emu-83) */
export function UiverseDeleteButton({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={props.title || 'Delete'}
      className={`cd-uiverse-del ${className}`}
      {...props}
    >
      <svg viewBox="0 0 448 512" className="cd-uiverse-del__icon" aria-hidden="true">
        <path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z" />
      </svg>
    </button>
  )
}

/** 4. 3D Pushable CTA Button (cssbuttons-io/evil-monkey-41) */
export function UiversePushButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`cd-uiverse-push ${className}`} {...props}>
      <span className="cd-uiverse-push__shadow" />
      <span className="cd-uiverse-push__edge" />
      <span className="cd-uiverse-push__front">{children}</span>
    </button>
  )
}

/** 5. Join Now Slide Button (barisdogansutcu/big-moose-69) with custom Code Dynamos emblem */
export function UiverseJoinButton({
  idleLabel = 'JOIN US',
  hoverLabel = 'NOW!',
  className = '',
}: {
  idleLabel?: string
  hoverLabel?: string
  className?: string
}) {
  return (
    <span className={`cd-uiverse-join ${className}`}>
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" width="26" height="26" className="cd-uiverse-join__svg" aria-hidden="true">
        <rect width="36" height="36" rx="8" fill="#07090d" />
        <path d="M20.5 6L10 20h7.5L15.5 30 26 16h-7.5L20.5 6z" fill="#ef4444" stroke="#fbbf24" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span className="cd-uiverse-join__now">{hoverLabel}</span>
      <span className="cd-uiverse-join__play">{idleLabel}</span>
    </span>
  )
}

/** 6. Splash Mask Button (barisdogansutcu/average-chipmunk-44) */
export function UiverseSplashButton({
  children,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button type="button" className={`cd-uiverse-splash ${className}`} {...props}>
      <span>{children}</span>
    </button>
  )
}

/** 7. EVA Robot Error Loader (Subaashbala/polite-newt-9) for loading error states */
export function EvaErrorLoader({
  message = 'Signal Interrupted — Could not load data.',
  onRetry,
}: {
  message?: string
  onRetry?: () => void
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center gap-5">
      <div className="cd-eva-loader">
        <div className="cd-eva-viewport">
          <div className="cd-eva-bot">
            <div className="cd-eva-head">
              <div className="cd-eva-eyes">
                <div className="cd-eva-eye" />
                <div className="cd-eva-eye" />
              </div>
            </div>
            <div className="cd-eva-body">
              <div className="cd-eva-hand" />
              <div className="cd-eva-hand" />
              <div className="cd-eva-scanner" />
              <div className="cd-eva-origin" />
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-2 max-w-md">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#ef4444] font-bold">
          {message}
        </p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="px-5 py-2 rounded-full bg-[#dc2626] hover:bg-[#ef4444] text-white font-mono text-[11px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
          >
            Retry Connection
          </button>
        )}
      </div>
    </div>
  )
}
