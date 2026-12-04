import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  motion,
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
 * Full 30fps 159-frame scroll choreography:
 * - 0.00..0.11: Hero standing (wind-blown dress 0..7)
 * - 0.11..0.18: Draw katana upward (7..33)
 * - 0.18..0.28: Card 1 static clear plateau on frame 33 (The Dynamite Legacy)
 * - 0.28..0.44: Turn & walk stride (33..65)
 * - 0.44..0.52: Card 2 static clear plateau on frame 65 (Forged By Builders)
 * - 0.52..0.82: Smooth fight sequence completing all the way to final clash frame 158
 * - 0.82..1.00: Finale hold on final frame 158 (seq_159.webp) while Beat 4 CTAs display
 */
function mapProgressToFrame(p: number): number {
  if (p <= 0.11) {
    return (p / 0.11) * 7
  }
  if (p <= 0.18) {
    return lerp(7, 33, smoothstep(0.11, 0.18, p))
  }
  if (p <= 0.28) {
    return 33
  }
  if (p <= 0.44) {
    return lerp(33, 65, smoothstep(0.28, 0.44, p))
  }
  if (p <= 0.52) {
    return 65
  }
  if (p <= 0.82) {
    return lerp(65, 158, (p - 0.52) / 0.30)
  }
  return 158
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

  const [heroLoaded, setHeroLoaded] = useState(false)
  const [activeBeat, setActiveBeat] = useState<number>(0)
  const [heroTitleHovered, setHeroTitleHovered] = useState(false)

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  })

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.25,
    restDelta: 0.00025,
  })

  const heroOpacity = useTransform(smoothProgress, [0, 0.09, 0.15], [1, 1, 0])
  const heroY = useTransform(smoothProgress, [0, 0.15], [0, -24])
  const heroScale = useTransform(smoothProgress, [0, 0.15], [1, 1.03])

  const card1Opacity = useTransform(smoothProgress, [0.16, 0.20, 0.27, 0.31], [0, 1, 1, 0])
  const card1X = useTransform(smoothProgress, [0.16, 0.20, 0.27, 0.31], [-38, 0, 0, -24])

  const card2Opacity = useTransform(smoothProgress, [0.42, 0.45, 0.51, 0.54], [0, 1, 1, 0])
  const card2X = useTransform(smoothProgress, [0.42, 0.45, 0.51, 0.54], [42, 0, 0, 26])

  const duelOpacity = useTransform(smoothProgress, [0.54, 0.58, 0.78, 0.82], [0, 1, 1, 0])
  const duelScale = useTransform(smoothProgress, [0.54, 0.61, 0.80], [0.96, 1, 1.02])

  const clashOpacity = useTransform(smoothProgress, [0.80, 0.85, 1], [0, 1, 1])
  const clashTextScale = useTransform(smoothProgress, [0.80, 0.90, 1], [1.05, 1, 0.99])
  const clashCtaY = useTransform(smoothProgress, [0.82, 0.91], [20, 0])

  useMotionValueEvent(smoothProgress, 'change', (v) => {
    const p = clamp01(v)
    const beat = p < 0.15 ? 0 : p < 0.31 ? 1 : p < 0.54 ? 2 : p < 0.81 ? 3 : 4
    setActiveBeat((prev) => (prev !== beat ? beat : prev))
  })

  // Staged image preload + bounded sliding-window ImageBitmap decode (keeps VRAM ~140MB vs ~1.3GB)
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
          if (idx <= IDLE_MAX_FRAME || idx === 33 || idx === 65 || idx === 158) {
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

      const batchSize = 8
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

  // Crisp single-frame renderer across all 159 frames (pauses offscreen/hidden tabs, bounded VRAM window)
  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let rafId = 0
    let isVisible = true
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true
    let w = 0
    let h = 0
    let cachedContainerTop = 0
    let topGrad: CanvasGradient | null = null
    let botGrad: CanvasGradient | null = null
    let lastDrawNow = 0
    let lastDrawnIdx = -1
    const MIN_FRAME_MS = 16
    const MIN_IDLE_MS = 33
    const BITMAP_WINDOW_RADIUS = 12
    const pendingDecode = new Set<number>()
    const startTime = performance.now()
    let prevNow = startTime

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      cachedContainerTop = window.scrollY + container.getBoundingClientRect().top
      const dpr = Math.min(window.devicePixelRatio || 1, rect.width >= 1100 ? 1.25 : 1.5)
      w = Math.max(1, Math.floor(rect.width))
      h = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'medium'
      lastDrawnIdx = -1

      topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.22)
      topGrad.addColorStop(0, 'rgba(7, 9, 13, 0.72)')
      topGrad.addColorStop(1, 'rgba(7, 9, 13, 0)')

      botGrad = ctx.createLinearGradient(0, h * 0.78, 0, h)
      botGrad.addColorStop(0, 'rgba(7, 9, 13, 0)')
      botGrad.addColorStop(1, 'rgba(7, 9, 13, 0.82)')
    }

    resize()
    window.addEventListener('resize', resize)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null
    ro?.observe(canvas)

    sparksRef.current = Array.from({ length: 16 }, () => createSpark(w, h, 'ambient'))

    const warmNearbyBitmaps = (centerIdx: number) => {
      if (typeof createImageBitmap !== 'function') return
      const imgs = imagesRef.current
      const bitmaps = bitmapsRef.current
      const prewarmDuel = centerIdx >= 42 && centerIdx <= 82

      for (let i = 0; i < TOTAL_FRAMES; i++) {
        if (i <= IDLE_MAX_FRAME || i === 33 || i === 65 || i === 158) continue
        if (prewarmDuel && i >= 65 && i <= 86) continue
        if (bitmaps[i] && Math.abs(i - centerIdx) > BITMAP_WINDOW_RADIUS + 8) {
          bitmaps[i]?.close()
          bitmaps[i] = null
        }
      }

      const lo = Math.max(0, centerIdx - 4)
      const hi = Math.min(TOTAL_FRAMES - 1, Math.max(centerIdx + BITMAP_WINDOW_RADIUS, prewarmDuel ? 86 : 0))
      for (let i = lo; i <= hi; i++) {
        if (bitmaps[i] || pendingDecode.has(i)) continue
        const im = imgs[i]
        if (!im || !im.complete || im.naturalWidth === 0) continue
        pendingDecode.add(i)
        createImageBitmap(im)
          .then((bm) => {
            const nearDuelPrewarm = displayedFrameRef.current >= 42 && displayedFrameRef.current <= 82 && i >= 65 && i <= 86
            if (Math.abs(i - displayedFrameRef.current) <= BITMAP_WINDOW_RADIUS + 8 || nearDuelPrewarm || i <= IDLE_MAX_FRAME || i === 33 || i === 65 || i === 158) {
              bitmaps[i] = bm
            } else {
              bm.close()
            }
          })
          .catch(() => {})
          .finally(() => {
            pendingDecode.delete(i)
          })
      }
    }

    const render = (now: number) => {
      if (!isVisible || !isTabVisible) {
        rafId = 0
        return
      }

      const isIdle = Math.abs(window.scrollY - cachedContainerTop) < 8 && smoothProgress.get() < 0.03
      if (now - lastDrawNow < (isIdle ? MIN_IDLE_MS : MIN_FRAME_MS)) {
        rafId = requestAnimationFrame(render)
        return
      }
      lastDrawNow = now

      const dt = Math.min(0.05, Math.max(0.001, (now - prevNow) * 0.001))
      prevNow = now

      const p = clamp01(smoothProgress.get())
      const imgs = imagesRef.current

      if (imgs.length === TOTAL_FRAMES) {
        const tSec = (now - startTime) * 0.001
        const idleWave = 0.5 - 0.5 * Math.cos(tSec * 2.1)
        const idleFrame = idleWave * IDLE_MAX_FRAME

        const scrollFrame = mapProgressToFrame(p)
        const idleWeight = 1 - smoothstep(0.0, 0.045, p)
        const desiredFrame = lerp(scrollFrame, Math.max(scrollFrame, idleFrame), idleWeight)

        // Bi-directional smooth frame slewing (~3s fight scroll up & down, always reaching 158 and 0 cleanly)
        const delta = desiredFrame - displayedFrameRef.current
        if (Math.abs(delta) < 0.2) {
          displayedFrameRef.current = desiredFrame
        } else if (desiredFrame >= 65 || displayedFrameRef.current >= 65) {
          const factor = desiredFrame >= 156 || desiredFrame <= 66 ? 16 : 12
          displayedFrameRef.current += delta * Math.min(1, dt * factor)
        } else {
          displayedFrameRef.current += delta * Math.min(1, dt * 18)
        }

        const exactIdx = Math.min(
          TOTAL_FRAMES - 1,
          Math.max(0, Math.round(displayedFrameRef.current))
        )
        warmNearbyBitmaps(exactIdx)
        const focalX = w < 768 && p > 0.36 && p < 0.56 ? 0.42 : 0.5

        const getReadyFrame = (idx: number): FrameSource | undefined => {
          const bm = bitmapsRef.current[idx]
          if (bm) return bm
          const im = imgs[idx]
          if (im && im.complete && im.naturalWidth > 0) return im
          for (let offset = 1; offset <= 12; offset++) {
            const backIdx = Math.max(0, idx - offset)
            const back = bitmapsRef.current[backIdx] || (imgs[backIdx]?.complete && imgs[backIdx]?.naturalWidth > 0 ? imgs[backIdx] : undefined)
            if (back) return back
          }
          return bitmapsRef.current[0] || imgs[0]
        }

        const frameObj = getReadyFrame(exactIdx)
        if (frameObj && (exactIdx !== lastDrawnIdx || !isIdle)) {
          ctx.fillStyle = '#07090d'
          ctx.fillRect(0, 0, w, h)
          drawCoverImage(ctx, frameObj, w, h, 1.0, focalX)
          lastDrawnIdx = exactIdx
        }
      } else {
        ctx.fillStyle = '#07090d'
        ctx.fillRect(0, 0, w, h)
      }

      if (topGrad) {
        ctx.fillStyle = topGrad
        ctx.fillRect(0, 0, w, h * 0.22)
      }
      if (botGrad) {
        ctx.fillStyle = botGrad
        ctx.fillRect(0, h * 0.78, w, h * 0.22)
      }

      // Ambient drifting embers / clash sparks
      const sparkMode: 'ambient' | 'duel' | 'clash' =
        p >= 0.84 ? 'clash' : p >= 0.56 ? 'duel' : 'ambient'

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

    const startLoop = () => {
      if (!rafId && isVisible && isTabVisible) {
        prevNow = performance.now()
        rafId = requestAnimationFrame(render)
      }
    }

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
          (entries) => {
            isVisible = entries[0]?.isIntersecting ?? true
            if (isVisible) startLoop()
          },
          { threshold: 0 }
        )
      : null
    io?.observe(container)

    const onVisibility = () => {
      isTabVisible = !document.hidden
      if (isTabVisible) startLoop()
    }
    document.addEventListener('visibilitychange', onVisibility)

    startLoop()
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVisibility)
      ro?.disconnect()
      io?.disconnect()
    }
  }, [smoothProgress])

  return (
    <section
      ref={containerRef}
      className="relative h-[660vh] bg-[#07090d] select-none"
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
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 md:gap-8 bg-[#07090d]/88 border border-white/10 rounded-2xl px-5 py-4">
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
            className="w-full max-w-[360px] md:max-w-[390px] bg-[#0b0f17]/95 border border-white/15 rounded-2xl p-5 md:p-6 shadow-[0_28px_80px_rgba(0,0,0,0.85)] relative overflow-hidden"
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
            className="w-full max-w-[375px] bg-[#0b0f17]/95 border border-primary/25 rounded-2xl p-5 md:p-6 shadow-[0_32px_90px_rgba(0,0,0,0.88)] relative overflow-hidden"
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
                onClick={onExploreSprints}
                className="bg-[#0b0f17]/90 border border-white/25 text-white px-6 py-3.5 rounded-lg font-black text-xs uppercase tracking-[0.2em] hover:border-amber-300/70 hover:text-amber-300 transition-all"
              >
                Active Sprints ↓
              </button>
            </div>
          </motion.div>
        </motion.div>

        {/* Bottom Scroll Progress Hairline (GPU scaleX, zero layout recalc) */}
        <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/10 z-30 overflow-hidden">
          <motion.div
            style={{ scaleX: smoothProgress }}
            className="h-full w-full origin-left bg-gradient-to-r from-[#ef4444] via-amber-400 to-[#F4F1EA]"
          />
        </div>
      </div>
    </section>
  )
}

export default ScrollDuelArena
