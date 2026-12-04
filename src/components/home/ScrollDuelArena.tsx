import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'

export interface ArenaStats {
  totalUsers: number
  totalEvents: number
  totalChallenges: number
  totalProjects: number
}

interface ScrollDuelArenaProps {
  stats: ArenaStats
  isAuthenticated: boolean
  onExploreSprints: () => void
}

const TOTAL_FRAMES = 159
const IDLE_MAX_FRAME = 7 // seq_001..seq_008 (standing warrior, wind-blown dress)
const FRAME_SOURCES = Array.from(
  { length: TOTAL_FRAMES },
  (_, i) => `/frames/seq_${String(i + 1).padStart(3, '0')}.webp`
)

type FrameSource = HTMLImageElement | ImageBitmap

interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  alpha: number
  life: number
  maxLife: number
  side: 'left' | 'right' | 'center'
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Smooth 159-frame scroll choreography with automatic 3-second fight finale:
 * - 0.00..0.14: Hero standing (wind-blown dress 0..7)
 * - 0.14..0.28: Draw katana upward (7..33)
 * - 0.28..0.46: Card 1 clear plateau on frame 33 (The Dynamite Legacy)
 * - 0.46..0.64: Turn & walk stride (33..65)
 * - 0.64..0.82: Card 2 clear plateau on frame 65 (Forged By Builders)
 * - >= 0.84   : Automatic 3.0s fight sequence (frames 65..158) -> holds on final Clash frame (158) with zero extra scroll needed
 */
const AUTO_FIGHT_TRIGGER_P = 0.85
const AUTO_FIGHT_REWIND_P = 0.84
const AUTO_FIGHT_DURATION_SEC = 3.0
const AUTO_FIGHT_REVERSE_SEC = 1.6

function mapScrollToPreFightFrame(p: number): number {
  if (p <= 0.14) {
    return (p / 0.14) * 7
  }
  if (p <= 0.28) {
    return lerp(7, 33, smoothstep(0.14, 0.28, p))
  }
  if (p <= 0.46) {
    return 33
  }
  if (p <= 0.64) {
    return lerp(33, 65, smoothstep(0.46, 0.64, p))
  }
  return 65
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: FrameSource | undefined,
  cw: number,
  ch: number,
  scale: number,
  focalX = 0.5
) {
  if (!img) return
  const nw = img instanceof HTMLImageElement ? img.naturalWidth : img.width
  const nh = img instanceof HTMLImageElement ? img.naturalHeight : img.height
  if (!nw || !nh) return
  if (img instanceof HTMLImageElement && !img.complete) return

  const imgRatio = nw / nh
  const canvasRatio = cw / ch

  let drawW: number
  let drawH: number
  if (canvasRatio > imgRatio) {
    drawW = cw * scale
    drawH = (cw / imgRatio) * scale
  } else {
    drawH = ch * scale
    drawW = ch * imgRatio * scale
  }

  const dx = (cw - drawW) * focalX
  const dy = (ch - drawH) * 0.5

  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, dx, dy, drawW, drawH)
}

function createSpark(w: number, h: number, mode: 'ambient' | 'duel' | 'clash'): Spark {
  if (mode === 'clash') {
    const angle = Math.random() * Math.PI * 2
    const speed = 1.6 + Math.random() * 5.0
    return {
      x: w * 0.5 + (Math.random() - 0.5) * 44,
      y: h * 0.43 + (Math.random() - 0.5) * 44,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.4,
      size: 1.1 + Math.random() * 2.1,
      alpha: 0.72 + Math.random() * 0.28,
      life: 0,
      maxLife: 26 + Math.random() * 40,
      side: Math.random() > 0.5 ? 'left' : 'right',
    }
  }
  const side = mode === 'duel' ? (Math.random() > 0.5 ? 'left' : 'right') : 'center'
  const x =
    side === 'left'
      ? Math.random() * w * 0.45
      : side === 'right'
        ? w * 0.55 + Math.random() * w * 0.45
        : Math.random() * w
  return {
    x,
    y: h * (0.65 + Math.random() * 0.35),
    vx: (Math.random() - 0.5) * 0.55,
    vy: -(0.5 + Math.random() * 1.2),
    size: 0.9 + Math.random() * 1.8,
    alpha: 0.42 + Math.random() * 0.42,
    life: Math.random() * 60,
    maxLife: 80 + Math.random() * 110,
    side,
  }
}

const ScrollDuelArena = ({ stats, isAuthenticated, onExploreSprints }: ScrollDuelArenaProps) => {
  const containerRef = useRef<HTMLElement | null>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imagesRef = useRef<HTMLImageElement[]>([])
  const bitmapsRef = useRef<(ImageBitmap | null)[]>([])
  const sparksRef = useRef<Spark[]>([])

  const displayedFrameRef = useRef<number>(0)
  const autoFightRef = useRef<number>(0)
  const bypassLockRef = useRef<boolean>(false)
  const autoFightMV = useMotionValue<number>(0)
  const totalBarMV = useMotionValue<number>(0)

  const [heroLoaded, setHeroLoaded] = useState(false)
  const [activeBeat, setActiveBeat] = useState<number>(0)
  const [heroTitleHovered, setHeroTitleHovered] = useState(false)

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 92,
    damping: 24,
    mass: 0.24,
    restDelta: 0.0002,
  })

  const heroOpacity = useTransform(smoothProgress, [0, 0.11, 0.18], [1, 1, 0])
  const heroY = useTransform(smoothProgress, [0, 0.18], [0, -24])
  const heroScale = useTransform(smoothProgress, [0, 0.18], [1, 1.03])

  const card1Opacity = useTransform(smoothProgress, [0.24, 0.30, 0.44, 0.49], [0, 1, 1, 0])
  const card1X = useTransform(smoothProgress, [0.24, 0.30, 0.44, 0.49], [-38, 0, 0, -24])

  const card2BaseOpacity = useTransform(smoothProgress, [0.60, 0.65, 0.78, 0.835], [0, 1, 1, 0])
  const card2Opacity = useTransform(
    [card2BaseOpacity, autoFightMV],
    ([op, af]: number[]) => (af > 0.01 ? 0 : op),
  )
  const card2X = useTransform(smoothProgress, [0.60, 0.65, 0.78, 0.835], [42, 0, 0, 26])

  const duelOpacity = useTransform(autoFightMV, [0.02, 0.14, 0.78, 0.90], [0, 1, 1, 0])
  const duelScale = useTransform(autoFightMV, [0, 0.5, 1], [0.96, 1, 1.02])

  const clashOpacity = useTransform(autoFightMV, [0.85, 0.97, 1], [0, 1, 1])
  const clashTextScale = useTransform(autoFightMV, [0.85, 0.97, 1], [1.05, 1, 0.99])
  const clashCtaY = useTransform(autoFightMV, [0.86, 0.98], [20, 0])

  useMotionValueEvent(smoothProgress, 'change', (v) => {
    const p = clamp01(v)
    if (p < 0.24) {
      setActiveBeat((prev) => (prev !== 0 ? 0 : prev))
    } else if (p < 0.54) {
      setActiveBeat((prev) => (prev !== 1 ? 1 : prev))
    } else if (p < AUTO_FIGHT_REWIND_P && autoFightRef.current <= 0.01) {
      setActiveBeat((prev) => (prev !== 2 ? 2 : prev))
    }
  })

  useMotionValueEvent(autoFightMV, 'change', (af) => {
    const p = clamp01(smoothProgress.get())
    if (af > 0.01) {
      const nextBeat = af >= 0.86 ? 4 : 3
      setActiveBeat((prev) => (prev !== nextBeat ? nextBeat : prev))
    } else if (p < AUTO_FIGHT_REWIND_P && p >= 0.54) {
      setActiveBeat((prev) => (prev !== 2 ? 2 : prev))
    }
  })

  // Staged preload + GPU ImageBitmap decode across all 159 frames
  useEffect(() => {
    let mounted = true
    const imgs: HTMLImageElement[] = new Array(TOTAL_FRAMES)
    const bitmaps: (ImageBitmap | null)[] = new Array(TOTAL_FRAMES).fill(null)
    imagesRef.current = imgs
    bitmapsRef.current = bitmaps

    const loadFrame = (idx: number) =>
      new Promise<void>((resolve) => {
        const img = new Image()
        img.decoding = 'async'
        img.onload = async () => {
          if (!mounted) {
            resolve()
            return
          }
          imgs[idx] = img
          try {
            if (typeof createImageBitmap === 'function') {
              const bm = await createImageBitmap(img)
              if (mounted) bitmaps[idx] = bm
              else bm.close()
            } else if ('decode' in img) {
              await img.decode()
            }
          } catch {
            // Fallback to HTMLImageElement
          }
          if (mounted && idx === 0) setHeroLoaded(true)
          resolve()
        }
        img.onerror = () => resolve()
        img.src = FRAME_SOURCES[idx]
      })

    const preloadAll = async () => {
      await Promise.all([
        ...Array.from({ length: IDLE_MAX_FRAME + 1 }, (_, i) => loadFrame(i)),
        loadFrame(33),
        loadFrame(65),
        loadFrame(158),
      ])

      const batchSize = 10
      for (let start = IDLE_MAX_FRAME + 1; start < TOTAL_FRAMES; start += batchSize) {
        if (!mounted) break
        const batch: Promise<void>[] = []
        for (let offset = 0; offset < batchSize && start + offset < TOTAL_FRAMES; offset++) {
          const i = start + offset
          if (i !== 33 && i !== 65 && i !== 158) {
            batch.push(loadFrame(i))
          }
        }
        await Promise.all(batch)
      }
    }

    preloadAll()
    return () => {
      mounted = false
      bitmaps.forEach((bm) => bm?.close())
    }
  }, [])

  // Crisp single-frame renderer across all 159 frames
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let rafId = 0
    let w = 0
    let h = 0
    const startTime = performance.now()
    let prevNow = startTime

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = Math.max(1, Math.floor(rect.width))
      h = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    resize()
    window.addEventListener('resize', resize)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(canvas)

    // Gate scroll strictly until active forward/reverse fight transition completes, regardless of scroll speed
    const getArenaMetrics = () => {
      const el = containerRef.current
      if (!el) return null
      const rect = el.getBoundingClientRect()
      const maxScroll = Math.max(1, el.offsetHeight - window.innerHeight)
      const topDoc = window.scrollY + rect.top
      const rawP = clamp01((window.scrollY - topDoc) / maxScroll)
      return { maxScroll, topDoc, rawP }
    }

    const onWheel = (e: WheelEvent) => {
      if (bypassLockRef.current) return
      const m = getArenaMetrics()
      if (!m) return
      const af = autoFightRef.current

      // Scrolling down past Forged By Builders: hold until 3s clash finishes at frame 158
      if (e.deltaY > 0 && m.rawP >= AUTO_FIGHT_TRIGGER_P && af < 1) {
        e.preventDefault()
        return
      }
      // Scrolling up from Clash Finale: hold at duel boundary until reverse transition finishes at frame 65
      if (e.deltaY < 0 && m.rawP <= AUTO_FIGHT_REWIND_P && af > 0) {
        e.preventDefault()
      }
    }

    const onScroll = () => {
      if (bypassLockRef.current) return
      const m = getArenaMetrics()
      if (!m) return
      const af = autoFightRef.current

      if (m.rawP >= AUTO_FIGHT_TRIGGER_P && af < 1) {
        const lockY = m.topDoc + m.maxScroll * 0.89
        if (Math.abs(window.scrollY - lockY) > 6) {
          window.scrollTo({ top: lockY, behavior: 'auto' })
        }
      } else if (m.rawP < AUTO_FIGHT_REWIND_P && af > 0) {
        const rewindLockY = m.topDoc + m.maxScroll * AUTO_FIGHT_REWIND_P
        if (window.scrollY < rewindLockY - 6) {
          window.scrollTo({ top: rewindLockY, behavior: 'auto' })
        }
      }
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('scroll', onScroll, { passive: true })

    sparksRef.current = Array.from({ length: 40 }, () => createSpark(w, h, 'ambient'))

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) * 0.001))
      prevNow = now

      const p = clamp01(smoothProgress.get())
      const rawMetrics = getArenaMetrics()
      const rawP = rawMetrics ? rawMetrics.rawP : p
      const imgs = imagesRef.current

      ctx.fillStyle = '#07090d'
      ctx.fillRect(0, 0, w, h)

      if (imgs.length === TOTAL_FRAMES) {
        const tSec = (now - startTime) * 0.001
        const idleWave = 0.5 - 0.5 * Math.cos(tSec * 2.1)
        const idleFrame = idleWave * IDLE_MAX_FRAME

        // Auto-play 3.0s fight forward after Forged By Builders, or smoothly reverse to frame 65 when scrolling up
        if (rawP >= AUTO_FIGHT_TRIGGER_P || p >= AUTO_FIGHT_TRIGGER_P) {
          if (autoFightRef.current < 1) {
            autoFightRef.current = Math.min(1, autoFightRef.current + dt / AUTO_FIGHT_DURATION_SEC)
            autoFightMV.set(autoFightRef.current)
          }
          if (rawMetrics && autoFightRef.current < 1 && !bypassLockRef.current) {
            const lockY = rawMetrics.topDoc + rawMetrics.maxScroll * 0.89
            if (Math.abs(window.scrollY - lockY) > 6) {
              window.scrollTo({ top: lockY, behavior: 'auto' })
            }
          }
        } else if (rawP < AUTO_FIGHT_REWIND_P && autoFightRef.current > 0) {
          autoFightRef.current = Math.max(0, autoFightRef.current - dt / AUTO_FIGHT_REVERSE_SEC)
          autoFightMV.set(autoFightRef.current)
          if (rawMetrics && autoFightRef.current > 0 && !bypassLockRef.current) {
            const rewindLockY = rawMetrics.topDoc + rawMetrics.maxScroll * AUTO_FIGHT_REWIND_P
            if (window.scrollY < rewindLockY - 6) {
              window.scrollTo({ top: rewindLockY, behavior: 'auto' })
            }
          }
        }

        const scrollFrame = mapScrollToPreFightFrame(p)
        const idleWeight = 1 - smoothstep(0.0, 0.05, p)
        const preFightTarget = lerp(scrollFrame, Math.max(scrollFrame, idleFrame), idleWeight)
        const af = autoFightRef.current
        const desiredFrame = af > 0 ? lerp(65, 158, af) : preFightTarget

        // Unified bottom progress bar synced continuously across scroll beats (0..65%) + 3s clash (65%..100%)
        const barRatio = af > 0 ? lerp(0.65, 1.0, af) : clamp01(p / AUTO_FIGHT_TRIGGER_P) * 0.65
        totalBarMV.set(barRatio)

        // Direct crisp 60fps tracking during forward/reverse fight & smooth slewing on manual scroll
        if (af > 0 && af < 1) {
          displayedFrameRef.current = desiredFrame
        } else {
          const delta = desiredFrame - displayedFrameRef.current
          if (Math.abs(delta) < 0.2) {
            displayedFrameRef.current = desiredFrame
          } else {
            displayedFrameRef.current += delta * Math.min(1, dt * 18)
          }
        }

        const exactIdx = Math.min(
          TOTAL_FRAMES - 1,
          Math.max(0, Math.round(displayedFrameRef.current))
        )
        const focalX = w < 768 && p > 0.52 && p < 0.82 ? 0.42 : 0.5

        const getReadyFrame = (idx: number): FrameSource | undefined => {
          const bm = bitmapsRef.current[idx]
          if (bm) return bm
          const im = imgs[idx]
          if (im && im.complete && im.naturalWidth > 0) return im
          for (let offset = 1; offset <= 12; offset++) {
            const back = bitmapsRef.current[Math.max(0, idx - offset)]
            if (back) return back
          }
          return bitmapsRef.current[0] || imgs[0]
        }

        const frameObj = getReadyFrame(exactIdx)

        // Clean full-frame render
        drawCoverImage(ctx, frameObj, w, h, 1.0, focalX)
      }

      // Subtle top & bottom atmospheric vignette
      const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.22)
      topGrad.addColorStop(0, 'rgba(7, 9, 13, 0.72)')
      topGrad.addColorStop(1, 'rgba(7, 9, 13, 0)')
      ctx.fillStyle = topGrad
      ctx.fillRect(0, 0, w, h * 0.22)

      const botGrad = ctx.createLinearGradient(0, h * 0.72, 0, h)
      botGrad.addColorStop(0, 'rgba(7, 9, 13, 0)')
      botGrad.addColorStop(1, 'rgba(7, 9, 13, 0.88)')
      ctx.fillStyle = botGrad
      ctx.fillRect(0, h * 0.72, w, h * 0.28)

      // Ambient drifting embers / clash sparks
      const afVal = autoFightRef.current
      const sparkMode: 'ambient' | 'duel' | 'clash' =
        afVal >= 0.88 ? 'clash' : afVal > 0.02 ? 'duel' : 'ambient'

      ctx.save()
      ctx.globalCompositeOperation = 'lighter'
      for (let i = 0; i < sparksRef.current.length; i++) {
        const s = sparksRef.current[i]
        s.x += s.vx
        s.y += s.vy
        s.life += 1
        if (sparkMode === 'clash') s.vy += 0.04
        const lifeRatio = 1 - s.life / s.maxLife
        if (s.life >= s.maxLife || s.y < -10 || s.x < -10 || s.x > w + 10) {
          sparksRef.current[i] = createSpark(w, h, sparkMode)
          continue
        }
        const a = s.alpha * Math.max(0, lifeRatio)
        if (sparkMode === 'clash') {
          ctx.fillStyle = s.side === 'left' ? `rgba(255, 115, 75, ${a})` : `rgba(251, 191, 36, ${a})`
        } else if (sparkMode === 'duel') {
          ctx.fillStyle = s.side === 'left' ? `rgba(255, 90, 65, ${a})` : `rgba(255, 200, 85, ${a})`
        } else {
          ctx.fillStyle = `rgba(255, 135, 65, ${a * 0.7})`
        }
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.restore()

      rafId = requestAnimationFrame(render)
    }

    rafId = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('scroll', onScroll)
      ro?.disconnect()
    }
  }, [smoothProgress, autoFightMV, totalBarMV])

  return (
    <section
      ref={containerRef}
      className="relative h-[430vh] bg-[#07090d] select-none"
      aria-label="Code Dynamos Duel Arena"
    >
      {/* Sticky 100vh Stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden bg-[#07090d]">
        {/* Crisp Full-30fps Native 1080p Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

        {!heroLoaded && (
          <div className="absolute inset-0 z-50 bg-[#07090d] flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 rounded-full border-2 border-white/10 border-t-primary animate-spin" />
            <span className="font-mono text-[10px] tracking-[0.35em] text-primary uppercase">
              LOADING ARENA
            </span>
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            BEAT 0 — HERO: RIGHT-ALIGNED WELCOME (SMALL) + DYNAMITES (BOLD)
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: heroOpacity,
            y: heroY,
          }}
          className="absolute inset-0 z-10 flex flex-col justify-between px-4 sm:px-6 md:px-12 pt-20 sm:pt-24 md:pt-28 pb-24 max-w-[1520px] mx-auto pointer-events-none"
        >
          <div aria-hidden="true" />

          {/* Right-Aligned 'welcome' + 'DYNAMITES' with Katana-Slash Hover Animation */}
          <motion.div
            style={{ scale: heroScale }}
            className="pointer-events-none my-auto flex justify-center lg:justify-end"
          >
            <div
              onMouseEnter={() => setHeroTitleHovered(true)}
              onMouseLeave={() => setHeroTitleHovered(false)}
              style={{ pointerEvents: activeBeat === 0 ? 'auto' : 'none' }}
              className="group relative text-center lg:text-right max-w-md lg:pr-4 cursor-default"
            >
              <h1 className="relative font-['Montserrat'] leading-[0.9] drop-shadow-[0_14px_40px_rgba(0,0,0,0.9)] overflow-visible">
                <motion.span
                  animate={
                    heroTitleHovered
                      ? { x: -6, letterSpacing: '0.3em', color: '#ef4444' }
                      : { x: 0, letterSpacing: '0.18em', color: 'rgba(244,241,234,0.9)' }
                  }
                  transition={{ type: 'spring', stiffness: 280, damping: 20 }}
                  className="block font-bold lowercase text-[clamp(1.3rem,2.4vw,2.2rem)] mb-1.5"
                >
                  welcome
                </motion.span>

                <span className="relative inline-flex justify-center lg:justify-end font-black uppercase tracking-[-0.03em] text-primary text-[clamp(2.6rem,5.2vw,5rem)] overflow-hidden py-1">
                  {'DYNAMITES'.split('').map((ch, idx) => (
                    <motion.span
                      key={idx}
                      animate={
                        heroTitleHovered
                          ? {
                              y: [0, -10, 0],
                              scale: [1, 1.14, 1.04],
                              color: ['#d3ef57', '#ffffff', '#fbbf24'],
                              textShadow: '0 0 24px rgba(239,68,68,0.85)',
                            }
                          : {
                              y: 0,
                              scale: 1,
                              color: '#d3ef57',
                              textShadow: '0 14px 40px rgba(0,0,0,0.9)',
                            }
                      }
                      transition={{
                        duration: 0.45,
                        delay: heroTitleHovered ? idx * 0.035 : 0,
                        ease: 'easeOut',
                      }}
                      className="inline-block"
                    >
                      {ch}
                    </motion.span>
                  ))}

                  {/* Sweeping Cyber Katana Slash Gleam on Hover */}
                  <motion.span
                    aria-hidden="true"
                    initial={false}
                    animate={
                      heroTitleHovered
                        ? { x: ['-130%', '135%'], opacity: [0, 1, 0] }
                        : { x: '-130%', opacity: 0 }
                    }
                    transition={{ duration: 0.55, ease: 'easeInOut' }}
                    className="pointer-events-none absolute inset-y-0 w-10 -skew-x-12 bg-gradient-to-r from-transparent via-white to-[#ef4444]/80 blur-[1px]"
                  />
                </span>
              </h1>
              <motion.p
                animate={heroTitleHovered ? { opacity: 1, y: 2 } : { opacity: 0.75, y: 0 }}
                className="text-xs md:text-sm text-white/75 mt-3 lg:ml-auto max-w-xs leading-relaxed font-body"
              >
                Where builders test logic under constraint, sharpen craft, and rise together.
              </motion.p>
            </div>
          </motion.div>

          {/* Bottom-Left Live Club Stats Only */}
          <div
            style={{ pointerEvents: activeBeat === 0 ? 'auto' : 'none' }}
            className="flex items-end justify-start"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 md:gap-8 bg-black/55 backdrop-blur-md border border-white/10 rounded-2xl px-5 py-4">
              <div>
                <div className="font-['Poppins'] text-xl md:text-2xl font-black text-white tabular-nums">
                  {stats.totalUsers}+
                </div>
                <div className="font-body text-[11px] text-white/65 mt-0.5">
                  Active Dynamites
                </div>
              </div>
              <div>
                <div className="font-['Poppins'] text-xl md:text-2xl font-black text-primary tabular-nums">
                  {stats.totalChallenges}+
                </div>
                <div className="font-body text-[11px] text-white/65 mt-0.5">
                  Live Challenges
                </div>
              </div>
              <div>
                <div className="font-['Poppins'] text-xl md:text-2xl font-black text-white tabular-nums">
                  {stats.totalEvents}+
                </div>
                <div className="font-body text-[11px] text-white/65 mt-0.5">
                  Sprints &amp; Events
                </div>
              </div>
              <div>
                <div className="font-['Poppins'] text-xl md:text-2xl font-black text-primary tabular-nums">
                  {stats.totalProjects}+
                </div>
                <div className="font-body text-[11px] text-white/65 mt-0.5">
                  Projects Built
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════════
            BEAT 1 — STATIC CLEAR FRAME 33 + WRAP-UP LEGACY CARD
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: card1Opacity,
            x: card1X,
          }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end px-4 sm:px-6 md:px-12 pt-20 sm:pt-24 md:pt-28 pb-24 max-w-[1520px] mx-auto"
        >
          <div
            style={{ pointerEvents: activeBeat === 1 ? 'auto' : 'none' }}
            className="w-full max-w-[360px] md:max-w-[390px] bg-[#0b0f17]/92 backdrop-blur-xl border border-white/15 rounded-2xl p-5 md:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.85)] relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#dc2626] via-primary to-transparent" />
            <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-primary mb-2">
              ORIGIN // CHAPTER 01
            </div>
            <h3 className="font-['Poppins'] font-extrabold text-xl md:text-2xl tracking-tight text-white mb-2.5">
              The Dynamite Legacy
            </h3>
            <p className="text-xs md:text-[13px] text-[#c6c8b0] leading-relaxed mb-4 font-body">
              Started in 2025 by CSE founders{' '}
              <strong className="text-white">Sujal Jondhale</strong> &amp;{' '}
              <strong className="text-white">Jayaduran T</strong> with faculty mentor{' '}
              <strong className="text-primary">Dr. G. Sharmila</strong> — turning curiosity into campus-wide hackathons and production software.
            </p>
            <div className="flex flex-wrap gap-2 text-[10px] font-mono uppercase tracking-wider">
              <span className="bg-white/5 border border-white/10 text-white/85 px-2.5 py-1.5 rounded-lg">
                HOD Dr. Rubini P
              </span>
              <span className="bg-white/5 border border-white/10 text-white/85 px-2.5 py-1.5 rounded-lg">
                Dean Dr. Kannan N
              </span>
            </div>
          </div>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════════
            BEAT 2 — STATIC CLEAR FRAME 65 + NEXT SCROLL CARD
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: card2Opacity,
          }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-end md:justify-center items-end px-4 sm:px-6 md:px-12 pt-20 sm:pt-24 md:pt-28 pb-24 max-w-[1520px] mx-auto"
        >
          <motion.div
            style={{ x: card2X, pointerEvents: activeBeat === 2 ? 'auto' : 'none' }}
            className="w-full max-w-[375px] bg-[#0b0f17]/92 backdrop-blur-xl border border-primary/25 rounded-2xl p-5 md:p-6 shadow-[0_32px_90px_rgba(0,0,0,0.88)] relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-primary via-[#dc2626] to-transparent" />
            <div className="rounded-xl overflow-hidden mb-4 aspect-[16/9] max-h-36 sm:max-h-none bg-[#07090d] border border-white/10">
              <img
                src="/frames/seq_159.webp"
                alt="Code Dynamos Arena Duel"
                className="w-full h-full object-cover logo-color"
              />
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.26em] text-[#ef4444] mb-1.5">
              ARENA // CHAPTER 02
            </div>
            <h3 className="font-['Poppins'] font-extrabold text-xl md:text-2xl tracking-tight text-white mb-2">
              Forged By Builders
            </h3>
            <p className="text-xs md:text-[13px] text-[#c6c8b0] leading-relaxed mb-4 font-body">
              Built forward every week alongside{' '}
              <strong className="text-white">
                Sai Niranjanaa D, Abhishek C K, Sidhant Saswat, Kavin &amp; Dikshith
              </strong>{' '}
              — uniting live coding duels, system sprints, and peer reviews.
            </p>
            <div className="flex items-center justify-between pt-3 border-t border-white/10">
              <Link
                to="/challenges"
                className="inline-flex items-center gap-2.5 bg-white text-[#090b10] px-4 py-2.5 rounded-lg font-black text-[11px] uppercase tracking-[0.16em] hover:bg-primary transition-all shadow-lg"
              >
                <span>Accept Challenge</span>
                <span>→</span>
              </Link>
              <span className="font-mono text-[10px] uppercase tracking-widest text-white/55">
                Scroll to Duel ↓
              </span>
            </div>
          </motion.div>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════════
            BEAT 3 — CONTINUOUS 3–4s FIGHTING SCENE: MOTIVATION (NO NUMBERS)
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: duelOpacity,
            scale: duelScale,
          }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between px-4 sm:px-6 md:px-12 pt-20 sm:pt-24 md:pt-28 pb-24 max-w-[1520px] mx-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 bg-black/55 backdrop-blur-md border border-white/15 rounded-full px-4 py-1.5">
              <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
              <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-white/90">
                When Two Dynamites Clash
              </span>
            </div>
            <div className="inline-flex items-center gap-3 bg-black/55 backdrop-blur-md border border-amber-400/25 rounded-full px-4 py-1.5 font-mono text-[10px] uppercase tracking-[0.24em] text-amber-300">
              <span>TIMING: NOW OR NEVER</span>
              <span className="text-white/30">•</span>
              <span className="text-white/85">FOCUS: UNBROKEN</span>
            </div>
          </div>

          <div className="mt-2 mx-auto w-full max-w-2xl text-center px-4">
            <h2 className="font-['Montserrat'] font-black uppercase text-2xl sm:text-4xl md:text-5xl tracking-tight text-white drop-shadow-[0_8px_30px_rgba(0,0,0,0.95)]">
              IRON SHARPENS <span className="text-amber-300">IRON.</span>
            </h2>
            <p className="text-xs md:text-sm font-medium italic text-white/90 mt-2 max-w-lg mx-auto drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              &ldquo;Timing isn&apos;t measured on a clock — it&apos;s decided the moment pressure rises and you refuse to back down.&rdquo;
            </p>
            <div className="relative flex items-center justify-between w-full max-w-sm mx-auto mt-3.5">
              <span className="w-[2px] h-3 bg-[#ef4444]" />
              <div className="flex-1 mx-2 border-b border-dotted border-white/45" />
              <span className="w-[2px] h-3 bg-[#eab308]" />
            </div>
          </div>
        </motion.div>

        {/* ══════════════════════════════════════════════════════════════════
            BEAT 4 — CLASH FINALE: AMBER GOLD & FROST WHITE CTAs
        ══════════════════════════════════════════════════════════════════ */}
        <motion.div
          style={{
            opacity: clashOpacity,
          }}
          className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between px-4 sm:px-6 md:px-12 pt-20 sm:pt-24 md:pt-28 pb-24 max-w-[1520px] mx-auto"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2.5 bg-black/55 backdrop-blur-md border border-amber-400/30 rounded-full px-4 py-1.5">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse shadow-[0_0_10px_#fbbf24]" />
              <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-amber-300 font-bold">
                Built In The Clash. Proven In Code.
              </span>
            </div>
          </div>

          <motion.div
            style={{
              scale: clashTextScale,
              WebkitMaskImage:
                'linear-gradient(90deg, #000 0%, #000 28%, rgba(0,0,0,0.06) 44%, rgba(0,0,0,0.06) 56%, #000 72%, #000 100%)',
              maskImage:
                'linear-gradient(90deg, #000 0%, #000 28%, rgba(0,0,0,0.06) 44%, rgba(0,0,0,0.06) 56%, #000 72%, #000 100%)',
            }}
            className="pointer-events-none flex items-center justify-center my-auto"
          >
            <div
              className="font-['Montserrat'] font-black uppercase tracking-[0.14em] leading-none text-[clamp(3.6rem,15vw,13.5rem)] select-none text-transparent"
              style={{ WebkitTextStroke: '1.5px rgba(255,255,255,0.48)' }}
            >
              CLASH
            </div>
          </motion.div>

          <motion.div
            style={{ y: clashCtaY, pointerEvents: activeBeat === 4 ? 'auto' : 'none' }}
            className="space-y-4"
          >
            <p className="text-center text-xs md:text-sm font-medium italic text-white/95 max-w-xl mx-auto drop-shadow-[0_2px_12px_rgba(0,0,0,0.95)]">
              &ldquo;Great engineers aren&apos;t forged in comfort — they&apos;re forged in the clash. Step up and accept the challenge.&rdquo;
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/challenges"
                className="bg-gradient-to-r from-[#fbbf24] to-[#d97706] text-[#090b10] border border-amber-200/50 px-8 py-3.5 rounded-lg font-black text-xs md:text-sm uppercase tracking-[0.2em] hover:brightness-110 active:scale-95 transition-all shadow-[0_0_32px_rgba(245,158,11,0.45)] flex items-center gap-3"
              >
                <span>Accept The Challenge</span>
                <span>→</span>
              </Link>
              <Link
                to={isAuthenticated ? '/dashboard' : '/signup'}
                className="bg-[#F4F1EA] text-[#090b10] px-7 py-3.5 rounded-lg font-black text-xs md:text-sm uppercase tracking-[0.2em] hover:bg-white active:scale-95 transition-all shadow-[0_8px_28px_rgba(255,255,255,0.18)]"
              >
                {isAuthenticated ? 'My Profile' : 'Join Code Dynamos'}
              </Link>
              <button
                type="button"
                onClick={() => {
                  bypassLockRef.current = true
                  autoFightRef.current = 1
                  autoFightMV.set(1)
                  totalBarMV.set(1)
                  onExploreSprints()
                  setTimeout(() => {
                    bypassLockRef.current = false
                  }, 1200)
                }}
                className="bg-black/65 backdrop-blur-md border border-white/25 text-white px-6 py-3.5 rounded-lg font-black text-xs uppercase tracking-[0.2em] hover:border-amber-300/70 hover:text-amber-300 transition-all"
              >
                Active Sprints ↓
              </button>
            </div>
          </motion.div>
        </motion.div>

        {/* Bottom Scroll Progress Hairline (GPU scaleX synced across Beats + 3s Duel) */}
        <div className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-white/10 z-30 overflow-hidden">
          <motion.div
            style={{ scaleX: totalBarMV }}
            className="h-full w-full origin-left bg-gradient-to-r from-[#ef4444] via-amber-400 to-[#F4F1EA]"
          />
        </div>
      </div>
    </section>
  )
}

export default ScrollDuelArena
