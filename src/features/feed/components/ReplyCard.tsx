import { Flag, Trash2 } from 'lucide-react'
import type { Reply } from '../../../types/database'

type ReplyCardProps = {
  reply: Reply & { author_username: string | null }
  ownProfileId: string | null
  deleting: boolean
  onDelete: (replyId: string) => void
  onReport: (replyId: string) => void
}

export function ReplyCard({
  reply,
  ownProfileId,
  deleting,
  onDelete,
  onReport,
}: ReplyCardProps) {
  const ownReply = reply.author_id !== null && reply.author_id === ownProfileId
  return (
    <article className="rounded-2xl border border-white/[0.07] bg-slate-950/35 p-4">
      <div className="flex items-center gap-3">
        <div className="grid size-9 place-items-center rounded-full bg-gradient-to-br from-violet-500/35 to-blue-500/35 text-xs font-semibold text-white">
          {(reply.author_username?.[0] ?? 'A').toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-100">
            {reply.author_username ?? 'Anonymous'}
          </p>
          <p className="text-xs text-slate-500">
            {new Intl.DateTimeFormat(undefined, {
              dateStyle: 'medium',
              timeStyle: 'short',
            }).format(new Date(reply.created_at))}
          </p>
        </div>
      </div>
      <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-300">
        {reply.content}
      </p>
      <div className="mt-3 flex justify-end gap-1">
        <button
          type="button"
          onClick={() => onReport(reply.id)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs text-slate-500 hover:bg-white/[0.06] hover:text-red-300"
        >
          <Flag size={14} aria-hidden="true" />
          Report
        </button>
        {ownReply && (
          <button
            type="button"
            onClick={() => onDelete(reply.id)}
            disabled={deleting}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs text-slate-500 hover:bg-red-500/[0.08] hover:text-red-300 disabled:opacity-50"
          >
            <Trash2 size={14} aria-hidden="true" />
            Delete
          </button>
        )}
      </div>
    </article>
  )
}
