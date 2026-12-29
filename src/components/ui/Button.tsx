import type { ButtonHTMLAttributes, PropsWithChildren } from 'react'
import { cn } from '../../lib/cn'

type ButtonProps = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'ghost'
  }
>

export function Button({
  children,
  className,
  variant = 'primary',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
        variant === 'primary' &&
          'bg-gradient-to-r from-violet-500 to-blue-500 text-white shadow-lg shadow-violet-950/30 hover:brightness-110',
        variant === 'secondary' &&
          'border border-white/10 bg-white/[0.06] text-slate-100 hover:bg-white/[0.1]',
        variant === 'ghost' && 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
