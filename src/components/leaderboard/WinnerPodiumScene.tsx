import { motion } from 'framer-motion'

export interface PodiumWinner {
  id: string
  name: string
  xp: number
  avatar?: string
  department?: string
  year?: string
  semester?: string
  track: string
  badge: string
  dynamicPos: number
  leetcodeSolved?: number
  leetcodeRating?: number
}

interface WinnerPodiumSceneProps {
  winners: PodiumWinner[]
  view: 'club' | 'leetcode'
  onSelectWinner: (winner: PodiumWinner) => void
}

/**
 * 1st Place: Gold/Bronze Happy Robot holding the Red & Gold "WINNER" Rosette Ribbon
 */
function GoldWinnerRobot() {
  return (
    <svg
      viewBox="0 0 210 185"
      className="w-28 h-24 sm:w-44 sm:h-40 md:w-52 md:h-44 drop-shadow-[0_18px_32px_rgba(0,0,0,0.85)] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="goldHead" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="45%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#451a03" />
        </radialGradient>
        <radialGradient id="goldBody" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fcd34d" />
          <stop offset="55%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#3b1806" />
        </radialGradient>
        <linearGradient id="rosetteRed" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f87171" />
          <stop offset="48%" stopColor="#dc2626" />
          <stop offset="100%" stopColor="#7f1d1d" />
        </linearGradient>
      </defs>

      {/* Red & Gold Winner Rosette Ribbon held up in right hand */}
      <g transform="translate(148, 38) rotate(8)">
        {/* Two flowing ribbon tails */}
        <path d="M-12 24 L-24 72 L-11 63 L-3 75 L4 26 Z" fill="#b91c1c" stroke="#fbbf24" strokeWidth="1.2" />
        <path d="M4 26 L12 75 L20 63 L32 70 L18 22 Z" fill="#dc2626" stroke="#fbbf24" strokeWidth="1.2" />
        {/* Pleated rosette outer burst */}
        {Array.from({ length: 16 }, (_, i) => (
          <ellipse
            key={i}
            cx="0"
            cy="-25"
            rx="5.2"
            ry="12"
            fill={i % 2 === 0 ? 'url(#rosetteRed)' : '#b91c1c'}
            stroke="#fbbf24"
            strokeWidth="0.7"
            transform={`rotate(${i * 22.5})`}
          />
        ))}
        <circle cx="0" cy="0" r="21" fill="#dc2626" stroke="#fde047" strokeWidth="2.4" />
        <circle cx="0" cy="0" r="16.5" fill="#991b1b" stroke="#fbbf24" strokeWidth="1" />
        <text
          x="0"
          y="3.5"
          textAnchor="middle"
          fill="#fef08a"
          fontSize="7.8"
          fontWeight="900"
          fontFamily="Montserrat, sans-serif"
          letterSpacing="0.7"
        >
          WINNER
        </text>
      </g>

      {/* Left arm waving */}
      <path d="M58 104 Q32 98 25 82" fill="none" stroke="#92400e" strokeWidth="10" strokeLinecap="round" />
      <circle cx="23" cy="80" r="7" fill="url(#goldBody)" />

      {/* Right arm raised holding rosette */}
      <path d="M108 102 Q132 88 139 66" fill="none" stroke="#b45309" strokeWidth="10" strokeLinecap="round" />
      <circle cx="140" cy="64" r="6.5" fill="url(#goldBody)" />

      {/* Jumping legs */}
      <path d="M72 138 Q65 156 58 164" fill="none" stroke="#78350f" strokeWidth="11" strokeLinecap="round" />
      <ellipse cx="55" cy="166" rx="10" ry="6" fill="url(#goldBody)" />
      <path d="M96 138 Q106 156 112 163" fill="none" stroke="#78350f" strokeWidth="11" strokeLinecap="round" />
      <ellipse cx="115" cy="165" rx="10" ry="6" fill="url(#goldBody)" />

      {/* Torso */}
      <rect x="58" y="92" width="52" height="50" rx="18" fill="url(#goldBody)" stroke="#fde68a" strokeWidth="1.2" strokeOpacity="0.45" />
      <circle cx="84" cy="116" r="11" fill="#1c1917" stroke="#fbbf24" strokeWidth="1.6" />
      <circle cx="84" cy="116" r="5" fill="#38bdf8" />

      {/* Round Head + Dark Visor with Happy Cyan ^ ^ Eyes */}
      <rect x="44" y="28" width="80" height="62" rx="30" fill="url(#goldHead)" stroke="#fef3c7" strokeWidth="1.4" strokeOpacity="0.5" />
      {/* Ear domes */}
      <rect x="37" y="49" width="9" height="20" rx="4.5" fill="#92400e" stroke="#fbbf24" strokeWidth="1" />
      <rect x="122" y="49" width="9" height="20" rx="4.5" fill="#92400e" stroke="#fbbf24" strokeWidth="1" />
      {/* Visor screen */}
      <rect x="54" y="40" width="60" height="38" rx="16" fill="#090d16" stroke="#451a03" strokeWidth="2.5" />
      {/* Glowing ^ ^ happy eyes + smile */}
      <path d="M66 57 Q72 48 78 57" fill="none" stroke="#67e8f9" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M90 57 Q96 48 102 57" fill="none" stroke="#67e8f9" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M77 65 Q84 71 91 65" fill="none" stroke="#67e8f9" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/**
 * 2nd Place: White & Orange Spherical Droid (BB-8 Style)
 */
function SilverOrangeSphereRobot() {
  return (
    <svg
      viewBox="0 0 150 150"
      className="w-20 h-20 sm:w-32 sm:h-32 md:w-36 md:h-36 drop-shadow-[0_16px_28px_rgba(0,0,0,0.8)] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="whiteShell" cx="35%" cy="28%" r="70%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="65%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </radialGradient>
        <radialGradient id="orangeRing" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fdba74" />
          <stop offset="55%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#7c2d12" />
        </radialGradient>
      </defs>

      <g transform="rotate(-14 75 82)">
        {/* Antennas */}
        <line x1="69" y1="10" x2="69" y2="28" stroke="#e2e8f0" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="78" y1="16" x2="78" y2="29" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" />

        {/* Dome Head */}
        <path d="M46 52 A29 29 0 0 1 104 52 Z" fill="url(#whiteShell)" stroke="#94a3b8" strokeWidth="1" />
        <path d="M51 44 H99" stroke="#ea580c" strokeWidth="4" strokeLinecap="round" />
        {/* Primary dark optic eye */}
        <circle cx="75" cy="36" r="7.5" fill="#0f172a" stroke="#e2e8f0" strokeWidth="1.5" />
        <circle cx="77" cy="34" r="2.2" fill="#93c5fd" />
        <circle cx="88" cy="41" r="3.2" fill="#0f172a" />

        {/* Little cheerful raised arms */}
        <path d="M35 80 Q18 68 17 52" fill="none" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
        <circle cx="17" cy="50" r="4.5" fill="#cbd5e1" />
        <path d="M115 80 Q132 68 133 52" fill="none" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" />
        <circle cx="133" cy="50" r="4.5" fill="#cbd5e1" />

        {/* Spherical Rolling Body */}
        <circle cx="75" cy="94" r="42" fill="url(#whiteShell)" />
        {/* Orange mechanical circle panels */}
        <circle cx="75" cy="94" r="21" fill="none" stroke="url(#orangeRing)" strokeWidth="7" />
        <circle cx="75" cy="94" r="10" fill="#64748b" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M36 88 A42 42 0 0 1 46 66" fill="none" stroke="#ea580c" strokeWidth="5.5" strokeLinecap="round" />
        <path d="M104 122 A42 42 0 0 0 114 98" fill="none" stroke="#ea580c" strokeWidth="5.5" strokeLinecap="round" />
      </g>
    </svg>
  )
}

/**
 * 3rd Place: Teal/Mint Cute Boxy Robot with Binocular Eyes
 */
function TealBinocularRobot() {
  return (
    <svg
      viewBox="0 0 155 160"
      className="w-20 h-20 sm:w-32 sm:h-32 md:w-36 md:h-36 drop-shadow-[0_16px_28px_rgba(0,0,0,0.8)] overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tealMetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#99f6e4" />
          <stop offset="50%" stopColor="#14b8a6" />
          <stop offset="100%" stopColor="#115e59" />
        </linearGradient>
      </defs>

      <g transform="rotate(8 78 85)">
        {/* Top antenna */}
        <line x1="95" y1="12" x2="95" y2="28" stroke="#cbd5e1" strokeWidth="2.5" />
        <circle cx="95" cy="10" r="4" fill="#ef4444" />

        {/* Waving arms */}
        <path d="M44 92 Q26 78 24 62" fill="none" stroke="#0f766e" strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="24" cy="60" r="5.5" fill="#99f6e4" />
        <path d="M112 92 Q130 78 134 64" fill="none" stroke="#0f766e" strokeWidth="8.5" strokeLinecap="round" />
        <circle cx="134" cy="62" r="5.5" fill="#99f6e4" />

        {/* Stepping legs */}
        <path d="M64 126 L56 146" stroke="#115e59" strokeWidth="10" strokeLinecap="round" />
        <rect x="44" y="143" width="18" height="8" rx="4" fill="#14b8a6" />
        <path d="M92 126 L102 142" stroke="#115e59" strokeWidth="10" strokeLinecap="round" />
        <rect x="94" y="139" width="18" height="8" rx="4" fill="#14b8a6" />

        {/* Boxy Torso */}
        <rect x="47" y="80" width="62" height="48" rx="11" fill="url(#tealMetal)" stroke="#ccfbf1" strokeWidth="1.2" strokeOpacity="0.45" />
        <rect x="59" y="92" width="38" height="22" rx="5" fill="#0f172a" stroke="#5eead4" strokeWidth="1" />
        <circle cx="69" cy="103" r="3.5" fill="#fbbf24" />
        <circle cx="79" cy="103" r="3.5" fill="#ef4444" />
        <circle cx="89" cy="103" r="3.5" fill="#38bdf8" />

        {/* Boxy Head + Big Expressive Binocular Eyes */}
        <rect x="40" y="25" width="76" height="52" rx="14" fill="url(#tealMetal)" stroke="#ccfbf1" strokeWidth="1.3" strokeOpacity="0.55" />
        <circle cx="62" cy="49" r="15" fill="#1e293b" stroke="#e2e8f0" strokeWidth="2.5" />
        <circle cx="94" cy="49" r="15" fill="#1e293b" stroke="#e2e8f0" strokeWidth="2.5" />
        <circle cx="62" cy="49" r="8" fill="#020617" />
        <circle cx="94" cy="49" r="8" fill="#020617" />
        <circle cx="65" cy="46" r="3" fill="#ffffff" />
        <circle cx="97" cy="46" r="3" fill="#ffffff" />
        {/* Happy little smile */}
        <path d="M70 67 Q78 72 86 67" fill="none" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
      </g>
    </svg>
  )
}

const CONFETTI_RIBBONS = [
  { left: '8%', top: '24%', color: '#ef4444', rotate: -24, w: 34 },
  { left: '16%', top: '12%', color: '#fbbf24', rotate: 18, w: 28 },
  { left: '25%', top: '36%', color: '#38bdf8', rotate: -14, w: 30 },
  { left: '74%', top: '14%', color: '#fbbf24', rotate: 28, w: 34 },
  { left: '84%', top: '28%', color: '#38bdf8', rotate: -22, w: 30 },
  { left: '90%', top: '48%', color: '#ef4444', rotate: 16, w: 32 },
  { left: '12%', top: '56%', color: '#34d399', rotate: 32, w: 26 },
  { left: '80%', top: '62%', color: '#fbbf24', rotate: -28, w: 28 },
]

const CONFETTI_DOTS = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${8 + ((i * 37) % 84)}%`,
  top: `${6 + ((i * 23) % 62)}%`,
  color: ['#fbbf24', '#ef4444', '#38bdf8', '#34d399', '#e879f9'][i % 5],
  size: 4 + (i % 4) * 1.8,
  delay: (i % 7) * 0.25,
}))

export default function WinnerPodiumScene({
  winners,
  view,
  onSelectWinner,
}: WinnerPodiumSceneProps) {
  const second = winners.find((w) => w.dynamicPos === 2) ?? winners[1]
  const first = winners.find((w) => w.dynamicPos === 1) ?? winners[0]
  const third = winners.find((w) => w.dynamicPos === 3) ?? winners[2]

  const slots = [
    { item: second, rank: 2 as const, suffix: 'nd', blockH: 'h-[106px] sm:h-[144px]', delay: 0.08 },
    { item: first, rank: 1 as const, suffix: 'st', blockH: 'h-[138px] sm:h-[188px]', delay: 0 },
    { item: third, rank: 3 as const, suffix: 'rd', blockH: 'h-[86px] sm:h-[112px]', delay: 0.14 },
  ].filter((s): s is typeof s & { item: PodiumWinner } => Boolean(s.item))

  return (
    <div className="relative w-full max-w-5xl mx-auto pt-6 pb-2 select-none">
      {/* Subtle Celebratory Confetti Dots & Curling Ribbons Matching Reference */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CONFETTI_DOTS.map((d) => (
          <motion.span
            key={d.id}
            animate={{ y: [0, -8, 0], opacity: [0.45, 0.95, 0.45], rotate: [0, 90, 180] }}
            transition={{ repeat: Infinity, duration: 3.4 + (d.id % 3), delay: d.delay, ease: 'easeInOut' }}
            style={{
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              backgroundColor: d.color,
            }}
            className="absolute rounded-[2px] opacity-75"
          />
        ))}
        {CONFETTI_RIBBONS.map((r, idx) => (
          <motion.svg
            key={idx}
            viewBox="0 0 60 20"
            animate={{ y: [0, -6, 0], rotate: [r.rotate, r.rotate + 8, r.rotate] }}
            transition={{ repeat: Infinity, duration: 4 + (idx % 2), ease: 'easeInOut' }}
            style={{ left: r.left, top: r.top, width: r.w }}
            className="absolute opacity-80"
          >
            <path
              d="M2 10 Q14 2 28 10 T56 10"
              fill="none"
              stroke={r.color}
              strokeWidth="4"
              strokeLinecap="round"
            />
          </motion.svg>
        ))}
      </div>

      {/* 3-Step Connected Metallic Podium + Animated Robots */}
      <div className="relative z-10 flex items-end justify-center gap-0 px-1 sm:px-6">
        {slots.map(({ item, rank, suffix, blockH, delay }) => {
          const scoreText =
            view === 'club'
              ? `${item.xp.toLocaleString()} XP`
              : `${item.leetcodeSolved || 0} Solved · ${item.leetcodeRating || 0}`

          return (
            <motion.button
              key={item.id}
              type="button"
              layout
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 240, damping: 22, delay }}
              onClick={() => onSelectWinner(item)}
              className="group relative flex flex-col items-center flex-1 min-w-0 max-w-[260px] focus:outline-none cursor-pointer"
              title={`Click to view ${item.name}'s profile`}
            >
              {/* Animated Dancing Robot Character */}
              <motion.div
                animate={{ y: rank === 1 ? [0, -9, 0] : [0, -5, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: rank === 1 ? 2.4 : rank === 2 ? 2.8 : 2.6,
                  ease: 'easeInOut',
                }}
                className="relative z-20 -mb-2 sm:-mb-3 group-hover:scale-105 transition-transform duration-300"
              >
                {rank === 1 ? (
                  <GoldWinnerRobot />
                ) : rank === 2 ? (
                  <SilverOrangeSphereRobot />
                ) : (
                  <TealBinocularRobot />
                )}
              </motion.div>

              {/* Dark Brushed-Gunmetal 3D Pedestal Block (1st / 2nd / 3rd + Name + XP) */}
              <div
                className={`relative w-full ${blockH} flex flex-col items-center justify-between px-1.5 sm:px-3 py-2 sm:py-4 border transition-all duration-300 ${
                  rank === 1
                    ? 'z-20 rounded-t-xl border-amber-300/45 shadow-[0_-12px_40px_rgba(251,191,36,0.22)] group-hover:border-[#fbbf24]'
                    : 'z-10 rounded-t-lg border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.9)] group-hover:border-white/45'
                }`}
                style={{
                  background:
                    'linear-gradient(180deg, #27272e 0%, #141418 22%, #0a0a0d 100%)',
                }}
              >
                {/* Metallic Beveled Top Lip */}
                <div
                  className={`absolute top-0 inset-x-0 h-[4px] rounded-t-lg ${
                    rank === 1
                      ? 'bg-gradient-to-r from-[#b45309] via-[#fef08a] to-[#b45309]'
                      : 'bg-gradient-to-r from-white/15 via-white/55 to-white/15'
                  }`}
                />

                {/* Glowing 1st / 2nd / 3rd Rank Numeral */}
                <div className="mt-0.5 flex items-baseline justify-center font-['Montserrat'] font-black leading-none text-[#fef3c7] drop-shadow-[0_0_16px_rgba(253,224,71,0.45)]">
                  <span className={rank === 1 ? 'text-2xl sm:text-4xl md:text-5xl' : 'text-xl sm:text-3xl md:text-4xl'}>
                    {rank}
                  </span>
                  <span className="text-[10px] sm:text-base ml-0.5 text-[#fde68a]">
                    {suffix}
                  </span>
                </div>

                {/* Winner Name, Avatar & XP */}
                <div className="w-full text-center mt-auto pt-1 min-w-0">
                  <div className="flex items-center justify-center gap-1.5 px-1">
                    {item.avatar && (
                      <img
                        src={item.avatar}
                        alt={item.name}
                        className="w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover border border-[#fbbf24]/60 shrink-0"
                      />
                    )}
                    <div className="font-['Montserrat'] font-black text-[10px] sm:text-sm text-white group-hover:text-[#fbbf24] transition-colors truncate">
                      {item.name}
                    </div>
                  </div>
                  <div className="inline-block max-w-full truncate mt-0.5 sm:mt-1 px-1.5 sm:px-2.5 py-0.5 rounded-full bg-black/55 border border-white/15 font-mono text-[8px] sm:text-[10px] font-bold text-[#fbbf24] group-hover:border-[#fbbf24]/60 transition-colors">
                    {scoreText}
                  </div>
                </div>
              </div>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}
