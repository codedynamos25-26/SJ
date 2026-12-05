import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useInView, useMotionValue, useSpring } from 'framer-motion'
import { Mail, MapPin, RotateCcw } from 'lucide-react'
import footerCyberImg from '../../assets/footer-cyber.png'
import cmruLogo from '../../assets/cmru-official.png'
import logoImg from '../../assets/logo.jpeg'

interface CyberFooterProps {
  isAuthenticated: boolean
  isAdmin?: boolean
}

type KeyKind = 'typewriter' | 'mechanical' | 'laptop' | 'artisan'

interface KeyDef {
  id: string
  char: string
  kind: KeyKind
  bg: string
  skirt: string
  text: string
  sub: string
  startX: number
  dropY: number
  landX: number
  landY: number
  startRot: number
  restRot: number
}

// Each key drops straight down from near the samurai hero's head, bouncing into random scattered angles
const KEYCAPS: KeyDef[] = [
  { id: 'c', char: 'C', kind: 'typewriter', bg: '#F4F1EA', skirt: '#92400e', text: '#111318', sub: 'ESC', startX: 160, dropY: -440, landX: -28, landY: 16, startRot: -48, restRot: -15 },
  { id: 'o1', char: 'O', kind: 'mechanical', bg: '#dc2626', skirt: '#7f1d1d', text: '#ffffff', sub: '01', startX: 110, dropY: -475, landX: 14, landY: -12, startRot: 36, restRot: 12 },
  { id: 'd1', char: 'D', kind: 'laptop', bg: '#181c26', skirt: '#090b10', text: '#F4F1EA', sub: 'ALT', startX: 70, dropY: -430, landX: -14, landY: 22, startRot: -25, restRot: -9 },
  { id: 'e', char: 'E', kind: 'artisan', bg: '#f59e0b', skirt: '#92400e', text: '#090b10', sub: '04', startX: 35, dropY: -490, landX: 18, landY: 4, startRot: 44, restRot: 17 },
  { id: 'sp', char: 'SPACE', kind: 'laptop', bg: '#131722', skirt: '#07090d', text: '#ef4444', sub: 'CMRU', startX: 10, dropY: -415, landX: -8, landY: 18, startRot: -14, restRot: -4 },
  { id: 'd2', char: 'D', kind: 'mechanical', bg: '#F4F1EA', skirt: '#a8a29e', text: '#111318', sub: '05', startX: -15, dropY: -465, landX: 22, landY: -14, startRot: 32, restRot: -13 },
  { id: 'y', char: 'Y', kind: 'typewriter', bg: '#141720', skirt: '#d97706', text: '#fbbf24', sub: '06', startX: -45, dropY: -450, landX: -20, landY: 12, startRot: -38, restRot: 14 },
  { id: 'n', char: 'N', kind: 'mechanical', bg: '#2563eb', skirt: '#1e3a8a', text: '#ffffff', sub: '07', startX: -75, dropY: -485, landX: 16, landY: 24, startRot: 28, restRot: -10 },
  { id: 'a', char: 'A', kind: 'artisan', bg: '#e11d48', skirt: '#881337', text: '#ffffff', sub: '08', startX: -110, dropY: -435, landX: -22, landY: -8, startRot: -29, restRot: 18 },
  { id: 'm', char: 'M', kind: 'laptop', bg: '#1e2432', skirt: '#090b10', text: '#fbbf24', sub: 'FN', startX: -145, dropY: -470, landX: 18, landY: 16, startRot: 40, restRot: -8 },
  { id: 'o2', char: 'O', kind: 'typewriter', bg: '#991b1b', skirt: '#fbbf24', text: '#F4F1EA', sub: '10', startX: -175, dropY: -455, landX: -12, landY: -10, startRot: -24, restRot: 11 },
  { id: 's', char: 'S', kind: 'mechanical', bg: '#F4F1EA', skirt: '#78716c', text: '#111318', sub: '11', startX: -210, dropY: -500, landX: 26, landY: 19, startRot: 46, restRot: -16 },
]

function playKeyClick(kind: KeyKind) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = kind === 'typewriter' ? 'triangle' : kind === 'mechanical' ? 'square' : 'sine'
    const baseFreq = kind === 'typewriter' ? 420 : kind === 'mechanical' ? 240 : 520
    osc.frequency.setValueAtTime(baseFreq, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.045)
    gain.gain.setValueAtTime(0.06, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.055)
    setTimeout(() => ctx.close().catch(() => {}), 120)
  } catch {
    // Ignore blocked audio contexts cleanly
  }
}

const CyberFooter = ({ isAuthenticated, isAdmin }: CyberFooterProps) => {
  const footerBoxRef = useRef<HTMLDivElement | null>(null)
  const keysRef = useRef<HTMLDivElement | null>(null)
  const keysInView = useInView(keysRef, { once: true, amount: 0.15 })
  const [layoutVersion, setLayoutVersion] = useState(0)

  // Subtle GPU-composited cursor parallax for Cyber Samurai Sentinel centerpiece
  const rawSentinelX = useMotionValue(0)
  const rawSentinelY = useMotionValue(0)
  const rawSentinelTilt = useMotionValue(0)
  const sentinelX = useSpring(rawSentinelX, { stiffness: 140, damping: 20, mass: 0.4 })
  const sentinelY = useSpring(rawSentinelY, { stiffness: 140, damping: 20, mass: 0.4 })
  const sentinelTilt = useSpring(rawSentinelTilt, { stiffness: 140, damping: 20, mass: 0.4 })

  const handleSentinelMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    rawSentinelX.set(nx * 14)
    rawSentinelY.set(ny * 10)
    rawSentinelTilt.set(nx * 2.5)
  }

  const handleSentinelLeave = () => {
    rawSentinelX.set(0)
    rawSentinelY.set(0)
    rawSentinelTilt.set(0)
  }

  return (
    <footer
      onMouseMove={handleSentinelMove}
      onMouseLeave={handleSentinelLeave}
      className="relative text-white p-2.5 sm:p-4 md:p-5 overflow-hidden select-none"
      style={{
        background:
          'linear-gradient(135deg, #450a0a 0%, #991b1b 38%, #dc2626 65%, #7f1d1d 100%)',
      }}
    >
      {/* Subtle Industrial Hatch Texture on Outer Frame */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#07090d 1px, transparent 1px)',
          backgroundSize: '14px 14px',
        }}
      />

      {/* Geometric Chamfered & Top-Notched Obsidian Box (Homepage Palette) */}
      <div
        ref={footerBoxRef}
        className="relative bg-[#07090d] overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        style={{
          clipPath:
            'polygon(0% 34px, 28px 14px, 34% 14px, 36.5% 0%, 63.5% 0%, 66% 14px, calc(100% - 28px) 14px, 100% 34px, 100% calc(100% - 34px), calc(100% - 34px) 100%, 34px 100%, 0% calc(100% - 34px))',
        }}
      >
        {/* Subtle Crimson & Amber Obsidian Grid */}
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(239,68,68,0.4) 1px, transparent 1px), linear-gradient(90deg, rgba(251,191,36,0.28) 1px, transparent 1px)',
            backgroundSize: '42px 42px',
          }}
        />
        <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[540px] h-[280px] rounded-full bg-[#dc2626]/12 blur-[120px] pointer-events-none" />

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-10 md:px-14 pt-10 md:pt-12 pb-24 sm:pb-20">
          {/* Top Notch Tag */}
          <div className="flex justify-center mb-6 md:mb-4">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/[0.04] border border-white/10 font-mono text-[9.5px] uppercase tracking-[0.28em] text-[#F4F1EA]/80">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse" />
              CMRU // TECH ARENA SYSTEM
            </div>
          </div>

          {/* 3-Column Editorial + Cyber Samurai Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-end">
            {/* Left Column: Title, CMRU Logo & Explore Navigation */}
            <div className="lg:col-span-4 space-y-5">
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <img
                    src={logoImg}
                    alt="Code Dynamos"
                    className="h-12 w-12 rounded-xl object-cover border border-white/20 logo-color shadow-lg"
                  />
                  <h2 className="font-['Montserrat'] font-black text-2xl sm:text-3xl md:text-4xl uppercase tracking-tight text-[#F4F1EA] leading-none">
                    CODE DYNAMOS
                  </h2>
                </div>

                {/* Official CMR University Logo Badge */}
                <a
                  href="https://cmr.edu.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 bg-[#F4F1EA] px-3 py-1.5 rounded-xl border border-white/20 hover:brightness-105 transition-all shadow-md"
                >
                  <img
                    src={cmruLogo}
                    alt="CMR University"
                    className="h-7 w-auto object-contain logo-color"
                  />
                </a>
              </div>

              <div className="border-t border-white/15 pt-5">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-[#fbbf24] mb-3.5">
                  EXPLORE
                </div>
                <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 text-xs sm:text-[13px] font-medium text-[#F4F1EA]/80">
                  <Link to="/" className="hover:text-[#ef4444] transition-colors">
                    Home
                  </Link>
                  <Link to="/team" className="hover:text-[#ef4444] transition-colors">
                    Team
                  </Link>
                  <Link to="/events" className="hover:text-[#ef4444] transition-colors">
                    Events
                  </Link>
                  <Link to="/gallery" className="hover:text-[#ef4444] transition-colors">
                    Gallery
                  </Link>
                  <Link to="/challenges" className="hover:text-[#ef4444] transition-colors">
                    Challenges
                  </Link>
                  <Link to="/leaderboard" className="hover:text-[#ef4444] transition-colors">
                    Ranks
                  </Link>
                  <Link to="/projects" className="hover:text-[#ef4444] transition-colors">
                    Projects
                  </Link>
                  <Link
                    to={isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/signup'}
                    className="text-[#fbbf24] hover:text-white transition-colors font-bold"
                  >
                    {isAuthenticated ? (isAdmin ? 'Admin Panel' : 'Profile') : 'Join Club'}
                  </Link>
                </div>
              </div>
            </div>

            {/* Centerpiece: Custom Cyber Samurai Sentinel with slight cursor parallax */}
            <div className="lg:col-span-4 flex flex-col items-center justify-end relative">
              <div className="relative flex justify-center items-end">
                <div className="absolute bottom-6 w-60 h-60 rounded-full bg-[#dc2626]/20 blur-3xl pointer-events-none" />
                <motion.img
                  src={footerCyberImg}
                  alt="Code Dynamos Cyber Samurai Sentinel"
                  style={{
                    x: sentinelX,
                    y: sentinelY,
                    rotate: sentinelTilt,
                  }}
                  className="logo-color relative z-10 h-64 sm:h-72 md:h-[320px] w-auto object-contain drop-shadow-[0_20px_42px_rgba(0,0,0,0.9)] will-change-transform"
                />
              </div>
            </div>

            {/* Right Column: Contact, Google Maps Location Link & Socials */}
            <div className="lg:col-span-4 flex flex-col lg:items-end lg:text-right space-y-5">
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-[0.28em] text-[#fbbf24] mb-2">
                  GET IN TOUCH
                </div>
                <div>
                  <a
                    href="mailto:codedynamos25@gmail.com"
                    className="inline-flex items-center gap-2 text-sm font-medium text-[#F4F1EA]/90 hover:text-[#fbbf24] transition-colors"
                  >
                    <Mail className="w-4 h-4 text-[#ef4444]" />
                    codedynamos25@gmail.com
                  </a>
                </div>
                <div>
                  <a
                    href="https://maps.google.com/?q=CMR+University+Lakeside+Campus+Bengaluru"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[#F4F1EA]/70 hover:text-[#fbbf24] underline decoration-white/25 underline-offset-4 transition-colors"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#ef4444] shrink-0" />
                    <span>CMRU Lakeside Campus, Bengaluru ↗</span>
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <a
                  href="https://www.linkedin.com/company/code-dynamos-cmru"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className="w-10 h-10 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center hover:border-[#fbbf24] hover:bg-[#fbbf24]/10 transition-all"
                >
                  <svg className="w-4 h-4 fill-white/75" viewBox="0 0 24 24">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                </a>
                <a
                  href="https://www.instagram.com/codingclub_cmru/"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center hover:border-[#ef4444] hover:bg-[#ef4444]/10 transition-all"
                >
                  <svg className="w-4 h-4 fill-white/75" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </a>
                <a
                  href="https://chat.whatsapp.com/LTKMAbnTHqp0vhggJY0nBn"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="w-10 h-10 rounded-lg border border-white/15 bg-white/5 flex items-center justify-center hover:border-[#25D366] hover:bg-[#25D366]/10 transition-all"
                >
                  <svg className="w-4 h-4 fill-white/75" viewBox="0 0 24 24">
                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                  </svg>
                </a>
              </div>

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/developers"
                  className="group relative inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#fbbf24]/50 bg-[#fbbf24]/10 hover:bg-[#fbbf24] hover:text-[#07090d] text-xs font-bold text-[#fbbf24] transition-all overflow-visible"
                >
                  {/* Full Batman Bat-Signal UI Card on Hover */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-52 opacity-0 scale-90 translate-y-2 group-hover:opacity-100 group-hover:scale-100 group-hover:translate-y-0 transition-all duration-300 z-30 rounded-2xl bg-[#07090d]/95 border border-[#fbbf24]/60 p-3 shadow-[0_0_36px_rgba(251,191,36,0.45)] flex flex-col items-center text-center gap-1.5"
                  >
                    <div className="w-12 h-8 rounded-full bg-[#fbbf24]/15 border border-[#fbbf24]/40 flex items-center justify-center shadow-[0_0_16px_rgba(251,191,36,0.4)]">
                      <svg viewBox="0 0 64 32" className="w-9 h-5 fill-[#fbbf24]" aria-hidden="true">
                        <path d="M32 28c-3-6-8-10-15-9 3-4 2-9-2-13 5 1 9 4 11 8 1-4 3-7 6-10 3 3 5 6 6 10 2-4 6-7 11-8-4 4-5 9-2 13-7-1-12 3-15 9z" />
                      </svg>
                    </div>
                    <span className="font-['Orbitron'] text-[10px] font-black uppercase tracking-[0.2em] text-[#fbbf24]">
                      GOTHAM // ARCHITECTS
                    </span>
                    <span className="font-mono text-[8.5px] uppercase tracking-widest text-white/60">
                      Meet The Builders →
                    </span>
                  </div>
                  <span>Meet Our Developers</span>
                </Link>
              </div>
            </div>
          </div>

          {/* Compact Falling Bouncy & Freely Movable Keys (dropping from sentinel head height) */}
          <div className="mt-3 pt-2 border-t border-white/10">
            <div className="flex justify-end mb-1">
              <button
                type="button"
                onClick={() => setLayoutVersion((v) => v + 1)}
                className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-white/45 hover:text-[#fbbf24] transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>

            <div
              key={layoutVersion}
              ref={keysRef}
              className="relative flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 md:gap-4 min-h-[112px] py-2 px-2"
            >
              {KEYCAPS.map((k, idx) => {
                const isSpace = k.char === 'SPACE'
                const isTypewriter = k.kind === 'typewriter'
                const isLaptop = k.kind === 'laptop'
                const isArtisan = k.kind === 'artisan'

                return (
                  <motion.div
                    key={k.id}
                    initial={{ x: k.startX, y: k.dropY, opacity: 0, rotate: k.startRot }}
                    animate={
                      keysInView
                        ? { x: k.landX, y: k.landY, opacity: 1, rotate: k.restRot }
                        : { x: k.startX, y: k.dropY, opacity: 0, rotate: k.startRot }
                    }
                    transition={{
                      type: 'spring',
                      stiffness: 185,
                      damping: 7.8,
                      mass: 1.05,
                      delay: (idx % 5) * 0.065 + Math.floor(idx / 5) * 0.04,
                    }}
                  >
                    <motion.div
                      role="button"
                      tabIndex={0}
                      aria-label={`Freely movable ${k.kind} key ${k.char}`}
                      drag
                      dragConstraints={footerBoxRef}
                      dragElastic={0.35}
                      dragMomentum
                      whileHover={{ y: -5, scale: 1.1, zIndex: 30 }}
                      whileTap={{ y: 5, scale: 0.96 }}
                      whileDrag={{ scale: 1.18, zIndex: 60, rotate: 0 }}
                      onPointerDown={() => playKeyClick(k.kind)}
                      style={{
                        backgroundColor: k.bg,
                        borderBottomColor: k.skirt,
                        color: k.text,
                      }}
                      className={`cursor-grab active:cursor-grabbing touch-none flex items-center justify-center shadow-[0_14px_26px_rgba(0,0,0,0.65)] ${
                        isSpace
                          ? 'w-20 sm:w-28 h-12 sm:h-14 rounded-lg border border-white/15 border-b-[4px]'
                          : isTypewriter
                            ? 'w-12 sm:w-14 md:w-15 h-12 sm:h-14 md:h-15 rounded-full ring-2 ring-[#fbbf24]/80 border-2 border-[#78350f] border-b-[6px] p-1'
                            : isLaptop
                              ? 'w-12 sm:w-14 h-12 sm:h-14 rounded-md border border-white/25 border-b-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                              : isArtisan
                                ? 'w-12 sm:w-15 h-13 sm:h-15 rounded-xl border-2 border-white/30 border-b-[8px] shadow-[0_12px_28px_rgba(239,68,68,0.25)]'
                                : 'w-12 sm:w-15 h-13 sm:h-15 rounded-xl border-2 border-black/45 border-b-[8px] p-1'
                      }`}
                    >
                      <span
                        className={`w-full h-full flex flex-col items-center justify-center relative ${
                          isTypewriter
                            ? 'rounded-full border border-black/20 bg-black/[0.04]'
                            : isLaptop
                              ? 'rounded-sm px-1'
                              : 'rounded-lg border border-white/20 bg-black/[0.06]'
                        }`}
                      >
                        {!isTypewriter && (
                          <span className="font-mono text-[7px] opacity-65 self-start pl-1 leading-none">
                            {k.sub}
                          </span>
                        )}
                        <span
                          className={`font-bold leading-none ${
                            isSpace
                              ? 'font-mono text-[9px] sm:text-[10px] tracking-[0.22em]'
                              : isTypewriter
                                ? 'font-serif text-lg sm:text-xl'
                                : isLaptop
                                  ? "font-['Inter'] text-base sm:text-lg"
                                  : "font-['Space_Mono'] text-lg sm:text-xl"
                          }`}
                        >
                          {isSpace ? 'CTRL+CD' : k.char}
                        </span>
                      </span>
                    </motion.div>
                  </motion.div>
                )
              })}
            </div>

            {/* Bottom Copyright Bar */}
            <div className="mt-8 flex flex-col sm:flex-row justify-center sm:justify-between items-center gap-3 text-[10px] font-mono uppercase tracking-[0.22em] text-white/45">
              <span>© 2026 Code Dynamos — CMR University. All rights reserved.</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

export default CyberFooter
