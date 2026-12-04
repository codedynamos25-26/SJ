import { useEffect, useState } from 'react'
import { motion, useSpring, useMotionValue } from 'framer-motion'

type CursorMode = 'default' | 'interactive'

const CustomCursor = () => {
  const rawX = useMotionValue(-100)
  const rawY = useMotionValue(-100)
  const pressScale = useMotionValue(1)
  const [mode, setMode] = useState<CursorMode>('default')
  const [isPointer] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches,
  )

  // Stiffness tuned for crisp responsiveness with GPU-only transform composition
  const d0X = useSpring(rawX, { damping: 28, stiffness: 620, mass: 0.22 })
  const d0Y = useSpring(rawY, { damping: 28, stiffness: 620, mass: 0.22 })

  const d1X = useSpring(rawX, { damping: 24, stiffness: 360, mass: 0.38 })
  const d1Y = useSpring(rawY, { damping: 24, stiffness: 360, mass: 0.38 })

  const d2X = useSpring(rawX, { damping: 22, stiffness: 230, mass: 0.54 })
  const d2Y = useSpring(rawY, { damping: 22, stiffness: 230, mass: 0.54 })

  const d3X = useSpring(rawX, { damping: 20, stiffness: 150, mass: 0.72 })
  const d3Y = useSpring(rawY, { damping: 20, stiffness: 150, mass: 0.72 })

  useEffect(() => {
    if (!isPointer) return

    let pendingX = -100
    let pendingY = -100
    let rafId = 0

    const flush = () => {
      rafId = 0
      rawX.set(pendingX)
      rawY.set(pendingY)
    }

    const onMove = (e: PointerEvent) => {
      pendingX = e.clientX
      pendingY = e.clientY
      if (!rafId) {
        rafId = requestAnimationFrame(flush)
      }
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
      return 'default'
    }

    const onOver = (e: PointerEvent) => {
      const next = resolveMode(e.target as HTMLElement | null)
      setMode((prev) => (prev === next ? prev : next))
    }

    const onDown = () => pressScale.set(0.76)
    const onUp = () => pressScale.set(1)

    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [isPointer, rawX, rawY, pressScale])

  if (!isPointer) return null

  const isInteractive = mode === 'interactive'
  const blobColor = isInteractive ? 'rgba(239, 68, 68, 0.9)' : 'rgba(244, 241, 234, 0.85)'

  const droplets = [
    { x: d0X, y: d0Y, w: 20, h: 16, rot: 22, opacity: 0.92, scaleMult: isInteractive ? 1.3 : 1 },
    { x: d1X, y: d1Y, w: 15, h: 12, rot: -35, opacity: 0.72, scaleMult: isInteractive ? 1.25 : 1 },
    { x: d2X, y: d2Y, w: 11, h: 9, rot: 48, opacity: 0.52, scaleMult: isInteractive ? 1.2 : 1 },
    { x: d3X, y: d3Y, w: 8, h: 6, rot: -18, opacity: 0.34, scaleMult: isInteractive ? 1.15 : 1 },
  ]

  return (
    <>
      {/* Pure GPU-Composited Trailing Cursor (zero character hover mode) */}
      {droplets.map((drop, i) => (
        <motion.div
          key={i}
          className="fixed top-0 left-0 pointer-events-none z-[9998] rounded-full will-change-transform"
          animate={{ scale: drop.scaleMult }}
          transition={{ duration: 0.14, ease: 'easeOut' }}
          style={{
            x: drop.x,
            y: drop.y,
            translateX: '-50%',
            translateY: '-50%',
            rotate: drop.rot,
            width: drop.w,
            height: drop.h,
            opacity: drop.opacity,
            backgroundColor: blobColor,
          }}
        />
      ))}

      <motion.div
        className="fixed top-0 left-0 pointer-events-none z-[9999] will-change-transform"
        style={{
          x: rawX,
          y: rawY,
          translateX: '-50%',
          translateY: '-50%',
          scale: pressScale,
        }}
      >
        <div
          className={`w-2 h-2 rotate-45 transition-colors duration-150 ${
            isInteractive ? 'bg-white' : 'bg-[#ef4444]'
          }`}
        />
      </motion.div>
    </>
  )
}

export default CustomCursor
