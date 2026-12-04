import { Link } from 'react-router-dom'

interface AnimatedProfileBadgeProps {
  name?: string
  initials: string
  avatar?: string
  to?: string
  className?: string
}

const AnimatedProfileBadge = ({ name, initials, avatar, to = '/dashboard', className = '' }: AnimatedProfileBadgeProps) => {
  const badge = (
    <div className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full border border-primary/50 bg-[#0d141c] flex items-center justify-center overflow-hidden shadow-[0_4px_18px_rgba(0,0,0,0.65)] hover:border-primary transition-all ${className}`}>
      {avatar ? (
        <img src={avatar} alt={name || 'Profile'} className="w-full h-full object-cover rounded-full logo-color" />
      ) : (
        <span className="font-black text-base sm:text-lg text-primary leading-none">{initials || 'U'}</span>
      )}
    </div>
  )

  return to ? (
    <Link to={to} title={name} className="hover:scale-110 transition-transform duration-300">
      {badge}
    </Link>
  ) : (
    badge
  )
}

export default AnimatedProfileBadge
