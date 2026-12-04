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
import { safeExternalUrl } from '../lib/imageUtils'
import { getCategoryColor, sortNewestFirst } from '../lib/sortByDate'
import teamBanner from '../assets/team-leadership.jpg'
import cyberSentinel from '../assets/footer-cyber.png'
import clubLogo from '../assets/logo.jpeg'
import infiniteBg from '../assets/splash-bg.jpg'

interface GalleryPhoto {
  id: string
  tag: string
  year: string
  label: string
  span?: string
  img: string
  driveUrl?: string | null
  eventTitle?: string | null
  date?: string | null
}

const FALLBACK_PHOTOS: GalleryPhoto[] = [
  {
    id: 'cd-g1',
    tag: 'Hackathons',
    year: '2026',
    date: '2026-04-09',
    label: 'Web Weave Arena Night Sprint',
    eventTitle: "Web Weave '26",
    img: '/demo/scene_1.webp',
  },
  {
    id: 'cd-g2',
    tag: 'Workshops',
    year: '2026',
    date: '2026-03-22',
    label: 'Algorithmic Graph & Code Station',
    eventTitle: 'Logic Under Pressure',
    img: '/demo/scene_2.webp',
  },
  {
    id: 'cd-g3',
    tag: 'Hackathons',
    year: '2026',
    date: '2026-03-10',
    label: 'Systems Keynote Stage',
    eventTitle: "Web Weave '26",
    img: '/demo/scene_3.webp',
  },
  {
    id: 'cd-g5',
    tag: 'Competitions',
    year: '2026',
    date: '2026-02-28',
    label: 'Arena Standoff Keynote',
    eventTitle: 'Code Clash Showdown',
    img: '/frames/seq_034.webp',
  },
  {
    id: 'cd-g6',
    tag: 'Hackathons',
    year: '2026',
    date: '2026-02-14',
    label: 'Iron Sharpens Iron Finale',
    eventTitle: 'Code Clash Showdown',
    img: '/frames/seq_159.webp',
  },
  {
    id: 'cd-g8',
    tag: 'Workshops',
    year: '2026',
    date: '2026-01-20',
    label: 'CMRU Sentinel Concept Showcase',
    eventTitle: 'Systems Forged',
    img: cyberSentinel,
  },
  {
    id: 'cd-g4',
    tag: 'Workshops',
    year: '2025',
    date: '2025-11-12',
    label: 'Hardware & Circuit Build Table',
    eventTitle: 'Systems Forged',
    img: '/demo/scene_4.webp',
  },
  {
    id: 'cd-g7',
    tag: 'Meetups',
    year: '2025',
    date: '2025-09-18',
    label: 'Club Founders & Squad Leaders',
    eventTitle: 'Code Dynamos Origin',
    img: teamBanner,
  },
  {
    id: 'cd-g9',
    tag: 'Meetups',
    year: '2025',
    date: '2025-08-25',
    label: 'CMRU Builders Emblem Launch',
    eventTitle: 'Code Dynamos Origin',
    img: clubLogo,
  },
]

// Seamless infinite 3D periodic cell dimensions (Left/Right/Up/Down/ZoomIn/ZoomOut)
const CELL_X = 2200
const CELL_Y = 1400
const CELL_Z = 2400

const modSigned = (v: number, span: number) =>
  ((((v + span / 2) % span) + span) % span) - span / 2

const modPos = (v: number, span: number) => ((v % span) + span) % span

/**
 * Chamfered Octagonal Cutout Frame with category-colored text & dot.
 */
function OctagonalGalleryCard({
  photo,
  onClick,
}: {
  photo: GalleryPhoto
  onClick: () => void
}) {
  const catColor = getCategoryColor(photo.tag)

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
        <div className="aspect-[4/3] overflow-hidden bg-[#07090d] relative">
          <img
            src={photo.img}
            alt={photo.label}
            loading="lazy"
            decoding="async"
            className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700 ease-out"
          />
          {photo.driveUrl && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#facc15] text-[#111318] font-mono text-[9px] font-black uppercase tracking-wider shadow">
              Drive
            </span>
          )}
        </div>
        <div className="pt-3 flex items-center justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <div className={`font-mono text-[9px] uppercase tracking-widest font-bold ${catColor.textDarkBg}`}>
              {photo.tag} <span className="text-white/45">// {photo.date || photo.year}</span>
            </div>
            <h3 className="font-['Montserrat'] font-bold text-xs sm:text-sm text-[#F4F1EA] group-hover:text-[#fbbf24] transition-colors truncate mt-0.5">
              {photo.label}
            </h3>
          </div>
          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${catColor.dot}`} />
        </div>
      </div>
    </motion.div>
  )
}

const GalleryPage = () => {
  const [tab, setTab] = useState<string>('All')
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)

  const spatialSectionRef = useRef<HTMLElement | null>(null)
  const [enteredSpace, setEnteredSpace] = useState(false)
  const enteredSpaceRef = useRef(false)
  const [isZoneHovered, setIsZoneHovered] = useState(false)

  // Zero-re-render camera + tile DOM refs for 60-120fps smooth spatial flight without lagging
  const camRef = useRef({ x: 0, y: 0, z: 0 })
  const velRef = useRef({ vx: 0, vy: 0, vz: 0 })
  const tileRefs = useRef<(HTMLDivElement | null)[]>([])
  const keysHeldRef = useRef<Set<string>>(new Set())
  const dragRef = useRef<{ active: boolean; moved: boolean; lastX: number; lastY: number }>({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
  })
  const cursorSteerRef = useRef<{ active: boolean; nx: number; ny: number }>({
    active: false,
    nx: 0,
    ny: 0,
  })
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const driftVecRef = useRef({ vx: 72, vy: 34, vz: 280 })

  useEffect(() => {
    enteredSpaceRef.current = enteredSpace
  }, [enteredSpace])

  const { data: livePhotos = [], isLoading } = useQuery<GalleryPhoto[]>({
    queryKey: ['gallery'],
    retry: false,
    queryFn: () =>
      api
        .get<GalleryPhoto[]>('/gallery', { timeout: 10000 })
        .then((r) => r.data)
        .catch(() => []),
  })

  const photos = useMemo(
    () =>
      sortNewestFirst(
        livePhotos.length > 0 ? livePhotos : FALLBACK_PHOTOS,
        (p) => p.date,
        (p) => p.year,
      ),
    [livePhotos],
  )

  const tabs = useMemo(() => {
    const years = Array.from(new Set(photos.map((p) => p.year).filter(Boolean))).sort((a, b) =>
      b.localeCompare(a),
    )
    const coreTags = ['Hackathons', 'Workshops', 'Meetups', 'Competitions']
    const extraTags = Array.from(
      new Set(photos.map((p) => p.tag).filter((t) => t && !coreTags.includes(t))),
    )
    return ['All', ...years, ...coreTags, ...extraTags, 'Drive Links']
  }, [photos])

  const spatialNodes = useMemo(() => {
    const count = 20
    return Array.from({ length: count }, (_, idx) => {
      const p = photos[idx % photos.length]
      const col = idx % 5
      const row = Math.floor(idx / 5) % 4
      const bx = ((col + 0.5) / 5 - 0.5) * CELL_X + Math.sin(idx * 2.1) * 110
      const by = ((row + 0.5) / 4 - 0.5) * CELL_Y + Math.cos(idx * 1.7) * 90
      const bz = (idx * 340 + 180) % CELL_Z
      return {
        photo: p,
        key: `inf-${idx}-${p.id}`,
        bx,
        by,
        bz,
      }
    })
  }, [photos])

  const nodesRef = useRef(spatialNodes)
  useEffect(() => {
    nodesRef.current = spatialNodes
  }, [spatialNodes])

  // Zero-lag single rAF loop updating canvas + DOM transforms directly (0 React re-renders/sec!)
  useEffect(() => {
    const canvas = bgCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: false })
    if (!ctx) return

    let rafId = 0
    let w = 1280
    let h = 720
    const startMs = performance.now()

    // Pre-rendered infinite zoom bokeh image backdrop on an offscreen canvas (zero per-frame allocation)
    const backdropCanvas = document.createElement('canvas')
    const backdropCtx = backdropCanvas.getContext('2d', { alpha: false })
    const bgImg = new Image()
    bgImg.decoding = 'async'

    const bakeBackdrop = () => {
      if (!backdropCtx) return
      backdropCanvas.width = w
      backdropCanvas.height = h
      backdropCtx.fillStyle = '#050408'
      backdropCtx.fillRect(0, 0, w, h)

      if (bgImg.complete && bgImg.naturalWidth > 0) {
        const iw = bgImg.naturalWidth
        const ih = bgImg.naturalHeight
        const imgRatio = iw / ih
        const canvasRatio = w / h
        let dw: number
        let dh: number
        if (canvasRatio > imgRatio) {
          dw = w
          dh = w / imgRatio
        } else {
          dh = h
          dw = h * imgRatio
        }
        backdropCtx.drawImage(bgImg, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh)

        // Subtle atmospheric contrast vignette so floating cards and rings read crisply
        const vig = backdropCtx.createRadialGradient(w * 0.5, h * 0.5, Math.min(w, h) * 0.15, w * 0.5, h * 0.5, Math.max(w, h) * 0.72)
        vig.addColorStop(0, 'rgba(5, 4, 8, 0.14)')
        vig.addColorStop(1, 'rgba(5, 4, 8, 0.68)')
        backdropCtx.fillStyle = vig
        backdropCtx.fillRect(0, 0, w, h)
        return
      }

      const cx0 = w * 0.5
      const cy0 = h * 0.48
      const outer = backdropCtx.createRadialGradient(cx0, cy0, 20, cx0, cy0, Math.max(w, h) * 0.65)
      outer.addColorStop(0, 'rgba(251, 191, 36, 0.30)')
      outer.addColorStop(0.28, 'rgba(220, 38, 38, 0.22)')
      outer.addColorStop(0.62, 'rgba(105, 16, 28, 0.13)')
      outer.addColorStop(1, 'rgba(5, 4, 8, 0)')
      backdropCtx.fillStyle = outer
      backdropCtx.fillRect(0, 0, w, h)
    }

    bgImg.onload = () => {
      bakeBackdrop()
    }
    bgImg.src = infiniteBg

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      w = Math.max(1, Math.floor(rect.width))
      h = Math.max(1, Math.floor(rect.height))
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      bakeBackdrop()
    }
    resize()
    window.addEventListener('resize', resize)

    const stars = Array.from({ length: 120 }, (_, i) => ({
      x: ((i * 7919) % 2200) - 1100,
      y: ((i * 6271) % 1400) - 700,
      z: (i * 193) % 2000,
      size: 1.0 + (i % 3) * 0.85,
      tint: i % 3 === 0 ? 'crimson' : i % 2 === 0 ? 'amber' : 'cream',
    }))

    let prev = startMs
    const tick = (now: number) => {
      const dt = Math.min(0.04, Math.max(0.001, (now - prev) * 0.001))
      const tSec = Math.max(0, (now - startMs) * 0.001)
      prev = now

      const held = keysHeldRef.current
      const steer = cursorSteerRef.current
      const isEntered = enteredSpaceRef.current

      let targetVx = 0
      let targetVy = 0
      let targetVz = 0

      // WASD (plus Left/Right arrows) for 4-way panning
      const panSpeed = 760
      if (held.has('KeyA') || held.has('ArrowLeft')) targetVx -= panSpeed
      if (held.has('KeyD') || held.has('ArrowRight')) targetVx += panSpeed
      if (held.has('KeyW')) targetVy -= panSpeed
      if (held.has('KeyS')) targetVy += panSpeed

      // Up / Down Arrow keys (plus E/Q and +/-) for fast, smooth Zoom In / Zoom Out
      const zoomSpeed = 1320
      if (held.has('ArrowUp') || held.has('KeyE') || held.has('Equal') || held.has('NumpadAdd')) {
        targetVz += zoomSpeed
      }
      if (held.has('ArrowDown') || held.has('KeyQ') || held.has('Minus') || held.has('NumpadSubtract')) {
        targetVz -= zoomSpeed
      }

      // Smooth cursor movement steering in all directions
      if (steer.active && !dragRef.current.active) {
        targetVx += steer.nx * 460
        targetVy += steer.ny * 360
      }

      const hasPanInput =
        held.has('KeyA') ||
        held.has('KeyD') ||
        held.has('KeyW') ||
        held.has('KeyS') ||
        held.has('ArrowLeft') ||
        held.has('ArrowRight') ||
        dragRef.current.active
      const hasZoomInput =
        held.has('ArrowUp') ||
        held.has('ArrowDown') ||
        held.has('KeyE') ||
        held.has('KeyQ') ||
        held.has('Equal') ||
        held.has('Minus') ||
        held.has('NumpadAdd') ||
        held.has('NumpadSubtract')

      if (!isEntered) {
        if (!hasPanInput && !steer.active) {
          targetVx += driftVecRef.current.vx
          targetVy += driftVecRef.current.vy
        }
        if (!hasZoomInput) {
          targetVz += driftVecRef.current.vz
        }
      }

      // Smooth spring-damped velocity integration
      const blend = Math.min(1, dt * 12)
      velRef.current.vx += (targetVx - velRef.current.vx) * blend
      velRef.current.vy += (targetVy - velRef.current.vy) * blend
      velRef.current.vz += (targetVz - velRef.current.vz) * blend

      if (!dragRef.current.active) {
        camRef.current.x += velRef.current.vx * dt
        camRef.current.y += velRef.current.vy * dt
      }
      camRef.current.z += velRef.current.vz * dt

      const cx = camRef.current.x
      const cy = camRef.current.y
      const cz = camRef.current.z

      // Update spatial photo tiles directly via GPU transforms (0 React re-renders!)
      const nodes = nodesRef.current
      for (let i = 0; i < nodes.length; i++) {
        const el = tileRefs.current[i]
        if (!el) continue
        const node = nodes[i]
        const dx = modSigned(node.bx - cx, CELL_X)
        const dy = modSigned(node.by - cy, CELL_Y)
        const dz = modPos(node.bz - cz, CELL_Z)

        const persp = 760 / Math.max(90, dz)
        const screenX = dx * persp
        const screenY = dy * persp

        const frontFade = Math.min(1, Math.max(0, (dz - 140) / 260))
        const backFade = Math.min(1, Math.max(0, (CELL_Z - dz) / 420))
        const alpha = Math.min(1, frontFade * backFade)

        if (alpha < 0.03) {
          el.style.opacity = '0'
          el.style.pointerEvents = 'none'
          continue
        }

        el.style.transform = `translate3d(${screenX.toFixed(1)}px, ${screenY.toFixed(1)}px, 0) scale(${Math.min(2.1, persp).toFixed(3)})`
        el.style.opacity = alpha.toFixed(3)
        el.style.zIndex = String(Math.round(CELL_Z - dz))
        el.style.pointerEvents = 'auto'
      }

      // Fast pre-baked nebula blit + pulsing rings + stars
      ctx.drawImage(backdropCanvas, 0, 0, w, h)

      const coreX = w * 0.5 + Math.sin(tSec * 0.55) * 28
      const coreY = h * 0.48 + Math.cos(tSec * 0.45) * 18

      for (let rIdx = 0; rIdx < 4; rIdx++) {
        const phase = ((tSec * 0.3 + rIdx / 4) % 1 + 1) % 1
        const radius = Math.max(0, phase * Math.max(w, h) * 0.54)
        ctx.strokeStyle =
          rIdx % 2 === 0
            ? `rgba(251, 191, 36, ${(1 - phase) * 0.24})`
            : `rgba(239, 68, 68, ${(1 - phase) * 0.20})`
        ctx.lineWidth = 1.4
        ctx.beginPath()
        ctx.arc(coreX, coreY, radius, 0, Math.PI * 2)
        ctx.stroke()
      }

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
        ctx.arc(px, py, Math.max(0.2, st.size * Math.min(2.5, p)), 0, Math.PI * 2)
        ctx.fill()
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  // Non-passive wheel zoom ONLY when Entered via button
  useEffect(() => {
    const el = spatialSectionRef.current
    if (!el || !enteredSpace) return

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      velRef.current.vz += -e.deltaY * 8.5
      camRef.current.z += -e.deltaY * 1.15
    }

    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [enteredSpace])

  // WASD pan + Up/Down Arrow zoom work BOTH when Entered AND when hovering inside Gallery zone
  useEffect(() => {
    const canCapture = enteredSpace || isZoneHovered
    const heldKeys = keysHeldRef.current

    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightbox) {
          setLightbox(null)
          return
        }
        if (enteredSpace) {
          setEnteredSpace(false)
          return
        }
      }
      if (!canCapture) return
      const tagName = (e.target as HTMLElement | null)?.tagName
      if (tagName === 'INPUT' || tagName === 'TEXTAREA') return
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
  }, [enteredSpace, isZoneHovered, lightbox])

  const resetSpatialCam = useCallback(() => {
    camRef.current = { x: 0, y: 0, z: 0 }
    velRef.current = { vx: 0, vy: 0, vz: 0 }
  }, [])

  const filtered = useMemo(() => {
    if (tab === 'All') return photos
    if (tab === 'Drive Links') return photos.filter((p) => !!p.driveUrl)
    return photos.filter((p) => p.year === tab || p.tag === tab)
  }, [photos, tab])

  return (
    <PublicLayout noTopPadding>
      {/* ══════════════════════════════════════════════════════════════════
          1. FULL-SCREEN ZERO-LAG INFINITE 3D SPATIAL GALLERY
             - Fills full 100vh screen (h-screen min-h-[100dvh]).
             - GALLERY title glides to EXACT Top-Center aligned straight with the Logo.
             - Enters fullscreen lock ONLY when "Enter Infinity" button is clicked.
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={spatialSectionRef}
        onMouseEnter={() => setIsZoneHovered(true)}
        onMouseLeave={() => {
          setIsZoneHovered(false)
          dragRef.current.active = false
          cursorSteerRef.current = { active: false, nx: 0, ny: 0 }
        }}
        className={`overflow-hidden border-b border-white/10 select-none bg-[#050408] ${
          enteredSpace
            ? 'fixed inset-0 z-[85] h-screen touch-none'
            : 'relative isolate z-10 h-screen min-h-[100dvh] touch-pan-y'
        }`}
        onPointerDown={(e) => {
          dragRef.current = { active: true, moved: false, lastX: e.clientX, lastY: e.clientY }
        }}
        onPointerMove={(e) => {
          const rect = spatialSectionRef.current?.getBoundingClientRect()
          if (rect && rect.width > 0 && rect.height > 0) {
            const rawNx = ((e.clientX - rect.left) / rect.width) * 2 - 1
            const rawNy = ((e.clientY - rect.top) / rect.height) * 2 - 1
            const dead = 0.08
            const nx = Math.abs(rawNx) < dead ? 0 : Math.sign(rawNx) * ((Math.abs(rawNx) - dead) / (1 - dead))
            const ny = Math.abs(rawNy) < dead ? 0 : Math.sign(rawNy) * ((Math.abs(rawNy) - dead) / (1 - dead))
            cursorSteerRef.current = { active: true, nx, ny }
          }

          if (!dragRef.current.active) return
          const dx = e.clientX - dragRef.current.lastX
          const dy = e.clientY - dragRef.current.lastY
          if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true
          dragRef.current.lastX = e.clientX
          dragRef.current.lastY = e.clientY
          camRef.current.x -= dx * 1.45
          camRef.current.y -= dy * 1.45
        }}
        onPointerUp={() => {
          dragRef.current.active = false
        }}
      >
        {/* Cosmic Nebula Canvas Background */}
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

        {/* Isolated Spatial Tiles Layer (GPU-accelerated direct DOM transforms, zero React lag) */}
        <div
          className="absolute inset-0 isolate z-[5] flex items-center justify-center pointer-events-none overflow-hidden"
          style={{ contain: 'layout style' }}
        >
          {spatialNodes.map((node, idx) => {
            const catColor = getCategoryColor(node.photo.tag)

            return (
              <div
                key={node.key}
                ref={(el) => {
                  tileRefs.current[idx] = el
                }}
                onClick={(e) => {
                  e.stopPropagation()
                  if (!dragRef.current.moved) {
                    setLightbox(node.photo)
                  }
                }}
                style={{ willChange: 'transform, opacity', opacity: 0 }}
                className="absolute w-36 sm:w-48 md:w-56 p-[1.5px] bg-gradient-to-br from-[#ef4444]/85 via-white/30 to-[#fbbf24]/85 shadow-[0_24px_60px_rgba(0,0,0,0.9)] cursor-pointer group"
              >
                <div className="bg-[#0a0c12] p-1.5">
                  <div className="aspect-[16/10] overflow-hidden relative">
                    <img
                      src={node.photo.img}
                      alt={node.photo.label}
                      decoding="async"
                      className="logo-color w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                    <span className={`absolute top-1 left-2 font-mono text-[7px] uppercase tracking-widest font-bold ${catColor.textDarkBg}`}>
                      {node.photo.tag}
                    </span>
                    <span className="absolute bottom-1 left-2 right-2 font-mono text-[8px] uppercase tracking-wider text-[#F4F1EA]/90 truncate">
                      {node.photo.label}
                    </span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* GALLERY Display Font: mathematically centered via flex container so scale animation NEVER shifts X off center */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[82] flex justify-center">
          <motion.div
            initial={{ y: '42vh', scale: 1.45, opacity: 1 }}
            animate={{ y: '2.95rem', scale: 0.9, opacity: 1 }}
            transition={{ duration: 1.15, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
            className="text-center origin-top"
          >
            <span
              className="uppercase tracking-[0.16em] sm:tracking-[0.26em] text-lg sm:text-3xl md:text-5xl text-white drop-shadow-[0_4px_30px_rgba(251,191,36,0.55)] whitespace-nowrap"
              style={{ fontFamily: "'Cinzel', 'Outfit', sans-serif", fontWeight: 900 }}
            >
              GALLERY
            </span>
          </motion.div>
        </div>

        {/* Bottom-Center Controls + Enter / Exit Button */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2.5 w-full max-w-2xl px-4"
        >
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 px-3 sm:px-4 py-1.5 rounded-full bg-black/80 backdrop-blur-xl border border-white/15 font-mono text-[9px] sm:text-[10px] text-white/85 shadow-2xl">
            <span className="flex items-center gap-1.5 text-[#fbbf24]">
              <Compass className="w-3.5 h-3.5" />
              {enteredSpace ? 'ZONE LOCKED' : 'INFINITE DRIFT'}
            </span>
            <span className="text-white/20">|</span>
            <span>WASD pan</span>
            <span>· ↑↓ zoom</span>
            <span className="hidden sm:inline">· CURSOR steer</span>
            <div className="flex items-center gap-1 ml-1">
              <button
                type="button"
                onClick={() => {
                  velRef.current.vz -= 950
                  camRef.current.z -= 320
                }}
                className="px-2 py-0.5 rounded bg-white/10 hover:bg-[#ef4444] transition-colors"
                aria-label="Zoom out"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => {
                  velRef.current.vz += 950
                  camRef.current.z += 320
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
          2. OCTAGONAL PHOTO ARCHIVE GRID (Sorted Newest-First + Color-Coded Tags)
      ══════════════════════════════════════════════════════════════════ */}
      <section className="py-14 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#fbbf24] mb-1.5">
                VISUAL RECORD • LATEST FIRST • HOVER TO COLORIZE
              </div>
              <h2 className="font-['Montserrat'] font-black uppercase text-2xl sm:text-4xl text-[#F4F1EA]">
                Event &amp; Club Frames
              </h2>
            </div>

            <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
              {tabs.map((t) => (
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
          3. TORN POSTAGE STAMP POPUP CARD + YELLOW ACTION BUTTON
      ══════════════════════════════════════════════════════════════════ */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[200] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, rotate: -1 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 260, damping: 22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full max-h-[92dvh] overflow-y-auto bg-[#EFE3C8] text-[#111318] p-4 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
            style={{
              clipPath:
                'polygon(0% 8px, 3% 0%, 6% 8px, 9% 0%, 12% 8px, 15% 0%, 18% 8px, 21% 0%, 24% 8px, 27% 0%, 30% 8px, 33% 0%, 36% 8px, 39% 0%, 42% 8px, 45% 0%, 48% 8px, 51% 0%, 54% 8px, 57% 0%, 60% 8px, 63% 0%, 66% 8px, 69% 0%, 72% 8px, 75% 0%, 78% 8px, 81% 0%, 84% 8px, 87% 0%, 90% 8px, 93% 0%, 96% 8px, 100% 0%, 100% 96%, 97% 100%, 94% 96%, 91% 100%, 88% 96%, 85% 100%, 82% 96%, 79% 100%, 76% 96%, 73% 100%, 70% 96%, 67% 100%, 64% 96%, 61% 100%, 58% 96%, 55% 100%, 52% 96%, 49% 100%, 46% 96%, 43% 100%, 40% 96%, 37% 100%, 34% 96%, 31% 100%, 28% 96%, 25% 100%, 22% 96%, 19% 100%, 16% 96%, 13% 100%, 10% 96%, 7% 100%, 4% 96%, 0% 100%)',
            }}
          >
            {/* Header matching Torn Stamp ("CODE DYNAMOS // CMRU") */}
            <div className="flex items-start justify-between gap-4 mb-3 px-1">
              <div
                className={`font-['Outfit'] font-black uppercase text-2xl sm:text-4xl tracking-tight leading-none ${
                  getCategoryColor(lightbox.tag).textLightBg
                }`}
              >
                {lightbox.tag}
              </div>
              <div className="flex items-start gap-3">
                <div className="text-right font-serif text-xs sm:text-sm font-bold leading-tight text-[#111318]">
                  <div>CODE</div>
                  <div>DYNAMOS</div>
                </div>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="w-8 h-8 rounded-full border border-[#111318]/25 bg-[#111318]/10 hover:bg-[#b91c1c] hover:text-white flex items-center justify-center transition-colors shrink-0"
                  aria-label="Close stamp"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Inset Vivid Full-Color Photo + Bottom-Right Yellow Capsule Action Button */}
            <div className="relative bg-[#07090d] overflow-hidden border border-[#111318]/20">
              <img
                src={lightbox.img}
                alt={lightbox.label}
                className="logo-color w-full max-h-[60vh] object-contain mx-auto"
              />
              <div className="absolute top-3 left-3 px-3 py-1 rounded bg-black/75 backdrop-blur-sm text-white font-['Montserrat'] font-bold text-xs">
                {lightbox.eventTitle || lightbox.label}
              </div>

              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {safeExternalUrl(lightbox.driveUrl) ? (
                  <a
                    href={safeExternalUrl(lightbox.driveUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 bg-[#facc15] hover:bg-[#eab308] text-[#111318] font-['Outfit'] font-black text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg shadow-lg transition-all"
                  >
                    <span>OPEN DRIVE</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => setLightbox(null)}
                    className="inline-flex items-center gap-1.5 bg-[#facc15] hover:bg-[#eab308] text-[#111318] font-['Outfit'] font-black text-xs uppercase tracking-wider px-5 py-2.5 rounded-lg shadow-lg transition-all"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>CLOSE STAMP</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Caption + Date / Year Stamp */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 font-mono text-xs uppercase tracking-wider text-[#111318]/85">
              <span className="font-bold">{lightbox.label}</span>
              <span className={`font-black ${getCategoryColor(lightbox.tag).textLightBg}`}>
                {lightbox.date || lightbox.year}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </PublicLayout>
  )
}

export default GalleryPage
