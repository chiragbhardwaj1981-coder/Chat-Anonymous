import { useEffect, useState } from 'react'
import {
  EyeOff,
  LoaderCircle,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserX,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import {
  classService,
  type JoinedClass,
} from '../features/classes/services/classService'
import {
  moderationService,
  type ModerationAction,
  type ModerationReport,
} from '../features/moderation/services/moderationService'

const categoryLabels = {
  bullying_harassment: 'Bullying or harassment',
  spam: 'Spam',
  personal_information: 'Personal information',
  inappropriate_content: 'Inappropriate content',
  other: 'Other',
}

export function AdminModerationPage() {
  const [classes, setClasses] = useState<JoinedClass[]>([])
  const [selected, setSelected] = useState<JoinedClass | null>(null)
  const [reports, setReports] = useState<ModerationReport[]>([])
  const [actions, setActions] = useState<ModerationAction[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [suspensionReport, setSuspensionReport] =
    useState<ModerationReport | null>(null)
  const [suspensionReason, setSuspensionReason] = useState('')

  async function loadClassData(classId: string) {
    setLoading(true)
    setError(null)
    try {
      const [openReports, logs] = await Promise.all([
        moderationService.getReports(classId, 'open'),
        moderationService.getActions(classId),
      ])
      setReports(openReports)
      setActions(logs)
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    classService
      .getMyClasses()
      .then((data) => {
        if (!active) return
        const adminClasses = data.filter((item) => item.role === 'admin')
        setClasses(adminClasses)
        setSelected(adminClasses[0] ?? null)
        setLoading(false)
        if (adminClasses[0]) void loadClassData(adminClasses[0].class_id)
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
  }, [])

  async function moderate(
    report: ModerationReport,
    action: 'hide' | 'restore' | 'remove',
  ) {
    setSubmitting(true)
    setError(null)
    setSuccess(null)
    try {
      await moderationService.moderate(
        report.target_type,
        report.target_id,
        action,
        `Moderator ${action} from report ${report.id}`,
      )
      await moderationService.resolve(report.id, 'resolved')
      setSuccess(`${report.target_type} ${action}d and report resolved.`)
      if (selected) await loadClassData(selected.class_id)
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  async function performSuspension() {
    if (!selected || !suspensionReport?.target_author_id) return
    setSubmitting(true)
    setError(null)
    try {
      await moderationService.suspend(
        selected.class_id,
        suspensionReport.target_author_id,
        suspensionReason.trim(),
      )
      setSuccess('Member suspended from posting.')
      setSuspensionReport(null)
      setSuspensionReason('')
      await loadClassData(selected.class_id)
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle className="animate-spin text-blue-400" aria-label="Loading moderation" />
      </div>
    )
  }

  if (classes.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <ShieldCheck className="mx-auto text-blue-300" size={38} aria-hidden="true" />
        <h1 className="mt-5 text-2xl font-semibold text-white">
          Moderator access required
        </h1>
        <p className="mt-3 text-sm text-slate-400">
          Only class admins can access moderation. Your account is not an admin
          for any joined class.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
        Class moderation
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
        Reports and audit log
      </h1>
      <div className="mt-6 flex flex-wrap gap-2">
        {classes.map((item) => (
          <button
            key={item.class_id}
            type="button"
            onClick={() => {
              setSelected(item)
              void loadClassData(item.class_id)
            }}
            className={`rounded-xl border px-4 py-2 text-sm ${
              selected?.class_id === item.class_id
                ? 'border-blue-400/40 bg-blue-500/10 text-blue-200'
                : 'border-white/[0.08] text-slate-400'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mt-5 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.08] px-4 py-3 text-sm text-emerald-200">
          {success}
        </p>
      )}
      <div className="mt-7 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <h2 className="text-lg font-semibold text-white">Open reports</h2>
          <div className="mt-4 space-y-4">
            {reports.length === 0 ? (
              <Card className="p-6 text-sm text-slate-500">
                No open reports for this class.
              </Card>
            ) : (
              reports.map((report) => (
                <Card key={report.id} className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full border border-red-400/20 bg-red-500/[0.08] px-2.5 py-1 text-[0.68rem] font-semibold uppercase tracking-wider text-red-200">
                      {categoryLabels[report.category]}
                    </span>
                    <span className="text-xs capitalize text-slate-500">
                      {report.target_type}
                    </span>
                  </div>
                  <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-slate-200">
                    {report.target_content ?? 'Content unavailable'}
                  </p>
                  <p className="mt-3 text-xs text-slate-500">
                    Author: {report.target_author_username ?? 'Anonymous'}
                  </p>
                  {report.details && (
                    <p className="mt-3 rounded-xl bg-slate-950/50 p-3 text-xs leading-5 text-slate-400">
                      {report.details}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => void moderate(report, 'hide')}
                      disabled={submitting}
                    >
                      <EyeOff size={16} aria-hidden="true" />
                      Hide
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void moderate(report, 'remove')}
                      disabled={submitting}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                      Remove
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void moderate(report, 'restore')}
                      disabled={submitting}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      Restore
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setSuspensionReport(report)
                        setSuspensionReason('')
                      }}
                      disabled={submitting || !report.target_author_id}
                    >
                      <UserX size={16} aria-hidden="true" />
                      Suspend author
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => void moderationService.resolve(report.id, 'resolved')}
                      disabled={submitting}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      Resolve
                    </Button>
                  </div>
                  {suspensionReport && (
                    <div
                      className="fixed inset-0 z-[70] grid place-items-end bg-slate-950/80 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
                      role="dialog"
                      aria-modal="true"
                      aria-labelledby="suspension-title"
                    >
                      <div className="w-full max-w-[100vw] rounded-t-3xl border border-white/[0.08] bg-slate-950 p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-7">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-300">
                          Suspend posting
                        </p>
                        <h2 id="suspension-title" className="mt-2 text-xl font-semibold text-white">
                          Suspend {suspensionReport.target_author_username ?? 'anonymous member'}
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-slate-400">
                          The member will remain in the class but cannot create posts or replies.
                        </p>
                        <label htmlFor="suspension-reason" className="mt-5 block text-sm font-medium text-slate-200">
                          Reason (optional)
                        </label>
                        <textarea
                          id="suspension-reason"
                          value={suspensionReason}
                          onChange={(event) => setSuspensionReason(event.target.value)}
                          maxLength={2000}
                          rows={4}
                          className="mt-2 w-full resize-y rounded-xl border border-white/[0.1] bg-slate-950 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
                        />
                        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                          <Button
                            variant="secondary"
                            onClick={() => {
                              setSuspensionReport(null)
                              setSuspensionReason('')
                            }}
                            disabled={submitting}
                          >
                            Cancel
                          </Button>
                          <Button onClick={performSuspension} disabled={submitting}>
                            {submitting ? (
                              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
                            ) : (
                              <UserX size={17} aria-hidden="true" />
                            )}
                            Suspend member
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </section>
        <section>
          <h2 className="text-lg font-semibold text-white">Moderation log</h2>
          <div className="mt-4 space-y-3">
            {actions.length === 0 ? (
              <Card className="p-5 text-sm text-slate-500">
                No moderation actions yet.
              </Card>
            ) : (
              actions.map((action) => (
                <Card key={action.id} className="p-4">
                  <p className="text-sm font-medium capitalize text-slate-200">
                    {action.action} {action.target_type}
                  </p>
                  <p className="mt-2 text-xs text-slate-500">
                    {new Intl.DateTimeFormat(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    }).format(new Date(action.created_at))}
                  </p>
                  {action.reason && (
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      {action.reason}
                    </p>
                  )}
                </Card>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
