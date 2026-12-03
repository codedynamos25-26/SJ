import { useState, useEffect } from 'react'
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import AnimatedProfileBadge from '../ui/AnimatedProfileBadge'
import RadialNavMenu from '../ui/RadialNavMenu'
import CyberFooter from './CyberFooter'
import logoImg from '../../assets/logo.jpeg'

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
      {/* Floating Corner Chrome Only — No Top Menubar */}
      <header
        className={`fixed top-0 left-0 right-0 z-[80] pointer-events-none transition-transform duration-300 ease-in-out ${
          headerVisible ? 'translate-y-0' : '-translate-y-full'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-10 pt-4 sm:pt-5 flex justify-between items-center gap-2 sm:gap-4">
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
