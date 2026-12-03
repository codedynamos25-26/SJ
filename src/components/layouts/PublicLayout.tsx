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
}: {
  children: ReactNode
  fullBleed?: boolean
  noTopPadding?: boolean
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

  const initials = user
    ? user.name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : ''

  return (
    <div className="bg-[#0A0A0A] text-white min-h-screen font-headline overflow-x-clip">
      {/* Persistent Top Notification Ticker + Floating Corner Chrome */}
      <header
        className={`fixed top-0 left-0 right-0 z-[80] pointer-events-none transition-transform duration-300 ease-in-out ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        {/* Continuous Top Announcement Ticker (dynamically paced to announcement count) */}
        <div className="w-full bg-[#06070b]/95 backdrop-blur-md border-b border-[#ef4444]/25 h-8 sm:h-9 flex items-center overflow-hidden relative pointer-events-auto shadow-[0_6px_24px_rgba(0,0,0,0.75)]">
          {/* Pinned Live Signal Pill */}
          <div className="relative z-20 shrink-0 h-full px-3 sm:px-4 bg-gradient-to-r from-[#090a0f] via-[#090a0f] to-[#090a0f]/95 border-r border-white/10 flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse shadow-[0_0_8px_#ef4444]" />
            <span className="font-mono text-[9px] sm:text-[10px] font-black uppercase tracking-[0.22em] text-[#F4F1EA]">
              UPDATES
            </span>
          </div>

          {/* Seamless GPU-Accelerated Marquee Track (pauses cleanly on hover) */}
          <div
            className="flex-1 overflow-hidden relative h-full flex items-center"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, black 24px, black calc(100% - 24px), transparent 100%)',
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
                      className="flex items-center gap-6 sm:gap-8 font-['Space_Grotesk'] text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.16em]"
                    >
                      <span className="text-[#fbbf24] drop-shadow-[0_0_8px_rgba(251,191,36,0.3)]">
                        {a.text}
                      </span>
                      <span className="w-1.5 h-1.5 rotate-45 bg-[#ef4444]/80 shrink-0" />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 pt-2.5 sm:pt-3.5 flex justify-between items-center gap-2 sm:gap-4">
          {/* Top-Left Club Logo (same position, no menubar wrapper) */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 pointer-events-auto">
            <Link
              to="/"
              className="flex items-center gap-2 hover:opacity-85 transition-opacity"
            >
              <img
                src={logoImg}
                alt="Code Dynamos"
                className="h-9 sm:h-11 w-auto object-contain rounded-lg logo-color drop-shadow-[0_6px_18px_rgba(0,0,0,0.85)]"
              />
            </Link>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-white/15">
              <span className="text-sm font-black uppercase tracking-wider leading-tight font-['Space_Grotesk'] text-primary whitespace-nowrap drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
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
                  name={user.name}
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
      <div className={fullBleed || noTopPadding ? '' : 'pt-24 md:pt-28 pb-8'}>{children}</div>

      {/* Homepage: Notched Cyber Footer | Other Pages: Full-Width Bottom-Anchored "Code Dynamos" Footer */}
      {fullBleed ? (
        <CyberFooter
          isAuthenticated={Boolean(user)}
          isAdmin={user?.role === 'admin'}
        />
      ) : (
        <footer className="relative bg-[#07090d] border-t border-white/15 overflow-hidden pt-10 pb-20 sm:pb-14 md:pb-6 select-none">
          <Link
            to="/"
            aria-label="Code Dynamos Home"
            className="block w-full text-center group"
          >
            <div className="w-full font-['Montserrat'] font-black tracking-[-0.045em] leading-[0.76] text-[clamp(2.4rem,12.2vw,12.6rem)] text-[#F4F1EA]/45 group-hover:text-[#F4F1EA]/75 transition-colors duration-500 whitespace-nowrap overflow-hidden px-2 drop-shadow-[0_0_24px_rgba(244,241,234,0.12)]">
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
