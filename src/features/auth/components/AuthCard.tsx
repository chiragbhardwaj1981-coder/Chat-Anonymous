import type { PropsWithChildren } from 'react'
import { Card } from '../../../components/ui/Card'

export function AuthCard({
  title,
  description,
  children,
}: PropsWithChildren<{ title: string; description: string }>) {
  return (
    <Card className="w-full max-w-md p-6 sm:p-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
          Anonymous Class
        </p>
        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">{description}</p>
      </div>
      <div className="mt-7">{children}</div>
    </Card>
  )
}
