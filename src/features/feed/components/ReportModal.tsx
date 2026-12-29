import { useState, type FormEvent } from 'react'
import { LoaderCircle, X } from 'lucide-react'
import { Button } from '../../../components/ui/Button'
import type { ReportCategory } from '../../../types/database'

type ReportModalProps = {
  open: boolean
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (
    reason: string,
    details: string | null,
    category: ReportCategory,
  ) => Promise<void>
}

export function ReportModal({
  open,
  submitting,
  error,
  onClose,
  onSubmit,
}: ReportModalProps) {
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [category, setCategory] =
    useState<ReportCategory>('inappropriate_content')

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onSubmit(reason.trim(), details.trim() || null, category)
    setReason('')
    setDetails('')
  }

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-end overflow-y-auto bg-slate-950/80 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
    >
      <div className="w-full max-w-[100vw] rounded-t-3xl border border-white/[0.08] bg-slate-950 p-5 shadow-2xl sm:max-w-md sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-300">
              Report post
            </p>
            <h2 id="report-title" className="mt-2 text-xl font-semibold text-white">
              Tell moderators what happened
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="grid size-10 place-items-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="report-category" className="block text-sm font-medium text-slate-200">
              Category
            </label>
            <select
              id="report-category"
              value={category}
              onChange={(event) =>
                setCategory(event.target.value as ReportCategory)
              }
              className="mt-2 min-h-12 w-full rounded-xl border border-white/[0.1] bg-slate-950 px-4 text-sm text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
            >
              <option value="bullying_harassment">Bullying or harassment</option>
              <option value="spam">Spam</option>
              <option value="personal_information">Personal information</option>
              <option value="inappropriate_content">Inappropriate content</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label htmlFor="report-reason" className="block text-sm font-medium text-slate-200">
              Reason
            </label>
            <input
              id="report-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={80}
              required
              placeholder="e.g. Harassment"
              className="mt-2 min-h-12 w-full rounded-xl border border-white/[0.1] bg-slate-950 px-4 text-sm text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
            />
          </div>
          <div>
            <label htmlFor="report-details" className="block text-sm font-medium text-slate-200">
              Details (optional)
            </label>
            <textarea
              id="report-details"
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              maxLength={2000}
              rows={4}
              className="mt-2 w-full resize-y rounded-xl border border-white/[0.1] bg-slate-950 px-4 py-3 text-sm leading-6 text-white outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
            />
          </div>
          {error && (
            <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/[0.08] px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting || reason.trim().length < 2}>
            {submitting ? (
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
            ) : null}
            {submitting ? 'Submitting...' : 'Submit report'}
          </Button>
        </form>
      </div>
    </div>
  )
}
