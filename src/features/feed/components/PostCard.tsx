import { Flag, MessageCircle, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { feedService, type FeedPost } from '../services/feedService'

type PostCardProps = {
  post: FeedPost
  ownProfileId: string | null
  deleting: boolean
  onDelete: (postId: string) => void
  onReport: (postId: string) => void
}

function formatTimestamp(timestamp: string) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(timestamp))
}

export function PostCard({
  post,
  ownProfileId,
  deleting,
  onDelete,
  onReport,
}: PostCardProps) {
  const ownPost = post.author_id !== null && post.author_id === ownProfileId
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    if (!post.attachment_path) {
      return () => {
        active = false
      }
    }
    feedService
      .getAttachmentUrl(post.attachment_path)
      .then((url) => {
        if (active) setAttachmentUrl(url)
      })
      .catch(() => {
        if (active) setAttachmentUrl(null)
      })
    return () => {
      active = false
    }
  }, [post.attachment_path])

  return (
    <article className="rounded-2xl border border-white/[0.08] bg-white/[0.045] p-5 shadow-xl shadow-black/20">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-full bg-gradient-to-br from-violet-500/40 to-blue-500/40 text-sm font-semibold text-white">
            {(post.author_username?.[0] ?? 'A').toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-100">
              {post.author_username ?? 'Anonymous'}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {formatTimestamp(post.created_at)}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-white/[0.08] px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-slate-400">
          Anonymous
        </span>
      </div>
      <p className="mt-5 whitespace-pre-wrap break-words text-[0.95rem] leading-7 text-slate-200">
        {post.content}
      </p>
      {post.attachment_path && attachmentUrl && (
        <div className="mt-4">
          {post.attachment_type?.startsWith('image/') ? (
            <img
              src={attachmentUrl}
              alt={post.attachment_name ?? 'Shared image'}
              className="max-h-[32rem] w-full rounded-2xl border border-white/[0.08] object-contain bg-slate-950/60"
            />
          ) : (
            <a
              href={attachmentUrl}
              target="_blank"
              rel="noreferrer"
              className="flex min-h-14 items-center gap-3 rounded-xl border border-white/[0.08] bg-slate-950/50 px-4 text-sm text-blue-300 hover:bg-white/[0.06]"
            >
              <span className="truncate">
                {post.attachment_name ?? 'Download file'}
              </span>
            </a>
          )}
        </div>
      )}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">Message</span>
          <Link
            to={`/posts/${post.id}`}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs text-blue-300 hover:bg-blue-500/[0.08]"
          >
            <MessageCircle size={15} aria-hidden="true" />
            View replies
          </Link>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => onReport(post.id)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs text-slate-500 hover:bg-white/[0.06] hover:text-red-300"
          >
            <Flag size={15} aria-hidden="true" />
            Report
          </button>
          {ownPost && (
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              disabled={deleting}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs text-slate-500 hover:bg-red-500/[0.08] hover:text-red-300 disabled:opacity-50"
            >
              <Trash2 size={15} aria-hidden="true" />
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  )
}
