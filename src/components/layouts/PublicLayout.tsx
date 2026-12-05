import { useState, useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import AnimatedProfileBadge from '../ui/AnimatedProfileBadge'
import RadialNavMenu from '../ui/RadialNavMenu'
import CyberFooter from './CyberFooter'
import logoImg from '../../assets/logo.jpeg'

interface PublicAnnouncement {
  id: string
  text: string
  active: boolean
}

const DEFAULT_ANNOUNCEMENT: PublicAnnouncement = {
  id: 'default-ticker',
  text: 'CODE DYNAMOS • CMR UNIVERSITY • WEEKLY CHALLENGES, WORKSHOPS & LIVE LEADERBOARD ACTIVE',
  active: true,
}

const PublicLayout = ({
  children,
  fullBleed = false,
  noTopPadding = false,
  lockViewport = false,
}: {
  children: ReactNode
  fullBleed?: boolean
  noTopPadding?: boolean
  lockViewport?: boolean
}) => {
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const [headerVisible, setHeaderVisible] = useState(true)

  const { data: announcements = [] } = useQuery<PublicAnnouncement[]>({
    queryKey: ['announcements'],
    queryFn: () => api.get('/announcements').then((r) => r.data).catch(() => []),
    staleTime: 60_000,
    refetchInterval: 60_000,
  })

  // Build seamless track based on actual announcement count & character length
  const { repeatedTickerItems, tickerDurationSec } = useMemo(() => {
    const source = announcements.length > 0 ? announcements : [DEFAULT_ANNOUNCEMENT]
    // Repeat items inside one half-track so even a single short announcement fills wide screens smoothly
    const minItemsPerTrack = source.length === 1 ? 4 : source.length === 2 ? 3 : 2
    const repeated: PublicAnnouncement[] = []
    for (let rep = 0; rep < minItemsPerTrack; rep++) {
      for (const item of source) {
        repeated.push(item)
      }
    }
    const baseChars = source.reduce((acc, a) => acc + (a.text?.length || 0), 0)
    const repeatChars = repeated.reduce((acc, a) => acc + (a.text?.length || 0), 0)
    // Smooth, readable speed scaled to count + text length (e.g. ~16s for 1 notice, longer for many)
    const duration = Math.max(16, Math.min(72, Math.round(source.length * 4 + baseChars * 0.08 + repeatChars * 0.045)))
    return { repeatedTickerItems: repeated, tickerDurationSec: duration }
  }, [announcements])

  useEffect(() => {
    let lastY = window.scrollY
    const handleScroll = () => {
      const currentY = window.scrollY
      if (currentY < 60 || currentY < lastY) {
        setHeaderVisible(true)
      } else if (currentY > lastY + 4) {
        setHeaderVisible(false)
      }
      lastY = currentY
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const displayName = user
    ? ((user.email?.split('@')[0] || user.name || 'Member')
        .split(/[._-]+/)
        .filter(Boolean)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(' '))
    : ''

  const initials = displayName
    ? displayName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : ''

  return (
    <div className={`relative bg-[#0A0A0A] text-white font-headline overflow-x-clip ${lockViewport ? 'h-[100dvh] overflow-hidden flex flex-col justify-between' : 'min-h-screen'}`}>
      {/* Persistent Top Notification Ticker + Floating Corner Chrome */}
      <header
        className={`fixed top-0 left-0 right-0 z-[80] pointer-events-none transition-transform duration-300 ease-in-out ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        {/* Sleek Obsidian-Crimson Announcement Broadcast Bar */}
        <div className="w-full bg-gradient-to-r from-[#07080d]/95 via-[#130a10]/95 to-[#07080d]/95 backdrop-blur-xl border-b border-[#ef4444]/30 h-9 sm:h-10 flex items-center overflow-hidden relative pointer-events-auto shadow-[0_10px_30px_rgba(0,0,0,0.85)]">
          {/* Top Accent Shimmer Line */}
          <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#ef4444]/70 to-transparent pointer-events-none" />

          {/* Pinned Live Signal Badge */}
          <div className="relative z-20 shrink-0 h-full px-3 sm:px-4 bg-gradient-to-r from-[#09090e] via-[#09090e] to-transparent flex items-center">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#ef4444]/12 border border-[#ef4444]/40 shadow-[0_0_12px_rgba(239,68,68,0.22)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#ef4444] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#ef4444]" />
              </span>
              <span className="font-mono text-[9px] sm:text-[10px] font-black uppercase tracking-[0.22em] text-[#F4F1EA]">
                LIVE
              </span>
            </div>
          </div>

          {/* Seamless GPU-Accelerated Marquee Track (pauses cleanly on hover) */}
          <div
            className="flex-1 overflow-hidden relative h-full flex items-center"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 28px, black calc(100% - 28px), transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, black 28px, black calc(100% - 28px), transparent 100%)',
            }}
          >
            <div
              className="flex items-center w-max whitespace-nowrap hover:[animation-play-state:paused]"
              style={{
                animation: `ticker ${tickerDurationSec}s linear infinite`,
                willChange: 'transform',
              }}
            >
              {[0, 1].map((dupIdx) => (
                <div
                  key={dupIdx}
                  className="flex items-center shrink-0 pr-10 gap-8 sm:gap-10"
                >
                  {repeatedTickerItems.map((a, idx) => (
                    <div
                      key={`${dupIdx}-${a.id}-${idx}`}
                      className="flex items-center gap-5 sm:gap-7 font-['Space_Grotesk'] text-[11px] sm:text-[11.5px] font-semibold uppercase tracking-[0.14em]"
                    >
                      <span className="text-[#F4F1EA]/95 drop-shadow-[0_1px_8px_rgba(0,0,0,0.85)]">
                        {a.text}
                      </span>
                      <span className="text-[#fbbf24] text-[10px] shrink-0" aria-hidden="true">
                        ✦
                      </span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 pt-2.5 sm:pt-3.5 flex justify-between items-center gap-2 sm:gap-4">
          {/* Top-Left Club Logo (enlarged with crisp dark frame) */}
          <div className="flex items-center gap-3 shrink-0 pointer-events-auto">
            <Link
              to="/"
              className="flex items-center gap-2.5 hover:scale-[1.03] transition-transform"
            >
              <img
                src={logoImg}
                alt="Code Dynamos"
                className="h-11 sm:h-14 w-auto object-contain rounded-xl border border-white/15 logo-color drop-shadow-[0_8px_22px_rgba(0,0,0,0.9)]"
              />
            </Link>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-white/15">
              <span className="text-base font-black uppercase tracking-wider leading-tight font-['Space_Grotesk'] text-primary whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                Code Dynamos
              </span>
            </div>
          </div>

          {/* Top-Right Chamfered Cyber Crimson JOIN US Button / Profile Controls */}
          <div className="flex items-center gap-3 shrink-0 pointer-events-auto">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="hidden md:block text-[10px] font-black uppercase tracking-widest px-3 py-1.5 bg-primary text-on-primary rounded-md hover:brightness-110 transition-all shadow-lg"
                  >
                    Admin
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="hidden md:block text-[10px] font-bold uppercase tracking-widest text-white/75 hover:text-red-400 transition-colors px-2 py-1.5 bg-black/45 backdrop-blur-md rounded-md border border-white/10"
                >
                  Logout
                </button>
                <AnimatedProfileBadge
                  name={displayName}
                  initials={initials}
                  avatar={user.avatar}
                  to="/dashboard"
                />
              </>
            ) : (
              <Link
                to="/signup"
                className="group relative inline-flex p-[1.5px] transition-transform duration-200 hover:scale-[1.03] active:scale-95 shadow-[0_8px_28px_rgba(220,38,38,0.45)]"
                style={{
                  clipPath:
                    'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)',
                  background:
                    'linear-gradient(120deg, rgba(248,113,113,0.75) 0%, rgba(239,68,68,0.95) 60%, rgba(254,202,202,0.9) 100%)',
                }}
              >
                <span
                  className="relative flex items-center gap-2 px-3.5 sm:px-6 py-2 sm:py-2.5 text-[10px] sm:text-[11px] font-['Space_Grotesk'] font-bold uppercase tracking-[0.16em] sm:tracking-[0.2em] text-white transition-all group-hover:brightness-115"
                  style={{
                    clipPath:
                      'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)',
                    background:
                      'linear-gradient(95deg, rgba(44,10,14,0.95) 0%, rgba(132,20,28,0.95) 55%, rgba(196,34,42,0.98) 100%)',
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#f87171] shadow-[0_0_8px_#f87171] group-hover:bg-white transition-colors" />
                  <span>JOIN US</span>
                </span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Page Content */}
      <div className={`relative ${lockViewport ? 'flex-1 min-h-0 flex flex-col' : fullBleed || noTopPadding ? '' : 'pt-28 md:pt-32 pb-8'}`}>{children}</div>

      {/* Homepage: Notched Cyber Footer | Other Pages: Full-Width Bottom-Anchored "Code Dynamos" Footer */}
      {fullBleed ? (
        <CyberFooter
          isAuthenticated={Boolean(user)}
          isAdmin={user?.role === 'admin'}
        />
      ) : (
        <footer className={`relative bg-[#07090d] border-t border-white/15 overflow-hidden select-none shrink-0 ${lockViewport ? 'pt-2 pb-2' : 'pt-10 pb-20 sm:pb-14 md:pb-6'}`}>
          <Link
            to="/"
            aria-label="Code Dynamos Home"
            className="block w-full text-center group"
          >
            <div className={`w-full font-['Montserrat'] font-black tracking-[-0.045em] text-[#F4F1EA]/45 group-hover:text-[#F4F1EA]/75 transition-colors duration-500 whitespace-nowrap overflow-hidden px-2 drop-shadow-[0_0_24px_rgba(244,241,234,0.12)] ${lockViewport ? 'leading-[0.88] text-[clamp(1.25rem,3.6vw,3.1rem)]' : 'leading-[0.76] text-[clamp(2.4rem,12.2vw,12.6rem)]'}`}>
              Code Dynamos
            </div>
          </Link>
        </footer>
      )}

      {/* Global Bottom-Center Circular Explore Button + Semi-Circle Map across ALL pages */}
      <RadialNavMenu
        isAuthenticated={Boolean(user)}
        isAdmin={user?.role === 'admin'}
      />
    </div>
  )
}

export default PublicLayout
