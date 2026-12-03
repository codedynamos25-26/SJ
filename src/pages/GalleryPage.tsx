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
 * Four distinct editorial archival photo frame silhouettes around each gallery image
 * while maintaining Grayscale default -> Full Color on hover.
 */
function VariedPhotoFrame({
  photo,
  index,
  onClick,
}: {
  photo: GalleryPhoto
  index: number
  onClick: () => void
}) {
  const variant = index % 4

  // Variant 0: Torn Deckle-Edge Parchment Stamp Frame
  if (variant === 0) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{ y: -6, rotate: -0.7 }}
        transition={{ duration: 0.35 }}
        onClick={onClick}
        className="group cursor-pointer relative bg-[#EFE3C8] text-[#111318] p-3.5 shadow-[0_18px_45px_rgba(0,0,0,0.72)]"
        style={{
          clipPath:
            'polygon(0% 5px, 4% 0%, 8% 5px, 12% 0%, 16% 5px, 20% 0%, 24% 5px, 28% 0%, 32% 5px, 36% 0%, 40% 5px, 44% 0%, 48% 5px, 52% 0%, 56% 5px, 60% 0%, 64% 5px, 68% 0%, 72% 5px, 76% 0%, 80% 5px, 84% 0%, 88% 5px, 92% 0%, 96% 5px, 100% 0%, 100% 95%, 96% 100%, 92% 95%, 88% 100%, 84% 95%, 80% 100%, 76% 95%, 72% 100%, 68% 95%, 64% 100%, 60% 95%, 56% 100%, 52% 95%, 48% 100%, 44% 95%, 40% 100%, 36% 95%, 32% 100%, 28% 95%, 24% 100%, 20% 95%, 16% 100%, 12% 95%, 8% 100%, 4% 95%, 0% 100%)',
        }}
      >
        <div className="flex items-baseline justify-between mb-2 px-1">
          <span className="font-['Outfit'] font-black uppercase text-sm text-[#b91c1c] truncate">
            {photo.tag}
          </span>
          <span className="font-mono text-[8.5px] font-bold text-[#111318]/65">{photo.year}</span>
        </div>
        <div className="aspect-[4/3] overflow-hidden bg-[#07090d] border border-[#111318]/20">
          <img
            src={photo.img}
            alt={photo.label}
            className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700"
          />
        </div>
        <div className="pt-2.5 flex items-center justify-between gap-2 px-1">
          <span className="font-['Montserrat'] font-bold text-xs text-[#111318] truncate">
            {photo.label}
          </span>
          <span className="px-2 py-0.5 rounded bg-[#facc15] text-[#111318] font-mono font-bold text-[8px] uppercase">
            OPEN
          </span>
        </div>
      </motion.div>
    )
  }

  // Variant 1: Dome Arch Museum Frame
  if (variant === 1) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{ y: -6 }}
        transition={{ duration: 0.35 }}
        onClick={onClick}
        className="group cursor-pointer relative rounded-t-[70px] rounded-b-2xl border-2 border-[#fbbf24]/55 bg-[#0e1018] p-3 shadow-[0_18px_45px_rgba(0,0,0,0.75)] hover:border-[#fbbf24] transition-colors"
      >
        <div className="aspect-[4/3] rounded-t-[58px] rounded-b-lg overflow-hidden bg-[#07090d] border border-white/10">
          <img
            src={photo.img}
            alt={photo.label}
            className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700"
          />
        </div>
        <div className="pt-3 px-1 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-mono text-[8.5px] uppercase text-[#fbbf24]">{photo.tag} • {photo.year}</div>
            <h3 className="font-['Montserrat'] font-bold text-xs sm:text-sm text-[#F4F1EA] truncate mt-0.5">
              {photo.label}
            </h3>
          </div>
          <ExternalLink className="w-3.5 h-3.5 text-white/50 group-hover:text-[#fbbf24] shrink-0" />
        </div>
      </motion.div>
    )
  }

  // Variant 2: Octagonal Cyber Steel Cutout Frame
  if (variant === 2) {
    return (
      <motion.div
        layout
        initial={{ opacity: 0, y: 18, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        whileHover={{ y: -6 }}
        transition={{ duration: 0.35 }}
        onClick={onClick}
        className="group cursor-pointer relative p-[1.5px] bg-gradient-to-br from-[#ef4444] via-white/25 to-[#fbbf24]"
        style={{
          clipPath: 'polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px)',
        }}
      >
        <div
          className="bg-[#0a0c12] p-3 h-full flex flex-col"
          style={{
            clipPath: 'polygon(17px 0, 100% 0, 100% calc(100% - 17px), calc(100% - 17px) 100%, 0 100%, 0 17px)',
          }}
        >
          <div className="aspect-[4/3] overflow-hidden bg-[#07090d]">
            <img
              src={photo.img}
              alt={photo.label}
              className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700"
            />
          </div>
          <div className="pt-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[8.5px] uppercase text-[#ef4444]">{photo.tag} // {photo.year}</div>
              <h3 className="font-['Montserrat'] font-bold text-xs sm:text-sm text-[#F4F1EA] truncate mt-0.5">
                {photo.label}
              </h3>
            </div>
            <span className="w-2 h-2 rounded-full bg-[#ef4444] shrink-0" />
          </div>
        </div>
      </motion.div>
    )
  }

  // Variant 3: Gallery Polaroid Slate Frame with Top Strip
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -6, rotate: 0.7 }}
      transition={{ duration: 0.35 }}
      onClick={onClick}
      className="group cursor-pointer relative rounded-xl bg-[#F4F1EA] text-[#111318] p-3 pb-4 shadow-[0_18px_45px_rgba(0,0,0,0.75)]"
    >
      <div className="aspect-[4/3] overflow-hidden bg-[#07090d] border border-black/15">
        <img
          src={photo.img}
          alt={photo.label}
          className="logo-color w-full h-full object-cover grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700"
        />
      </div>
      <div className="pt-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="font-mono text-[8.5px] font-bold uppercase text-[#dc2626]">
            {photo.tag} • {photo.year}
          </div>
          <h3 className="font-['Montserrat'] font-black text-xs sm:text-sm text-[#111318] truncate mt-0.5">
            {photo.label}
          </h3>
        </div>
        <span className="px-2 py-0.5 rounded bg-[#111318] text-[#F4F1EA] font-mono text-[8px] uppercase">
          VIEW
        </span>
      </div>
    </motion.div>
  )
}

const GalleryPage = () => {
  const [tab, setTab] = useState<Tab>('All')
  const [lightbox, setLightbox] = useState<GalleryPhoto | null>(null)

  const spatialSectionRef = useRef<HTMLElement | null>(null)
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

  // Render bright moving central portal nebula + 3D parallax starfield synced with camera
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

    const stars = Array.from({ length: 160 }, (_, i) => ({
      x: (((i * 7919) % 2200) - 1100),
      y: (((i * 6271) % 1400) - 700),
      z: (i * 193) % 2000,
      size: 0.9 + (i % 3) * 0.8,
      warm: i % 3 !== 0,
    }))

    let prev = startMs
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prev) * 0.001))
      const tSec = (now - startMs) * 0.001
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

      ctx.fillStyle = '#05060a'
      ctx.fillRect(0, 0, w, h)

      // Bright moving central luminous core (golden-amber + crimson radiance pulsing softly)
      const coreX = w * 0.5 + Math.sin(tSec * 0.65) * 42
      const coreY = h * 0.48 + Math.cos(tSec * 0.52) * 28
      const pulse = 1 + 0.14 * Math.sin(tSec * 1.8)

      const coreGlow = ctx.createRadialGradient(
        coreX,
        coreY,
        8,
        coreX,
        coreY,
        w * 0.36 * pulse,
      )
      coreGlow.addColorStop(0, 'rgba(254, 240, 138, 0.38)')
      coreGlow.addColorStop(0.24, 'rgba(245, 158, 11, 0.25)')
      coreGlow.addColorStop(0.55, 'rgba(220, 38, 38, 0.16)')
      coreGlow.addColorStop(1, 'rgba(5, 6, 10, 0)')
      ctx.fillStyle = coreGlow
      ctx.fillRect(0, 0, w, h)

      // Concentric expanding depth portal rings radiating out from the bright center
      for (let rIdx = 0; rIdx < 3; rIdx++) {
        const ringPhase = ((tSec * 0.28 + rIdx / 3) % 1)
        const radius = ringPhase * Math.max(w, h) * 0.48
        const ringAlpha = (1 - ringPhase) * 0.22
        ctx.strokeStyle = `rgba(251, 191, 36, ${ringAlpha})`
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.arc(coreX, coreY, radius, 0, Math.PI * 2)
        ctx.stroke()
      }

      // Perspective endless star & warm dust field
      for (let i = 0; i < stars.length; i++) {
        const st = stars[i]
        const sx = modSigned(st.x - cx * 0.45, 2200)
        const sy = modSigned(st.y - cy * 0.45, 1400)
        const sz = modPos(st.z - cz * 0.65, 2000)
        const p = 680 / Math.max(80, sz)
        const px = w / 2 + sx * p
        const py = h / 2 + sy * p
        if (px < -10 || px > w + 10 || py < -10 || py > h + 10) continue
        const alpha = Math.min(0.92, Math.max(0.12, (1 - sz / 2000) * 0.95))
        ctx.fillStyle = st.warm
          ? `rgba(251, 191, 36, ${alpha})`
          : `rgba(244, 241, 234, ${alpha * 0.85})`
        ctx.beginPath()
        ctx.arc(px, py, st.size * Math.min(2.4, p), 0, Math.PI * 2)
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

  // Non-passive native wheel listener: zooms ONLY inside Infinity zone without scrolling page down!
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

  return (
    <PublicLayout>
      {/* ══════════════════════════════════════════════════════════════════
          1. ISOLATED INFINITE 3D SPATIAL GALLERY
             - isolated z-index so Explore Menu always stays cleanly on top
             - non-passive wheel lock when Entered so page never scrolls during zoom
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={spatialSectionRef}
        className={`overflow-hidden border-b border-white/10 select-none ${
          enteredSpace
            ? 'fixed inset-0 z-[85] h-screen bg-[#05060a]'
            : 'relative isolate z-10 h-[82vh] min-h-[580px] max-h-[840px] bg-[#05060a]'
        }`}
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
        {/* Bright Center Moving Portal Canvas */}
        <canvas
          ref={bgCanvasRef}
          className="absolute inset-0 w-full h-full block pointer-events-none"
        />

        {/* Intro Animated GALLERY Font: starts centered in the bright zoom -> glides smoothly up */}
        <motion.div
          initial={{ top: '44%', scale: 1.55, opacity: 1 }}
          animate={{ top: '1.15rem', scale: 0.78, opacity: 0.92 }}
          transition={{ duration: 1.35, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 text-center"
        >
          <span className="font-['Montserrat'] font-black uppercase tracking-[0.28em] text-3xl sm:text-5xl text-[#F4F1EA] drop-shadow-[0_0_32px_rgba(251,191,36,0.65)]">
            GALLERY
          </span>
        </motion.div>

        {/* Subtle Perimeter Vignette */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at center, transparent 42%, rgba(4,5,8,0.88) 100%)',
          }}
        />

        {/* Endless Modulo-Wrapped 3D Spatial Photo Tiles (confined inside isolate z-10) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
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
                className="pointer-events-auto absolute w-48 sm:w-56 rounded-xl overflow-hidden border border-white/20 bg-[#0c0f17]/95 shadow-[0_24px_60px_rgba(0,0,0,0.88)] cursor-pointer group hover:border-[#fbbf24] transition-colors"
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

        {/* Bottom-Center Docked Controls + Enter / Exit Button (clears bottom Explore trigger) */}
        <div className="absolute bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2.5 w-full max-w-2xl px-4">
          {/* Compact Interactive HUD Pill */}
          <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-1.5 rounded-full bg-black/75 backdrop-blur-xl border border-white/15 font-mono text-[10px] text-white/80 shadow-2xl">
            <span className="flex items-center gap-1.5 text-[#fbbf24]">
              <Compass className="w-3.5 h-3.5" />
              {enteredSpace ? 'ZONE LOCKED' : 'INFINITE DRIFT'}
            </span>
            <span className="text-white/20">|</span>
            <span>DRAG pan</span>
            <span className="hidden sm:inline">· W A S D</span>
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

          {/* Dedicated Bottom-Center Enter / Exit Button */}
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
          2. VARIED ARTISTIC PICTURE FRAMES GRID (Grayscale -> Full Color)
      ══════════════════════════════════════════════════════════════════ */}
      <section className="py-14 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-10">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#fbbf24] mb-1.5">
                CURATED SNAPSHOTS • HOVER TO COLORIZE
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

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-7 items-center">
            {filtered.map((p, idx) => (
              <VariedPhotoFrame
                key={p.id}
                photo={p}
                index={idx}
                onClick={() => setLightbox(p)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          3. TORN POSTAGE STAMP POPUP CARD + YELLOW ACTION BUTTON (Reference Img 1)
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
            className="relative max-w-3xl w-full bg-[#EFE3C8] text-[#111318] p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.85)]"
            style={{
              clipPath:
                'polygon(0% 8px, 3% 0%, 6% 8px, 9% 0%, 12% 8px, 15% 0%, 18% 8px, 21% 0%, 24% 8px, 27% 0%, 30% 8px, 33% 0%, 36% 8px, 39% 0%, 42% 8px, 45% 0%, 48% 8px, 51% 0%, 54% 8px, 57% 0%, 60% 8px, 63% 0%, 66% 8px, 69% 0%, 72% 8px, 75% 0%, 78% 8px, 81% 0%, 84% 8px, 87% 0%, 90% 8px, 93% 0%, 96% 8px, 100% 0%, 100% 96%, 97% 100%, 94% 96%, 91% 100%, 88% 96%, 85% 100%, 82% 96%, 79% 100%, 76% 96%, 73% 100%, 70% 96%, 67% 100%, 64% 96%, 61% 100%, 58% 96%, 55% 100%, 52% 96%, 49% 100%, 46% 96%, 43% 100%, 40% 96%, 37% 100%, 34% 96%, 31% 100%, 28% 96%, 25% 100%, 22% 96%, 19% 100%, 16% 96%, 13% 100%, 10% 96%, 7% 100%, 4% 96%, 0% 100%)',
            }}
          >
            {/* Header matching Torn Stamp Reference ("CODE DYNAMOS // CMRU INDIA") */}
            <div className="flex items-start justify-between gap-4 mb-3 px-1">
              <div className="font-['Outfit'] font-black uppercase text-3xl sm:text-5xl tracking-tight leading-none text-[#b91c1c]">
                {lightbox.tag}
              </div>
              <div className="text-right font-serif text-xs sm:text-sm font-bold leading-tight text-[#111318]">
                <div>CODE</div>
                <div>DYNAMOS</div>
              </div>
            </div>

            {/* Inset Vivid Full-Color Photo + Bottom-Right Yellow Capsule Action Button */}
            <div className="relative bg-[#07090d] overflow-hidden border border-[#111318]/20">
              <img
                src={lightbox.img}
                alt={lightbox.label}
                className="logo-color w-full max-h-[62vh] object-contain mx-auto"
              />
              <div className="absolute top-3 left-3 px-3 py-1 rounded bg-black/70 backdrop-blur-sm text-white font-['Montserrat'] font-bold text-xs">
                {lightbox.eventTitle || lightbox.label}
              </div>

              {/* Warm Yellow Pill Action Button matching Reference REGISTER button */}
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {lightbox.driveUrl ? (
                  <a
                    href={lightbox.driveUrl}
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

            {/* Bottom Caption + Sideways Year Stamp */}
            <div className="mt-3 flex items-center justify-between px-1 font-mono text-xs uppercase tracking-wider text-[#111318]/80">
              <span className="font-bold">{lightbox.label}</span>
              <span className="font-black text-[#b91c1c]">{lightbox.year}</span>
            </div>
          </motion.div>
        </div>
      )}
    </PublicLayout>
  )
}

export default GalleryPage
