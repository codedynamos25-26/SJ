import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowDown, ExternalLink, Shield, Sparkles, UserCheck, X } from 'lucide-react'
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
  { id: 'f1', name: 'Dr. G. Sharmila', role: 'Faculty Coordinator', dept: 'Computer Science & Engineering', tier: 'Faculty' },
  { id: 'c1', name: 'Sujal Jondhale', role: 'Co-Founder & Lead Architect', dept: 'CSE • 2025 Batch', tier: 'Core' },
  { id: 'c2', name: 'Jayaduran T', role: 'Co-Founder & Systems Lead', dept: 'CSE • 2025 Batch', tier: 'Core' },
  { id: 's1', name: 'Sai Niranjanaa D', role: 'Student Coordinator', dept: 'CSE • Operations', tier: 'Student Coordinators' },
  { id: 't1', name: 'Abhishek C K', role: 'Technical & Algorithms Lead', dept: 'CSE • Competitive', tier: 'Technical' },
  { id: 't2', name: 'Sidhant Saswat', role: 'Full-Stack & Arena Lead', dept: 'CSE • Engineering', tier: 'Technical' },
  { id: 'm1', name: 'Kavin', role: 'Community & Growth Lead', dept: 'Marketing & Outreach', tier: 'Marketing' },
  { id: 'cr1', name: 'Dikshith', role: 'Design & Media Lead', dept: 'Creative Studio', tier: 'Creative' },
]

const TIER_PALETTE: Record<string, { color: string; pill: string; bar: string }> = {
  Faculty: { color: '#fbbf24', pill: 'border-amber-400/40 bg-amber-400/10 text-amber-300', bar: 'from-amber-400 to-amber-600' },
  'Student Coordinators': { color: '#F4F1EA', pill: 'border-white/35 bg-white/10 text-[#F4F1EA]', bar: 'from-[#F4F1EA] to-stone-400' },
  Core: { color: '#ef4444', pill: 'border-red-500/45 bg-red-500/15 text-red-300', bar: 'from-[#ef4444] to-[#991b1b]' },
  Technical: { color: '#fbbf24', pill: 'border-amber-400/40 bg-amber-400/10 text-amber-300', bar: 'from-amber-400 to-[#ef4444]' },
  Marketing: { color: '#ef4444', pill: 'border-rose-400/40 bg-rose-500/15 text-rose-300', bar: 'from-rose-500 to-amber-500' },
  Creative: { color: '#F4F1EA', pill: 'border-white/35 bg-white/10 text-[#F4F1EA]', bar: 'from-[#F4F1EA] to-[#ef4444]' },
  Operator: { color: '#9ca3af', pill: 'border-white/25 bg-white/5 text-white/75', bar: 'from-white/50 to-white/10' },
}

const ensureAbsoluteUrl = (url?: string) => {
  if (!url) return undefined
  if (url.startsWith('http://') || url.startsWith('https://')) return url
  return `https://${url}`
}

function DossierMemberCard({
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
  const pal = TIER_PALETTE[m.tier] || TIER_PALETTE.Operator
  const initials = m.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.25) }}
      whileHover={{ y: -6 }}
      onClick={() => onProfileClick(m)}
      className="group relative cursor-pointer bg-[#0c0f17] border border-white/10 hover:border-[#fbbf24]/50 transition-all duration-300 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.65)] flex flex-col"
      style={{
        clipPath: 'polygon(0 0, calc(100% - 22px) 0, 100% 22px, 100% 100%, 22px 100%, 0 calc(100% - 22px))',
      }}
    >
      {/* Top Tier Accent Bar */}
      <div className={`h-1 w-full bg-gradient-to-r ${pal.bar}`} />

      {/* Portrait Bay (Grayscale -> Full Color & Warm Rim Lighting on Hover) */}
      <div className="relative h-56 sm:h-60 bg-[#07090d] overflow-hidden border-b border-white/10">
        {m.image ? (
          <>
            <img
              src={m.image}
              alt={m.name}
              className="logo-color w-full h-full object-cover object-top grayscale contrast-125 group-hover:grayscale-0 group-hover:contrast-100 group-hover:scale-105 transition-all duration-700"
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onImageClick(m)
              }}
              aria-label={`Fullscreen photo of ${m.name}`}
              className="absolute top-3 right-3 z-20 w-8 h-8 rounded-lg bg-black/70 border border-white/20 flex items-center justify-center text-white/75 opacity-0 group-hover:opacity-100 hover:border-[#fbbf24] hover:text-[#fbbf24] transition-all"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center bg-[radial-gradient(circle_at_center,rgba(239,68,68,0.14)_0%,#07090d_70%)] relative">
            <div
              className="w-24 h-24 rounded-2xl rotate-45 border border-white/15 flex items-center justify-center bg-black/50 group-hover:border-[#fbbf24]/60 transition-colors"
            >
              <span
                className="-rotate-45 font-['Montserrat'] font-black text-3xl tracking-tighter"
                style={{ color: pal.color }}
              >
                {initials}
              </span>
            </div>
          </div>
        )}

        {/* Warm Amber Rim Wash on Hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0f17] via-black/20 to-transparent opacity-80" />
        <div
          className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 80% 18%, rgba(251,191,36,0.22) 0%, transparent 55%)',
          }}
        />

        {/* Serial ID + Tier Pill */}
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest border backdrop-blur-md ${pal.pill}`}>
            {m.tier}
          </span>
        </div>
        <div className="absolute bottom-3 left-4 font-mono text-[9px] uppercase tracking-[0.26em] text-white/45">
          OP // #{String(idx + 1).padStart(2, '0')}
        </div>
      </div>

      {/* Dossier Metadata */}
      <div className="p-5 sm:p-6 flex flex-col flex-1 justify-between">
        <div>
          <h3 className="font-['Montserrat'] font-black text-lg sm:text-xl uppercase tracking-tight text-[#F4F1EA] group-hover:text-[#fbbf24] transition-colors">
            {m.name}
          </h3>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#ef4444] font-bold mt-1">
            {m.role}
          </p>
          <p className="font-body text-xs text-white/55 mt-2">
            {m.dept}
          </p>
        </div>

        <div className="mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {m.linkedinUrl && (
              <a
                href={ensureAbsoluteUrl(m.linkedinUrl)}
                target="_blank"
                rel="noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="px-2.5 py-1 rounded border border-white/15 bg-white/5 hover:border-[#fbbf24] hover:text-[#fbbf24] font-mono text-[9px] uppercase"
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
                className="px-2.5 py-1 rounded border border-white/15 bg-white/5 hover:border-[#ef4444] hover:text-[#ef4444] font-mono text-[9px] uppercase"
              >
                IG
              </a>
            )}
            {!m.linkedinUrl && !m.instagramUrl && (
              <span className="inline-flex items-center gap-1 font-mono text-[9px] text-white/40 uppercase">
                <Shield className="w-3 h-3 text-[#fbbf24]/70" />
                Verified
              </span>
            )}
          </div>

          <span className="inline-flex items-center gap-1 font-mono text-[9.5px] font-bold uppercase tracking-widest text-[#F4F1EA]/70 group-hover:text-[#fbbf24] transition-colors">
            Dossier →
          </span>
        </div>
      </div>
    </motion.div>
  )
}

const TeamPage = () => {
  const [selectedMember, setSelectedMember] = useState<TeamMember | null>(null)
  const [activeCategory, setActiveCategory] = useState<string>('All')
  const [lightbox, setLightbox] = useState<{ img: string; label: string; tag: string; year: string } | null>(null)

  // Interactive Spotlight + Lightning cursor position over the Leadership Hero Banner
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
    <PublicLayout>
      {/* ══════════════════════════════════════════════════════════════════
          1. INTERACTIVE LEADERSHIP HERO BANNER (Hover Reveals Warm Spotlight & Lightning)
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
        className="relative h-[70vh] min-h-[480px] max-h-[700px] overflow-hidden bg-[#1a0507] border-b border-white/10 select-none flex items-center justify-center"
      >
        {/* Base Deep Crimson-Mahogany Tinted Leadership Crowd Layer (matches reference image lighting) */}
        <img
          src={teamBanner}
          alt="Code Dynamos Builders & Leaders"
          className="logo-color absolute inset-0 w-full h-full object-cover object-top brightness-[0.65] contrast-125 sepia-[0.38] saturate-[1.8] hue-rotate-[-18deg]"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(135deg, rgba(110,12,18,0.72) 0%, rgba(56,6,12,0.56) 50%, rgba(16,4,8,0.88) 100%)',
            mixBlendMode: 'multiply',
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#160406]/55 via-transparent to-[#07090d]" />

        {/* Dynamic Golden-Amber Rim Spotlight on Hover */}
        <div
          className="logo-color absolute inset-0 pointer-events-none transition-opacity duration-300"
          style={{
            opacity: lightPos.active ? 1 : 0.35,
            WebkitMaskImage: lightPos.active
              ? `radial-gradient(280px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)`
              : 'radial-gradient(340px circle at 50% 42%, rgba(0,0,0,0.75) 0%, transparent 100%)',
            maskImage: lightPos.active
              ? `radial-gradient(280px circle at ${lightPos.x}px ${lightPos.y}px, rgba(0,0,0,1) 0%, rgba(0,0,0,0.45) 55%, rgba(0,0,0,0) 100%)`
              : 'radial-gradient(340px circle at 50% 42%, rgba(0,0,0,0.75) 0%, transparent 100%)',
          }}
        >
          <img
            src={teamBanner}
            alt=""
            aria-hidden="true"
            className="logo-color w-full h-full object-cover object-top brightness-125 contrast-115 sepia-[0.45] saturate-[2.2] hue-rotate-[-12deg]"
          />
          <div
            className="absolute inset-0 mix-blend-screen"
            style={{
              background: lightPos.active
                ? `radial-gradient(240px circle at ${lightPos.x}px ${lightPos.y}px, rgba(251,191,36,0.38) 0%, rgba(220,38,38,0.2) 55%, transparent 100%)`
                : 'radial-gradient(280px circle at 50% 42%, rgba(251,191,36,0.22) 0%, transparent 100%)',
            }}
          />
        </div>

        {/* Continuous Warm Golden Glow ONLY on the Hand-Drawn Center Crowns */}
        <div className="relative z-20 max-w-4xl mx-auto px-6 text-center pointer-events-none">
          <div className="flex items-center justify-center gap-6 sm:gap-10 -mb-3">
            {[-6, 7].map((tilt, ci) => (
              <motion.svg
                key={ci}
                viewBox="0 0 90 50"
                className="w-16 sm:w-20 h-10 sm:h-12"
                style={{ rotate: `${tilt}deg` }}
                animate={{
                  opacity: [0.7, 1, 0.7],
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
                <path
                  d="M15 36 H75"
                  stroke="#f59e0b"
                  strokeWidth="1.5"
                />
              </motion.svg>
            ))}
          </div>

          <div className="font-serif italic text-3xl sm:text-5xl text-[#F4F1EA] -mb-2 drop-shadow-[0_6px_28px_rgba(0,0,0,0.92)]">
            Code Dynamos
          </div>
          <h1 className="font-['Montserrat'] font-black uppercase text-5xl sm:text-7xl md:text-8xl tracking-[0.06em] text-white leading-none drop-shadow-[0_14px_45px_rgba(0,0,0,0.95)]">
            LEADER
          </h1>
          <p className="font-['Space_Grotesk'] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm md:text-base text-[#F4F1EA]/95 mt-3 drop-shadow">
            LEAD THE CHARGE, SHAPE THE LEGACY!
          </p>

          <div className="mt-7 pointer-events-auto">
            <button
              type="button"
              onClick={() =>
                profilesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              className="inline-flex items-center gap-2.5 bg-gradient-to-r from-[#fbbf24] to-[#d97706] text-[#07090d] font-['Montserrat'] font-black text-xs sm:text-sm px-7 py-3.5 rounded-full shadow-[0_0_32px_rgba(245,158,11,0.48)] hover:brightness-110 active:scale-95 transition-all"
            >
              <span>Meet Our Leaders</span>
              <ArrowDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════════
          2. ARCHITECTURAL DOSSIER TEAM PROFILES
      ══════════════════════════════════════════════════════════════════ */}
      <section ref={profilesRef} className="py-14 md:py-20 px-6 md:px-10 bg-[#07090d]">
        <div className="max-w-[1440px] mx-auto">
          {/* Header + Inline Clean Filter Pills */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div>
              <div className="font-mono text-[10px] uppercase tracking-[0.34em] text-[#ef4444] mb-2 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#fbbf24]" />
                <span>OPERATOR ROSTER // CMR UNIVERSITY</span>
              </div>
              <h2 className="font-['Montserrat'] font-black uppercase text-3xl sm:text-4xl text-[#F4F1EA]">
                Core &amp; Guild Architects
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
                      : 'border border-white/15 bg-white/[0.03] text-white/65 hover:border-[#fbbf24]/60 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {isLoading && liveTeam.length === 0 && (
            <div className="mb-6 font-mono text-[10px] uppercase tracking-widest text-white/40">
              Synchronizing operator roster...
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
                <DossierMemberCard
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

      {/* Profile Modal */}
      {selectedMember && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setSelectedMember(null)}
        >
          <div
            className="relative max-w-3xl w-full bg-[#0c0f17] border border-white/15 overflow-hidden flex flex-col md:flex-row shadow-2xl"
            style={{
              clipPath: 'polygon(0 0, calc(100% - 28px) 0, 100% 28px, 100% 100%, 28px 100%, 0 calc(100% - 28px))',
            }}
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
                  <span className="font-['Montserrat'] text-7xl font-black text-[#fbbf24]/30">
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
              <div className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.25em] text-[#fbbf24] mb-3">
                <UserCheck className="w-3.5 h-3.5 text-[#ef4444]" />
                <span>{selectedMember.tier}</span>
              </div>
              <h2 className="font-['Montserrat'] text-3xl font-black uppercase text-[#F4F1EA]">
                {selectedMember.name}
              </h2>
              <p className="font-mono text-sm font-bold text-[#ef4444] uppercase tracking-wider mt-1">
                {selectedMember.role}
              </p>

              <div className="mt-6 pt-5 border-t border-white/10 space-y-4">
                <div>
                  <div className="font-mono text-[9px] uppercase tracking-[0.26em] text-white/40">
                    Department / Unit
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
                        className="px-4 py-2 rounded-lg border border-white/20 text-xs font-mono uppercase hover:border-[#fbbf24] hover:text-[#fbbf24] transition-colors"
                      >
                        LinkedIn ↗
                      </a>
                    )}
                    {selectedMember.instagramUrl && (
                      <a
                        href={ensureAbsoluteUrl(selectedMember.instagramUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-lg border border-white/20 text-xs font-mono uppercase hover:border-[#ef4444] hover:text-[#ef4444] transition-colors"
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
