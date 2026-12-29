import { useState, type FormEvent } from 'react'
import { LoaderCircle, Send } from 'lucide-react'
import { Button } from '../../../components/ui/Button'

type ReplyComposerProps = {
  submitting: boolean
  error: string | null
  onSubmit: (content: string) => Promise<void>
}

export function ReplyComposer({
  submitting,
  error,
  onSubmit,
}: ReplyComposerProps) {
  const [content, setContent] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onSubmit(content.trim())
    setContent('')
  }

  return (
    <form className="space-y-3" onSubmit={handleSubmit}>
      <label htmlFor="reply-content" className="block text-sm font-medium text-slate-200">
        Reply anonymously
      </label>
      <textarea
        id="reply-content"
        value={content}
        onChange={(event) => setContent(event.target.value)}
        maxLength={2000}
        rows={4}
        required
        placeholder="Add a thoughtful reply..."
        className="w-full resize-y rounded-xl border border-white/[0.1] bg-slate-950/60 px-4 py-3 text-base leading-6 text-white outline-none placeholder:text-slate-600 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 sm:text-sm"
      />
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500">{content.length}/2000</p>
        <Button type="submit" disabled={submitting || !content.trim()}>
          {submitting ? (
            <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
          ) : (
            <Send size={17} aria-hidden="true" />
          )}
          {submitting ? 'Replying...' : 'Reply'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/[0.08] px-3 py-2 text-sm text-red-200">
          {error}
        </p>
      )}
    </form>
  )
}
