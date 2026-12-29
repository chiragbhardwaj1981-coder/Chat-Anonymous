import { useEffect, useState } from 'react'
import { ArrowLeft, LoaderCircle, MessageCircle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import { profileService } from '../features/auth/services/profileService'
import { PostCard } from '../features/feed/components/PostCard'
import { ReplyCard } from '../features/feed/components/ReplyCard'
import { ReplyComposer } from '../features/feed/components/ReplyComposer'
import { ReportModal } from '../features/feed/components/ReportModal'
import {
  feedService,
  type FeedPost,
} from '../features/feed/services/feedService'
import type { Reply } from '../types/database'

type ReplyWithUsername = Reply & { author_username: string | null }

export function PostDetailPage() {
  const { postId } = useParams()
  const [post, setPost] = useState<FeedPost | null>(null)
  const [replies, setReplies] = useState<ReplyWithUsername[]>([])
  const [ownProfileId, setOwnProfileId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [replySubmitting, setReplySubmitting] = useState(false)
  const [replyError, setReplyError] = useState<string | null>(null)
  const [deletingReplyId, setDeletingReplyId] = useState<string | null>(null)
  const [reportReplyId, setReportReplyId] = useState<string | null>(null)
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportSuccess, setReportSuccess] = useState(false)

  useEffect(() => {
    let active = true
    if (!postId) return
    Promise.all([
      feedService.getPost(postId),
      feedService.getReplies(postId, 0, 20),
      profileService.getOwnProfile(),
    ])
      .then(([postData, replyData, profile]) => {
        if (!active) return
        setPost(postData)
        setReplies(replyData as ReplyWithUsername[])
        setHasMore(replyData.length === 20)
        setOwnProfileId(profile?.id ?? null)
        setLoading(false)
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setError(getAuthErrorMessage(caughtError))
          setLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [postId])

  async function loadMore() {
    if (!postId) return
    setLoadingMore(true)
    try {
      const data = await feedService.getReplies(postId, replies.length, 20)
      setReplies((current) => [...current, ...(data as ReplyWithUsername[])])
      setHasMore(data.length === 20)
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setLoadingMore(false)
    }
  }

  async function submitReply(content: string) {
    if (!postId) return
    setReplyError(null)
    if (!content.trim()) {
      setReplyError('Write a reply before submitting.')
      return
    }
    if (content.length > 2000) {
      setReplyError('Reply content must be 2000 characters or fewer.')
      return
    }
    setReplySubmitting(true)
    try {
      await feedService.createReply(postId, content)
      const data = await feedService.getReplies(postId, 0, 20)
      setReplies(data as ReplyWithUsername[])
      setHasMore(data.length === 20)
    } catch (caughtError) {
      setReplyError(getAuthErrorMessage(caughtError))
    } finally {
      setReplySubmitting(false)
    }
  }

  async function deleteReply(replyId: string) {
    if (!window.confirm('Delete your reply? This cannot be undone.')) return
    setDeletingReplyId(replyId)
    try {
      await feedService.deleteOwnReply(replyId)
      setReplies((current) => current.filter((reply) => reply.id !== replyId))
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setDeletingReplyId(null)
    }
  }

  async function submitReplyReport(
    reason: string,
    details: string | null,
    category: import('../types/database').ReportCategory,
  ) {
    if (!reportReplyId) return
    setReportSubmitting(true)
    setReportError(null)
    try {
      await feedService.reportReply(reportReplyId, reason, details, category)
      setReportSuccess(true)
      setReportReplyId(null)
    } catch (caughtError) {
      setReportError(getAuthErrorMessage(caughtError))
    } finally {
      setReportSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle className="animate-spin text-blue-400" aria-label="Loading post" />
      </div>
    )
  }

  if (!post) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <h1 className="text-2xl font-semibold text-white">Post unavailable</h1>
        <p className="mt-3 text-sm text-slate-400">
          This post may be hidden, removed, or outside your class.
        </p>
        <Link to="/feed">
          <Button className="mt-6">
            <ArrowLeft size={17} aria-hidden="true" />
            Return to feed
          </Button>
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Link
        to="/feed"
        className="inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm text-slate-400 hover:bg-white/[0.06] hover:text-white"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Back to feed
      </Link>
      <div className="mt-6">
        <PostCard
          post={post}
          ownProfileId={ownProfileId}
          deleting={false}
          onDelete={() => undefined}
          onReport={() => undefined}
        />
      </div>
      <Card className="mt-6 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <MessageCircle size={20} className="text-blue-300" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-white">
            Replies ({replies.length})
          </h2>
        </div>
        <div className="mt-5">
          <ReplyComposer
            submitting={replySubmitting}
            error={replyError}
            onSubmit={submitReply}
          />
        </div>
        {reportSuccess && (
          <p role="status" className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.08] px-3 py-2 text-sm text-emerald-200">
            Reply report submitted.
          </p>
        )}
        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-500/[0.08] px-3 py-2 text-sm text-red-200">
            {error}
          </p>
        )}
        <div className="mt-6 space-y-3">
          {replies.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No replies yet. Start the conversation anonymously.
            </p>
          ) : (
            replies.map((reply) => (
              <ReplyCard
                key={reply.id}
                reply={reply}
                ownProfileId={ownProfileId}
                deleting={deletingReplyId === reply.id}
                onDelete={deleteReply}
                onReport={(replyId) => {
                  setReportReplyId(replyId)
                  setReportError(null)
                  setReportSuccess(false)
                }}
              />
            ))
          )}
        </div>
        {hasMore && replies.length > 0 && (
          <div className="mt-5 text-center">
            <Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? (
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              ) : null}
              {loadingMore ? 'Loading...' : 'Load more replies'}
            </Button>
          </div>
        )}
      </Card>
      <ReportModal
        open={reportReplyId !== null}
        submitting={reportSubmitting}
        error={reportError}
        onClose={() => {
          setReportReplyId(null)
          setReportError(null)
        }}
        onSubmit={submitReplyReport}
      />
    </div>
  )
}
