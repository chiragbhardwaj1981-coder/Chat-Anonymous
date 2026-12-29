import { ArrowLeft } from 'lucide-react'
import { Link, Outlet } from 'react-router-dom'
import { Logo } from '../ui/Logo'

export function AuthLayout() {
  return (
    <div className="min-h-svh bg-slate-950 text-slate-100">
      <div className="mx-auto flex min-h-svh max-w-7xl flex-col overflow-x-clip px-4 py-5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            to="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-slate-400 transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
          >
            <ArrowLeft size={17} aria-hidden="true" />
            Back home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
