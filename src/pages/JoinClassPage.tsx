import { useState, type FormEvent } from 'react'
import { ArrowRight, LoaderCircle, UsersRound } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import { classService } from '../features/classes/services/classService'

export function JoinClassPage() {
  const navigate = useNavigate()
  const [inviteCode, setInviteCode] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (inviteCode.trim().length < 16) {
      setError('Invite code must be at least 16 characters.')
      return
    }
    setSubmitting(true)
    try {
      await classService.joinClass(inviteCode.trim())
      navigate('/classes', { replace: true })
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6 sm:py-16">
      <Card className="p-6 sm:p-8">
        <div className="grid size-12 place-items-center rounded-2xl bg-blue-500/10 text-blue-300">
          <UsersRound size={24} aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight text-white">
          Join a class
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          Enter the invite code provided by your class admin. The code is
          validated securely by Supabase and identifies your class.
        </p>
        <form className="mt-7 space-y-5" onSubmit={handleSubmit}>
          <Input
            id="join-invite-code"
            label="Invite code"
            placeholder="Enter the class invite code"
            autoComplete="off"
            value={inviteCode}
            onChange={(event) => setInviteCode(event.target.value)}
            required
            disabled={submitting}
          />
          {error && (
            <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/[0.08] px-3 py-2 text-sm text-red-200">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? (
              <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight size={17} aria-hidden="true" />
            )}
            {submitting ? 'Checking invite...' : 'Join class'}
          </Button>
        </form>
      </Card>
    </div>
  )
}
