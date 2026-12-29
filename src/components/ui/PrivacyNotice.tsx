import { ShieldCheck } from 'lucide-react'
import { Card } from './Card'

export function PrivacyNotice({ compact = false }: { compact?: boolean }) {
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex gap-3">
        <ShieldCheck className="mt-0.5 shrink-0 text-blue-400" size={20} aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-slate-100">A clear privacy promise</p>
          <p className="mt-1 text-sm leading-6 text-slate-400">
            Anonymous Class hides your real name and email from classmates. Your public
            identity is your anonymous username. This does not make you untraceable.
            {!compact && (
              <>
                {' '}The platform operator, Supabase, Vercel, email providers, and
                infrastructure logs may process account or technical data.
              </>
            )}
          </p>
        </div>
      </div>
    </Card>
  )
}
