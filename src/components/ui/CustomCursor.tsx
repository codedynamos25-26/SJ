import { useEffect, useRef, useState } from 'react'
import { motion, useSpring, useMotionValue } from 'framer-motion'

type CursorMode = 'default' | 'interactive' | 'warrior'

const CustomCursor = () => {
  const rawX = useMotionValue(-100)
  const rawY = useMotionValue(-100)
  const [mode, setMode] = useState<CursorMode>('default')
  const [isPressed, setIsPressed] = useState(false)
  const [isPointer] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
  )
  const rafRef = useRef<number>(0)

  const d0X = useSpring(rawX, { damping: 25, stiffness: 520, mass: 0.25 })
  const d0Y = useSpring(rawY, { damping: 25, stiffness: 520, mass: 0.25 })

  const d1X = useSpring(rawX, { damping: 22, stiffness: 290, mass: 0.44 })
  const d1Y = useSpring(rawY, { damping: 22, stiffness: 290, mass: 0.44 })

  const d2X = useSpring(rawX, { damping: 20, stiffness: 185, mass: 0.65 })
  const d2Y = useSpring(rawY, { damping: 20, stiffness: 185, mass: 0.65 })

  const d3X = useSpring(rawX, { damping: 18, stiffness: 115, mass: 0.88 })
  const d3Y = useSpring(rawY, { damping: 18, stiffness: 115, mass: 0.88 })

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = requestAnimationFrame(() => {
        rawX.set(e.clientX)
        rawY.set(e.clientY)
      })
    }

    const resolveMode = (target: HTMLElement | null): CursorMode => {
      if (!target) return 'default'
      if (
        target.tagName === 'A' ||
        target.tagName === 'BUTTON' ||
        target.closest('a') ||
        target.closest('button') ||
        target.getAttribute('role') === 'button'
      ) {
        return 'interactive'
      }
      if (target.closest('[data-cursor="warrior"]') || target.dataset.cursor === 'warrior') {
        return 'warrior'
      }
      return 'default'
    }

    const onOver = (e: MouseEvent) => {
      const next = resolveMode(e.target as HTMLElement | null)
      setMode((prev) => (prev === next ? prev : next))
    }

    const onDown = () => setIsPressed(true)
    const onUp = () => setIsPressed(false)

    window.addEventListener('mousemove', onMove, { passive: true })
    window.addEventListener('mouseover', onOver, { passive: true })
    window.addEventListener('mousedown', onDown)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseover', onOver)
      window.removeEventListener('mousedown', onDown)
      window.removeEventListener('mouseup', onUp)
      cancelAnimationFrame(rafRef.current)
    }
  }, [rawX, rawY])

  if (!isPointer) return null

  const isInteractive = mode === 'interactive'
  const isWarrior = mode === 'warrior'
  const blobColor = isInteractive ? '#ef4444' : '#F4F1EA'

  const droplets = [
    {
      x: d0X,
      y: d0Y,
      w: isInteractive ? 26 : 19,
      h: isInteractive ? 20 : 15,
      radius: '62% 38% 46% 54% / 58% 44% 56% 42%',
      rot: 22,
    },
    {
      x: d1X,
      y: d1Y,
      w: isInteractive ? 20 : 15,
      h: isInteractive ? 16 : 12,
      radius: '38% 62% 54% 46% / 44% 58% 42% 56%',
      rot: -35,
    },
    {
      x: d2X,
      y: d2Y,
      w: isInteractive ? 15 : 11,
      h: isInteractive ? 12 : 9,
      radius: '52% 48% 36% 64% / 64% 38% 62% 36%',
      rot: 48,
    },
    {
      x: d3X,
      y: d3Y,
      w: isInteractive ? 10 : 8,
      h: isInteractive ? 8 : 6,
      radius: '45% 55% 60% 40% / 50% 42% 58% 50%',
      rot: -18,
    },
  ]

  return (
    <>
      {/* SVG Liquid Metaball Filter */}
      <svg className="fixed w-0 h-0 pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="liquid-cursor-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="blur" />
            <feColorMatrix
              in="blur"
              mode="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 24 -10"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      {isWarrior ? (
        /* Distinct Samurai Katana Diamond Aperture Cursor when hovering character */
        <>
          <motion.div
            className="fixed top-0 left-0 pointer-events-none z-[9998]"
            style={{
              x: d0X,
              y: d0Y,
              translateX: '-50%',
              translateY: '-50%',
            }}
            animate={{
              rotate: isPressed ? 90 : 45,
              scale: isPressed ? 0.8 : 1,
            }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
          >
            <div className="relative w-10 h-10 border border-[#F4F1EA]/90 bg-white/[0.04] shadow-[0_0_20px_rgba(255,255,255,0.22)]">
              <span className="absolute -top-1 left-1/2 -translate-x-1/2 w-[1.5px] h-2.5 bg-[#ef4444]" />
              <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-[1.5px] h-2.5 bg-[#ef4444]" />
              <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-2.5 h-[1.5px] bg-[#fbbf24]" />
              <span className="absolute -right-1 top-1/2 -translate-y-1/2 w-2.5 h-[1.5px] bg-[#fbbf24]" />
            </div>
          </motion.div>

          <motion.div
            className="fixed top-0 left-0 pointer-events-none z-[9999]"
            style={{
              x: rawX,
              y: rawY,
              translateX: '-50%',
              translateY: '-50%',
            }}
          >
            <div className="w-1.5 h-1.5 rotate-45 bg-[#fbbf24] shadow-[0_0_8px_#fbbf24]" />
          </motion.div>
        </>
      ) : (
        /* Sculpted Liquid Teardrop Trail Cursor for all other surfaces */
        <>
          <div
            className="fixed inset-0 pointer-events-none z-[9998] mix-blend-difference"
            style={{ filter: 'url(#liquid-cursor-goo)' }}
          >
            {droplets.map((drop, i) => {
              const scale = isPressed ? 0.76 : 1
              return (
                <motion.div
                  key={i}
                  className="fixed top-0 left-0"
                  style={{
                    x: drop.x,
                    y: drop.y,
                    translateX: '-50%',
                    translateY: '-50%',
                    width: Math.round(drop.w * scale),
                    height: Math.round(drop.h * scale),
                    borderRadius: drop.radius,
                    rotate: drop.rot,
                    backgroundColor: blobColor,
                  }}
                />
              )
            })}
          </div>

          <motion.div
            className="fixed top-0 left-0 pointer-events-none z-[9999]"
            style={{
              x: rawX,
              y: rawY,
              translateX: '-50%',
              translateY: '-50%',
            }}
          >
            <div
              className={`w-2 h-2 rotate-45 transition-colors duration-150 ${
                isInteractive ? 'bg-white shadow-[0_0_8px_#ef4444]' : 'bg-[#07090d]'
              }`}
            />
          </motion.div>
        </>
      )}
    </>
  )
}

export default CustomCursor
