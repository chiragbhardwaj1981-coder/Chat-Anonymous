import { useCallback, useEffect, useState } from 'react'
import {
  Hash,
  LoaderCircle,
  Plus,
  Radio,
  UsersRound,
} from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import { profileService } from '../features/auth/services/profileService'
import {
  classService,
  type JoinedClass,
} from '../features/classes/services/classService'
import { FeedSkeleton } from '../features/feed/components/FeedSkeleton'
import { PostCard } from '../features/feed/components/PostCard'
import { PostComposer } from '../features/feed/components/PostComposer'
import { ReportModal } from '../features/feed/components/ReportModal'
import {
  feedService,
  type FeedPost,
} from '../features/feed/services/feedService'
import { subscribeToClassPosts } from '../features/feed/services/realtimeService'

export function ClassFeedPage() {
  const location = useLocation()
  const [classes, setClasses] = useState<JoinedClass[]>([])
  const [classId, setClassId] = useState<string | null>(null)
  const [className, setClassName] = useState('Selected class')
  const [classLoading, setClassLoading] = useState(true)
  const [posts, setPosts] = useState<FeedPost[]>([])
  const [feedLoading, setFeedLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [ownProfileId, setOwnProfileId] = useState<string | null>(null)
  const [composerOpen, setComposerOpen] = useState(false)
  const [submittingPost, setSubmittingPost] = useState(false)
  const [postError, setPostError] = useState<string | null>(null)
  const [feedError, setFeedError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [reportPostId, setReportPostId] = useState<string | null>(null)
  const [reportSubmitting, setReportSubmitting] = useState(false)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportSuccess, setReportSuccess] = useState(false)
  const [realtimeStatus, setRealtimeStatus] = useState<
    'connecting' | 'live' | 'unavailable'
  >('connecting')
  const [isAdmin, setIsAdmin] = useState(false)
  const [inviteCode, setInviteCode] = useState<string | null>(null)
  const [revealingCode, setRevealingCode] = useState(false)

  useEffect(() => {
    let active = true
    classService
      .getMyClasses()
      .then((data) => {
        if (!active) return
        setClasses(data)
        const stateClassId =
          typeof location.state?.classId === 'string'
            ? location.state.classId
            : null
        const stateClassName =
          typeof location.state?.className === 'string'
            ? location.state.className
            : null
        const selected =
          data.find((item) => item.class_id === stateClassId) ??
          data.find((item) => item.status === 'active') ??
          data[0] ??
          null
        setClassId(selected?.class_id ?? null)
        setClassName(stateClassName ?? selected?.name ?? 'Selected class')
        setIsAdmin(selected?.role === 'admin')
        setClassLoading(false)
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setFeedError(getAuthErrorMessage(caughtError))
          setClassLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [location.state?.classId, location.state?.className])

  useEffect(() => {
    let active = true
    profileService
      .getOwnProfile()
      .then((profile) => {
        if (active) setOwnProfileId(profile?.id ?? null)
      })
      .catch(() => {
        if (active) setOwnProfileId(null)
      })
    return () => {
      active = false
    }
  }, [])

  const loadFeed = useCallback(
    async (reset: boolean, offset = 0) => {
      if (!classId) return
      if (reset) {
        setFeedLoading(true)
      } else {
        setLoadingMore(true)
      }
      setFeedError(null)
      try {
        const data = await feedService.getClassFeed(
          classId,
          offset,
          20,
        )
        setPosts((current) => (reset ? data : [...current, ...data]))
        setHasMore(data.length === 20)
      } catch (caughtError) {
        setFeedError(getAuthErrorMessage(caughtError))
      } finally {
        setFeedLoading(false)
        setLoadingMore(false)
      }
    },
    [classId],
  )

  useEffect(() => {
    if (!classId) return
    let active = true
    feedService
      .getClassFeed(
        classId,
        0,
        20,
      )
      .then((data) => {
        if (active) {
          setPosts(data)
          setHasMore(data.length === 20)
          setFeedLoading(false)
          setFeedError(null)
        }
      })
      .catch((caughtError: unknown) => {
        if (active) {
          setFeedError(getAuthErrorMessage(caughtError))
          setFeedLoading(false)
        }
      })
    return () => {
      active = false
    }
  }, [classId])

  useEffect(() => {
    if (!classId) return
    let active = true
    let resyncTimer: ReturnType<typeof setTimeout> | null = null
    const channel = subscribeToClassPosts(classId, {
      onInsert: (postId) => {
        if (!active) return
        feedService.getPost(postId).then((post) => {
          if (!active || !post) return
          setPosts((current) =>
            current.some((item) => item.id === post.id)
              ? current
              : [post, ...current],
          )
        }).catch(() => undefined)
      },
      onUpdate: (postId) => {
        if (!active) return
        feedService.getPost(postId).then((post) => {
          if (!active || !post) return
          setPosts((current) =>
            current.some((item) => item.id === post.id)
              ? current.map((item) => (item.id === post.id ? post : item))
              : [post, ...current],
          )
        }).catch(() => undefined)
      },
      onRemove: (postId) => {
        if (!active) return
        setPosts((current) => current.filter((post) => post.id !== postId))
      },
      onStatus: (status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('live')
          if (resyncTimer) clearTimeout(resyncTimer)
        } else {
          setRealtimeStatus('unavailable')
          if (resyncTimer) clearTimeout(resyncTimer)
          resyncTimer = setTimeout(() => {
            if (!active) return
            feedService
              .getClassFeed(classId, 0, 20)
              .then((data) => {
                if (active) {
                  setPosts(data)
                  setHasMore(data.length === 20)
                }
              })
              .catch(() => undefined)
          }, 1500)
        }
      },
    })
    return () => {
      active = false
      if (resyncTimer) clearTimeout(resyncTimer)
      void channel.unsubscribe()
    }
  }, [classId])

  async function createPost(content: string, file: File | null): Promise<boolean> {
    if (!classId) return false
    setPostError(null)
    if (!content.trim() && !file) {
      setPostError('Write a message or add an attachment.')
      return false
    }
    if (content.length > 4000) {
      setPostError('Post content must be 4000 characters or fewer.')
      return false
    }
    setSubmittingPost(true)
    let uploadedPath: string | null = null
    try {
      let attachment = null
      if (file) {
        const uploaded = await feedService.uploadAttachment(classId, file)
        uploadedPath = uploaded.path
        attachment = uploaded
      }
      await feedService.createPostWithAttachment(
        classId,
        content,
        attachment,
      )
      setComposerOpen(false)
      await loadFeed(true, 0)
      return true
    } catch (caughtError) {
      if (uploadedPath) {
        await feedService.deleteAttachment(uploadedPath).catch(() => undefined)
      }
      setPostError(getAuthErrorMessage(caughtError))
      return false
    } finally {
      setSubmittingPost(false)
    }
  }

  async function deletePost(postId: string) {
    if (!window.confirm('Delete your post? This cannot be undone.')) return
    setDeletingId(postId)
    setFeedError(null)
    try {
      await feedService.deleteOwnPost(postId)
      setPosts((current) => current.filter((post) => post.id !== postId))
    } catch (caughtError) {
      setFeedError(getAuthErrorMessage(caughtError))
    } finally {
      setDeletingId(null)
    }
  }

  async function submitReport(
    reason: string,
    details: string | null,
    category: import('../types/database').ReportCategory,
  ) {
    if (!reportPostId) return
    setReportSubmitting(true)
    setReportError(null)
    try {
      await feedService.reportPost(reportPostId, reason, details, category)
      setReportSuccess(true)
      setReportPostId(null)
    } catch (caughtError) {
      setReportError(getAuthErrorMessage(caughtError))
    } finally {
      setReportSubmitting(false)
    }
  }

  async function revealInviteCode() {
      if (!classId) return
      setRevealingCode(true)
      setFeedError(null)
      try {
        const code = await classService.getAdminInviteCode(classId)
        if (!code) {
          setFeedError(
            'No recoverable invite code. Regenerate the code from Manage Classes.',
          )
          setInviteCode(null)
          return
        }
        setInviteCode(code)
      } catch (caughtError) {
        setFeedError(getAuthErrorMessage(caughtError))
      } finally {
        setRevealingCode(false)
    }
  }

  if (classLoading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <FeedSkeleton />
      </div>
    )
  }

  if (!classId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <Card className="p-6 text-center sm:p-10">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-blue-500/10 text-blue-300">
            <UsersRound size={26} aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold text-white">
            Join a class first
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
            Your account has not joined a class yet. Enter an invite code or
            create a class from the class management screen.
          </p>
          <Link to="/join">
            <Button className="mt-6">
              <Plus size={17} aria-hidden="true" />
              Join a class
            </Button>
          </Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
            Class community
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
            {className}
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Anonymous messages and suggestions from your class.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Card className="inline-flex items-center gap-2 self-start px-3 py-2 text-xs text-slate-400">
            <Radio
              size={14}
              className={
                realtimeStatus === 'live'
                  ? 'text-emerald-400'
                  : realtimeStatus === 'connecting'
                    ? 'text-amber-300'
                    : 'text-red-300'
              }
              aria-hidden="true"
            />
            {realtimeStatus === 'live'
              ? 'Realtime live'
              : realtimeStatus === 'connecting'
                ? 'Connecting realtime'
                : 'Realtime unavailable'}
          </Card>
          <Button onClick={() => setComposerOpen(true)}>
            <Plus size={17} aria-hidden="true" />
            New post
          </Button>
        </div>
      </div>

      <div className="mb-5 flex items-center gap-2 text-sm text-slate-500">
        <Hash size={16} aria-hidden="true" />
        {classes.length > 1 ? `${classes.length} joined classes` : 'One joined class'}
      </div>

      {isAdmin && (
        <Card className="mb-5 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-200">
                Admin invite code
              </p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Only class admins can reveal this code. Share it with friends
                so they can join.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={revealInviteCode}
              disabled={revealingCode}
            >
              {revealingCode ? (
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              ) : null}
              {revealingCode ? 'Revealing...' : 'Reveal invite code'}
            </Button>
          </div>
          {inviteCode && (
            <div className="mt-4 rounded-xl bg-slate-950/70 p-4">
              <p className="break-all font-mono text-sm text-white">
                {inviteCode}
              </p>
              <Button
                variant="secondary"
                className="mt-3"
                onClick={async () => {
                  await navigator.clipboard.writeText(inviteCode)
                  setFeedError(null)
                }}
              >
                Copy code
              </Button>
            </div>
          )}
        </Card>
      )}


      {reportSuccess && (
        <p role="status" className="mb-5 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.08] px-4 py-3 text-sm text-emerald-200">
          Report submitted. A class moderator can review it.
        </p>
      )}
      {feedError && (
        <p role="alert" className="mb-5 rounded-xl border border-red-400/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-200">
          {feedError}
        </p>
      )}

      {feedLoading ? (
        <FeedSkeleton />
      ) : posts.length === 0 ? (
        <Card className="p-6 text-center sm:p-10">
          <h2 className="text-xl font-semibold text-white">No posts yet</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-400">
            This class feed is empty. Share the first anonymous message or
            suggestion.
          </p>
          <Button className="mt-6" onClick={() => setComposerOpen(true)}>
            <Plus size={17} aria-hidden="true" />
            Create first post
          </Button>
        </Card>
      ) : (
        <>
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={post}
                ownProfileId={ownProfileId}
                deleting={deletingId === post.id}
                onDelete={deletePost}
                onReport={(postId) => {
                  setReportPostId(postId)
                  setReportError(null)
                  setReportSuccess(false)
                }}
              />
            ))}
          </div>
          {hasMore && (
            <div className="mt-6 text-center">
              <Button
                variant="secondary"
                onClick={() => void loadFeed(false, posts.length)}
                disabled={loadingMore}
              >
                {loadingMore ? (
                  <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                ) : null}
                {loadingMore ? 'Loading...' : 'Load more'}
              </Button>
            </div>
          )}
        </>
      )}

      <PostComposer
        open={composerOpen}
        submitting={submittingPost}
        error={postError}
        onClose={() => {
          setComposerOpen(false)
          setPostError(null)
        }}
        onSubmit={createPost}
      />
      <ReportModal
        open={reportPostId !== null}
        submitting={reportSubmitting}
        error={reportError}
        onClose={() => {
          setReportPostId(null)
          setReportError(null)
        }}
        onSubmit={submitReport}
      />
    </div>
  )
}
