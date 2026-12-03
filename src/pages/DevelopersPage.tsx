import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ArrowUpRight, CheckCircle2, Maximize2, Users, X } from 'lucide-react'
import { api } from '../lib/api'
import PublicLayout from '../components/layouts/PublicLayout'
import teamBanner from '../assets/team-leadership.jpg'

export interface DeveloperEntry {
  id: number | string
  name: string
  role: string
  year: string
  bio: string
  highlights: string[]
  githubUrl?: string | null
  linkedinUrl?: string | null
  instagramUrl?: string | null
  image?: string | null
  isFounder: boolean
}

const FOUNDING_DEVELOPERS: DeveloperEntry[] = [
  {
    id: 'founder-sujal',
    name: 'Sujal Jondhale',
    role: 'Co-Founded & Developed Platform',
    year: '2025-26',
    bio: 'Co-founded Code Dynamos at CMRU, developed the club website & introduced campus coding culture.',
    highlights: [
      'Co-founded Code Dynamos at CMR University',
      'Developed the official web platform & interactive arena',
      'Introduced weekly peer coding sprints & engineering culture',
    ],
    githubUrl: 'https://github.com/sujaljondhale',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
    image: '/demo/member_2.webp',
    isFounder: true,
  },
  {
    id: 'founder-jayaduran',
    name: 'Jayaduran T',
    role: 'Co-Founded & Systems Developer',
    year: '2025-26',
    bio: 'Co-founded Code Dynamos at CMRU, built backend APIs & shaped the club engineering culture.',
    highlights: [
      'Co-founded Code Dynamos at CMR University',
      'Developed full-stack APIs, authentication & live leaderboards',
      'Mentored student cohorts in systems & open-source engineering',
    ],
    githubUrl: 'https://github.com/Jayaduran',
    linkedinUrl: 'https://www.linkedin.com/company/code-dynamos-cmru',
    instagramUrl: 'https://www.instagram.com/codingclub_cmru/',
    image: '/demo/member_3.webp',
    isFounder: true,
  },
]

const ensureAbsoluteUrl = (url?: string | null) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

function parseYearStart(year?: string | null): number {
  const match = String(year || '').match(/\d{4}/)
  return match ? parseInt(match[0], 10) : 0
}

function GithubGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
    </svg>
  )
}

function LinkedInGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  )
}

function InstagramGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  )
}

/**
 * Developer Card matching Team's exact HUD SVG border & circular portrait design.
 * `large` renders pinned cards ~10% bigger than standard Team cards, minimal info + circular icon links only.
 */
function MinimalDeveloperHudCard({
  dev,
  idx,
  large = false,
  onSelect,
}: {
  dev: DeveloperEntry
  idx: number
  large?: boolean
  onSelect: (dev: DeveloperEntry) => void
}) {
  const initials = dev.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const hasSocials = Boolean(dev.githubUrl || dev.linkedinUrl || dev.instagramUrl)

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.25) }}
      whileHover={{ y: -8 }}
      onClick={() => onSelect(dev)}
      className={`group relative cursor-pointer bg-[#0b080d] flex flex-col items-center text-center overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.75)] rounded-xl ${
        large ? 'px-7 pt-10 pb-8' : 'px-6 pt-9 pb-7'
      }`}
    >
      {/* Team HUD Beveled SVG Frame */}
      <svg
        viewBox="0 0 300 340"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 w-full h-full z-20"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={`devHudGrad-${dev.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
        </defs>
        <path
          d="M 16 4 H 82 L 96 18 H 204 L 218 4 H 284 L 296 16 V 324 L 284 336 H 16 L 4 324 V 16 Z"
          fill="none"
          stroke={`url(#devHudGrad-${dev.id})`}
          strokeWidth="2.4"
          className="opacity-75 group-hover:opacity-100 transition-opacity duration-300"
        />
        <path
          d="M 102 6 H 198 L 190 15 H 110 Z"
          fill="rgba(239,68,68,0.14)"
          stroke="#ef4444"
          strokeWidth="1.2"
        />
        <path
          d="M 74 6 L 80 14 M 82 6 L 88 14 M 90 6 L 96 14 M 226 6 L 220 14 M 218 6 L 212 14 M 210 6 L 204 14"
          stroke="#fbbf24"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>

      {/* Expanding Black Circle Portal on Hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-32 left-1/2 -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full bg-[#040406] border border-[#ef4444]/40 scale-0 opacity-0 group-hover:scale-[3.8] group-hover:opacity-100 transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] z-0"
      />

      {/* Centered Circular Portrait Photo */}
      <div
        className={`relative z-10 rounded-full p-[3px] bg-gradient-to-b from-white/30 via-[#ef4444]/70 to-transparent group-hover:from-[#fbbf24] group-hover:via-[#ef4444] transition-all duration-500 shadow-[0_14px_38px_rgba(0,0,0,0.85)] ${
          large ? 'w-36 h-36 sm:w-48 sm:h-48' : 'w-32 h-32 sm:w-44 sm:h-44'
        }`}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-[#07090d] relative">
          {dev.image ? (
            <img
              src={dev.image}
              alt={dev.name}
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

      {/* Minimal Name + Role */}
      <div className="relative z-10 mt-5 w-full text-center">
        <h3
          className={`font-['Outfit'] font-black text-white uppercase tracking-wide group-hover:text-[#F4F1EA] transition-colors truncate ${
            large ? 'text-xl sm:text-2xl' : 'text-lg sm:text-xl'
          }`}
        >
          {dev.name}
        </h3>
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#ef4444] font-bold mt-1 truncate">
          {dev.role}
        </p>
      </div>

      {/* Circular Icon Links Row + Detail Trigger */}
      <div className="relative z-20 mt-4 flex items-center justify-center gap-2.5">
        {hasSocials && (
          <>
            {dev.githubUrl && (
              <a
                href={ensureAbsoluteUrl(dev.githubUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${dev.name} GitHub`}
                className="w-9 h-9 rounded-full border border-white/20 bg-white/5 text-white/80 hover:border-white hover:bg-white hover:text-black flex items-center justify-center transition-all duration-300"
              >
                <GithubGlyph />
              </a>
            )}
            {dev.linkedinUrl && (
              <a
                href={ensureAbsoluteUrl(dev.linkedinUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${dev.name} LinkedIn`}
                className="w-9 h-9 rounded-full border border-[#0a66c2]/50 bg-[#0a66c2]/15 text-sky-300 hover:border-[#0a66c2] hover:bg-[#0a66c2] hover:text-white flex items-center justify-center transition-all duration-300"
              >
                <LinkedInGlyph />
              </a>
            )}
            {dev.instagramUrl && (
              <a
                href={ensureAbsoluteUrl(dev.instagramUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`${dev.name} Instagram`}
                className="w-9 h-9 rounded-full border border-[#ef4444]/45 bg-[#ef4444]/10 text-[#f87171] hover:border-[#ef4444] hover:bg-[#ef4444] hover:text-white flex items-center justify-center transition-all duration-300"
              >
                <InstagramGlyph />
              </a>
            )}
          </>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onSelect(dev)
          }}
          aria-label={`View profile for ${dev.name}`}
          className="w-9 h-9 rounded-full border border-[#fbbf24]/50 bg-[#141016] text-[#fbbf24] hover:bg-[#fbbf24] hover:text-[#07090d] flex items-center justify-center transition-all duration-300 shadow-lg"
        >
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  )
}

const DevelopersPage = () => {
  const [selectedDev, setSelectedDev] = useState<DeveloperEntry | null>(null)
  const [selectedYear, setSelectedYear] = useState<string>('ALL')
  const [lightbox, setLightbox] = useState<{ img: string; label: string } | null>(null)

  const bannerRef = useRef<HTMLElement | null>(null)
  const foundersRef = useRef<HTMLElement | null>(null)
  const [lightPos, setLightPos] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  })

  const { data: liveDevelopers = [], isLoading } = useQuery<DeveloperEntry[]>({
    queryKey: ['developers'],
    retry: false,
    queryFn: () =>
      api
        .get<DeveloperEntry[]>('/developers', { timeout: 10000 })
        .then((r) => (Array.isArray(r.data) ? r.data : []))
        .catch(() => []),
  })

  const founders = useMemo(() => {
    const dbFounders = liveDevelopers.filter((d) => d.isFounder)
    if (dbFounders.length === 0) return FOUNDING_DEVELOPERS
    const dbNames = new Set(dbFounders.map((d) => d.name.trim().toLowerCase()))
    const staticMissing = FOUNDING_DEVELOPERS.filter(
      (f) => !dbNames.has(f.name.trim().toLowerCase())
    )
    return [...dbFounders, ...staticMissing]
  }, [liveDevelopers])

  const yearlyDevelopers = useMemo(
    () =>
      liveDevelopers
        .filter((d) => !d.isFounder)
        .sort((a, b) => parseYearStart(b.year) - parseYearStart(a.year)),
    [liveDevelopers]
  )

  const availableYears = useMemo(() => {
    const unique = Array.from(new Set(yearlyDevelopers.map((d) => d.year || '2025-26')))
    return unique.sort((a, b) => parseYearStart(b) - parseYearStart(a))
  }, [yearlyDevelopers])

  const groupedByYear = useMemo(() => {
    const yearsToShow = selectedYear === 'ALL' ? availableYears : availableYears.filter((y) => y === selectedYear)
    return yearsToShow.map((year) => ({
      year,
      devs: yearlyDevelopers.filter((d) => (d.year || '2025-26') === year),
    }))
  }, [availableYears, selectedYear, yearlyDevelopers])

  return (
    <PublicLayout noTopPadding>
      {/* ══════════════════════════════════════════════════════════════════
          1. FULL-BLEED 100dvh HERO BANNER
      ══════════════════════════════════════════════════════════════════ */}
      <section
        ref={bannerRef}
        onMouseMove={(e) => {
          const rect = bannerRef.current?.getBoundingClientRect()
          if (!rect) return
          setLightPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, active: true })
        }}
        onMouseLeave={() => setLightPos((prev) => ({ ...prev, active: false }))}
        className="relative w-full h-screen min-h-[100dvh] overflow-hidden bg-[#0c0204] border-b border-white/10 select-none flex items-center justify-center"
      >
        <img
          src={teamBanner}
          alt="Code Dynamos Platform Developers"
          className="logo-color absolute inset-0 w-full h-full object-cover object-center brightness-[0.38] contrast-125"
        />

        <div
          className="pointer-events-none absolute inset-0 mix-blend-screen"
          style={{
            background: lightPos.active
              ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(251,191,36,0.4) 0%, rgba(220,38,38,0.2) 55%, transparent 100%)`
              : 'radial-gradient(260px circle at 50% 50%, rgba(251,191,36,0.14) 0%, transparent 100%)',
          }}
        />

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0.2) 0%, rgba(7,9,13,0.75) 75%, #07090d 100%)',
          }}
        />

        <div className="relative z-20 max-w-4xl mx-auto px-4 sm:px-6 text-center pt-20 pb-12">
          <div
            className="text-4xl sm:text-7xl md:text-[5rem] text-white -mb-2 sm:-mb-5 drop-shadow-[0_6px_24px_rgba(0,0,0,0.85)] relative z-10 italic"
            style={{ fontFamily: "'Great Vibes', 'Dancing Script', cursive" }}
          >
            Built For Builders
          </div>
          <h1
            className="uppercase text-3xl sm:text-7xl md:text-[6rem] tracking-[0.1em] sm:tracking-[0.14em] text-white leading-[0.95] drop-shadow-[0_12px_38px_rgba(0,0,0,0.92)]"
            style={{ fontFamily: "'Cinzel', 'Outfit', sans-serif", fontWeight: 900 }}
          >
            DEVELOPERS
          </h1>
          <p
            className="uppercase tracking-[0.16em] text-xs sm:text-base md:text-lg text-[#F4F1EA] mt-3 drop-shadow-[0_3px_12px_rgba(0,0,0,0.9)]"
            style={{ fontFamily: "'Outfit', sans-serif", fontWeight: 700 }}
          >
            ARCHITECTING THE CODE DYNAMOS DIGITAL ARENA
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => foundersRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
              className="inline-flex items-center gap-2.5 bg-gradient-to-b from-[#facc15] via-[#eab308] to-[#ca8a04] text-[#1c1306] font-['Outfit'] font-bold text-xs sm:text-sm px-7 py-3 rounded-full shadow-[0_8px_28px_rgba(234,179,8,0.45)] hover:brightness-110 active:scale-95 transition-all"
            >
              <span>Meet Our Developers</span>
              <ArrowDown className="w-4 h-4" />
            </button>
            <Link
              to="/team"
              className="inline-flex items-center gap-2 border border-white/25 bg-black/50 backdrop-blur-md text-white hover:border-[#ef4444] hover:text-[#fbbf24] font-['Outfit'] font-bold text-xs sm:text-sm px-6 py-3 rounded-full transition-all"
            >
              <Users className="w-4 h-4" />
              <span>View Club Team</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          2. PINNED CO-FOUNDERS & DEVELOPERS CARDS (10% BIGGER THAN TEAM CARD)
      ══════════════════════════════════════════════════════════════════ */}
      <section ref={foundersRef} className="py-16 sm:py-20 px-4 sm:px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1360px] mx-auto">
          <div className="text-center mb-12">
            <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#fbbf24]">
              CO-FOUNDERS &amp; PLATFORM DEVELOPERS
            </div>
            <div className="h-[2px] w-20 bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent mx-auto mt-3" />
          </div>

          <div className="flex flex-wrap justify-center gap-9 mb-20">
            {founders.map((f, idx) => (
              <div key={f.id} className="w-full max-w-[330px]">
                <MinimalDeveloperHudCard dev={f} idx={idx} large onSelect={setSelectedDev} />
              </div>
            ))}
          </div>

          {/* ══════════════════════════════════════════════════════════════════
              3. YEAR-WISE PLATFORM DEVELOPERS BELOW
          ══════════════════════════════════════════════════════════════════ */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 pt-8 border-t border-white/10">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#ef4444] mb-2">
                GENERATIONS OF BUILDERS
              </div>
              <h2 className="font-['Outfit'] font-black uppercase text-3xl sm:text-4xl text-[#F4F1EA]">
                Year-Wise Developers
              </h2>
            </div>

            {availableYears.length > 0 && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedYear('ALL')}
                  className={`px-4 py-2 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-all ${
                    selectedYear === 'ALL'
                      ? 'bg-[#dc2626] text-white shadow-[0_0_20px_rgba(220,38,38,0.4)]'
                      : 'border border-white/15 bg-white/[0.03] text-white/65 hover:border-[#ef4444]/60 hover:text-white'
                  }`}
                >
                  All Years
                </button>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`px-4 py-2 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.18em] transition-all ${
                      selectedYear === yr
                        ? 'bg-[#dc2626] text-white shadow-[0_0_20px_rgba(220,38,38,0.4)]'
                        : 'border border-white/15 bg-white/[0.03] text-white/65 hover:border-[#ef4444]/60 hover:text-white'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            )}
          </div>

          {isLoading && liveDevelopers.length === 0 ? (
            <div className="font-mono text-[10px] uppercase tracking-widest text-white/40 py-8 text-center">
              Loading developers roster...
            </div>
          ) : groupedByYear.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.02] py-12 px-6 text-center">
              <div className="font-mono text-xs sm:text-sm uppercase tracking-[0.28em] text-[#fbbf24] font-bold">
                Awaiting for Future Developers
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={selectedYear}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.25 }}
                className="space-y-14"
              >
                {groupedByYear.map(({ year, devs }) => (
                  <div key={year} className="text-center">
                    <div className="inline-flex flex-col items-center mb-8">
                      <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#ef4444] mb-1.5">
                        {devs.length} {devs.length === 1 ? 'Developer' : 'Developers'}
                      </span>
                      <h3 className="font-['Outfit'] font-black uppercase text-2xl sm:text-3xl text-[#F4F1EA]">
                        Batch {year}
                      </h3>
                      <div className="h-[2px] w-16 bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent mt-2.5" />
                    </div>

                    <div className="flex flex-wrap justify-center gap-8">
                      {devs.map((dev, idx) => (
                        <div key={dev.id} className="w-full max-w-[300px]">
                          <MinimalDeveloperHudCard dev={dev} idx={idx} onSelect={setSelectedDev} />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </section>

      {/* Developer Detail Modal */}
      {selectedDev && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setSelectedDev(null)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="relative max-w-3xl w-full max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#0b090d] border border-[#ef4444]/60 flex flex-col md:flex-row shadow-[0_0_60px_rgba(239,68,68,0.3)]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedDev(null)}
              className="absolute top-5 right-5 z-20 w-10 h-10 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-white hover:border-[#ef4444] hover:text-[#ef4444] transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="w-full md:w-1/2 h-72 md:h-auto bg-[#07090d] relative shrink-0">
              {selectedDev.image ? (
                <>
                  <img
                    src={selectedDev.image}
                    alt={selectedDev.name}
                    className="logo-color w-full h-full object-cover object-top"
                  />
                  <button
                    type="button"
                    onClick={() => setLightbox({ img: selectedDev.image!, label: selectedDev.name })}
                    className="absolute bottom-4 left-4 w-9 h-9 rounded-full bg-black/70 border border-white/25 flex items-center justify-center text-white hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
                    title="Fullscreen Photo"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="font-['Outfit'] text-6xl font-black text-[#ef4444]/40">
                    {selectedDev.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#fbbf24] mb-1">
                Batch {selectedDev.year}
              </div>
              <h3 className="font-['Outfit'] font-black text-2xl sm:text-3xl text-white uppercase">
                {selectedDev.name}
              </h3>
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#ef4444] font-bold mt-1 mb-4">
                {selectedDev.role}
              </p>
              {selectedDev.bio && (
                <p className="text-sm text-white/75 leading-relaxed mb-4">{selectedDev.bio}</p>
              )}
              {selectedDev.highlights && selectedDev.highlights.length > 0 && (
                <ul className="space-y-1.5 mb-5">
                  {selectedDev.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-white/80">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#fbbf24] shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              )}
              {(selectedDev.githubUrl || selectedDev.linkedinUrl || selectedDev.instagramUrl) && (
                <div className="flex flex-wrap gap-3 pt-3 border-t border-white/10">
                  {selectedDev.githubUrl && (
                    <a
                      href={ensureAbsoluteUrl(selectedDev.githubUrl)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="GitHub"
                      className="w-10 h-10 rounded-full border border-white/25 bg-white/5 text-white hover:bg-white hover:text-black flex items-center justify-center transition-all"
                    >
                      <GithubGlyph />
                    </a>
                  )}
                  {selectedDev.linkedinUrl && (
                    <a
                      href={ensureAbsoluteUrl(selectedDev.linkedinUrl)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="LinkedIn"
                      className="w-10 h-10 rounded-full border border-[#0a66c2]/50 bg-[#0a66c2]/20 text-white hover:bg-[#0a66c2] flex items-center justify-center transition-all"
                    >
                      <LinkedInGlyph />
                    </a>
                  )}
                  {selectedDev.instagramUrl && (
                    <a
                      href={ensureAbsoluteUrl(selectedDev.instagramUrl)}
                      target="_blank"
                      rel="noreferrer"
                      aria-label="Instagram"
                      className="w-10 h-10 rounded-full border border-[#ef4444]/50 bg-[#ef4444]/15 text-white hover:bg-[#ef4444] flex items-center justify-center transition-all"
                    >
                      <InstagramGlyph />
                    </a>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {lightbox && (
        <div
          className="fixed inset-0 z-[220] bg-black/95 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <img
            src={lightbox.img}
            alt={lightbox.label}
            className="max-w-full max-h-[85vh] object-contain rounded-2xl border border-white/15"
          />
        </div>
      )}
    </PublicLayout>
  )
}

export default DevelopersPage
