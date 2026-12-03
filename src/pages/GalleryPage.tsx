import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Compass,
  ExternalLink,
  Maximize2,
  RotateCcw,
  X,
} from 'lucide-react'
import PublicLayout from '../components/layouts/PublicLayout'
import { api } from '../lib/api'
import teamBanner from '../assets/team-leadership.jpg'
import cyberSentinel from '../assets/footer-cyber.png'
import clubLogo from '../assets/logo.jpeg'

interface GalleryPhoto {
  id: string
  tag: string
  year: string
  label: string
  span?: string
  img: string
  driveUrl?: string | null
  eventTitle?: string
}

const FALLBACK_PHOTOS: GalleryPhoto[] = [
  {
    id: 'cd-g1',
    tag: 'Hackathons',
    year: '2026',
    label: 'Web Weave Arena Night Sprint',
    eventTitle: "Web Weave '26",
    img: '/demo/scene_1.webp',
  },
  {
    id: 'cd-g2',
    tag: 'Workshops',
    year: '2026',
    label: 'Algorithmic Graph & Code Station',
    eventTitle: 'Logic Under Pressure',
    img: '/demo/scene_2.webp',
  },
  {
    id: 'cd-g3',
    tag: 'Hackathons',
    year: '2026',
    label: 'Systems Keynote Stage',
    eventTitle: "Web Weave '26",
    img: '/demo/scene_3.webp',
  },
  {
    id: 'cd-g4',
    tag: 'Workshops',
    year: '2025',
    label: 'Hardware & Circuit Build Table',
    eventTitle: 'Systems Forged',
    img: '/demo/scene_4.webp',
  },
  {
    id: 'cd-g5',
    tag: 'Hackathons',
    year: '2026',
    label: 'Arena Standoff Keynote',
    eventTitle: 'Code Clash Showdown',
    img: '/frames/seq_034.webp',
  },
  {
    id: 'cd-g6',
    tag: 'Hackathons',
    year: '2026',
    label: 'Iron Sharpens Iron Finale',
    eventTitle: 'Code Clash Showdown',
    img: '/frames/seq_159.webp',
  },
  {
    id: 'cd-g7',
    tag: 'Workshops',
    year: '2025',
    label: 'Club Founders & Squad Leaders',
    eventTitle: 'Code Dynamos Origin',
    img: teamBanner,
  },
  {
    id: 'cd-g8',
    tag: 'Workshops',
    year: '2026',
    label: 'CMRU Sentinel Concept Showcase',
    eventTitle: 'Systems Forged',
    img: cyberSentinel,
  },
  {
    id: 'cd-g9',
    tag: 'Hackathons',
    year: '2025',
    label: 'CMRU Builders Emblem Launch',
    eventTitle: 'Code Dynamos Origin',
    img: clubLogo,
  },
]

const TABS = ['All', '2026', '2025', 'Hackathons', 'Workshops', 'Drive Links'] as const
type Tab = (typeof TABS)[number]

// Seamless infinite 3D periodic cell dimensions (Left/Right/Up/Down/ZoomIn/ZoomOut)
const CELL_X = 2200
const CELL_Y = 1400
const CELL_Z = 2400

const modSigned = (v: number, span: number) =>
  ((((v + span / 2) % span) + span) % span) - span / 2

const modPos = (v: number, span: number) => ((v % span) + span) % span

/**
 * Exact Chamfered Octagonal Cutout Frame matching reference media_1796308416214_9a9944ff.jpg
 * Preserves grayscale -> full color reveal on hover.
 */
function OctagonalGalleryCard({
  photo,
  onClick,
}: {
  photo: GalleryPhoto
  onClick: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      onClick={onClick}
      className="group cursor-pointer relative p-[1.5px] bg-gradient-to-br from-[#ef4444] via-white/30 to-[#fbbf24] shadow-[0_18px_48px_rgba(0,0,0,0.78)]"
      style={{
        clipPath:
          'polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px)',
      }}
    >
      <div
        className="bg-[#0a0c12] p-3 h-full flex flex-col"
        style={{
          clipPath:
            'polygon(17px 0, 100% 0, 100% calc(100% - 17px), calc(100% - 17px) 100%, 0 100%, 0 17px)',
        }}
      >
        <div className="aspect-[4/3] overflow-hidden bg-[#07090d]">
          <img
            src={photo.img}
            alt={photo.label}
            className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700 ease-out"
          />
        </div>
        <div className="pt-3 flex items-center justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <div className="font-mono text-[9px] uppercase tracking-widest text-[#ef4444] font-bold">
              {photo.tag} // {photo.year}
            </div>
            <h3 className="font-['Montserrat'] font-bold text-xs sm:text-sm text-[#F4F1EA] group-hover:text-[#fbbf24] transition-colors truncate mt-0.5">
              {photo.label}
            </h3>
          </div>
          <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] shrink-0 shadow-[0_0_8px_#ef4444]" />
        </div>
      </div>
    </motion.div>
  )
}

const GalleryPage = () => {
  const [tab, setTab] = useState<Tab>('All')
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)

  const spatialSectionRef = useRef<HTMLElement | null>(null)
  const [enteredSpace, setEnteredSpace] = useState(false)
  const [isZoneHovered, setIsZoneHovered] = useState(false)
  const [cam, setCam] = useState({ x: 0, y: 0, z: 0 })
  const camRef = useRef({ x: 0, y: 0, z: 0 })
  const keysHeldRef = useRef<Set<string>>(new Set())
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const driftVecRef = useRef({ vx: 52, vy: 28, vz: 145 })

  const { data: livePhotos = [], isLoading } = useQuery<GalleryPhoto[]>({
    queryKey: ['gallery'],
    retry: false,
    queryFn: () =>
      api
        .get<GalleryPhoto[]>('/gallery', { timeout: 1500 })
        .then((r) => r.data)
        .catch(() => []),
  })

  const photos = useMemo(
    () => (livePhotos.length > 0 ? livePhotos : FALLBACK_PHOTOS),
    [livePhotos],
  )

  const spatialNodes = useMemo(() => {
    const count = 24
    return Array.from({ length: count }, (_, idx) => {
      const p = photos[idx % photos.length]
      const col = idx % 6
      const row = Math.floor(idx / 6) % 4
      const bx = ((col + 0.5) / 6 - 0.5) * CELL_X + Math.sin(idx * 2.1) * 110
      const by = ((row + 0.5) / 4 - 0.5) * CELL_Y + Math.cos(idx * 1.7) * 90
      const bz = ((idx * 310 + 180) % CELL_Z)
      return {
        photo: p,
        key: `inf-${idx}-${p.id}`,
        bx,
        by,
        bz,
      }
    })
  }, [photos])

  // Continuous constant-speed cosmic nebula + starfield warp tunnel + keyboard navigation loop
  useEffect(() => {
    const canvas = bgCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let w = 1280
    let h = 720
    const startMs = performance.now()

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

    const stars = Array.from({ length: 180 }, (_, i) => ({
      x: (((i * 7919) % 2200) - 1100),
      y: (((i * 6271) % 1400) - 700),
      z: (i * 193) % 2000,
      size: 1.0 + (i % 3) * 0.85,
      tint: i % 3 === 0 ? 'crimson' : i % 2 === 0 ? 'amber' : 'cream',
    }))

    let prev = startMs
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) * 0.001))
      const tSec = (now - startMs) * 0.001
      prev = now

      const held = keysHeldRef.current
      const isControlling = held.size > 0 || dragRef.current.active

      if (!enteredSpace && !isControlling) {
        // Constant smooth steady velocity even before pressing Enter!
        const d = driftVecRef.current
        camRef.current.x += d.vx * dt
        camRef.current.y += d.vy * dt
        camRef.current.z += d.vz * dt
      } else {
        const panSpeed = 520 * dt
        const depthSpeed = 560 * dt
        if (held.has('KeyA') || held.has('ArrowLeft')) camRef.current.x -= panSpeed
        if (held.has('KeyD') || held.has('ArrowRight')) camRef.current.x += panSpeed
        if (held.has('KeyW') || held.has('ArrowUp')) camRef.current.y -= panSpeed
        if (held.has('KeyS') || held.has('ArrowDown')) camRef.current.y += panSpeed
        if (held.has('KeyE') || held.has('Equal') || held.has('NumpadAdd')) {
          camRef.current.z += depthSpeed
        }
        if (held.has('KeyQ') || held.has('Minus') || held.has('NumpadSubtract')) {
          camRef.current.z -= depthSpeed
        }
      }

      const cx = camRef.current.x
      const cy = camRef.current.y
      const cz = camRef.current.z
      setCam({ x: cx, y: cy, z: cz })

      // Rich Cosmic Obsidian-Crimson & Molten-Gold Animated Background
      ctx.fillStyle = '#050408'
      ctx.fillRect(0, 0, w, h)

      const coreX = w * 0.5 + Math.sin(tSec * 0.55) * 38
      const coreY = h * 0.48 + Math.cos(tSec * 0.45) * 24
      const pulse = 1 + 0.16 * Math.sin(tSec * 2.1)

      // Outer crimson nebula sweep
      const crimsonWash = ctx.createRadialGradient(
        coreX,
        coreY,
        20,
        coreX,
        coreY,
        Math.max(w, h) * 0.65,
      )
      crimsonWash.addColorStop(0, 'rgba(251, 191, 36, 0.32)')
      crimsonWash.addColorStop(0.28, 'rgba(220, 38, 38, 0.24)')
      crimsonWash.addColorStop(0.62, 'rgba(105, 16, 28, 0.14)')
      crimsonWash.addColorStop(1, 'rgba(5, 4, 8, 0)')
      ctx.fillStyle = crimsonWash
      ctx.fillRect(0, 0, w, h)

      // Bright pulsing heart singularity
      const brightCore = ctx.createRadialGradient(
        coreX,
        coreY,
        4,
        coreX,
        coreY,
        w * 0.22 * pulse,
      )
      brightCore.addColorStop(0, 'rgba(255, 251, 235, 0.42)')
      brightCore.addColorStop(0.35, 'rgba(251, 191, 36, 0.25)')
      brightCore.addColorStop(1, 'rgba(251, 191, 36, 0)')
      ctx.fillStyle = brightCore
      ctx.fillRect(0, 0, w, h)

      // Animated radial energy rings flowing outward
      for (let rIdx = 0; rIdx < 4; rIdx++) {
        const phase = (tSec * 0.3 + rIdx / 4) % 1
        const radius = phase * Math.max(w, h) * 0.54
        ctx.strokeStyle =
          rIdx % 2 === 0
            ? `rgba(251, 191, 36, ${(1 - phase) * 0.26})`
            : `rgba(239, 68, 68, ${(1 - phase) * 0.22})`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.arc(coreX, coreY, radius, 0, Math.PI * 2)
        ctx.stroke()
      }

      // 3D Star & Ember Streaks synced with movement
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]
        const sx = modSigned(st.x - cx * 0.45, 2200)
        const sy = modSigned(st.y - cy * 0.45, 1400)
        const sz = modPos(st.z - cz * 0.72, 2000)
        const p = 680 / Math.max(80, sz)
        const px = w / 2 + sx * p
        const py = h / 2 + sy * p
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue
        const alpha = Math.min(0.95, Math.max(0.15, (1 - sz / 2000) * 0.95))
        ctx.fillStyle =
          st.tint === 'crimson'
            ? `rgba(239, 68, 68, ${alpha})`
            : st.tint === 'amber'
              ? `rgba(251, 191, 36, ${alpha})`
              : `rgba(244, 241, 234, ${alpha * 0.88})`
        ctx.beginPath()
        ctx.arc(px, py, st.size * Math.min(2.5, p), 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [enteredSpace])

  // Non-passive wheel lock when Entered OR hovering active spatial stage
  useEffect(() => {
    const el = spatialSectionRef.current
    if (!el || !enteredSpace) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      camRef.current.z += e.deltaY * 1.45
      setCam({ ...camRef.current })
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [enteredSpace])

  // Arrow keys & WASD / QE work BOTH when Entered AND whenever mouse hovers inside the Gallery zone!
  useEffect(() => {
    const canCaptureArrows = enteredSpace || isZoneHovered
    const heldKeys = keysHeldRef.current

    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && enteredSpace) {
        setEnteredSpace(false)
        return
      }
      if (!canCaptureArrows) return
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'KeyQ' ||
        e.code === 'KeyE'
      ) {
        e.preventDefault()
        heldKeys.add(e.code)
      }
    }

    const up = (e: KeyboardEvent) => {
      heldKeys.delete(e.code)
    }

    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      if (!enteredSpace && !isZoneHovered) heldKeys.clear()
    }
  }, [enteredSpace, isZoneHovered])

  const resetSpatialCam = useCallback(() => {
    camRef.current = { x: 0, y: 0, z: 0 }
    setCam({ x: 0, y: 0, z: 0 })
  }, [])

  const filtered =
    tab === 'All'
      ? photos
      : tab === 'Drive Links'
        ? photos.filter((p) => !!p.driveUrl)
        : photos.filter((p) =>
            tab === '2026' || tab === '2025' ? p.year === tab : p.tag === tab,
          )

  return (
    <PublicLayout>
      {/* ══════════════════════════════════════════════════════════════════
          1. ISOLATED INFINITE 3D SPATIAL GALLERY
             - Floating tiles live inside isolated z-[5] so GALLERY title & buttons stay cleanly in front!
             - Works with Arrow Keys, WASD, Q/E, Scroll Zoom, and Drag.
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={spatialSectionRef}
        onMouseEnter={() => setIsZoneHovered(true)}
        onMouseLeave={() => {
          setIsZoneHovered(false)
          dragRef.current.active = false
        }}
        className={`overflow-hidden border-b border-white/10 select-none ${
          enteredSpace
            ? 'fixed inset-0 z-[85] h-screen bg-[#050408]'
            : 'relative isolate z-10 h-[82vh] min-h-[580px] max-h-[840px] bg-[#050408]'
        }`}
        onPointerDown={(e) => {
          if (!enteredSpace) setEnteredSpace(true)
          dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return
          const dx = e.clientX - dragRef.current.lastX
          const dy = e.clientY - dragRef.current.lastY
          dragRef.current.lastX = e.clientX
          dragRef.current.lastY = e.clientY
          camRef.current.x -= dx * 1.35
          camRef.current.y -= dy * 1.35
          setCam({ ...camRef.current })
        }}
        onPointerUp={() => {
          dragRef.current.active = false
        }}
      >
        {/* Cosmic Nebula Canvas Background (layer 0) */}
        <canvas
          ref={bgCanvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none z-0"
        />

        {/* Subtle Perimeter Vignette */}
        <div
          className="absolute inset-0 pointer-events-none z-[1]"
          style={{
            background:
              'radial-gradient(circle at center, transparent 42%, rgba(4,4,8,0.88) 100%)',
          }}
        />

        {/* Isolated Spatial Tiles Layer (confined inside isolate z-[5], ALWAYS BEHIND z-20 title & z-30 buttons!) */}
        <div className="absolute inset-0 isolate z-[5] flex items-center justify-center pointer-events-none overflow-hidden">
          {spatialNodes.map((node) => {
            const dx = modSigned(node.bx - cam.x, CELL_X)
            const dy = modSigned(node.by - cam.y, CELL_Y)
            const dz = modPos(node.bz - cam.z, CELL_Z)

            const persp = 760 / Math.max(90, dz)
            const screenX = dx * persp
            const screenY = dy * persp

            const frontFade = Math.min(1, Math.max(0, (dz - 140) / 260))
            const backFade = Math.min(1, Math.max(0, (CELL_Z - dz) / 420))
            const alpha = Math.min(1, frontFade * backFade)

            if (alpha < 0.03) return null

            return (
              <div
                key={node.key}
                onClick={(e) => {
                  e.stopPropagation()
                  setLightbox(node.photo)
                }}
                style={{
                  transform: `translate3d(${screenX}px, ${screenY}px, 0) scale(${Math.min(2.1, persp)})`,
                  opacity: alpha,
                  zIndex: Math.round(CELL_Z - dz),
                }}
                className="pointer-events-auto absolute w-48 sm:w-56 p-[1.5px] bg-gradient-to-br from-[#ef4444]/85 via-white/30 to-[#fbbf24]/85 shadow-[0_24px_60px_rgba(0,0,0,0.9)] cursor-pointer group"
              >
                <div className="bg-[#0a0c12] p-1.5">
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <img
                      src={node.photo.img}
                      alt={node.photo.label}
                      className="logo-color w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                    <span className="absolute bottom-1 left-2 right-2 font-mono text-[8px] uppercase tracking-wider text-[#F4F1EA]/90 truncate">
                      {node.photo.label}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* GALLERY Display Font: starts centered inside zoom, glides cleanly to Top-Center above all tiles */}
        <motion.div
          initial={{ top: '42%', scale: 1.5, opacity: 1 }}
          animate={{ top: '1.1rem', scale: 0.9, opacity: 1 }}
          transition={{ duration: 1.35, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 text-center"
        >
          <span
            className="uppercase tracking-[0.26em] text-4xl sm:text-6xl text-white drop-shadow-[0_4px_30px_rgba(251,191,36,0.55)]"
            style={{ fontFamily: "'Cinzel', 'Outfit', sans-serif", fontWeight: 900 }}
          >
            GALLERY
          </span>
        </motion.div>

        {/* Bottom-Center Controls + Enter / Exit Button (ALWAYS on top of floating imgs, clears Explore button) */}
        <div className="absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2.5 w-full max-w-2xl px-4">
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-1.5 rounded-full bg-black/80 backdrop-blur-xl border border-white/15 font-mono text-[10px] text-white/85 shadow-2xl">
            <span className="flex items-center gap-1.5 text-[#fbbf24]">
              <Compass className="w-3.5 h-3.5" />
              {enteredSpace ? 'ZONE LOCKED' : 'INFINITE DRIFT'}
            </span>
            <span className="text-white/20">|</span>
            <span>ARROWS / WASD</span>
            <span className="hidden sm:inline">· DRAG pan</span>
            <span className="hidden sm:inline">· SCROLL zoom</span>
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => {
                  camRef.current.z -= 280
                  setCam({ ...camRef.current })
                }}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-[#ef4444] transition-colors"
                aria-label="Zoom out"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => {
                  camRef.current.z += 280
                  setCam({ ...camRef.current })
                }}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-[#ef4444] transition-colors"
                aria-label="Zoom in"
              >
                +
              </button>
              <button
                type="button"
                onClick={resetSpatialCam}
                className="p-1 rounded bg-white/10 hover:bg-white/20 ml-1"
                title="Reset Spatial Origin"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {!enteredSpace ? (
            <button
              type="button"
              onClick={() => setEnteredSpace(true)}
              className="inline-flex items-center gap-2 bg-gradient-to-r from-[#dc2626] to-[#991b1b] text-white border border-red-300/45 px-6 py-2.5 rounded-full font-['Montserrat'] font-black text-xs uppercase tracking-[0.2em] shadow-[0_0_28px_rgba(220,38,38,0.5)] hover:brightness-115 active:scale-95 transition-all"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Enter Infinity</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setEnteredSpace(false)}
              className="inline-flex items-center gap-2 bg-[#0b0f17]/95 border border-[#ef4444] text-white px-6 py-2.5 rounded-full font-mono font-bold text-xs uppercase tracking-widest hover:bg-[#dc2626] transition-all shadow-2xl"
            >
              <X className="w-4 h-4" />
              <span>Exit Space</span>
              <span className="text-[9px] text-white/60 ml-1">esc</span>
            </button>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          2. OCTAGONAL PHOTO ARCHIVE GRID (Matches media_1796308416214_9a9944ff.jpg)
      ══════════════════════════════════════════════════════════════════ */}
      <section className="py-14 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#fbbf24] mb-1.5">
                VISUAL RECORD • HOVER TO COLORIZE
              </div>
              <h2 className="font-['Montserrat'] font-black uppercase text-2xl sm:text-4xl text-[#F4F1EA]">
                Event &amp; Club Frames
              </h2>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              {TABS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.18em] whitespace-nowrap transition-all ${
                    tab === t
                      ? 'bg-[#dc2626] text-white shadow-[0_0_20px_rgba(220,38,38,0.4)]'
                      : 'border border-white/15 text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {isLoading && livePhotos.length === 0 && (
            <div className="mb-6 font-mono text-[10px] uppercase tracking-widest text-white/40">
              Loading live photos...
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-7">
            {filtered.map((p) => (
              <OctagonalGalleryCard
                key={p.id}
                photo={p}
                onClick={() => setLightbox(p)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          3. OCTAGONAL CYBER LIGHTBOX POPUP (Matches exact Gallery Card Frame + Close/Drive CTA)
      ══════════════════════════════════════════════════════════════════ */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[200] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full p-[2px] bg-gradient-to-br from-[#ef4444] via-white/35 to-[#fbbf24] shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
            style={{
              clipPath:
                'polygon(26px 0, 100% 0, 100% calc(100% - 26px), calc(100% - 26px) 100%, 0 100%, 0 26px)',
            }}
          >
            <div
              className="bg-[#0a0c12] p-5 sm:p-7 text-[#F4F1EA]"
              style={{
                clipPath:
                  'polygon(25px 0, 100% 0, 100% calc(100% - 25px), calc(100% - 25px) 100%, 0 100%, 0 25px)',
              }}
            >
              <div className="flex items-center justify-between gap-4 mb-4">
                <div>
                  <div className="font-mono text-xs uppercase tracking-widest text-[#ef4444] font-bold">
                    {lightbox.tag} // {lightbox.year}
                  </div>
                  <h3 className="font-['Montserrat'] font-black text-xl sm:text-2xl text-[#F4F1EA] mt-0.5">
                    {lightbox.label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="w-10 h-10 rounded-full border border-white/20 bg-white/5 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444] transition-colors shrink-0"
                  aria-label="Close popup"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-[#06070b] overflow-hidden border border-white/10">
                <img
                  src={lightbox.img}
                  alt={lightbox.label}
                  className="logo-color w-full max-h-[65vh] object-contain mx-auto"
                />
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-xs uppercase tracking-wider text-white/55">
                  {lightbox.eventTitle || 'Code Dynamos'}
                </span>

                <div className="flex items-center gap-3">
                  {lightbox.driveUrl && (
                    <a
                      href={lightbox.driveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-[#facc15] hover:bg-[#eab308] text-[#111318] font-['Outfit'] font-black text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg shadow-lg transition-all"
                    >
                      <span>Open Drive</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setLightbox(null)}
                    className="inline-flex items-center gap-1.5 border border-[#ef4444]/65 bg-[#ef4444]/15 hover:bg-[#ef4444] text-white font-mono font-bold text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Close</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </PublicLayout>
  )
}

export default GalleryPage
