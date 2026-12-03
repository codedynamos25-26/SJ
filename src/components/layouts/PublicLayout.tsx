import { useState, useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Bell, X } from 'lucide-react'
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
  const [notifOpen, setNotifOpen] = useState(false)
  const [seenKey, setSeenKey] = useState(() => localStorage.getItem('cd_seen_ann_key') || '')
  const notifRef = useRef<HTMLDivElement>(null)

  const { data: announcements = [] } = useQuery<PublicAnnouncement[]>({
    queryKey: ['announcements'],
    queryFn: () => api.get('/announcements').then((r) => r.data).catch(() => []),
    staleTime: 30_000,
  })

  const latestAnnKey = announcements.map((a) => `${a.id}:${a.text}`).join('|')
  const hasUnread = announcements.length > 0 && latestAnnKey !== seenKey

  const toggleNotif = () => {
    setNotifOpen((prev) => {
      const next = !prev
      if (next && latestAnnKey) {
        setSeenKey(latestAnnKey)
        localStorage.setItem('cd_seen_ann_key', latestAnnKey)
      }
      return next
    })
  }

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false)
      }
    }
    if (notifOpen) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [notifOpen])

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
        {/* Continuous Scrolling Top Announcement / Notification Bar */}
        <div className="w-full bg-[#050505]/95 backdrop-blur-md border-b border-white/10 py-1.5 overflow-hidden relative pointer-events-auto shadow-[0_4px_24px_rgba(0,0,0,0.65)]">
          <div className="ticker-scroll flex items-center">
            {[0, 1].map((i) => {
              const tickerItems =
                announcements.length > 0
                  ? announcements
                  : [
                      {
                        id: 'default-ticker',
                        text: '📢 CODE DYNAMOS • CMR UNIVERSITY • WEEKLY CHALLENGES, WORKSHOPS & LIVE LEADERBOARD ACTIVE',
                        active: true,
                      },
                    ]
              return (
                <span
                  key={i}
                  className="font-['Space_Grotesk'] text-[10.5px] sm:text-[11px] font-black uppercase tracking-[0.16em] text-primary whitespace-nowrap px-10 sm:px-16 flex items-center gap-4"
                >
                  {tickerItems.map((a, idx) => (
                    <span key={`${i}-${a.id}`} className="flex items-center gap-4">
                      <span className="text-[#fbbf24] drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]">
                        {a.text}
                      </span>
                      {idx < tickerItems.length - 1 && (
                        <span className="text-white/30 select-none font-sans">//</span>
                      )}
                    </span>
                  ))}
                </span>
              )
            })}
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

          {/* Top-Right Chamfered Cyber Crimson JOIN US Button / Profile Controls + Notifications */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 pointer-events-auto" ref={notifRef}>
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={toggleNotif}
                aria-label="Club Notifications"
                className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-white/15 bg-black/55 backdrop-blur-md flex items-center justify-center text-white/80 hover:text-[#fbbf24] hover:border-[#fbbf24]/50 transition-all shadow-lg"
              >
                <Bell className={`w-4 h-4 ${hasUnread ? 'text-[#fbbf24]' : ''}`} />
                {announcements.length > 0 && (
                  <span
                    className={`absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-mono font-black flex items-center justify-center shadow ${
                      hasUnread
                        ? 'bg-[#ef4444] text-white animate-pulse'
                        : 'bg-[#1f2937] text-white/85 border border-white/20'
                    }`}
                  >
                    {announcements.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="fixed sm:absolute top-16 sm:top-12 right-3 sm:right-0 left-3 sm:left-auto sm:w-96 max-h-[70vh] overflow-y-auto rounded-2xl border border-[#ef4444]/35 bg-[#0c0e14]/95 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] z-[95] p-4">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#ef4444] animate-pulse" />
                      <span className="font-mono text-[10px] font-black uppercase tracking-[0.25em] text-[#fbbf24]">
                        Notifications
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-white/10 font-mono text-[9px] text-white/70">
                        {announcements.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-white/50 hover:text-white transition-colors"
                      aria-label="Close notifications"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {announcements.length > 0 ? (
                    <div className="space-y-2.5">
                      {announcements.map((ann, idx) => (
                        <div
                          key={ann.id}
                          className="p-3 rounded-xl border border-white/10 bg-white/[0.03] hover:border-[#fbbf24]/35 transition-colors flex items-start gap-2.5"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#ef4444] shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="font-mono text-[9px] uppercase tracking-widest text-white/40 mb-0.5">
                              Dispatch #{String(idx + 1).padStart(2, '0')}
                            </div>
                            <p className="text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed break-words">
                              {ann.text}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-8 text-center">
                      <p className="font-mono text-[10px] uppercase tracking-widest text-white/45">
                        No active notifications right now.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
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
