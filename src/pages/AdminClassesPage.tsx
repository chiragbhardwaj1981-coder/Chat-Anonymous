import { useEffect, useState, type FormEvent } from 'react'
import {
  Archive,
  Copy,
  Dices,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  Trash,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import {
  classService,
  type JoinedClass,
} from '../features/classes/services/classService'
import { generateSecureInviteCode } from '../lib/inviteCode'

export function AdminClassesPage() {
  const [classes, setClasses] = useState<JoinedClass[]>([])
  const [selected, setSelected] = useState<JoinedClass | null>(null)
  const [name, setName] = useState('')
  const [createName, setCreateName] = useState('')
  const [createCode, setCreateCode] = useState(generateSecureInviteCode)
  const [shownCode, setShownCode] = useState<string | null>(null)
  const [revealedCode, setRevealedCode] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function loadClasses() {
    setLoading(true)
    setError(null)
    try {
      const data = await classService.getMyClasses()
      const adminClasses = data.filter((item) => item.role === 'admin')
      setClasses(adminClasses)
      const nextSelected = selected
        ? adminClasses.find((item) => item.class_id === selected.class_id) ??
          adminClasses[0] ??
          null
        : adminClasses[0] ?? null
      setSelected(nextSelected)
      setName(nextSelected?.name ?? '')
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
        if (active) {
          const adminClasses = data.filter((item) => item.role === 'admin')
          setClasses(adminClasses)
          setSelected(adminClasses[0] ?? null)
          setName(adminClasses[0]?.name ?? '')
          setLoading(false)
        }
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

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      await classService.createClass(createName.trim(), createCode)
      setShownCode(createCode)
      setSuccess(
        'Class created. Copy the invite code now; it will not be shown again.',
      )
      setCreateName('')
      setCreateCode(generateSecureInviteCode())
      await loadClasses()
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSaveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected) return
    setError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      await classService.updateName(selected.class_id, name.trim())
      setSuccess('Class name updated.')
      await loadClasses()
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  async function regenerateInvite() {
    if (!selected) return
    setError(null)
    setSuccess(null)
    const code = generateSecureInviteCode()
    setSubmitting(true)
    try {
      await classService.regenerateInvite(selected.class_id, code)
      setShownCode(code)
      setSuccess(
        'Invite code regenerated. Copy it now; it will not be shown again.',
      )
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  async function revokeInvite() {
    if (!selected) return
    setError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      await classService.revokeInvite(selected.class_id)
      setShownCode(null)
      setSuccess('Invite code revoked. Students can no longer join with it.')
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  async function archive() {
    if (!selected) return
    setError(null)
    setSuccess(null)
    setSubmitting(true)
    try {
      await classService.archiveClass(selected.class_id)
      setSuccess('Class archived.')
      await loadClasses()
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  async function deleteClass() {
      if (!selected) return
      if (
        !window.confirm(
          `Delete "${selected.name}" permanently? Posts, replies, reports, members, and moderation logs will be deleted.`,
        )
      ) {
        return
      }
      setError(null)
      setSuccess(null)
      setSubmitting(true)
      try {
        await classService.deleteClass(selected.class_id)
        setSuccess('Class deleted permanently.')
        setSelected(null)
        setShownCode(null)
        setRevealedCode(null)
        await loadClasses()
      } catch (caughtError) {
        setError(getAuthErrorMessage(caughtError))
      } finally {
        setSubmitting(false)
    }
  }

  async function copyCode() {
    if (!shownCode) return
    await navigator.clipboard.writeText(shownCode)
    setSuccess('Invite code copied.')
  }

  async function revealInviteCode() {
    if (!selected) return
    setError(null)
    setSubmitting(true)
    try {
      const code = await classService.getAdminInviteCode(selected.class_id)
      if (!code) {
        setError(
          'No recoverable invite code. Regenerate the code to create a new one.',
        )
        setRevealedCode(null)
        return
      }
      setRevealedCode(code)
      setSuccess('Invite code revealed. Only class admins can view it.')
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle
          className="animate-spin text-blue-400"
          aria-label="Loading classes"
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
        Class administration
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
        Create and manage classes
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
        Create a class, copy its one-time invite code, and manage invite access.
        Invite code hashes are never returned to the browser.
      </p>
      <Link
        to="/admin/moderation"
        className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-blue-400/20 bg-blue-500/[0.08] px-4 text-sm font-medium text-blue-200 transition hover:bg-blue-500/[0.12]"
      >
        <ShieldCheck size={17} aria-hidden="true" />
        Open moderation dashboard
      </Link>

      <div className="mt-8 grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-violet-500/10 text-violet-300">
              <Plus size={20} aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-white">Create a class</h2>
          </div>
          <form className="mt-6 space-y-5" onSubmit={handleCreate}>
            <Input
              id="create-class-name"
              label="Class name"
              placeholder="e.g. IT Section A"
              value={createName}
              onChange={(event) => setCreateName(event.target.value)}
              required
              disabled={submitting}
            />
            <div>
              <Input
                id="create-class-code"
                label="Generated invite code"
                value={createCode}
                readOnly
                disabled={submitting}
              />
              <Button
                type="button"
                variant="secondary"
                className="mt-2 min-h-10 px-3"
                onClick={() => setCreateCode(generateSecureInviteCode())}
                disabled={submitting}
              >
                <Dices size={16} aria-hidden="true" />
                Generate another
              </Button>
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? (
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                <Plus size={17} aria-hidden="true" />
              )}
              Create class
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-xl bg-blue-500/10 text-blue-300">
              <ShieldCheck size={20} aria-hidden="true" />
            </div>
            <h2 className="text-lg font-semibold text-white">Manage class</h2>
          </div>
          {classes.length === 0 ? (
            <p className="mt-6 text-sm text-slate-500">
              Create a class to become its first admin.
            </p>
          ) : (
            <>
              <div className="mt-6 flex flex-wrap gap-2">
                {classes.map((item) => (
                  <button
                    key={item.class_id}
                    type="button"
                    onClick={() => {
                      setSelected(item)
                      setName(item.name)
                    }}
                    className={`rounded-xl border px-3 py-2 text-sm transition ${
                      selected?.class_id === item.class_id
                        ? 'border-blue-400/40 bg-blue-500/10 text-blue-200'
                        : 'border-white/[0.08] text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.name}
                  </button>
                ))}
              </div>
              {selected && (
                <div className="mt-6 space-y-6">
                  <form className="space-y-4" onSubmit={handleSaveName}>
                    <Input
                      id="manage-class-name"
                      label="Class name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                      disabled={submitting}
                    />
                    <Button type="submit" variant="secondary" disabled={submitting}>
                      <Save size={16} aria-hidden="true" />
                      Save name
                    </Button>
                  </form>
                  <div className="rounded-xl border border-white/[0.08] p-4">
                    <p className="text-sm font-medium text-slate-200">
                      Invite access
                    </p>
                    <p className="mt-2 text-xs leading-5 text-slate-500">
                      Existing plaintext invite codes cannot be recovered.
                      Regenerate to create a new one-time code, or revoke all
                      current access.
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={revealInviteCode}
                        disabled={submitting}
                      >
                        <Copy size={16} aria-hidden="true" />
                        Reveal current code
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={regenerateInvite}
                        disabled={submitting}
                      >
                        <RefreshCw size={16} aria-hidden="true" />
                        Regenerate code
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={revokeInvite}
                        disabled={submitting}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        Revoke code
                      </Button>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={archive}
                    disabled={submitting}
                  >
                    <Archive size={16} aria-hidden="true" />
                    Archive class
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={deleteClass}
                    disabled={submitting}
                    className="border-red-400/20 text-red-300 hover:bg-red-500/[0.08]"
                  >
                    <Trash size={16} aria-hidden="true" />
                    Delete class permanently
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {shownCode && (
        <Card className="mt-6 p-5">
          <p className="text-sm font-semibold text-emerald-200">
            One-time invite code
          </p>
          <p className="mt-2 break-all rounded-xl bg-slate-950/70 px-4 py-3 font-mono text-sm text-white">
            {shownCode}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            onClick={copyCode}
          >
            <Copy size={16} aria-hidden="true" />
            Copy code
          </Button>
        </Card>
      )}
      {revealedCode && (
        <Card className="mt-6 p-5">
          <p className="text-sm font-semibold text-blue-200">
            Current invite code — admin only
          </p>
          <p className="mt-2 break-all rounded-xl bg-slate-950/70 px-4 py-3 font-mono text-sm text-white">
            {revealedCode}
          </p>
          <Button
            type="button"
            variant="secondary"
            className="mt-3"
            onClick={async () => {
              await navigator.clipboard.writeText(revealedCode)
              setSuccess('Invite code copied.')
            }}
          >
            <Copy size={16} aria-hidden="true" />
            Copy code
          </Button>
        </Card>
      )}
      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-red-400/20 bg-red-500/[0.08] px-4 py-3 text-sm text-red-200">
          {error}
        </p>
      )}
      {success && (
        <p role="status" className="mt-6 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.08] px-4 py-3 text-sm text-emerald-200">
          {success}
        </p>
      )}
    </div>
  )
}
