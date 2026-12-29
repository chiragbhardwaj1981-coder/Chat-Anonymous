import type { PropsWithChildren } from 'react'
import { cn } from '../../lib/cn'

export function Card({
  children,
  className,
}: PropsWithChildren<{ className?: string }>) {
  return (
    <div
      className={cn(
        'rounded-2xl border border-white/[0.08] bg-white/[0.045] shadow-xl shadow-black/15 backdrop-blur-xl',
        className,
      )}
    >
      {children}
    </div>
  )
}
