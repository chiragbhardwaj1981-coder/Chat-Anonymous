import {
  Home,
  MessageCircle,
  Plus,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { cn } from '../../lib/cn'
import { Logo } from '../ui/Logo'

const links = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/classes', label: 'Classes', icon: MessageCircle },
  { to: '/join', label: 'Join class', icon: Plus },
  { to: '/admin/classes', label: 'Manage classes', icon: ShieldCheck },
  { to: '/admin/moderation', label: 'Moderation', icon: ShieldCheck },
  { to: '/profile', label: 'Profile', icon: UserRound },
]

export function DesktopSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-y-auto border-r border-white/[0.06] bg-slate-950/90 px-4 py-5 backdrop-blur-xl lg:flex">
      <Logo />
      <nav aria-label="Desktop navigation" className="mt-8 space-y-2">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'flex min-h-12 items-center gap-3 rounded-xl px-3 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400',
                isActive
                  ? 'bg-gradient-to-r from-violet-500/15 to-blue-500/10 text-blue-200'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-white',
              )
            }
          >
            <Icon size={19} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto rounded-2xl border border-white/[0.07] bg-white/[0.035] p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-300">
          Anonymous Class
        </p>
        <p className="mt-2 text-xs leading-5 text-slate-500">
          Classmates see anonymous usernames, never email or authentication IDs.
        </p>
      </div>
    </aside>
  )
}
