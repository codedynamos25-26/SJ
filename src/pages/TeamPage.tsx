import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ArrowUpRight, Code2, ExternalLink, X } from 'lucide-react'
import { api } from '../lib/api'
import PublicLayout from '../components/layouts/PublicLayout'
import teamBanner from '../assets/team-leadership.jpg'

interface TeamMember {
  id: string
  name: string
  role: string
  dept: string
  tier: string
  year?: string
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
    year: '2025-26',
    image: '/demo/member_1.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
  },
  {
    id: 'm1',
    name: 'Dr. Rubini P & Sai Niranjanaa D',
    role: 'Club Mentors & Coordinator',
    dept: 'CSE • Guidance & Operations',
    tier: 'Student Coordinators',
    year: '2025-26',
    image: '/demo/member_4.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 'c1',
    name: 'Sujal Jondhale',
    role: 'Co-Founder & Lead',
    dept: 'CSE • 2025 Batch',
    tier: 'Core',
    year: '2025-26',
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
    year: '2025-26',
    image: '/demo/member_3.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 'c3',
    name: 'Abhishek C K',
    role: 'Technical Core Lead',
    dept: 'CSE • Algorithms',
    tier: 'Technical',
    year: '2025-26',
    image: '/demo/member_5.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
  },
  {
    id: 'c4',
    name: 'Sidhant Saswat',
    role: 'Engineering Core Lead',
    dept: 'CSE • Full-Stack',
    tier: 'Technical',
    year: '2025-26',
    image: '/demo/member_6.webp',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
  },
  {
    id: 'c5',
    name: 'Kavin',
    role: 'Community & Marketing Lead',
    dept: 'Marketing & Growth',
    tier: 'Marketing',
    year: '2025-26',
    image: '/demo/member_7.webp',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
  },
  {
    id: 'c6',
    name: 'Dikshith',
    role: 'Creative Core Lead',
    dept: 'Design Studio',
    tier: 'Creative',
    year: '2025-26',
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
 * Preserve all real club categories (Faculty, Student Coordinators, Core, Technical, Marketing, Creative, Operator)
 * while cleanly grouping any "Mentor" label under "Student Coordinators".
 */
function normalizeTier(raw: string): string {
  const trimmed = (raw || '').trim()
  if (!trimmed) return 'Core'
  const lower = trimmed.toLowerCase()
  if (lower === 'faculty') return 'Faculty'
  if (lower.includes('mentor') || lower.includes('coordinator')) return 'Student Coordinators'
  if (lower === 'core') return 'Core'
  if (lower === 'technical') return 'Technical'
  if (lower === 'marketing') return 'Marketing'
  if (lower === 'creative') return 'Creative'
  if (lower === 'operator') return 'Operator'
  return trimmed
}

/**
 * Profile Card with HUD Tech Border matching reference media_1796308416155_15df54c5.png
 * Color-corrected cleanly to crimson (#ef4444) + gold (#fbbf24), keeping ONLY photo, Name, Role,
 * expanding black circle portal on hover, and circular side icon button for full info/links modal!
 */
function MinimalHudProfileCard({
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
      className="group relative cursor-pointer bg-[#0b080d] px-6 pt-9 pb-7 flex flex-col items-center text-center overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.75)] rounded-xl"
    >
      {/* Color-Corrected Sci-Fi HUD Border SVG (Exact geometry from Reference Img 1: beveled corners + top recessed vent slot) */}
      <svg
        viewBox="0 0 300 340"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-20"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`hudGrad-${m.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>
        {/* Main Beveled Perimeter Frame */}
        <path
          d="M 16 4 H 82 L 96 18 H 204 L 218 4 H 284 L 296 16 V 324 L 284 336 H 16 L 4 324 V 16 Z"
          fill="none"
          stroke={`url(#hudGrad-${m.id})`}
          strokeWidth="2.4"
          className="opacity-75 group-hover:opacity-100 transition-opacity duration-300"
        />
        {/* Recessed Center Top Trapezoid Plate */}
        <path
          d="M 102 6 H 198 L 190 15 H 110 Z"
          fill="rgba(239,68,68,0.14)"
          stroke="#ef4444"
          strokeWidth="1.2"
        />
        {/* 3 Slanted Vent Notches Left & Right of Top Slot */}
        <path
          d="M 74 6 L 80 14 M 82 6 L 88 14 M 90 6 L 96 14 M 226 6 L 220 14 M 218 6 L 212 14 M 210 6 L 204 14"
          stroke="#fbbf24"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {/* Expanding Black Circle Portal Animation on Hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-32 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full bg-[#040406] border border-[#ef4444]/40 scale-0 opacity-0 group-hover:scale-[3.6] group-hover:opacity-100 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] z-0"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-32 left-1/2 -translate-x-1/2 -translate-y-1/2 w-44 h-44 rounded-full border border-white/15 scale-75 opacity-0 group-hover:scale-[1.38] group-hover:opacity-100 transition-all duration-500 delay-75 z-0"
      />

      {/* Big Centered Portrait Photo */}
      <div className="relative z-10 w-32 h-32 sm:w-44 sm:h-44 rounded-full p-[3px] bg-gradient-to-b from-white/30 via-[#ef4444]/70 to-transparent group-hover:from-[#fbbf24] group-hover:via-[#ef4444] transition-all duration-500 shadow-[0_14px_38px_rgba(0,0,0,0.85)]">
        <div className="w-full h-full rounded-full overflow-hidden bg-[#07090d] relative">
          {m.image ? (
            <img
              src={m.image}
              alt={m.name}
              className="logo-color w-full h-full object-cover object-top grayscale contrast-115 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700 ease-out"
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

      {/* Name + Role + Batch */}
      <div className="relative z-10 mt-5 pr-8 w-full text-center">
        <h3 className="font-['Outfit'] font-black text-lg sm:text-xl text-white uppercase tracking-wide group-hover:text-[#F4F1EA] transition-colors truncate">
          {m.name}
        </h3>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ef4444] font-bold mt-1 truncate">
          {m.role}
        </p>
        <p className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-white/45 mt-1">
          Batch {m.year || '2025-26'}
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
        className="absolute right-4 bottom-5 z-30 w-10 h-10 rounded-full border border-[#ef4444]/60 bg-[#141016] text-white/85 flex items-center justify-center group-hover:bg-[#ef4444] group-hover:border-[#ef4444] group-hover:text-white group-hover:scale-110 transition-all duration-300 shadow-lg"
      >
        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
    </motion.div>
  )
}

const TeamPage = () => {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null)
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [selectedYear, setSelectedYear] = useState<string>('LATEST')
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
        .get<TeamMember[]>('/team', { timeout: 10000 })
        .then((r) => r.data)
        .catch(() => []),
  })

  const allTeam = (liveTeam.length > 0 ? liveTeam : FALLBACK_TEAM).map((m) => ({
    ...m,
    year: m.year || '2025-26',
    normalizedTier: normalizeTier(m.tier),
  }))

  const availableYears = useMemo(() => {
    const parseStart = (yr: string) => {
      const match = yr.match(/\d{4}/)
      return match ? parseInt(match[0], 10) : 0
    }
    return Array.from(new Set(allTeam.map((m) => m.year))).sort((a, b) => parseStart(b) - parseStart(a))
  }, [allTeam])

  const effectiveYear =
    selectedYear === 'LATEST' ? (availableYears[0] || '2025-26') : selectedYear

  const team = useMemo(() => {
    if (effectiveYear === 'ALL') return allTeam
    return allTeam.filter((m) => m.year === effectiveYear)
  }, [allTeam, effectiveYear])

  // Preserve full ordered team categories (All, Faculty, Student Coordinators, Core, Technical, Marketing, Creative, Operator)
  const BASE_CATEGORIES = [
    'Faculty',
    'Student Coordinators',
    'Core',
    'Technical',
    'Marketing',
    'Creative',
    'Operator',
  ]
  const extraCategories = Array.from(
    new Set(team.map((m) => m.normalizedTier).filter((t) => !BASE_CATEGORIES.includes(t))),
  )
  const ALL_CATEGORIES = [...BASE_CATEGORIES, ...extraCategories]
  const FILTER_BUTTONS = ['All', ...ALL_CATEGORIES]

  const HEADER_TIERS = ['Faculty', 'Student Coordinators', 'Core'] as const
  const TIER_TITLES: Record<string, string> = {
    Faculty: 'Faculty',
    'Student Coordinators': 'Mentors',
    Core: 'Core Team',
  }

  // In "All" view, only show Faculty, Mentors, and Core sections (with non-Faculty/non-Mentor wings grouped inside Core Team).
  // When a specific filter button (e.g. Marketing, Technical, Creative) is clicked, filter to that category WITHOUT rendering that section header.
  const orderedVisibleTiers =
    activeCategory === 'All'
      ? HEADER_TIERS.filter((t) =>
          t === 'Core'
            ? team.some((m) => m.normalizedTier !== 'Faculty' && m.normalizedTier !== 'Student Coordinators')
            : team.some((m) => m.normalizedTier === t),
        )
      : [activeCategory]

  return (
    <PublicLayout noTopPadding>
      {/* ══════════════════════════════════════════════════════════════════
          1. EXACT REFERENCE FULL-SCREEN LEADERSHIP BANNER
             Darkened base so hover circular spotlight dramatically lights up faces + bright glowing crowns!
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
        className="relative w-full h-screen min-h-[100dvh] overflow-hidden bg-[#0c0204] border-b border-white/10 select-none flex items-center justify-center"
      >
        {/* Dimmed Base Artwork (brightness-[0.38] so circular hover light pops brightly!) */}
        <img
          src={teamBanner}
          alt="Code Dynamos Leaders"
          className="logo-color absolute inset-0 w-full h-full object-cover object-center brightness-[0.38] contrast-125"
        />

        {/* Continuous Bright Glow Pulse Over the Two Native Crowns */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.55, 1, 0.55] }}
          transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
          className="logo-color absolute inset-0 pointer-events-none"
          style={{
            WebkitMaskImage:
              'radial-gradient(24% 13% at 50% 9%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.68) 55%, transparent 100%)',
            maskImage:
              'radial-gradient(24% 13% at 50% 9%, rgba(0,0,0,1) 0%, rgba(0,0,0,0.68) 55%, transparent 100%)',
          }}
        >
          <img
            src={teamBanner}
            alt=""
            className="logo-color w-full h-full object-cover object-center brightness-150 saturate-150 contrast-125"
            style={{ filter: 'drop-shadow(0 0 24px #fde047)' }}
          />
          <div
            className="absolute inset-0 mix-blend-screen"
            style={{
              background:
                'radial-gradient(20% 11% at 50% 9%, rgba(254,240,138,0.6) 0%, rgba(245,158,11,0.25) 60%, transparent 100%)',
            }}
          />
        </motion.div>

        {/* Bright Circular Cursor Spotlight Revealing Crisp Warm Highlighted Artwork */}
        <div
          className="logo-color absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            opacity: lightPos.active ? 1 : 0.15,
            WebkitMaskImage: lightPos.active
              ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) 55%, transparent 100%)`
              : 'radial-gradient(300px circle at 50% 50%, rgba(0,0,0,0.6) 0%, transparent 100%)',
            maskImage: lightPos.active
              ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.5) 55%, transparent 100%)`
              : 'radial-gradient(300px circle at 50% 50%, rgba(0,0,0,0.6) 0%, transparent 100%)',
          }}
        >
          <img
            src={teamBanner}
            alt=""
            aria-hidden="true"
            className="logo-color w-full h-full object-cover object-center brightness-135 saturate-135 contrast-110"
          />
          <div
            className="absolute inset-0 mix-blend-screen"
            style={{
              background: lightPos.active
                ? `radial-gradient(215px circle at ${lightPos.x}px ${lightPos.y}px, rgba(251,191,36,0.45) 0%, rgba(220,38,38,0.2) 55%, transparent 100%)`
                : 'radial-gradient(250px circle at 50% 50%, rgba(251,191,36,0.16) 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Exact Matching Typography Overlay + "Our Lead Dynamites" CTA */}
        <div className="relative z-20 max-w-4xl mx-auto px-4 sm:px-6 text-center pointer-events-none pt-20 pb-20 sm:pt-16 sm:pb-12">
          <div
            className="text-4xl sm:text-7xl md:text-[5.2rem] text-white -mb-2 sm:-mb-5 drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] relative z-10 italic"
            style={{ fontFamily: "'Great Vibes', 'Dancing Script', cursive" }}
          >
            Code Dynamos
          </div>
          <h1
            className="uppercase text-4xl sm:text-8xl md:text-[6.8rem] tracking-[0.12em] sm:tracking-[0.14em] text-white leading-[0.95] drop-shadow-[0_12px_38px_rgba(0,0,0,0.92)]"
            style={{ fontFamily: "'Cinzel', 'Outfit', sans-serif", fontWeight: 900 }}
          >
            LEADER
          </h1>
          <p
            className="uppercase tracking-[0.16em] text-xs sm:text-base md:text-lg text-[#F4F1EA] mt-2.5 drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]"
            style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}
          >
            LEAD THE CHARGE, SHAPE THE LEGACY!
          </p>

          <div className="mt-6 pointer-events-auto">
            <button
              type="button"
              onClick={() =>
                profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-2.5 bg-gradient-to-b from-[#facc15] via-[#eab308] to-[#ca8a04] text-[#1c1306] font-['Outfit'] font-bold text-xs sm:text-sm px-8 py-3 rounded-full shadow-[0_8px_28px_rgba(234,179,8,0.5)] hover:brightness-110 active:scale-95 transition-all"
            >
              <span>Our Lead Dynamites</span>
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          2. VERTICAL CENTERED HIERARCHY: FACULTY -> MENTORS -> CORE
      ══════════════════════════════════════════════════════════════════ */}
      <section ref={profilesRef} className="py-12 sm:py-16 md:py-20 px-4 sm:px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          <div className="flex flex-col gap-6 mb-14">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div>
                <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#ef4444] mb-2">
                  CMR UNIVERSITY • CODE DYNAMOS
                </div>
                <h2 className="font-['Outfit'] font-black uppercase text-3xl sm:text-4xl text-[#F4F1EA]">
                  Our Lead Dynamites
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`px-3.5 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-all ${
                      effectiveYear === yr
                        ? 'bg-[#fbbf24] text-[#07090d] shadow-[0_0_18px_rgba(251,191,36,0.35)]'
                        : 'border border-white/15 bg-white/[0.03] text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
                {availableYears.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedYear('ALL')}
                    className={`px-3.5 py-1.5 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-all ${
                      effectiveYear === 'ALL'
                        ? 'bg-[#fbbf24] text-[#07090d] shadow-[0_0_18px_rgba(251,191,36,0.35)]'
                        : 'border border-white/15 bg-white/[0.03] text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                    }`}
                  >
                    All Years
                  </button>
                )}
                <Link
                  to="/developers"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[#ef4444]/45 bg-[#ef4444]/10 text-[#F4F1EA] hover:bg-[#ef4444] font-mono text-[10px] font-bold uppercase tracking-[0.16em] transition-all"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  <span>Developers</span>
                </Link>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {FILTER_BUTTONS.map((cat) => (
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
                  {cat === 'Student Coordinators' ? 'Mentors' : cat}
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
              key={`${effectiveYear}-${activeCategory}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-16"
            >
              {orderedVisibleTiers.map((tier) => {
                const members =
                  activeCategory === 'All' && tier === 'Core'
                    ? team.filter(
                        (m) =>
                          m.normalizedTier !== 'Faculty' &&
                          m.normalizedTier !== 'Student Coordinators',
                      )
                    : team.filter((m) => m.normalizedTier === tier)
                const showTierHeader =
                  tier === 'Faculty' || tier === 'Student Coordinators' || tier === 'Core'

                return (
                  <div key={tier} className="text-center">
                    {showTierHeader && (
                      <div className="inline-flex flex-col items-center mb-8">
                        <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ef4444] mb-1.5">
                          {members.length} {members.length === 1 ? 'Member' : 'Members'}
                        </span>
                        <h3 className="font-['Outfit'] font-black uppercase text-2xl sm:text-3xl text-[#F4F1EA]">
                          {TIER_TITLES[tier] || tier}
                        </h3>
                        <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent mt-2.5" />
                      </div>
                    )}

                    {members.length === 0 ? (
                      <div className="py-10 px-6 rounded-2xl border border-white/10 bg-white/[0.02] max-w-md mx-auto font-mono text-xs text-white/50">
                        No members assigned to {tier} yet.
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-center gap-8">
                        {members.map((m, idx) => (
                          <div key={m.id} className="w-full max-w-[300px]">
                            <MinimalHudProfileCard
                              m={m}
                              idx={idx}
                              onProfileClick={setSelectedMember}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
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
            className="relative max-w-3xl w-full max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#0b090d] border border-[#ef4444]/60 flex flex-col md:flex-row shadow-[0_0_60px_rgba(239,68,68,0.3)]"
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
                {selectedMember.tier} · Batch {selectedMember.year || '2025-26'}
              </div>
              <h2 className="font-['Outfit'] text-3xl font-black uppercase text-white">
                {selectedMember.name}
              </h2>
              <p className="font-mono text-sm font-bold text-[#ef4444] uppercase tracking-wider mt-1">
                {selectedMember.role}
              </p>

              <div className="mt-6 pt-5 border-t border-white/10 space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-white/45">
                      Department &amp; Unit
                    </div>
                    <div className="text-sm font-body text-white/90 mt-1">
                      {selectedMember.dept}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-white/45">
                      Batch
                    </div>
                    <div className="text-sm font-mono text-[#fbbf24] mt-1">
                      {selectedMember.year || '2025-26'}
                    </div>
                  </div>
                </div>

                {(selectedMember.linkedinUrl || selectedMember.instagramUrl) && (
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
                    </div>
                  </div>
                )}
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
