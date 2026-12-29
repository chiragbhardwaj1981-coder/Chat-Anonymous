import { MessageCircleHeart } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2 text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      aria-label="Anonymous Class home"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 shadow-lg shadow-violet-950/40">
        <MessageCircleHeart size={20} aria-hidden="true" />
      </span>
      {!compact && (
        <span className="text-lg font-semibold tracking-tight">
          Anonymous <span className="text-blue-300">Class</span>
        </span>
      )}
    </Link>
  )
}
