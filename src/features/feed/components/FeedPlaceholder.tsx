import { MessageCirclePlus, Sparkles } from 'lucide-react'
import { Card } from '../../../components/ui/Card'

export function FeedPlaceholder() {
  return (
    <Card className="p-6 text-center sm:p-10">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-500/10 text-blue-300">
        <MessageCirclePlus size={26} aria-hidden="true" />
      </div>
      <h2 className="mt-5 text-xl font-semibold text-white">Your class feed is ready</h2>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-slate-400">
        After class joining and authentication are added, this is where your classmates’
        anonymous messages, suggestions, and replies will appear in real time.
      </p>
      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/[0.08] px-3 py-1.5 text-xs text-violet-200">
        <Sparkles size={14} aria-hidden="true" />
        No sample posts are shown
      </div>
    </Card>
  )
}
