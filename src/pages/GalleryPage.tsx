import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Compass,
  ExternalLink,
  Maximize2,
  Minimize2,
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
 * Modern Editorial Gallery Photo Frame
 * Sleek chamfered obsidian card with metallic cream inner bezel & grayscale -> full color on hover!
 */
function ModernPhotoFrame({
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
      className="group cursor-pointer relative rounded-2xl p-[1px] bg-gradient-to-br from-white/20 via-white/5 to-[#ef4444]/35 hover:from-[#fbbf24]/80 hover:via-[#ef4444]/60 hover:to-white/40 transition-all duration-300 shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
    >
      <div className="rounded-2xl bg-[#0c0f17] p-3 overflow-hidden h-full flex flex-col">
        {/* Crisp Modern Editorial Frame Inset */}
        <div className="relative overflow-hidden rounded-xl bg-[#07090d] aspect-[4/3] border border-white/10">
          <img
            src={photo.img}
            alt={photo.label}
            className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700 ease-out"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-75 group-hover:opacity-35 transition-opacity" />

          {/* Corner Tag Pill */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 font-mono text-[8.5px] font-bold uppercase tracking-widest text-[#fbbf24]">
              {photo.tag}
            </span>
          </div>

          <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#dc2626]/90 text-white font-mono font-bold text-[8.5px] uppercase tracking-wider shadow">
            {photo.year}
          </span>
        </div>

        {/* Modern Clean Metadata Footer */}
        <div className="pt-3 px-1 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-['Montserrat'] font-bold text-sm text-[#F4F1EA] group-hover:text-[#fbbf24] transition-colors truncate">
              {photo.label}
            </h3>
            <div className="font-mono text-[9px] uppercase tracking-wider text-white/45 truncate mt-0.5">
              {photo.eventTitle || 'Code Dynamos Archive'}
            </div>
          </div>
          <span className="shrink-0 w-7 h-7 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center text-white/70 group-hover:border-[#fbbf24] group-hover:text-[#fbbf24] transition-colors">
            <ExternalLink className="w-3.5 h-3.5" />
          </span>
        </div>
      </div>
    </motion.div>
  )
}

const GalleryPage = () => {
  const [tab, setTab] = useState<Tab>('All')
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)

  // Infinity 3D Spatial Camera (x, y, z glide across all 6 directions infinitely!)
  const [enteredSpace, setEnteredSpace] = useState(false)
  const [cam, setCam] = useState({ x: 0, y: 0, z: 0 })
  const camRef = useRef({ x: 0, y: 0, z: 0 })
  const keysHeldRef = useRef<Set<string>>(new Set())
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const driftVecRef = useRef({ vx: 42, vy: 24, vz: 140, clock: 0 })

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

  // Populate rich multi-layer 3D periodic cell cycling cleanly through all available photos
  const spatialNodes = useMemo(() => {
    const count = 24
    return Array.from({ length: count }, (_, idx) => {
      const p = photos[idx % photos.length]
      // Deterministic stratified distribution inside CELL_X x CELL_Y x CELL_Z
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

  // Render deep 3D parallax star/ember nebula synced with camera coordinates
  useEffect(() => {
    const canvas = bgCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let rafId = 0
    let w = 1280
    let h = 720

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

    const stars = Array.from({ length: 140 }, (_, i) => ({
      x: (((i * 7919) % 2200) - 1100),
      y: (((i * 6271) % 1400) - 700),
      z: (i * 193) % 2000,
      size: 0.9 + (i % 3) * 0.75,
      warm: i % 3 !== 0,
    }))

    let prev = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) * 0.001))
      prev = now

      const d = driftVecRef.current
      if (!enteredSpace) {
        d.clock += dt
        if (d.clock > 5.0) {
          d.clock = 0
          const theta = Math.random() * Math.PI * 2
          const FIXED_PAN_SPEED = 48
          d.vx = Math.cos(theta) * FIXED_PAN_SPEED
          d.vy = Math.sin(theta) * FIXED_PAN_SPEED * 0.65
          // Alternates steady zoom forward (+) / zoom backward (-) endlessly
          d.vz = d.vz > 0 ? -135 : 135
        }
        camRef.current.x += d.vx * dt
        camRef.current.y += d.vy * dt
        camRef.current.z += d.vz * dt
      } else {
        const held = keysHeldRef.current
        const panSpeed = 480 * dt
        const depthSpeed = 520 * dt
        if (held.has('KeyA') || held.has('ArrowLeft')) camRef.current.x -= panSpeed
        if (held.has('KeyD') || held.has('ArrowRight')) camRef.current.x += panSpeed
        if (held.has('KeyW') || held.has('ArrowUp')) camRef.current.y -= panSpeed
        if (held.has('KeyS') || held.has('ArrowDown')) camRef.current.y += panSpeed
        if (held.has('KeyE')) camRef.current.z += depthSpeed
        if (held.has('KeyQ')) camRef.current.z -= depthSpeed
      }

      const cx = camRef.current.x
      const cy = camRef.current.y
      const cz = camRef.current.z
      setCam({ x: cx, y: cy, z: cz })

      // Paint rich deep cosmic crimson/amber backdrop canvas
      ctx.fillStyle = '#06070b'
      ctx.fillRect(0, 0, w, h)

      // Shifting warm nebula glow blobs anchored softly to pan
      const nx1 = w * 0.3 + Math.sin(cx * 0.0008) * w * 0.14
      const ny1 = h * 0.35 + Math.cos(cy * 0.0008) * h * 0.12
      const g1 = ctx.createRadialGradient(nx1, ny1, 20, nx1, ny1, w * 0.45)
      g1.addColorStop(0, 'rgba(185, 28, 28, 0.24)')
      g1.addColorStop(0.55, 'rgba(127, 29, 29, 0.08)')
      g1.addColorStop(1, 'rgba(6, 7, 11, 0)')
      ctx.fillStyle = g1
      ctx.fillRect(0, 0, w, h)

      const nx2 = w * 0.72 + Math.cos(cx * 0.0007) * w * 0.12
      const ny2 = h * 0.68 + Math.sin(cy * 0.0007) * h * 0.12
      const g2 = ctx.createRadialGradient(nx2, ny2, 20, nx2, ny2, w * 0.42)
      g2.addColorStop(0, 'rgba(217, 119, 6, 0.18)')
      g2.addColorStop(0.5, 'rgba(146, 64, 14, 0.06)')
      g2.addColorStop(1, 'rgba(6, 7, 11, 0)')
      ctx.fillStyle = g2
      ctx.fillRect(0, 0, w, h)

      // Perspective endless star & ember field
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]
        const sx = modSigned(st.x - cx * 0.45, 2200)
        const sy = modSigned(st.y - cy * 0.45, 1400)
        const sz = modPos(st.z - cz * 0.65, 2000)
        const p = 680 / Math.max(80, sz)
        const px = w / 2 + sx * p
        const py = h / 2 + sy * p
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue
        const alpha = Math.min(0.85, Math.max(0.1, (1 - sz / 2000) * 0.9))
        ctx.fillStyle = st.warm
          ? `rgba(251, 191, 36, ${alpha})`
          : `rgba(244, 241, 234, ${alpha * 0.8})`
        ctx.beginPath()
        ctx.arc(px, py, st.size * Math.min(2.2, p), 0, Math.PI * 2)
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

  useEffect(() => {
    if (!enteredSpace) return
    const heldKeys = keysHeldRef.current
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEnteredSpace(false)
        return
      }
      heldKeys.add(e.code)
    }
    const up = (e: KeyboardEvent) => {
      heldKeys.delete(e.code)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      heldKeys.clear()
    }
  }, [enteredSpace])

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

  const handlePhotoAction = (p: GalleryPhoto) => {
    if (p.driveUrl) {
      window.open(p.driveUrl, '_blank', 'noopener,noreferrer')
    } else {
      setLightbox(p)
    }
  }

  return (
    <PublicLayout>
      {/* ══════════════════════════════════════════════════════════════════
          1. INFINITE 3D SPATIAL LOOP CANVAS (No text box clutter — omni-directional infinite!)
      ══════════════════════════════════════════════════════════════════ */}
      <section
        className={`relative overflow-hidden border-b border-white/10 select-none ${
          enteredSpace
            ? 'fixed inset-0 z-[130] h-screen bg-[#06070b]'
            : 'relative h-[80vh] min-h-[560px] max-h-[820px] bg-[#06070b]'
        }`}
        onWheel={(e) => {
          if (!enteredSpace) return
          e.preventDefault()
          camRef.current.z += e.deltaY * 1.45
          setCam({ ...camRef.current })
        }}
        onPointerDown={(e) => {
          if (!enteredSpace) return
          dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
        }}
        onPointerMove={(e) => {
          if (!enteredSpace || !dragRef.current.active) return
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
        onPointerLeave={() => {
          dragRef.current.active = false
        }}
      >
        {/* Parallax Star / Ember / Nebula Depth Canvas */}
        <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />

        {/* Subtle Tactical Vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 48%, rgba(4,5,8,0.88) 100%)',
          }}
        />

        {/* Endless Modulo-Wrapped 3D Spatial Photo Tiles */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
          {spatialNodes.map((node) => {
            const dx = modSigned(node.bx - cam.x, CELL_X)
            const dy = modSigned(node.by - cam.y, CELL_Y)
            const dz = modPos(node.bz - cam.z, CELL_Z) // 0..CELL_Z

            const persp = 760 / Math.max(90, dz)
            const screenX = dx * persp
            const screenY = dy * persp

            // Smooth fade-in from deep fog & fade-out right before passing viewer camera
            const frontFade = Math.min(1, Math.max(0, (dz - 140) / 260))
            const backFade = Math.min(1, Math.max(0, (CELL_Z - dz) / 420))
            const alpha = Math.min(1, frontFade * backFade)

            if (alpha < 0.03) return null

            return (
              <div
                key={node.key}
                onClick={(e) => {
                  e.stopPropagation()
                  handlePhotoAction(node.photo)
                }}
                style={{
                  transform: `translate3d(${screenX}px, ${screenY}px, 0) scale(${Math.min(2.1, persp)})`,
                  opacity: alpha,
                  zIndex: Math.round(CELL_Z - dz),
                }}
                className="pointer-events-auto absolute w-48 sm:w-56 rounded-xl overflow-hidden border border-white/15 bg-[#0c0f17]/95 shadow-[0_24px_60px_rgba(0,0,0,0.85)] cursor-pointer group hover:border-[#fbbf24] transition-colors"
              >
                <div className="aspect-[16/10] overflow-hidden relative">
                  <img
                    src={node.photo.img}
                    alt={node.photo.label}
                    className="logo-color w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute bottom-1.5 left-2.5 right-2.5 font-mono text-[8.5px] uppercase tracking-wider text-[#F4F1EA]/90 truncate">
                    {node.photo.label}
                  </span>
                </div>
              </div>
            )
          })}
        </div>

        {/* Clean Top-Right Enter / Exit Trigger ONLY (No Infinity text box clutter) */}
        <div className="relative z-20 max-w-[1440px] mx-auto px-6 md:px-10 pt-6 flex justify-end pointer-events-none">
          <div className="pointer-events-auto">
            {!enteredSpace ? (
              <button
                type="button"
                onClick={() => setEnteredSpace(true)}
                className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#dc2626] to-[#991b1b] text-white border border-red-300/40 px-5 py-2.5 rounded-full font-['Montserrat'] font-black text-xs uppercase tracking-[0.2em] shadow-[0_0_28px_rgba(220,38,38,0.45)] hover:brightness-115 active:scale-95 transition-all"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Enter Infinity</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setEnteredSpace(false)}
                className="inline-flex items-center gap-2 bg-[#0b0f17]/90 border border-white/25 text-[#F4F1EA] px-5 py-2.5 rounded-full font-mono text-xs uppercase tracking-widest hover:border-[#ef4444] hover:text-[#ef4444] transition-all shadow-xl"
              >
                <X className="w-4 h-4" />
                <span>Exit</span>
                <span className="text-[9px] text-white/45 ml-1">esc</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Interactive Spatial HUD Controls */}
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2 w-full max-w-2xl px-4">
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-2 rounded-full bg-black/75 backdrop-blur-xl border border-white/15 font-mono text-[10px] text-white/80 shadow-2xl">
            <span className="flex items-center gap-1.5 text-[#fbbf24]">
              <Compass className="w-3.5 h-3.5" />
              {enteredSpace ? 'INTERACTIVE' : 'INFINITE DRIFT'}
            </span>
            <span className="text-white/20">|</span>
            <span>DRAG pan</span>
            <span className="hidden sm:inline">· W A S D move</span>
            <span className="hidden sm:inline">· Q / E depth</span>
            <span className="hidden sm:inline">· SCROLL zoom</span>
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => {
                  if (!enteredSpace) setEnteredSpace(true)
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
                  if (!enteredSpace) setEnteredSpace(true)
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

          {enteredSpace && (
            <button
              type="button"
              onClick={() => setEnteredSpace(false)}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-white/20 text-xs font-mono text-white hover:bg-[#ef4444] hover:border-[#ef4444] transition-all"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>Exit Space</span>
            </button>
          )}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          2. MODERN FILTERABLE PHOTO ARCHIVE GRID (Grayscale -> Full Color)
      ══════════════════════════════════════════════════════════════════ */}
      <section className="py-14 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#fbbf24] mb-1.5">
                VISUAL RECORD // HOVER TO COLORIZE
              </div>
              <h2 className="font-['Montserrat'] font-black uppercase text-2xl sm:text-4xl text-[#F4F1EA]">
                Curated Photo Frames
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
              Syncing live records alongside archive cache...
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filtered.map((p) => (
              <ModernPhotoFrame
                key={p.id}
                photo={p}
                onClick={() => handlePhotoAction(p)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Modern Lightbox Modal (Full Color Inspection) */}
      {lightbox && !lightbox.driveUrl && (
        <div
          className="fixed inset-0 z-[200] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="absolute top-6 right-6 w-11 h-11 rounded-full border border-white/25 bg-black/60 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444] transition-colors"
            onClick={() => setLightbox(null)}
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className="max-w-4xl w-full rounded-2xl bg-[#0c0f17] border border-white/15 p-5 sm:p-7 shadow-2xl text-[#F4F1EA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-xs uppercase tracking-widest text-[#fbbf24]">
                {lightbox.tag} // {lightbox.year}
              </span>
              {lightbox.driveUrl && (
                <a
                  href={lightbox.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#ef4444] underline"
                >
                  <span>Open Drive</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            <div className="rounded-xl bg-[#07090d] overflow-hidden border border-white/10">
              <img
                src={lightbox.img}
                alt={lightbox.label}
                className="logo-color w-full max-h-[70vh] object-contain mx-auto"
              />
            </div>
            <div className="mt-4 flex items-center justify-between font-mono text-xs uppercase tracking-wider">
              <span className="font-bold">{lightbox.label}</span>
              <span className="text-white/50">{lightbox.eventTitle || 'Code Dynamos'}</span>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  )
}

export default GalleryPage
