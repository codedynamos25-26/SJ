import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ArrowUpRight, ExternalLink, X } from 'lucide-react'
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
  {
    id: 'f1',
    name: 'Dr. G. Sharmila',
    role: 'Faculty Coordinator',
    dept: 'CSE Department • CMRU',
    tier: 'Faculty',
    image: '/demo/member_1.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
  },
  {
    id: 'c1',
    name: 'Sujal Jondhale',
    role: 'Co-Founder & Lead',
    dept: 'CSE • 2025 Batch',
    tier: 'Core',
    image: '/demo/member_2.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 'c2',
    name: 'Jayaduran T',
    role: 'Co-Founder & Systems',
    dept: 'CSE • 2025 Batch',
    tier: 'Core',
    image: '/demo/member_3.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 's1',
    name: 'Sai Niranjanaa D',
    role: 'Student Coordinator',
    dept: 'CSE • Club Operations',
    tier: 'Student Coordinators',
    image: '/demo/member_4.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 't1',
    name: 'Abhishek C K',
    role: 'Technical Lead',
    dept: 'CSE • Algorithms',
    tier: 'Technical',
    image: '/demo/member_5.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
  },
  {
    id: 't2',
    name: 'Sidhant Saswat',
    role: 'Full-Stack Lead',
    dept: 'CSE • Engineering',
    tier: 'Technical',
    image: '/demo/member_6.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
  },
  {
    id: 'm1',
    name: 'Kavin',
    role: 'Community Lead',
    dept: 'Marketing & Outreach',
    tier: 'Marketing',
    image: '/demo/member_7.webp',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 'cr1',
    name: 'Dikshith',
    role: 'Creative Lead',
    dept: 'Design Studio',
    tier: 'Creative',
    image: '/demo/member_8.webp',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
]

const ensureAbsoluteUrl = (url?: string) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

/**
 * Super Clean Minimalist Profile Card:
 * - Big Centered Portrait Photo (grayscale -> color on hover)
 * - Expanding Animated Black Circle Portal on hover
 * - Name + Role only
 * - Circular Icon Button tucked cleanly on the side to view Links & Info Modal
 */
function MinimalCircleProfileCard({
  m,
  idx,
  onProfileClick,
}: {
  m: TeamMember
  idx: number
  onProfileClick: (m: TeamMember) => void
}) {
  const initials = m.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25) }}
      whileHover={{ y: -8 }}
      onClick={() => onProfileClick(m)}
      className="group relative cursor-pointer rounded-3xl bg-[#0e0b10] border border-white/10 hover:border-[#ef4444]/65 px-6 pt-8 pb-7 flex flex-col items-center text-center overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-colors duration-300"
    >
      {/* Expanding Black Circle Animation Behind/Over Card Center on Hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-28 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full bg-[#040406] border border-[#ef4444]/40 scale-0 opacity-0 group-hover:scale-[3.4] group-hover:opacity-100 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] z-0"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-28 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border border-white/15 scale-75 opacity-0 group-hover:scale-[1.35] group-hover:opacity-100 transition-all duration-500 delay-75 z-0"
      />

      {/* Big Centered Portrait Photo */}
      <div className="relative z-10 w-40 h-40 sm:w-44 sm:h-44 rounded-full p-[3px] bg-gradient-to-b from-white/30 via-[#ef4444]/65 to-transparent group-hover:from-[#fbbf24] group-hover:via-[#ef4444] transition-all duration-500 shadow-[0_14px_38px_rgba(0,0,0,0.85)]">
        <div className="w-full h-full rounded-full overflow-hidden bg-[#07090d] relative">
          {m.image ? (
            <img
              src={m.image}
              alt={m.name}
              className="logo-color w-full h-full object-cover object-top grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-108 transition-all duration-700 ease-out"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#dc2626]/25 to-black">
              <span className="font-['Outfit'] font-black text-4xl text-[#F4F1EA]">
                {initials}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* ONLY Name + Role */}
      <div className="relative z-10 mt-5 pr-8 w-full text-center">
        <h3 className="font-['Outfit'] font-black text-lg sm:text-xl text-white uppercase tracking-wide group-hover:text-[#F4F1EA] transition-colors truncate">
          {m.name}
        </h3>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ef4444] font-bold mt-1 truncate">
          {m.role}
        </p>
      </div>

      {/* Circular Side Action Icon Button (opens full info & links modal) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onProfileClick(m)
        }}
        aria-label={`View profile for ${m.name}`}
        title="View Profile & Links"
        className="absolute right-4 bottom-5 z-20 w-10 h-10 rounded-full border border-white/20 bg-[#141016] text-white/80 flex items-center justify-center group-hover:bg-[#ef4444] group-hover:border-[#ef4444] group-hover:text-white group-hover:scale-110 transition-all duration-300 shadow-lg"
      >
        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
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
          1. FULL-SCREEN 100dvh LEADERSHIP BANNER
             Center Boy & Curly Girl with Bright Glowing Crowns + Circular Cursor Spotlight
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
        className="relative w-full h-screen min-h-[100dvh] overflow-hidden bg-[#1a0407] border-b border-white/10 select-none flex items-center justify-center"
      >
        {/* Base Dimmed Shadowed Crowd (lights up warmly in the circular cursor spotlight!) */}
        <img
          src={teamBanner}
          alt="Code Dynamos Leaders"
          className="logo-color absolute inset-0 w-full h-full object-cover object-center brightness-[0.52] contrast-115 saturate-115"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, rgba(88,10,16,0.28) 0%, rgba(16,2,5,0.75) 100%)',
          }}
        />

        {/* Circular Cursor Light Spotlight Revealing Bright Warm Golden Crowd Details */}
        <div
          className="logo-color absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            opacity: lightPos.active ? 1 : 0.35,
            WebkitMaskImage: lightPos.active
              ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)`
              : 'radial-gradient(340px circle at 50% 52%, rgba(0,0,0,0.75) 0%, transparent 100%)',
            maskImage: lightPos.active
              ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, transparent 100%)`
              : 'radial-gradient(340px circle at 50% 52%, rgba(0,0,0,0.75) 0%, transparent 100%)',
          }}
        >
          <img
            src={teamBanner}
            alt=""
            aria-hidden="true"
            className="logo-color w-full h-full object-cover object-center brightness-125 contrast-110 saturate-140"
          />
          <div
            className="absolute inset-0 mix-blend-screen"
            style={{
              background: lightPos.active
                ? `radial-gradient(220px circle at ${lightPos.x}px ${lightPos.y}px, rgba(251,191,36,0.42) 0%, rgba(220,38,38,0.2) 55%, transparent 100%)`
                : 'radial-gradient(260px circle at 50% 52%, rgba(251,191,36,0.2) 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Centered Editorial Overlay Matching Reference 2 Fonts + Ultra-Bright Glowing Crowns */}
        <div className="relative z-20 max-w-4xl mx-auto px-6 text-center pointer-events-none -mt-12 sm:-mt-8">
          {/* Two Bright Continuously Glowing Hand-Drawn Crowns Positioned Over Center Couple */}
          <div className="flex items-center justify-center gap-10 sm:gap-20 mb-1">
            {[-7, 8].map((tilt, ci) => (
              <motion.svg
                key={ci}
                viewBox="0 0 96 54"
                className="w-16 sm:w-22 h-11 sm:h-14"
                style={{ rotate: `${tilt}deg` }}
                animate={{
                  opacity: [0.85, 1, 0.85],
                  scale: [1, 1.04, 1],
                  filter: [
                    'drop-shadow(0 0 10px rgba(254,240,138,0.85)) drop-shadow(0 0 24px rgba(245,158,11,0.75))',
                    'drop-shadow(0 0 18px rgba(254,240,138,1)) drop-shadow(0 0 42px rgba(251,191,36,0.98))',
                    'drop-shadow(0 0 10px rgba(254,240,138,0.85)) drop-shadow(0 0 24px rgba(245,158,11,0.75))',
                  ],
                }}
                transition={{
                  repeat: Infinity,
                  duration: 2.2,
                  delay: ci * 0.35,
                  ease: 'easeInOut',
                }}
                aria-hidden="true"
              >
                <path
                  d="M12 44 L5 14 L29 29 L48 5 L67 29 L91 14 L84 44 Z"
                  fill="rgba(251,191,36,0.16)"
                  stroke="#fef08a"
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                />
                <circle cx="5" cy="12" r="3.2" fill="#ffffff" />
                <circle cx="48" cy="4" r="3.8" fill="#ffffff" />
                <circle cx="91" cy="12" r="3.2" fill="#ffffff" />
                <path d="M16 37 H80" stroke="#fde047" strokeWidth="1.8" />
              </motion.svg>
            ))}
          </div>

          <div
            className="text-5xl sm:text-7xl md:text-8xl text-white -mb-3 sm:-mb-5 drop-shadow-[0_6px_28px_rgba(0,0,0,0.92)] relative z-10"
            style={{ fontFamily: "'Dancing Script', cursive", fontWeight: 700 }}
          >
            Code Dynamos
          </div>
          <h1
            className="uppercase text-5xl sm:text-8xl md:text-[7.2rem] tracking-[0.12em] text-white leading-none drop-shadow-[0_14px_45px_rgba(0,0,0,0.96)]"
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
          2. MINIMALIST BLACK-CIRCLE PORTAL PROFILE CARDS
      ══════════════════════════════════════════════════════════════════ */}
      <section ref={profilesRef} className="py-16 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#ef4444] mb-2">
                CMR UNIVERSITY • CODE DYNAMOS
              </div>
              <h2 className="font-['Outfit'] font-black uppercase text-3xl sm:text-4xl text-[#F4F1EA]">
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
              Loading team...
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
                <MinimalCircleProfileCard
                  key={m.id}
                  m={m}
                  idx={idx}
                  onProfileClick={setSelectedMember}
                />
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* Rich Member Details & Links Modal (triggered by Side Circle Icon / Card Click) */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setSelectedMember(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative max-w-3xl w-full rounded-3xl bg-[#0b090d] border border-[#ef4444]/60 overflow-hidden flex flex-col md:flex-row shadow-[0_0_60px_rgba(239,68,68,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedMember(null)}
              className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full md:w-1/2 h-80 md:h-auto bg-[#07090d] relative group">
              {selectedMember.image ? (
                <>
                  <img
                    src={selectedMember.image}
                    alt={selectedMember.name}
                    className="logo-color w-full h-full object-cover object-top"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        img: selectedMember.image!,
                        label: selectedMember.name,
                        tag: selectedMember.tier,
                        year: selectedMember.dept,
                      })
                    }
                    className="absolute bottom-4 left-4 w-9 h-9 rounded-full bg-black/70 border border-white/25 flex items-center justify-center text-white hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
                    title="Fullscreen Photo"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </>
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
              <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#fbbf24] mb-2">
                {selectedMember.tier === 'Operator' ? 'Member' : selectedMember.tier}
              </div>
              <h2 className="font-['Outfit'] text-3xl font-black uppercase text-white">
                {selectedMember.name}
              </h2>
              <p className="font-mono text-sm font-bold text-[#ef4444] uppercase tracking-wider mt-1">
                {selectedMember.role}
              </p>

              <div className="mt-6 pt-5 border-t border-white/10 space-y-5">
                <div>
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-white/45">
                    Department &amp; Unit
                  </div>
                  <div className="text-sm font-body text-white/90 mt-1">
                    {selectedMember.dept}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-white/45 mb-2.5">
                    Connect &amp; Socials
                  </div>
                  <div className="flex flex-wrap gap-3">
                    {selectedMember.linkedinUrl && (
                      <a
                        href={ensureAbsoluteUrl(selectedMember.linkedinUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#ef4444]/60 bg-[#ef4444]/10 text-xs font-mono uppercase text-white hover:bg-[#ef4444] transition-colors"
                      >
                        <span>LinkedIn</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {selectedMember.instagramUrl && (
                      <a
                        href={ensureAbsoluteUrl(selectedMember.instagramUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/25 bg-white/5 text-xs font-mono uppercase text-white hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
                      >
                        <span>Instagram</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {!selectedMember.linkedinUrl && !selectedMember.instagramUrl && (
                      <span className="font-mono text-xs text-white/40">
                        CMR University • Bengaluru
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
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
