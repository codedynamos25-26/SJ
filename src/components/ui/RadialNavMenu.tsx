import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Camera,
  Code2,
  Compass,
  Flame,
  Home,
  LogIn,
  Swords,
  Trophy,
  User,
  Users,
  X,
} from 'lucide-react'

interface RadialNavMenuProps {
  isAuthenticated: boolean
  isAdmin?: boolean
}

const DOME_W = 720
const DOME_H = 360
const HUB_X = 360
const HUB_Y = 296
const ARC_RX = 256
const ARC_RY = 212

const NAV_ROUTES = [
  { label: 'HOME', sub: 'THE CITADEL', to: '/', icon: Home, angleDeg: 164 },
  { label: 'EVENTS', sub: 'THE ARENA', to: '/events', icon: Flame, angleDeg: 139 },
  { label: 'CHALLENGES', sub: 'THE DUEL', to: '/challenges', icon: Swords, angleDeg: 114 },
  { label: 'PROJECTS', sub: 'WORKSHOP', to: '/projects', icon: Code2, angleDeg: 90 },
  { label: 'TEAM', sub: 'ARCHITECTS', to: '/team', icon: Users, angleDeg: 66 },
  { label: 'GALLERY', sub: 'ARCHIVE', to: '/gallery', icon: Camera, angleDeg: 41 },
  { label: 'RANKS', sub: 'LEADERBOARD', to: '/leaderboard', icon: Trophy, angleDeg: 16 },
]

const RadialNavMenu = ({ isAuthenticated, isAdmin }: RadialNavMenuProps) => {
  const { pathname } = useLocation()
  const [openPath, setOpenPath] = useState<string | null>(null)
  const open = openPath === pathname
  const setOpen = (next: boolean) => setOpenPath(next ? pathname : null)

  // Show "EXPLORE" indicator hint on homepage right after 1.2s splash for 3 seconds
  const [showExploreHint, setShowExploreHint] = useState(false)

  useEffect(() => {
    if (pathname !== '/') return
    const showTimer = setTimeout(() => setShowExploreHint(true), 1250)
    const hideTimer = setTimeout(() => setShowExploreHint(false), 4250)
    return () => {
      clearTimeout(showTimer)
      clearTimeout(hideTimer)
    }
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPath(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const isRouteActive = (to: string) =>
    to === '/' ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`)

  const items = NAV_ROUTES.map((item) => {
    const rad = (item.angleDeg * Math.PI) / 180
    const x = Math.round(HUB_X + ARC_RX * Math.cos(rad))
    const y = Math.round(HUB_Y - ARC_RY * Math.sin(rad))
    return { ...item, x, y }
  })

  const accountItem = isAuthenticated
    ? {
        label: isAdmin ? 'ADMIN' : 'PROFILE',
        sub: 'PORTAL',
        to: isAdmin ? '/admin' : '/dashboard',
        icon: User,
      }
    : {
        label: 'JOIN US',
        sub: 'THE GATE',
        to: '/signup',
        icon: LogIn,
      }

  const accountActive =
    isRouteActive(accountItem.to) || (!isAuthenticated && isRouteActive('/login'))

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-md flex items-end justify-center pb-22 sm:pb-24 px-3 sm:px-4"
          >
            {/* True Semi-Circle Radial Dome (responsive aspect-[2/1]) */}
            <motion.div
              initial={{ scale: 0.72, y: 110, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.78, y: 90, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 270, damping: 24 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundImage:
                  'radial-gradient(rgba(17,19,24,0.065) 1px, transparent 1px)',
                backgroundSize: '14px 14px',
              }}
              className="hidden md:block relative w-[min(90vw,720px)] aspect-[2/1] rounded-t-full rounded-b-[28px] bg-[#F4F1EA] text-[#111318] shadow-[0_30px_110px_rgba(0,0,0,0.92)] border-[3px] border-[#171a22] overflow-hidden"
            >
              {/* Curved Dotted Spokes ending at EXACT center of each Icon Box */}
              <svg
                viewBox={`0 0 ${DOME_W} ${DOME_H}`}
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full pointer-events-none z-0"
                aria-hidden="true"
              >
                {items.map((it) => {
                  const mx = (HUB_X + it.x) / 2
                  const my = (HUB_Y + it.y) / 2 + 24
                  const active = isRouteActive(it.to)
                  return (
                    <path
                      key={it.to}
                      d={`M ${HUB_X} ${HUB_Y} Q ${mx} ${my} ${it.x} ${it.y}`}
                      fill="none"
                      stroke={active ? 'rgba(220,38,38,0.65)' : 'rgba(17,19,24,0.28)'}
                      strokeWidth={active ? '2' : '1.5'}
                      strokeDasharray="3 5"
                    />
                  )
                })}
                {/* Subtle hill arch behind center account hub */}
                <path
                  d={`M ${HUB_X - 88} ${HUB_Y + 14} Q ${HUB_X} ${HUB_Y - 58} ${HUB_X + 88} ${HUB_Y + 14} Z`}
                  fill="rgba(17,19,24,0.05)"
                  stroke="rgba(17,19,24,0.65)"
                  strokeWidth="1.5"
                />
              </svg>

              {/* Geometrically Centered Icon Tiles */}
              {items.map((it, idx) => {
                const Icon = it.icon
                const active = isRouteActive(it.to)
                return (
                  <motion.div
                    key={it.to}
                    initial={{ opacity: 0, scale: 0.72 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.03 + idx * 0.03 }}
                    style={{
                      left: `${(it.x / DOME_W) * 100}%`,
                      top: `${(it.y / DOME_H) * 100}%`,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                  >
                    <Link
                      to={it.to}
                      className="group relative flex items-center justify-center"
                    >
                      <div
                        className={`relative w-11 h-11 rounded-2xl border-2 flex items-center justify-center transition-all duration-200 ${
                          active
                            ? 'bg-[#dc2626] border-[#dc2626] text-white shadow-[0_6px_22px_rgba(220,38,38,0.4)] scale-105'
                            : 'bg-white border-[#111318] text-[#111318] group-hover:border-[#dc2626] group-hover:text-[#dc2626] group-hover:-translate-y-0.5'
                        }`}
                      >
                        <Icon className="w-5 h-5 stroke-[2.1]" />
                        {active && (
                          <span
                            title="Current Page"
                            className="absolute -top-1.5 -right-1.5 w-3 h-3 rounded-full bg-[#F4F1EA] border-2 border-[#dc2626] shadow-sm"
                          />
                        )}
                      </div>
                      {/* Text Label anchored cleanly below the icon center */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 text-center whitespace-nowrap pointer-events-none">
                        <div
                          className={`font-['Montserrat'] font-black text-[10px] tracking-wider uppercase leading-none ${
                            active ? 'text-[#dc2626]' : 'text-[#111318] group-hover:text-[#dc2626]'
                          }`}
                        >
                          {it.label}
                        </div>
                        <div className="font-mono text-[7.5px] uppercase tracking-[0.16em] text-[#555b69] mt-0.5">
                          {it.sub}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                )
              })}

              {/* Center Hub Node positioned cleanly at exact (HUB_X, HUB_Y) */}
              <div
                style={{
                  left: `${(HUB_X / DOME_W) * 100}%`,
                  top: `${(HUB_Y / DOME_H) * 100}%`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
              >
                <Link
                  to={accountItem.to}
                  className="group relative flex items-center justify-center"
                >
                  <div
                    className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-colors shadow-lg ${
                      accountActive
                        ? 'bg-[#dc2626] text-white'
                        : 'bg-[#111318] text-[#F4F1EA] group-hover:bg-[#dc2626]'
                    }`}
                  >
                    <accountItem.icon className="w-5 h-5" />
                    {accountActive && (
                      <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#F4F1EA] border-2 border-[#dc2626]" />
                    )}
                  </div>
                  <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 text-center whitespace-nowrap">
                    <div
                      className={`font-['Montserrat'] font-black text-[10px] uppercase tracking-widest leading-none ${
                        accountActive ? 'text-[#dc2626]' : 'text-[#111318]'
                      }`}
                    >
                      {accountItem.label}
                    </div>
                    <div className="font-mono text-[7.5px] uppercase tracking-[0.18em] text-[#555b69] mt-0.5">
                      {accountItem.sub}
                    </div>
                  </div>
                </Link>
              </div>
            </motion.div>

            {/* Mobile Compact Semi-Circle Arc Fallback */}
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="md:hidden w-full max-w-md max-h-[76dvh] overflow-y-auto rounded-t-[90px] sm:rounded-t-[130px] rounded-b-3xl bg-[#F4F1EA] text-[#111318] border-2 border-[#171a22] p-4 sm:p-5 pt-7 sm:pt-8 shadow-2xl"
            >
              <div className="text-center mb-3.5 sm:mb-4">
                <div className="font-['Montserrat'] font-black text-xs uppercase tracking-widest">
                  CODE DYNAMOS MAP
                </div>
                <div className="font-mono text-[8.5px] uppercase tracking-[0.22em] text-[#555b69]">
                  Select Destination
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                {[...items, accountItem].map((it) => {
                  const Icon = it.icon
                  const active = isRouteActive(it.to)
                  return (
                    <Link
                      key={it.to}
                      to={it.to}
                      className={`relative flex flex-col items-center text-center p-1.5 sm:p-2 rounded-xl border transition-all min-w-0 ${
                        active
                          ? 'bg-[#dc2626]/12 border-[#dc2626] text-[#dc2626]'
                          : 'bg-white border-black/15 text-[#111318] hover:border-[#dc2626]'
                      }`}
                    >
                      {active && (
                        <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[#dc2626]" />
                      )}
                      <Icon className="w-4 h-4 mb-1 shrink-0" />
                      <span className="font-['Montserrat'] font-black text-[8px] sm:text-[9px] uppercase tracking-wider leading-tight truncate max-w-full">
                        {it.label}
                      </span>
                    </Link>
                  )
                })}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pure Circular Explore Button + 3-Second Load Hint on Homepage */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] flex flex-col items-center">
        <AnimatePresence>
          {pathname === '/' && showExploreHint && !open && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.92 }}
              transition={{ duration: 0.35 }}
              className="mb-2.5 pointer-events-none flex flex-col items-center"
            >
              <div className="px-3.5 py-1 rounded-full bg-[#F4F1EA] text-[#0b0f17] border border-[#dc2626]/50 shadow-[0_8px_24px_rgba(0,0,0,0.65)] font-['Montserrat'] font-black text-[10px] uppercase tracking-[0.26em]">
                EXPLORE
              </div>
              <span className="w-2 h-2 bg-[#F4F1EA] rotate-45 -mt-1 border-r border-b border-[#dc2626]/30" />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onClick={() => {
            setShowExploreHint(false)
            setOpen(!open)
          }}
          aria-expanded={open}
          aria-label={open ? 'Close navigation map' : 'Explore Code Dynamos'}
          title={open ? 'Close Menu' : 'Explore Menu'}
          className={`group relative w-14 h-14 rounded-full border-2 backdrop-blur-xl flex items-center justify-center transition-all duration-300 shadow-[0_12px_40px_rgba(0,0,0,0.75)] active:scale-90 ${
            open
              ? 'bg-[#dc2626] border-white/80 text-white shadow-[0_0_28px_rgba(220,38,38,0.65)]'
              : 'bg-[#0b0f17]/92 border-[#F4F1EA]/55 text-[#F4F1EA] hover:scale-105 hover:border-[#ef4444] hover:text-[#ef4444] hover:shadow-[0_0_28px_rgba(239,68,68,0.4)]'
          }`}
        >
          {!open && (
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 5.5, ease: 'linear' }}
              className="absolute -inset-1.5 rounded-full border-2 border-dashed border-[#ef4444]/65 pointer-events-none"
            />
          )}
          {open ? (
            <X className="w-6 h-6 stroke-[2.5]" />
          ) : (
            <motion.span
              animate={{ rotate: 360 }}
              transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
              className="inline-flex items-center justify-center"
            >
              <Compass className="w-6 h-6 stroke-[2.1]" />
            </motion.span>
          )}
        </button>
      </div>
    </>
  )
}

export default RadialNavMenu
