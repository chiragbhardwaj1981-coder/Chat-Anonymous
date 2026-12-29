import { useRef, useState, type FormEvent } from 'react'
import {
  File,
  LoaderCircle,
  Paperclip,
  Send,
  Smile,
  Sparkles,
  X,
} from 'lucide-react'
import { Button } from '../../../components/ui/Button'

type PostComposerProps = {
  open: boolean
  submitting: boolean
  error: string | null
  onClose: () => void
  onSubmit: (content: string, file: File | null) => Promise<boolean>
}

const emojis = ['😀', '😂', '😍', '🥳', '😎', '🤔', '👍', '👏', '❤️', '🔥', '✨', '🎉']
const stickers = ['🦊', '🐺', '🌙', '💙', '🔥', '🎉', '👍', '🤝', '✨', '😎', '👀', '💡']

export function PostComposer({
  open,
  submitting,
  error,
  onClose,
  onSubmit,
}: PostComposerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [content, setContent] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [panel, setPanel] = useState<'emoji' | 'sticker' | null>(null)

  if (!open) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const success = await onSubmit(content.trim(), file)
    if (success) {
      setContent('')
      setFile(null)
      setPanel(null)
    }
  }

  function addText(value: string) {
    setContent((current) => `${current}${value}`)
  }

  return (
    <div
      className="fixed inset-0 z-[60] grid place-items-end overflow-y-auto bg-slate-950/80 p-0 backdrop-blur-sm sm:place-items-center sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="composer-title"
    >
      <div className="max-h-[92svh] w-full max-w-[100vw] overflow-y-auto rounded-t-3xl border border-white/[0.08] bg-slate-950 p-5 shadow-2xl sm:max-w-xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
              Anonymous post
            </p>
            <h2 id="composer-title" className="mt-2 text-2xl font-semibold text-white">
              Share with your class
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close composer"
            className="grid size-10 place-items-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-white"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <textarea
            id="post-content"
            value={content}
            onChange={(event) => setContent(event.target.value)}
            maxLength={4000}
            rows={6}
            placeholder="Type a message..."
            className="w-full resize-y rounded-2xl border border-white/[0.1] bg-slate-950 px-4 py-3 text-base leading-6 text-white outline-none placeholder:text-slate-600 focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20 sm:text-sm"
          />
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">{content.length}/4000</p>
            {file && (
              <p className="max-w-[55%] truncate text-xs text-blue-300">
                {file.name}
              </p>
            )}
          </div>
          {file && (
            <div className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.035] p-3">
              <File size={20} className="text-blue-300" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-slate-200">{file.name}</p>
                <p className="text-xs text-slate-500">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFile(null)}
                aria-label="Remove attachment"
                className="grid size-9 place-items-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-white"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPanel((current) => current === 'emoji' ? null : 'emoji')}
              aria-label="Open emoji picker"
              className="grid size-11 place-items-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-blue-300"
            >
              <Smile size={21} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPanel((current) => current === 'sticker' ? null : 'sticker')}
              aria-label="Open sticker picker"
              className="grid size-11 place-items-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-violet-300"
            >
              <Sparkles size={21} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              aria-label="Attach image or file"
              className="grid size-11 place-items-center rounded-xl text-slate-400 hover:bg-white/[0.06] hover:text-emerald-300"
            >
              <Paperclip size={21} aria-hidden="true" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="*/*"
              className="hidden"
              onChange={(event) => {
                const selected = event.target.files?.[0] ?? null
                setFile(selected)
                event.target.value = ''
              }}
            />
          </div>
          {panel === 'emoji' && (
            <div className="grid grid-cols-6 gap-2 rounded-2xl border border-white/[0.08] bg-slate-950/70 p-3">
              {emojis.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => addText(emoji)}
                  className="grid size-10 place-items-center rounded-xl text-xl hover:bg-white/[0.06]"
                >
                  {emoji}
                </button>
              ))}
            </div>
          )}
          {panel === 'sticker' && (
            <div className="grid grid-cols-6 gap-2 rounded-2xl border border-violet-400/15 bg-violet-500/[0.06] p-3">
              {stickers.map((sticker) => (
                <button
                  key={sticker}
                  type="button"
                  onClick={() => addText(sticker)}
                  className="grid size-10 place-items-center rounded-xl text-xl hover:bg-white/[0.06]"
                >
                  {sticker}
                </button>
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/[0.08] px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting || (!content.trim() && !file)}>
            {submitting ? (
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <Send size={17} aria-hidden="true" />
            )}
            {submitting ? 'Posting...' : 'Post anonymously'}
          </Button>
        </form>
      </div>
    </div>
  )
}
