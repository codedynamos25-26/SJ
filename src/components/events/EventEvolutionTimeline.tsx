import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Calendar, ChevronLeft, ChevronRight, Cpu, MapPin, Users, X, Zap } from 'lucide-react'
import { getEventPhase, type ArenaEvent } from '../../data/fallbackArena'

export type TimelineEventItem = ArenaEvent

type ComponentKind =
  | 'gen1-vacuum'
  | 'retro-crt'
  | 'modern-pc'
  | 'quantum-core'
  | 'typewriter'
  | 'dot-printer'
  | 'printer-3d'
  | 'ic-chip'
  | 'neural-chip'

interface HardwareSpec {
  kind: ComponentKind
  gen: string
  eraYear: string
  name: string
  info: string
}

const COMPUTER_SPECS: HardwareSpec[] = [
  {
    kind: 'gen1-vacuum',
    gen: 'GEN-I',
    eraYear: '1946',
    name: 'ENIAC Vacuum Tube Computer',
    info: 'First-generation programmable mainframe powered by thermionic vacuum tubes, patch-cable buses, and relay logic.',
  },
  {
    kind: 'retro-crt',
    gen: 'GEN-II',
    eraYear: '1977',
    name: 'Retro CRT Desktop Computer',
    info: 'Early personal workstation era uniting phosphor CRT displays, 8-bit buses, and magnetic floppy storage.',
  },
  {
    kind: 'modern-pc',
    gen: 'GEN-III',
    eraYear: '2024',
    name: 'Modern Cyber Workstation',
    info: 'High-throughput multi-core developer workstation engineered for distributed systems, real-time rendering, and cloud builds.',
  },
  {
    kind: 'quantum-core',
    gen: 'GEN-NEXT',
    eraYear: '2028',
    name: 'Quantum Computing Core',
    info: 'Next-generation cryogenic qubit processor architecture unlocking parallel optimization and frontier computing.',
  },
]

const WORKSHOP_SPECS: HardwareSpec[] = [
  {
    kind: 'typewriter',
    gen: 'MK-I',
    eraYear: '1973',
    name: 'Electro-Mechanical Typewriter',
    info: 'Tactile mechanical key-lever terminal wired into early serial controllers—bridging physical keystrokes to digital memory.',
  },
  {
    kind: 'dot-printer',
    gen: 'MK-II',
    eraYear: '1988',
    name: 'Dot-Matrix Impact Printer',
    info: 'Precision stepper-driven printhead era translating bitmapped character matrices onto continuous tractor-feed output.',
  },
  {
    kind: 'printer-3d',
    gen: 'MK-NEXT',
    eraYear: '2025',
    name: 'Modern 3D Fabrication Printer',
    info: 'Computer-controlled multi-axis additive manufacturing rig turning digital CAD meshes into physical prototypes.',
  },
]

const HACKATHON_SPECS: HardwareSpec[] = [
  {
    kind: 'ic-chip',
    gen: 'SILICON-I',
    eraYear: '1978',
    name: 'Gold-Pin Ceramic Microprocessor',
    info: 'High-density integrated circuit die with gold wire-bond pins routing synchronous clock and instruction signals.',
  },
  {
    kind: 'neural-chip',
    gen: 'SILICON-NEXT',
    eraYear: '2026',
    name: 'Neural Tensor Processor',
    info: 'Modern stacked silicon accelerator designed for low-latency parallel inference and rapid hackathon prototyping.',
  },
]

function resolveHardwareSpec(eventType: string | undefined, idx: number, total: number): HardwareSpec {
  const lower = (eventType || '').toLowerCase()
  const pool =
    lower.includes('workshop') || lower.includes('bootcamp') || lower.includes('lab') || lower.includes('hands')
      ? WORKSHOP_SPECS
      : lower.includes('hack') || lower.includes('sprint') || lower.includes('contest')
        ? HACKATHON_SPECS
        : COMPUTER_SPECS

  if (total <= 1) return pool[Math.min(pool.length - 1, 1)] ?? pool[0]
  const ratio = idx / (total - 1)
  const mappedIdx = Math.min(pool.length - 1, Math.round(ratio * (pool.length - 1)))
  return pool[mappedIdx]
}

function extractEventYear(rawDate: string | undefined, fallbackYear: string): string {
  const match = (rawDate || '').match(/\b(19\d{2}|20\d{2})\b/)
  return match ? match[1] : fallbackYear
}

function formatShortDatePill(rawDate: string): string {
  const trimmed = (rawDate || '').trim()
  if (!trimmed) return 'TBA'
  const parts = trimmed.split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 3)} ${parts[1].replace(',', '')}`
  }
  return trimmed.slice(0, 10)
}

/**
 * Pure transparent-background 3D-shaded hardware renders (no background box!).
 * Hover or Active state lights up full color; Past is greyscaled until hovered.
 */
function Hardware3DRender({ kind, uid, large = false }: { kind: ComponentKind; uid: string; large?: boolean }) {
  const sizeClass = large
    ? 'w-56 h-48 sm:w-64 sm:h-56'
    : 'w-64 h-52 sm:w-80 sm:h-64 md:w-96 md:h-72'

  switch (kind) {
    case 'typewriter':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          <defs>
            <linearGradient id={`tw-body-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="45%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </linearGradient>
            <linearGradient id={`tw-paper-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </linearGradient>
          </defs>
          {/* Paper sheet */}
          <polygon points="95,22 185,12 192,68 102,78" fill={`url(#tw-paper-${uid})`} stroke="#94a3b8" strokeWidth="1.2" />
          <path d="M110 34 L172 28 M112 45 L164 40 M114 56 L152 52" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
          {/* Carriage & Platen Roller */}
          <rect x="64" y="56" width="152" height="22" rx="10" transform="rotate(-6 140 67)" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
          <circle cx="60" cy="74" r="9" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.4" />
          <circle cx="220" cy="58" r="9" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.4" />
          {/* 3D Isometric Steel Body */}
          <polygon points="50,104 226,86 248,136 70,156" fill={`url(#tw-body-${uid})`} stroke="#94a3b8" strokeWidth="1.4" />
          <polygon points="70,156 248,136 248,162 70,184" fill="#0f172a" stroke="#475569" strokeWidth="1.4" />
          <polygon points="50,104 70,156 70,184 50,132" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
          {/* Typebar Basket */}
          <path d="M98 98 Q142 74 188 92" fill="none" stroke="#fbbf24" strokeWidth="2.5" />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={110 + i * 9} y1="96" x2="142" y2="76" stroke="#cbd5e1" strokeWidth="1.4" />
          ))}
          {/* Shaded Brass & Ivory Keys */}
          {[0, 1, 2].map((r) =>
            Array.from({ length: 9 }, (_, c) => (
              <ellipse
                key={`${r}-${c}`}
                cx={86 + c * 16 + r * 4}
                cy={118 + r * 12 - c * 1.4}
                rx="5.5"
                ry="3.6"
                fill={r === 0 && c === 0 ? '#22d3ee' : '#fef3c7'}
                stroke="#d97706"
                strokeWidth="1.2"
              />
            )),
          )}
          {/* Spacebar */}
          <polygon points="108,154 202,144 206,151 112,162" fill="#f59e0b" stroke="#fde68a" strokeWidth="1.2" />
        </svg>
      )

    case 'dot-printer':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          <defs>
            <linearGradient id={`dp-top-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#94a3b8" />
              <stop offset="100%" stopColor="#334155" />
            </linearGradient>
          </defs>
          {/* Perforated Fanfold Paper */}
          <polygon points="94,18 190,10 198,86 102,94" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.3" />
          <path d="M112 36 L176 30 M114 48 L168 43 M116 60 L158 56" stroke="#0ea5e9" strokeWidth="2.2" strokeLinecap="round" />
          {/* 3D Printer Body */}
          <polygon points="44,96 226,80 250,124 68,142" fill={`url(#dp-top-${uid})`} stroke="#cbd5e1" strokeWidth="1.4" />
          <polygon points="68,142 250,124 250,170 68,188" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
          <polygon points="44,96 68,142 68,188 44,142" fill="#0f172a" stroke="#475569" strokeWidth="1.4" />
          {/* Printhead Slot + Glowing LEDs */}
          <polygon points="86,108 206,97 212,112 92,123" fill="#090d14" stroke="#38bdf8" strokeWidth="1.2" />
          <rect x="132" y="96" width="22" height="16" rx="2" fill="#f97316" stroke="#fde047" strokeWidth="1.2" />
          <circle cx="218" cy="144" r="4" fill="#22d3ee" />
          <circle cx="232" cy="142" r="4" fill="#facc15" />
        </svg>
      )

    case 'printer-3d':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          {/* 3D Heated Bed */}
          <polygon points="60,152 152,122 224,148 132,182" fill="#1e293b" stroke="#22d3ee" strokeWidth="1.6" />
          <polygon points="132,182 224,148 224,162 132,196" fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
          <polygon points="60,152 132,182 132,196 60,166" fill="#090d14" stroke="#334155" strokeWidth="1.4" />
          {/* Extrusion Gantry Frame */}
          <path d="M74 150 V48 L150 26 V122" fill="none" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M208 144 V42 L150 26" fill="none" stroke="#64748b" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Crossbar + Glowing Extruder Head */}
          <line x1="74" y1="84" x2="208" y2="70" stroke="#38bdf8" strokeWidth="4.5" />
          <rect x="128" y="66" width="26" height="28" rx="3" fill="#0f172a" stroke="#f97316" strokeWidth="1.8" />
          <polygon points="136,94 146,94 141,108" fill="#facc15" />
          {/* 3D Printed Wireframe Object on Bed */}
          <polygon points="122,148 142,138 162,148 142,158" fill="rgba(34,211,238,0.25)" stroke="#22d3ee" strokeWidth="1.4" />
          <polygon points="122,148 142,114 162,148" fill="rgba(250,204,21,0.18)" stroke="#facc15" strokeWidth="1.4" />
        </svg>
      )

    case 'gen1-vacuum':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          <defs>
            <radialGradient id={`vac-glow-${uid}`} cx="50%" cy="45%" r="55%">
              <stop offset="0%" stopColor="#fde047" stopOpacity="0.9" />
              <stop offset="45%" stopColor="#f97316" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#09090b" stopOpacity="0" />
            </radialGradient>
          </defs>
          {/* 3D Steel Mainframe Base */}
          <polygon points="48,144 150,114 236,142 134,176" fill="#334155" stroke="#94a3b8" strokeWidth="1.4" />
          <polygon points="134,176 236,142 236,184 134,214" fill="#0f172a" stroke="#475569" strokeWidth="1.4" />
          <polygon points="48,144 134,176 134,214 48,182" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
          {/* Three Glowing Glass Vacuum Tubes */}
          {[96, 142, 188].map((cx, i) => (
            <g key={cx}>
              <ellipse cx={cx} cy={138 - i * 4} rx="22" ry="26" fill={`url(#vac-glow-${uid})`} />
              <path
                d={`M${cx - 14} ${142 - i * 4} V${76 - i * 4} A14 14 0 0 1 ${cx + 14} ${76 - i * 4} V${142 - i * 4} Z`}
                fill="rgba(255,255,255,0.08)"
                stroke="#cbd5e1"
                strokeWidth="1.6"
              />
              <rect x={cx - 6} y={92 - i * 4} width="12" height="36" rx="2" fill="#1e293b" stroke="#f59e0b" strokeWidth="1.2" />
              <path d={`M${cx - 3} ${122 - i * 4} L${cx} ${98 - i * 4} L${cx + 3} ${122 - i * 4}`} fill="none" stroke="#fde047" strokeWidth="2" />
              <rect x={cx - 16} y={142 - i * 4} width="32" height="10" rx="2" fill="#b45309" stroke="#fbbf24" strokeWidth="1" />
            </g>
          ))}
          {/* Patch Cables */}
          <path d="M70 174 Q102 204 128 190" fill="none" stroke="#22d3ee" strokeWidth="2.5" />
          <path d="M164 188 Q195 206 218 170" fill="none" stroke="#f97316" strokeWidth="2.5" />
        </svg>
      )

    case 'retro-crt':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          {/* 3D Desk Base / Floppy Unit */}
          <polygon points="56,148 158,120 228,144 128,176" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.2" />
          <polygon points="128,176 228,144 228,172 128,204" fill="#64748b" stroke="#94a3b8" strokeWidth="1.2" />
          <polygon points="56,148 128,176 128,204 56,176" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1.2" />
          {/* Floppy Drive Slot */}
          <polygon points="146,178 198,162 198,170 146,186" fill="#0f172a" />
          {/* 3D CRT Monitor */}
          <polygon points="72,56 154,34 214,54 134,78" fill="#e2e8f0" stroke="#f8fafc" strokeWidth="1.2" />
          <polygon points="134,78 214,54 214,132 134,158" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1.2" />
          <polygon points="72,56 134,78 134,158 72,136" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.2" />
          {/* Phosphor CRT Screen */}
          <polygon points="82,68 126,84 126,138 82,122" fill="#06121a" stroke="#22d3ee" strokeWidth="1.6" />
          <path d="M90 88 L114 96 M90 100 L118 110 M90 112 L106 118" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="118" cy="128" r="2.6" fill="#facc15" />
        </svg>
      )

    case 'modern-pc':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          {/* Curved Sleek Ultrawide Monitor */}
          <polygon points="44,48 212,28 216,128 48,150" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <polygon points="52,56 204,38 207,120 55,140" fill="#05080f" stroke="#1e293b" strokeWidth="1.2" />
          {/* Glowing UI Windows inside screen */}
          <polygon points="64,68 130,60 132,116 66,124" fill="rgba(34,211,238,0.12)" stroke="#22d3ee" strokeWidth="1.2" />
          <polygon points="140,58 194,52 196,108 142,114" fill="rgba(250,204,21,0.12)" stroke="#facc15" strokeWidth="1.2" />
          <path d="M74 82 L116 77 M74 94 L106 90 M74 106 L120 100" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" />
          {/* Stand */}
          <polygon points="122,140 142,138 148,172 118,176" fill="#334155" />
          <polygon points="94,174 176,164 186,174 104,186" fill="#1e293b" stroke="#22d3ee" strokeWidth="1.4" />
          {/* 3D RGB Tower */}
          <polygon points="214,68 244,58 244,162 214,174" fill="#1e293b" stroke="#475569" strokeWidth="1.4" />
          <polygon points="196,60 214,68 214,174 196,164" fill="#0f172a" stroke="#f97316" strokeWidth="1.4" />
          <line x1="205" y1="78" x2="205" y2="154" stroke="#22d3ee" strokeWidth="3" strokeLinecap="round" />
        </svg>
      )

    case 'quantum-core':
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_42px_rgba(34,211,238,0.3)]`}>
          {/* Outer Cryogenic Rings */}
          <ellipse cx="140" cy="60" rx="68" ry="18" fill="none" stroke="#facc15" strokeWidth="2.5" />
          <ellipse cx="140" cy="94" rx="54" ry="15" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
          <ellipse cx="140" cy="128" rx="40" ry="12" fill="none" stroke="#f97316" strokeWidth="2" />
          {/* Vertical Cryo Pillars */}
          <path d="M78 60 L102 152 M202 60 L178 152 M140 42 V168" stroke="#cbd5e1" strokeWidth="2.2" />
          {/* Glowing Quantum Qubit Core */}
          <polygon points="140,124 166,140 140,158 114,140" fill="#22d3ee" fillOpacity="0.28" stroke="#22d3ee" strokeWidth="2" />
          <polygon points="114,140 140,158 140,188 114,170" fill="#0ea5e9" fillOpacity="0.22" stroke="#38bdf8" strokeWidth="1.8" />
          <polygon points="166,140 140,158 140,188 166,170" fill="#facc15" fillOpacity="0.25" stroke="#facc15" strokeWidth="1.8" />
          <circle cx="140" cy="156" r="8" fill="#fde047" />
        </svg>
      )

    case 'ic-chip':
    case 'neural-chip':
    default:
      return (
        <svg viewBox="0 0 280 220" className={`${sizeClass} overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.85)]`}>
          {/* Gold 3D Pins */}
          {Array.from({ length: 8 }, (_, i) => {
            const x = 86 + i * 15
            return (
              <g key={i}>
                <polygon points={`${x},134 ${x + 6},134 ${x + 12},162 ${x + 6},162`} fill="#facc15" stroke="#b45309" strokeWidth="0.8" />
                <polygon points={`${x - 10},70 ${x - 4},70 ${x + 2},92 ${x - 4},92`} fill="#fbbf24" stroke="#b45309" strokeWidth="0.8" />
              </g>
            )
          })}
          {/* 3D Isometric Ceramic Chip */}
          <polygon points="64,104 144,68 222,102 142,140" fill="#1e293b" stroke="#facc15" strokeWidth="2" />
          <polygon points="64,104 142,140 142,158 64,122" fill="#0f172a" stroke="#475569" strokeWidth="1.4" />
          <polygon points="142,140 222,102 222,120 142,158" fill="#090d14" stroke="#475569" strokeWidth="1.4" />
          {/* Glowing Inner Die */}
          <polygon points="104,104 144,86 182,103 142,122" fill="#090d14" stroke="#22d3ee" strokeWidth="1.8" />
          <circle cx="142" cy="104" r="7" fill={kind === 'neural-chip' ? '#22d3ee' : '#f97316'} />
        </svg>
      )
  }
}

const EventEvolutionTimeline = ({
  events,
  onRsvp,
  isRsvpPending,
}: {
  events: TimelineEventItem[]
  onRsvp?: (ev: TimelineEventItem) => void
  isRsvpPending?: (eventId: string) => boolean
}) => {
  const railRef = useRef<HTMLDivElement | null>(null)
  const items = useMemo(() => [...events].reverse(), [events])

  const initialActiveIndex = useMemo(() => {
    if (items.length === 0) return 0
    const firstActive = items.findIndex((ev) => getEventPhase(ev) === 'Active')
    if (firstActive !== -1) return firstActive
    const firstUpcoming = items.findIndex((ev) => getEventPhase(ev) === 'Upcoming')
    if (firstUpcoming !== -1) return firstUpcoming
    return items.length - 1
  }, [items])

  const [activeIdx, setActiveIdx] = useState(initialActiveIndex)
  const [selectedEvent, setSelectedEvent] = useState<TimelineEventItem | null>(null)

  useEffect(() => {
    setActiveIdx(initialActiveIndex)
  }, [initialActiveIndex])

  const stepBy = useCallback(
    (delta: number) => {
      setActiveIdx((prev) => {
        const next = Math.max(0, Math.min(items.length - 1, prev + delta))
        return next
      })
    },
    [items.length],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedEvent) {
        if (e.key === 'Escape') setSelectedEvent(null)
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepBy(1)
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepBy(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectedEvent, stepBy])

  // Convert mouse wheel vertical scroll over the timeline area into horizontal left/right stepping & rail scroll
  const handleWheelScroll = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      const rail = railRef.current
      if (!rail) return
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        rail.scrollLeft += e.deltaY
      }
    },
    [],
  )

  if (items.length === 0) {
    return (
      <section className="min-h-[85dvh] bg-[#050608] flex items-center justify-center pt-28 px-6">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/45">
          No events published yet.
        </p>
      </section>
    )
  }

  const safeIdx = Math.max(0, Math.min(items.length - 1, activeIdx))
  const currentEvent = items[safeIdx]
  const currentPhase = getEventPhase(currentEvent)
  const currentHardware = resolveHardwareSpec(currentEvent.type, safeIdx, items.length)
  const bgYear = extractEventYear(currentEvent.date, currentHardware.eraYear)

  return (
    <section
      className="relative min-h-[100dvh] bg-[#050608] text-white flex flex-col justify-between pt-28 md:pt-32 pb-16 sm:pb-12 px-4 sm:px-8 md:px-14 overflow-hidden select-none"
      aria-label="Computing Evolution Events Timeline"
    >
      {/* Atmospheric Colored Glow */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background:
            currentPhase === 'Upcoming'
              ? 'radial-gradient(circle at 65% 48%, rgba(255,255,255,0.03) 0%, transparent 55%)'
              : currentPhase === 'Finished'
                ? 'radial-gradient(circle at 65% 48%, rgba(148,163,184,0.08) 0%, transparent 55%)'
                : 'radial-gradient(circle at 22% 48%, rgba(34,211,238,0.12) 0%, transparent 40%), radial-gradient(circle at 70% 48%, rgba(250,204,21,0.12) 0%, transparent 52%)',
        }}
      />

      {/* Top Centered Header (Clear of Top-Left Club Logo) */}
      <div className="relative z-20 max-w-3xl mx-auto text-center">
        <div className="text-[10.5px] font-black tracking-[0.42em] uppercase mb-1.5 font-['Space_Mono'] text-[#22d3ee]">
          TIMELINE // {currentEvent.type?.toUpperCase() || 'EVENT'} ARCHIVE
        </div>
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight font-['Montserrat'] text-[#F4F1EA]">
          Events Evolution
        </h1>
      </div>

      {/* Main Stage: Giant Year Watermark + Horizontal Cable/Bits Timeline + 3D Transparent Component */}
      <div
        onWheel={handleWheelScroll}
        className="relative z-10 max-w-[1400px] w-full mx-auto my-auto py-8 flex flex-col lg:grid lg:grid-cols-12 items-center gap-8"
      >
        {/* Giant Background Corresponding Year Watermark */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${currentEvent.id}-${bgYear}`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.03 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center lg:justify-end lg:pr-10 overflow-hidden z-0"
          >
            <span
              className={`font-serif font-black text-[clamp(7.5rem,24vw,21rem)] leading-none tracking-[-0.04em] transition-colors duration-500 ${
                currentPhase === 'Finished'
                  ? 'text-zinc-500/20'
                  : currentPhase === 'Upcoming'
                    ? 'text-white/[0.04]'
                    : 'text-[#334e68]/45'
              }`}
            >
              {bgYear}
            </span>
          </motion.div>
        </AnimatePresence>

        {/* Left Column: Colored Cable / Bits Horizontal Rail + Active Event Info */}
        <div className="w-full lg:col-span-6 relative z-10 flex flex-col gap-10">
          <div
            ref={railRef}
            className="relative pt-10 pb-5 overflow-x-auto no-scrollbar"
          >
            <div className="relative inline-flex items-center min-w-max gap-6 sm:gap-8 px-2">
              {/* Multi-Colored Data Cable & Flowing Bits Line */}
              <div className="pointer-events-none absolute left-0 right-0 bottom-[12px] h-[6px] flex items-center">
                {/* Base Dual-Strand Colored Cable */}
                <div className="w-full h-[2px] rounded-full bg-gradient-to-r from-zinc-600 via-[#22d3ee] via-[#a3e635] to-[#f97316] opacity-80 shadow-[0_0_12px_rgba(34,211,238,0.45)]" />
                {/* Animated Traveling Data Bits along the Cable */}
                <motion.div
                  animate={{ x: ['0%', '100%'] }}
                  transition={{ repeat: Infinity, duration: 2.8, ease: 'linear' }}
                  className="absolute left-0 w-16 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#fde047] to-[#22d3ee] blur-[0.5px] shadow-[0_0_10px_#22d3ee]"
                />
                <motion.div
                  animate={{ x: ['0%', '100%'] }}
                  transition={{ repeat: Infinity, duration: 2.8, delay: 1.4, ease: 'linear' }}
                  className="absolute left-0 w-10 h-[3px] rounded-full bg-gradient-to-r from-transparent via-[#22d3ee] to-[#facc15] shadow-[0_0_8px_#facc15]"
                />
              </div>

              {items.map((ev, idx) => {
                const phase = getEventPhase(ev)
                const isSelected = idx === safeIdx
                const pillDate = formatShortDatePill(ev.date)

                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className="group relative flex flex-col items-center focus:outline-none cursor-pointer"
                    title={`${ev.title} (${ev.date})`}
                  >
                    {/* Date Pill above Node */}
                    <div
                      className={`mb-3 px-3 py-1 rounded-lg text-[10px] font-mono font-bold tracking-wider whitespace-nowrap transition-all duration-300 ${
                        phase === 'Upcoming'
                          ? isSelected
                            ? 'bg-[#050608] border border-white/45 text-white shadow-[0_0_16px_rgba(255,255,255,0.12)]'
                            : 'bg-[#050608] border border-white/12 text-white/45'
                          : phase === 'Finished'
                            ? isSelected
                              ? 'bg-zinc-700/60 border border-zinc-300/60 text-zinc-100 grayscale'
                              : 'bg-zinc-800/70 border border-zinc-500/30 text-zinc-400 grayscale'
                            : isSelected
                              ? 'bg-[#091318] border border-[#22d3ee] text-[#fde047] shadow-[0_0_22px_rgba(34,211,238,0.5)]'
                              : 'bg-[#0b161d] border border-[#22d3ee]/40 text-[#67e8f9] hover:border-[#facc15]'
                      }`}
                    >
                      {pillDate}
                    </div>

                    {/* Circular Node with Blinking Beacon on Active Event */}
                    <span className="relative z-10 flex items-center justify-center">
                      {phase === 'Active' && (
                        <span
                          className={`absolute rounded-full animate-ping ${
                            isSelected ? 'w-7 h-7 bg-[#22d3ee]/45' : 'w-5 h-5 bg-[#facc15]/35'
                          }`}
                        />
                      )}
                      <span
                        className={`relative rounded-full transition-all duration-300 ${
                          phase === 'Upcoming'
                            ? isSelected
                              ? 'w-4 h-4 bg-black border-2 border-white/70'
                              : 'w-3.5 h-3.5 bg-black border border-white/25'
                            : phase === 'Finished'
                              ? isSelected
                                ? 'w-4 h-4 bg-zinc-300 ring-4 ring-zinc-400/25 grayscale'
                                : 'w-3.5 h-3.5 bg-zinc-500 grayscale'
                              : isSelected
                                ? 'w-5 h-5 bg-gradient-to-br from-[#22d3ee] to-[#facc15] ring-4 ring-[#22d3ee]/35 shadow-[0_0_24px_rgba(34,211,238,0.9)]'
                                : 'w-4 h-4 bg-[#22d3ee] shadow-[0_0_12px_rgba(34,211,238,0.6)] hover:bg-[#facc15]'
                        }`}
                      />
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Bottom-Left Event Info Block */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentEvent.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="max-w-md space-y-3"
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`text-2xl sm:text-3xl font-black tracking-tight font-['Montserrat'] ${
                    currentPhase === 'Finished'
                      ? 'text-zinc-300 grayscale'
                      : currentPhase === 'Upcoming'
                        ? 'text-white/80'
                        : 'bg-gradient-to-r from-[#22d3ee] via-[#a3e635] to-[#facc15] bg-clip-text text-transparent'
                  }`}
                >
                  {currentEvent.date}
                </span>

                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest border inline-flex items-center gap-1.5 ${
                    currentPhase === 'Finished'
                      ? 'border-zinc-500/40 bg-zinc-700/30 text-zinc-300'
                      : currentPhase === 'Upcoming'
                        ? 'border-white/15 bg-black text-white/60'
                        : 'border-[#22d3ee]/45 bg-[#22d3ee]/10 text-[#22d3ee]'
                  }`}
                >
                  {currentPhase === 'Active' && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#22d3ee] animate-ping" />
                  )}
                  {currentPhase === 'Finished' ? 'PAST // GREYSCALED' : currentPhase === 'Upcoming' ? 'UPCOMING // BLOCKED' : 'ACTIVE LIVE'}
                </span>
              </div>

              <h2 className="text-xl sm:text-2xl font-bold text-[#F4F1EA] font-['Montserrat']">
                {currentEvent.title}
              </h2>

              <p className="text-xs sm:text-sm text-white/65 font-body leading-relaxed line-clamp-3">
                {currentEvent.description}
              </p>

              <button
                type="button"
                onClick={() => setSelectedEvent(currentEvent)}
                className={`inline-flex items-center gap-2 pt-1 text-[11px] font-mono uppercase tracking-[0.22em] transition-colors cursor-pointer ${
                  currentPhase === 'Finished'
                    ? 'text-zinc-400 hover:text-white'
                    : currentPhase === 'Upcoming'
                      ? 'text-white/65 hover:text-white'
                      : 'text-[#22d3ee] hover:text-[#facc15]'
                }`}
              >
                <span>Click 3D component for details</span>
                <span>→</span>
              </button>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Right Column: Transparent-Background 3D Hardware Component (Hover Brings Color!) */}
        <div className="w-full lg:col-span-6 relative z-10 flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            <motion.button
              key={`${currentEvent.id}-hw`}
              type="button"
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -12 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => setSelectedEvent(currentEvent)}
              className="group relative flex flex-col items-center justify-center focus:outline-none cursor-pointer"
              title="Click component to open event & hardware details"
            >
              <div
                className={`relative flex items-center justify-center transition-all duration-500 group-hover:scale-105 ${
                  currentPhase === 'Finished'
                    ? 'grayscale opacity-70 group-hover:grayscale-0 group-hover:opacity-100'
                    : currentPhase === 'Upcoming'
                      ? 'grayscale brightness-[0.35] group-hover:grayscale-0 group-hover:brightness-100'
                      : 'grayscale-0 drop-shadow-[0_0_26px_rgba(34,211,238,0.22)] group-hover:drop-shadow-[0_0_34px_rgba(250,204,21,0.32)]'
                }`}
              >
                <Hardware3DRender kind={currentHardware.kind} uid={currentEvent.id} />
              </div>

              {/* Upcoming Black Date Block Overlay */}
              {currentPhase === 'Upcoming' && (
                <div className="mt-1 px-5 py-2.5 rounded-xl bg-[#050608] border border-white/15 shadow-2xl text-center group-hover:border-[#22d3ee]/50 transition-colors">
                  <div className="text-[9px] font-mono uppercase tracking-[0.28em] text-white/45">
                    UPCOMING DATE
                  </div>
                  <div className="text-base sm:text-lg font-black font-['Montserrat'] text-white">
                    {currentEvent.date}
                  </div>
                </div>
              )}

              <div className="mt-2 px-3 py-1 rounded-full bg-black/65 border border-white/10 font-mono text-[10px] uppercase tracking-[0.22em] text-white/60 group-hover:text-[#22d3ee] group-hover:border-[#22d3ee]/40 transition-colors">
                {currentHardware.name} · {currentEvent.type}
              </div>
            </motion.button>
          </AnimatePresence>
        </div>
      </div>

      {/* Bottom Arrow + Segmented Bars */}
      <div className="relative z-20 max-w-md w-full mx-auto flex items-center justify-center gap-5 pt-4">
        <button
          type="button"
          onClick={() => stepBy(-1)}
          disabled={safeIdx <= 0}
          aria-label="Previous event"
          className="p-2 text-white/55 hover:text-white disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-1.5">
          {items.map((ev, idx) => {
            const phase = getEventPhase(ev)
            const active = idx === safeIdx
            return (
              <button
                key={ev.id}
                type="button"
                onClick={() => setActiveIdx(idx)}
                aria-label={`Select ${ev.title}`}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                  active
                    ? phase === 'Finished'
                      ? 'w-7 bg-zinc-300'
                      : phase === 'Upcoming'
                        ? 'w-7 bg-white/75'
                        : 'w-7 bg-[#22d3ee] shadow-[0_0_12px_#22d3ee]'
                    : 'w-4 bg-white/20 hover:bg-white/40'
                }`}
              />
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => stepBy(1)}
          disabled={safeIdx >= items.length - 1}
          aria-label="Next event"
          className="p-2 text-white/55 hover:text-white disabled:opacity-20 transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Split 2-Column Popup Card: LEFT = 3D Component & Info | RIGHT = Event Photo & Details */}
      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
            onClick={() => setSelectedEvent(null)}
          >
            {(() => {
              const modalIdx = Math.max(0, items.findIndex((x) => x.id === selectedEvent.id))
              const modalSpec = resolveHardwareSpec(selectedEvent.type, modalIdx, items.length)
              const modalPhase = getEventPhase(selectedEvent)
              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.94, y: 10 }}
                  transition={{ duration: 0.22 }}
                  onClick={(e) => e.stopPropagation()}
                  className="bg-[#090c12] border border-white/15 rounded-2xl max-w-3xl w-full max-h-[90dvh] overflow-y-auto shadow-[0_30px_90px_rgba(0,0,0,0.95)] relative grid grid-cols-1 md:grid-cols-12"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedEvent(null)}
                    aria-label="Close event details"
                    className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-white/75 hover:text-white hover:border-[#22d3ee] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>

                  {/* LEFT SIDE: 3D Component Pic & Hardware Info */}
                  <div className="md:col-span-5 bg-[#05070b] p-6 flex flex-col items-center justify-between border-b md:border-b-0 md:border-r border-white/10 relative overflow-hidden">
                    <div
                      className="pointer-events-none absolute inset-0 opacity-[0.06]"
                      style={{
                        backgroundImage: 'radial-gradient(rgba(34,211,238,0.6) 1px, transparent 1px)',
                        backgroundSize: '18px 18px',
                      }}
                    />

                    <div className="w-full flex items-center justify-between relative z-10">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.22em] text-[#22d3ee]">
                        <Cpu className="w-3.5 h-3.5" />
                        {modalSpec.gen} · {modalSpec.eraYear}
                      </span>
                    </div>

                    <div className="my-4 relative z-10 flex items-center justify-center">
                      <Hardware3DRender kind={modalSpec.kind} uid={`modal-${selectedEvent.id}`} large />
                    </div>

                    <div className="w-full relative z-10 space-y-1.5 pt-3 border-t border-white/10">
                      <h4 className="font-['Montserrat'] font-black text-base text-[#F4F1EA]">
                        {modalSpec.name}
                      </h4>
                      <p className="text-xs text-white/60 leading-relaxed font-body">
                        {modalSpec.info}
                      </p>
                    </div>
                  </div>

                  {/* RIGHT SIDE: Event Photo & Full Event Details */}
                  <div className="md:col-span-7 flex flex-col">
                    {selectedEvent.image && (
                      <div className="relative h-44 sm:h-48 bg-black overflow-hidden border-b border-white/10">
                        <img
                          src={selectedEvent.image}
                          alt={selectedEvent.title}
                          className={`w-full h-full object-cover logo-color ${
                            modalPhase === 'Finished' ? 'grayscale' : ''
                          }`}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#090c12] via-transparent to-black/35" />
                        <div className="absolute bottom-3 left-4 flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded bg-[#22d3ee] text-[#050608] font-mono text-[10px] font-black uppercase tracking-wider">
                            {selectedEvent.type}
                          </span>
                          <span className="px-2.5 py-1 rounded bg-black/80 border border-white/15 font-mono text-[10px] uppercase text-white/85">
                            {modalPhase}
                          </span>
                        </div>
                      </div>
                    )}

                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-3">
                        <h3 className="text-2xl font-black text-[#F4F1EA] font-['Montserrat'] leading-tight">
                          {selectedEvent.title}
                        </h3>
                        <p className="text-sm text-white/70 font-body leading-relaxed">
                          {selectedEvent.description}
                        </p>

                        <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs font-mono">
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <Calendar className="w-4 h-4 text-[#22d3ee] shrink-0" />
                            <span className="truncate text-white/85">{selectedEvent.date}</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <MapPin className="w-4 h-4 text-[#facc15] shrink-0" />
                            <span className="truncate text-white/85">{selectedEvent.location || 'CMR University'}</span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <Users className="w-4 h-4 text-emerald-400 shrink-0" />
                            <span className="text-white/85">
                              {selectedEvent.slots} / {selectedEvent.total} seats
                            </span>
                          </div>
                          <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 flex items-center gap-2">
                            <Zap className="w-4 h-4 text-[#f97316] shrink-0" />
                            <span className="text-white/85">+{selectedEvent.enrollmentXp || 0} XP</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-white/10">
                        {onRsvp && modalPhase !== 'Finished' && (
                          <button
                            type="button"
                            disabled={isRsvpPending?.(selectedEvent.id) || (selectedEvent.slots <= 0 && !selectedEvent.enrolledByMe)}
                            onClick={() => onRsvp(selectedEvent)}
                            className={`flex-1 py-2.5 px-4 rounded-lg font-mono text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-45 ${
                              selectedEvent.enrolledByMe
                                ? 'border border-red-400/50 text-red-300 hover:bg-red-500/15'
                                : 'bg-gradient-to-r from-[#22d3ee] to-[#facc15] text-[#050608] hover:brightness-110'
                            }`}
                          >
                            {isRsvpPending?.(selectedEvent.id)
                              ? 'Processing...'
                              : selectedEvent.enrolledByMe
                                ? 'Cancel RSVP'
                                : selectedEvent.slots <= 0
                                  ? 'Seats Full'
                                  : 'Register Now'}
                          </button>
                        )}

                        <Link
                          to={`/events/${selectedEvent.id}`}
                          className="py-2.5 px-4 rounded-lg border border-white/20 text-white/85 hover:border-[#22d3ee] hover:text-[#22d3ee] font-mono text-xs uppercase tracking-wider transition-colors"
                        >
                          Full Details →
                        </Link>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )
            })()}
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}

export default EventEvolutionTimeline
