import { UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Logo } from '../ui/Logo'
import { Button } from '../ui/Button'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const { session } = useAuth()

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:ml-64 lg:px-8">
        <Logo />
        <div className="ml-auto mr-2">
          <ThemeToggle />
        </div>
        {session ? (
          <>
            <div className="hidden items-center gap-2 md:flex">
              <Link to="/profile">
                <Button variant="ghost" className="px-3">
                  <UserRound size={17} aria-hidden="true" />
                  Profile
                </Button>
              </Link>
            </div>
          </>
        ) : (
          <span className="text-xs text-slate-500">Starting anonymous session...</span>
        )}
      </div>
    </header>
  )
}
