import { Home, MessageCircle, Rss, UserRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'

const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/classes', label: 'Classes', icon: MessageCircle },
  { to: '/feed', label: 'Feed', icon: Rss },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

export function MobileNav() {
  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-white/[0.08] bg-slate-950/95 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[0.68rem] font-medium transition',
                isActive ? 'bg-blue-500/10 text-blue-300' : 'text-slate-500',
              )
            }
          >
            <Icon size={19} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
