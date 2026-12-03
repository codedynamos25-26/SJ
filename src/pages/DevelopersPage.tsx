import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ArrowUpRight, CheckCircle2, ExternalLink, Users, X } from 'lucide-react'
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
    role: 'Co-Founder & Lead Developer',
    year: '2025-26',
    bio: 'Co-founded Code Dynamos, developed the club website & introduced coding culture at CMRU.',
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
    role: 'Co-Founder & Systems Developer',
    year: '2025-26',
    bio: 'Co-founded Code Dynamos, engineered backend architecture & scaled technical culture at CMRU.',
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

function DeveloperHudCard({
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

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(idx * 0.06, 0.28) }}
      onClick={() => onSelect(dev)}
      className={`group relative flex flex-col items-center rounded-2xl bg-[#0b0d13] border transition-all duration-300 cursor-pointer overflow-hidden shadow-[0_18px_46px_rgba(0,0,0,0.88)] ${
        large
          ? 'p-6 pt-8 border-[#fbbf24]/45 hover:border-[#fbbf24]'
          : 'p-5 pt-7 border-[#ef4444]/35 hover:border-[#fbbf24]/80'
      }`}
    >
      {/* Top HUD micro metadata */}
      <div className="pointer-events-none absolute top-2.5 inset-x-4 flex justify-between font-mono text-[8.5px] tracking-widest text-[#ef4444]/65 group-hover:text-[#fbbf24] transition-colors">
        <span>{large ? `+ FOUNDER_0${idx + 1}` : `+ 0xD${idx + 1}`}</span>
        <span>{dev.year}</span>
      </div>

      {/* Corner HUD L-Brackets */}
      <span className="pointer-events-none absolute top-0 left-0 w-3.5 h-3.5 border-t-2 border-l-2 border-[#ef4444] rounded-tl-xl" />
      <span className="pointer-events-none absolute top-0 right-0 w-3.5 h-3.5 border-t-2 border-r-2 border-[#ef4444] rounded-tr-xl" />
      <span className="pointer-events-none absolute bottom-0 left-0 w-3.5 h-3.5 border-b-2 border-l-2 border-[#ef4444] rounded-bl-xl" />
      <span className="pointer-events-none absolute bottom-0 right-0 w-3.5 h-3.5 border-b-2 border-r-2 border-[#ef4444] rounded-br-xl" />

      {/* Full-bleed Portrait Container */}
      <div
        className={`relative w-full rounded-xl overflow-hidden bg-[#120b10] border border-white/10 ${
          large ? 'aspect-[4/4.2]' : 'aspect-[4/4.3]'
        }`}
      >
        {dev.image ? (
          <img
            src={dev.image}
            alt={dev.name}
            loading="lazy"
            className="logo-color w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#1f0a10] to-[#080a0f]">
            <span className="font-['Outfit'] text-6xl font-black text-[#ef4444]/40 group-hover:text-[#fbbf24]/60 transition-colors">
              {initials}
            </span>
          </div>
        )}
      </div>

      {/* Card Identity + Concise Role + Direct Links */}
      <div className="relative z-10 mt-5 w-full text-center px-1">
        <h3
          className={`font-['Outfit'] font-black text-white uppercase tracking-wide group-hover:text-[#F4F1EA] transition-colors truncate ${
            large ? 'text-2xl sm:text-[1.65rem]' : 'text-lg sm:text-xl pr-8'
          }`}
        >
          {dev.name}
        </h3>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#ef4444] font-bold mt-1 truncate">
          {dev.role}
        </p>

        {large && dev.bio && (
          <p className="text-xs sm:text-sm text-white/70 mt-2.5 leading-relaxed line-clamp-2 max-w-sm mx-auto">
            {dev.bio}
          </p>
        )}

        {large && (
          <div className="mt-4 pr-10 flex flex-wrap justify-center gap-2">
            {dev.githubUrl && (
              <a
                href={ensureAbsoluteUrl(dev.githubUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:border-white hover:bg-white hover:text-black font-mono text-[10px] font-bold uppercase tracking-wider transition-all inline-flex items-center gap-1"
              >
                GitHub <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {dev.linkedinUrl && (
              <a
                href={ensureAbsoluteUrl(dev.linkedinUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-3 py-1.5 rounded-lg border border-[#0a66c2]/45 bg-[#0a66c2]/15 hover:bg-[#0a66c2] text-white font-mono text-[10px] font-bold uppercase tracking-wider transition-all inline-flex items-center gap-1"
              >
                LinkedIn <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {dev.instagramUrl && (
              <a
                href={ensureAbsoluteUrl(dev.instagramUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-3 py-1.5 rounded-lg border border-[#ef4444]/40 bg-[#ef4444]/10 hover:bg-[#ef4444] text-white font-mono text-[10px] font-bold uppercase tracking-wider transition-all inline-flex items-center gap-1"
              >
                Instagram <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}
      </div>

      {/* Circular Side Arrow Trigger (opens full profile modal) */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onSelect(dev)
        }}
        aria-label={`View developer profile for ${dev.name}`}
        className="absolute right-4 bottom-5 z-30 w-10 h-10 rounded-full border border-[#ef4444]/60 bg-[#141016] text-white/85 flex items-center justify-center group-hover:bg-[#ef4444] group-hover:border-[#ef4444] group-hover:text-white group-hover:scale-110 transition-all duration-300 shadow-lg"
      >
        <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
      </button>
    </motion.div>
  )
}

const DevelopersPage = () => {
  const [selectedDev, setSelectedDev] = useState<DeveloperEntry | null>(null)
  const [selectedYear, setSelectedYear] = useState<string>('ALL')
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)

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
          1. FULL-BLEED 100dvh HERO BANNER (NO REPEATING BACKGROUND OR COPY)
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
        {/* Full-bleed edge-to-edge background artwork (guaranteed single filled cover frame) */}
        <img
          src={teamBanner}
          alt="Code Dynamos Platform Developers"
          className="logo-color absolute inset-0 w-full h-full object-cover object-center brightness-[0.38] contrast-125"
        />

        {/* Hover circular golden spotlight */}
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
          2. BIG TEAM-STYLE PINNED FOUNDER CARDS (CO-FOUNDED & DEVELOPED)
      ══════════════════════════════════════════════════════════════════ */}
      <section ref={foundersRef} className="py-16 sm:py-20 px-4 sm:px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1360px] mx-auto">
          <div className="text-center mb-12">
            <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#fbbf24] mb-2">
              CO-FOUNDERS &amp; PLATFORM DEVELOPERS
            </div>
            <h2 className="font-['Outfit'] font-black uppercase text-3xl sm:text-4xl text-[#F4F1EA]">
              Sujal &amp; Jayaduran
            </h2>
            <div className="h-[2px] w-20 bg-gradient-to-r from-transparent via-[#fbbf24] to-transparent mx-auto mt-3" />
          </div>

          <div className="flex flex-wrap justify-center gap-8 sm:gap-10 mb-20">
            {founders.map((f, idx) => (
              <div key={f.id} className="w-full max-w-[390px]">
                <DeveloperHudCard dev={f} idx={idx} large onSelect={setSelectedDev} />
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
                          <DeveloperHudCard dev={dev} idx={idx} onSelect={setSelectedDev} />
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
                    onClick={() =>
                      setLightbox({
                        img: selectedDev.image!,
                        label: selectedDev.name,
                        tag: selectedDev.role,
                        year: selectedDev.year,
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
                  <span className="font-['Outfit'] text-6xl font-black text-[#ef4444]/40">
                    {selectedDev.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                  </span>
                </div>
              )}
            </div>

            <div className="w-full md:w-1/2 p-6 sm:p-8 flex flex-col justify-center">
              <div className="font-mono text-[10px] uppercase tracking-[0.25em] text-[#fbbf24] mb-1">
                {selectedDev.year}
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
              <div className="flex flex-wrap gap-2.5 pt-3 border-t border-white/10">
                {selectedDev.githubUrl && (
                  <a
                    href={ensureAbsoluteUrl(selectedDev.githubUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white hover:text-black font-mono text-xs font-bold uppercase transition-all"
                  >
                    GitHub
                  </a>
                )}
                {selectedDev.linkedinUrl && (
                  <a
                    href={ensureAbsoluteUrl(selectedDev.linkedinUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl border border-[#0a66c2]/50 bg-[#0a66c2]/20 hover:bg-[#0a66c2] text-white font-mono text-xs font-bold uppercase transition-all"
                  >
                    LinkedIn
                  </a>
                )}
                {selectedDev.instagramUrl && (
                  <a
                    href={ensureAbsoluteUrl(selectedDev.instagramUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2 rounded-xl border border-[#ef4444]/50 bg-[#ef4444]/15 hover:bg-[#ef4444] text-white font-mono text-xs font-bold uppercase transition-all"
                  >
                    Instagram
                  </a>
                )}
              </div>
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
