import { ArrowLeft, SearchX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="grid min-h-svh place-items-center bg-slate-950 px-4 text-center text-slate-100">
      <div>
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-violet-500/10 text-violet-300">
          <SearchX size={30} aria-hidden="true" />
        </div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[0.18em] text-blue-400">
          404
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
          This page does not exist or the link may be incomplete.
        </p>
        <Link to="/">
          <Button className="mt-7">
            <ArrowLeft size={17} aria-hidden="true" />
            Return home
          </Button>
        </Link>
      </div>
    </div>
  )
}
