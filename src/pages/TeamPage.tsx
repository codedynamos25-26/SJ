import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ExternalLink, X } from 'lucide-react'
import { api } from '../lib/api'
import PublicLayout from '../components/layouts/PublicLayout'
import teamBanner from '../assets/team-leadership.jpg'

interface TeamMember {
  id: string
  name: string
  role: string
  dept: string
  tier: string
  image?: string
  instagramUrl?: string
  linkedinUrl?: string
}

const FALLBACK_TEAM: TeamMember[] = [
  { id: 'f1', name: 'Dr. G. Sharmila', role: 'Faculty Coordinator', dept: 'CSE Department', tier: 'Faculty' },
  { id: 'c1', name: 'Sujal Jondhale', role: 'Co-Founder & Lead', dept: 'CSE • 2025 Batch', tier: 'Core' },
  { id: 'c2', name: 'Jayaduran T', role: 'Co-Founder & Systems', dept: 'CSE • 2025 Batch', tier: 'Core' },
  { id: 's1', name: 'Sai Niranjanaa D', role: 'Student Coordinator', dept: 'CSE • Club Operations', tier: 'Student Coordinators' },
  { id: 't1', name: 'Abhishek C K', role: 'Technical Lead', dept: 'CSE • Algorithms', tier: 'Technical' },
  { id: 't2', name: 'Sidhant Saswat', role: 'Full-Stack Lead', dept: 'CSE • Engineering', tier: 'Technical' },
  { id: 'm1', name: 'Kavin', role: 'Community Lead', dept: 'Marketing & Growth', tier: 'Marketing' },
  { id: 'cr1', name: 'Dikshith', role: 'Creative & Design Lead', dept: 'Design Studio', tier: 'Creative' },
]

const ensureAbsoluteUrl = (url?: string) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

/**
 * 3D Crimson Neon Glass Holographic Profile Card (Reference Image 1 UI)
 * Displays only genuine member details with smooth 3D tilt & neon rim lighting.
 */
function CrimsonHologramProfileCard({
  m,
  idx,
  onProfileClick,
  onImageClick,
}: {
  m: TeamMember
  idx: number
  onProfileClick: (m: TeamMember) => void
  onImageClick: (m: TeamMember) => void
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const cardRef = useRef<HTMLDivElement | null>(null)

  const initials = m.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <motion.div
      ref={cardRef}
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.3) }}
      onMouseMove={(e) => {
        const rect = cardRef.current?.getBoundingClientRect()
        if (!rect) return
        const px = (e.clientX - rect.left) / rect.width - 0.5
        const py = (e.clientY - rect.top) / rect.height - 0.5
        setTilt({ rx: -py * 10, ry: px * 10 })
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      whileHover={{ y: -6 }}
      onClick={() => onProfileClick(m)}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 0.2s ease-out',
      }}
      className="group relative cursor-pointer rounded-2xl p-[1.5px] bg-gradient-to-br from-[#ef4444] via-[#991b1b]/70 to-[#ef4444]/85 shadow-[0_0_26px_rgba(239,68,68,0.28)] hover:shadow-[0_0_46px_rgba(239,68,68,0.58)]"
    >
      {/* Translucent Dark Crimson Obsidian Glass Interior */}
      <div className="relative h-full rounded-[15px] bg-[#0a0709]/94 backdrop-blur-xl p-5 flex flex-col justify-between overflow-hidden">
        {/* Subtle Glass Grid + Moving Crimson Light Sheen on Hover */}
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(rgba(239,68,68,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(239,68,68,0.12) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
          }}
        />
        <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[#ef4444]/15 blur-2xl group-hover:bg-[#ef4444]/30 transition-colors pointer-events-none" />

        {/* Top Bar inside Hologram Card */}
        <div className="relative z-10 flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#ef4444] shadow-[0_0_8px_#ef4444]" />
            <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.22em] text-white/80">
              {m.tier === 'Operator' ? 'Member' : m.tier}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444]" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
            <span className="w-1.5 h-1.5 rounded-full bg-white/15" />
          </div>
        </div>

        {/* Center-Pop Portrait Tile + Side Info Chips (Image 1 Hologram Frame Layout) */}
        <div className="relative z-10 flex items-center gap-3.5 mb-5">
          <div className="relative w-24 h-24 sm:w-28 sm:h-28 shrink-0 rounded-xl border border-white/40 bg-[#120b0f] shadow-[0_12px_28px_rgba(239,68,68,0.3)] overflow-hidden group-hover:border-[#ef4444] group-hover:scale-105 transition-all duration-500">
            {m.image ? (
              <>
                <img
                  src={m.image}
                  alt={m.name}
                  className="logo-color w-full h-full object-cover object-top grayscale group-hover:grayscale-0 transition-all duration-700"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onImageClick(m)
                  }}
                  aria-label={`Fullscreen photo of ${m.name}`}
                  className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-md bg-black/75 border border-white/25 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 hover:border-[#ef4444] hover:text-[#ef4444] transition-all"
                >
                  <ExternalLink className="w-3 h-3" />
                </button>
              </>
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#dc2626]/25 via-[#0a0709] to-black">
                <span className="font-['Outfit'] font-black text-3xl text-[#F4F1EA]">
                  {initials}
                </span>
              </div>
            )}
          </div>

          {/* Right Stacked Real Details Badges (matching Reference 1 Side Modules) */}
          <div className="flex-1 min-w-0 space-y-2">
            <div className="rounded-lg border border-[#ef4444]/35 bg-[#ef4444]/[0.08] px-2.5 py-1.5 backdrop-blur-md">
              <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-[#fca5a5]">
                ROLE
              </div>
              <div className="font-['Outfit'] font-bold text-xs text-white truncate">
                {m.role}
              </div>
            </div>

            <div className="rounded-lg border border-white/15 bg-white/[0.04] px-2.5 py-1.5 backdrop-blur-md">
              <div className="font-mono text-[8px] uppercase tracking-[0.2em] text-white/50">
                DEPARTMENT
              </div>
              <div className="font-['Outfit'] font-semibold text-xs text-white/90 truncate">
                {m.dept}
              </div>
            </div>
          </div>
        </div>

        {/* Prominent Centered Member Name + Clean Subtitle */}
        <div className="relative z-10 text-center my-1">
          <h3 className="font-['Outfit'] font-black uppercase text-lg sm:text-xl tracking-wider text-white group-hover:text-[#fca5a5] transition-colors truncate">
            {m.name}
          </h3>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/55 truncate mt-0.5">
            {m.role} • {m.dept}
          </p>
        </div>

        {/* Bottom Neon Crimson Outlined Action Row */}
        <div className="relative z-10 mt-5 pt-3 border-t border-[#ef4444]/20 flex items-center justify-between gap-2">
          <button
            type="button"
            className="flex-1 py-2 px-3 rounded-lg border border-[#ef4444]/75 bg-[#ef4444]/10 text-[#F4F1EA] font-['Outfit'] font-bold text-[10.5px] uppercase tracking-[0.18em] group-hover:bg-[#ef4444] group-hover:text-white transition-all shadow-[0_0_16px_rgba(239,68,68,0.2)]"
          >
            View Profile
          </button>

          {(m.linkedinUrl || m.instagramUrl) && (
            <div className="flex items-center gap-1.5">
              {m.linkedinUrl && (
                <a
                  href={ensureAbsoluteUrl(m.linkedinUrl)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="w-8 h-8 rounded-lg border border-[#ef4444]/40 bg-white/[0.04] flex items-center justify-center font-mono text-[9.5px] font-bold text-white/80 hover:border-white hover:text-white transition-colors"
                  title="LinkedIn"
                >
                  IN
                </a>
              )}
              {m.instagramUrl && (
                <a
                  href={ensureAbsoluteUrl(m.instagramUrl)}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="w-8 h-8 rounded-lg border border-[#ef4444]/40 bg-white/[0.04] flex items-center justify-center font-mono text-[9.5px] font-bold text-white/80 hover:border-white hover:text-white transition-colors"
                  title="Instagram"
                >
                  IG
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}

const TeamPage = () => {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null)
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)

  const bannerRef = useRef<HTMLElement | null>(null)
  const profilesRef = useRef<HTMLElement | null>(null)
  const [lightPos, setLightPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  })

  const { data: liveTeam = [], isLoading } = useQuery<TeamMember[]>({
    queryKey: ['team'],
    retry: false,
    queryFn: () =>
      api
        .get<TeamMember[]>('/team', { timeout: 1500 })
        .then((r) => r.data)
        .catch(() => []),
  })

  const team = liveTeam.length > 0 ? liveTeam : FALLBACK_TEAM

  const CATEGORY_ORDER = [
    'Faculty',
    'Student Coordinators',
    'Core',
    'Technical',
    'Marketing',
    'Creative',
    'Operator',
  ]
  const categories = [
    'All',
    ...CATEGORY_ORDER.filter((c) => team.some((m) => m.tier === c)),
  ]

  const displayedMembers =
    activeCategory === 'All'
      ? team
      : team.filter((m) => m.tier === activeCategory)

  return (
    <PublicLayout noTopPadding>
      {/* ══════════════════════════════════════════════════════════════════
          1. FULL-SCREEN 100vh LEADERSHIP BANNER (Matches Image 2 Exact Style & Font)
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={bannerRef}
        onMouseMove={(e) => {
          const rect = bannerRef.current?.getBoundingClientRect()
          if (!rect) return
          const x = e.clientX - rect.left
          const y = e.clientY - rect.top
          setLightPos({ x, y, active: true })
        }}
        onMouseLeave={() => setLightPos((p) => ({ ...p, active: false }))}
        className="relative w-full h-screen min-h-[100dvh] overflow-hidden bg-[#1e0508] border-b border-white/10 select-none flex items-center justify-center"
      >
        {/* Full-Screen Illustrated Wall-to-Wall Crowd Artwork */}
        <img
          src={teamBanner}
          alt="Code Dynamos Team"
          className="logo-color absolute inset-0 w-full h-full object-cover object-center brightness-[0.82] contrast-115 saturate-125"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(88,10,16,0.32) 0%, rgba(28,4,8,0.72) 100%)',
          }}
        />

        {/* Subtle Warm Golden Spotlight Reveal Following Pointer Hover */}
        <div
          className="logo-color absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            opacity: lightPos.active ? 1 : 0.25,
            WebkitMaskImage: lightPos.active
              ? `radial-gradient(280px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)`
              : 'radial-gradient(340px circle at 50% 42%, rgba(0,0,0,0.75) 0%, transparent 100%)',
            maskImage: lightPos.active
              ? `radial-gradient(280px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)`
              : 'radial-gradient(340px circle at 50% 42%, rgba(0,0,0,0.75) 0%, transparent 100%)',
          }}
        >
          <img
            src={teamBanner}
            alt=""
            aria-hidden="true"
            className="logo-color w-full h-full object-cover object-center brightness-125 contrast-115 saturate-140"
          />
          <div
            className="absolute inset-0 mix-blend-screen"
            style={{
              background: lightPos.active
                ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(251,191,36,0.36) 0%, rgba(220,38,38,0.18) 55%, transparent 100%)`
                : 'radial-gradient(280px circle at 50% 42%, rgba(251,191,36,0.18) 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Centered Editorial Overlay Matching Reference 2 Fonts + Continuously Glowing Crowns */}
        <div className="relative z-20 max-w-4xl mx-auto px-6 text-center pointer-events-none">
          <div className="flex items-center justify-center gap-6 sm:gap-12 -mb-2">
            {[-6, 7].map((tilt, ci) => (
              <motion.svg
                key={ci}
                viewBox="0 0 90 50"
                className="w-16 sm:w-20 h-10 sm:h-12"
                style={{ rotate: `${tilt}deg` }}
                animate={{
                  opacity: [0.68, 1, 0.68],
                  filter: [
                    'drop-shadow(0 0 6px rgba(251,191,36,0.55))',
                    'drop-shadow(0 0 22px rgba(253,224,71,0.98))',
                    'drop-shadow(0 0 6px rgba(251,191,36,0.55))',
                  ],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 2.8,
                  delay: ci * 0.45,
                  ease: 'easeInOut',
                }}
                aria-hidden="true"
              >
                <path
                  d="M12 42 L6 14 L27 28 L45 6 L63 28 L84 14 L78 42 Z"
                  fill="none"
                  stroke="#fde047"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
                <circle cx="6" cy="12" r="2.5" fill="#fef08a" />
                <circle cx="45" cy="4" r="3" fill="#fef08a" />
                <circle cx="84" cy="12" r="2.5" fill="#fef08a" />
                <path d="M15 36 H75" stroke="#f59e0b" strokeWidth="1.5" />
              </motion.svg>
            ))}
          </div>

          <div
            className="text-5xl sm:text-7xl md:text-8xl text-white -mb-3 sm:-mb-5 drop-shadow-[0_6px_28px_rgba(0,0,0,0.88)] relative z-10"
            style={{ fontFamily: "'Dancing Script', cursive", fontWeight: 700 }}
          >
            Code Dynamos
          </div>
          <h1
            className="uppercase text-5xl sm:text-8xl md:text-[7.2rem] tracking-[0.12em] text-white leading-none drop-shadow-[0_14px_45px_rgba(0,0,0,0.95)]"
            style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 900 }}
          >
            LEADER
          </h1>
          <p
            className="uppercase tracking-[0.2em] text-xs sm:text-base md:text-lg text-[#F4F1EA] mt-3 drop-shadow"
            style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}
          >
            LEAD THE CHARGE, SHAPE THE LEGACY!
          </p>

          <div className="mt-8 pointer-events-auto">
            <button
              type="button"
              onClick={() =>
                profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#fcd34d] to-[#d97706] text-[#111318] font-['Outfit'] font-bold text-xs sm:text-sm px-8 py-3.5 rounded-full shadow-[0_0_32px_rgba(245,158,11,0.5)] hover:brightness-110 active:scale-95 transition-all"
            >
              <span>Meet Our Team</span>
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          2. TEAM PROFILE CARDS (Reference Image 1 Hologram UI)
      ══════════════════════════════════════════════════════════════════ */}
      <section ref={profilesRef} className="py-14 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#ef4444] mb-2">
                CMR UNIVERSITY • CODE DYNAMOS
              </div>
              <h2 className="font-['Montserrat'] font-black uppercase text-3xl sm:text-4xl text-[#F4F1EA]">
                Core Team &amp; Faculty
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-all ${
                    activeCategory === cat
                      ? 'bg-[#dc2626] text-white shadow-[0_0_20px_rgba(220,38,38,0.4)]'
                      : 'border border-white/15 bg-white/[0.03] text-white/65 hover:border-[#ef4444]/60 hover:text-white'
                  }`}
                >
                  {cat === 'Operator' ? 'Members' : cat}
                </button>
              ))}
            </div>
          </div>

          {isLoading && liveTeam.length === 0 && (
            <div className="mb-6 font-mono text-[10px] uppercase tracking-widest text-white/40">
              Loading team members...
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            >
              {displayedMembers.map((m, idx) => (
                <CrimsonHologramProfileCard
                  key={m.id}
                  m={m}
                  idx={idx}
                  onProfileClick={setSelectedMember}
                  onImageClick={(member) =>
                    setLightbox({
                      img: member.image!,
                      label: member.name,
                      tag: member.tier,
                      year: member.dept,
                    })
                  }
                />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Member Details Modal */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-2xl bg-[#0a0709] border-2 border-[#ef4444]/80 overflow-hidden flex flex-col md:flex-row shadow-[0_0_50px_rgba(239,68,68,0.35)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full md:w-1/2 h-72 md:h-auto bg-[#07090d] relative">
              {selectedMember.image ? (
                <img
                  src={selectedMember.image}
                  alt={selectedMember.name}
                  className="logo-color w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="font-['Outfit'] text-7xl font-black text-[#ef4444]/40">
                    {selectedMember.name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .slice(0, 2)}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full md:w-1/2 p-8 flex flex-col justify-center">
              <div className="font-mono text-[9.5px] uppercase tracking-[0.25em] text-[#fbbf24] mb-3">
                {selectedMember.tier === 'Operator' ? 'Member' : selectedMember.tier}
              </div>
              <h2 className="font-['Outfit'] text-3xl font-black uppercase text-white">
                {selectedMember.name}
              </h2>
              <p className="font-mono text-sm font-bold text-[#ef4444] uppercase tracking-wider mt-1">
                {selectedMember.role}
              </p>

              <div className="mt-6 pt-5 border-t border-white/10 space-y-4">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.26em] text-white/40">
                    Department
                  </div>
                  <div className="text-sm font-body text-white/90 mt-1">
                    {selectedMember.dept}
                  </div>
                </div>

                {(selectedMember.linkedinUrl || selectedMember.instagramUrl) && (
                  <div className="flex gap-3 pt-2">
                    {selectedMember.linkedinUrl && (
                      <a
                        href={ensureAbsoluteUrl(selectedMember.linkedinUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-lg border border-[#ef4444]/60 text-xs font-mono uppercase hover:bg-[#ef4444] hover:text-white transition-colors"
                      >
                        LinkedIn ↗
                      </a>
                    )}
                    {selectedMember.instagramUrl && (
                      <a
                        href={ensureAbsoluteUrl(selectedMember.instagramUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-lg border border-[#ef4444]/60 text-xs font-mono uppercase hover:bg-[#ef4444] hover:text-white transition-colors"
                      >
                        Instagram ↗
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Photo Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[300] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            className="absolute top-6 right-6 w-10 h-10 rounded-full border border-white/20 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444]"
            onClick={() => setLightbox(null)}
          >
            <X className="w-5 h-5" />
          </button>
          <div className="max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <img
              src={lightbox.img}
              alt={lightbox.label}
              className="logo-color w-full max-h-[82vh] object-contain mx-auto"
            />
            <div className="mt-4 flex items-center gap-4 font-mono text-xs uppercase">
              <span className="text-[#ef4444] font-bold">
                {lightbox.tag} / {lightbox.year}
              </span>
              <span className="text-white">{lightbox.label}</span>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  )
}

export default TeamPage
