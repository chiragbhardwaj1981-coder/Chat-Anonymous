import { useEffect, useState, type FormEvent } from 'react'
import { Dices, LoaderCircle, Save, UserRound } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Input } from '../components/ui/Input'
import { useAuth } from '../features/auth/hooks/useAuth'
import { profileService } from '../features/auth/services/profileService'
import { getAuthErrorMessage } from '../features/auth/utils/authErrors'
import { generateAnonymousUsername, isValidUsername } from '../lib/username'
import type { PublicProfile } from '../types/database'

export function ProfilePage() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<PublicProfile | null>(null)
  const [username, setUsername] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [checking, setChecking] = useState(false)
  const [availability, setAvailability] = useState<
    'unknown' | 'available' | 'taken'
  >('unknown')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    let active = true
    profileService
      .getOwnProfile()
      .then((ownProfile) => {
        if (active) {
          setProfile(ownProfile)
          setUsername(ownProfile?.anonymous_username ?? '')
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
  }, [user?.id])

  async function checkUsername() {
    setError(null)
    setSuccess(false)
    if (!isValidUsername(username)) {
      setError(
        'Username must be 3–32 characters using letters, numbers, or underscores.',
      )
      return
    }
    setChecking(true)
    try {
      setAvailability(
        (await profileService.isUsernameAvailable(username))
          ? 'available'
          : 'taken',
      )
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setChecking(false)
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(false)
    if (!isValidUsername(username)) {
      setError(
        'Username must be 3–32 characters using letters, numbers, or underscores.',
      )
      return
    }
    setSaving(true)
    try {
      await profileService.updateUsername(username)
      const refreshed = await profileService.getOwnProfile()
      setProfile(refreshed)
      setSuccess(true)
      setAvailability('unknown')
    } catch (caughtError) {
      setError(getAuthErrorMessage(caughtError))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <LoaderCircle className="animate-spin text-blue-400" aria-label="Loading profile" />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-blue-400">
        Anonymous identity
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
        Profile settings
      </h1>
      <Card className="mt-8 p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500/30 to-blue-500/30 text-blue-200">
            <UserRound size={26} aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-white">
              Your public identity
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Classmates see your anonymous username, never your authentication
              ID. Anonymous sessions may not be recoverable across devices or
              browsers. The platform operator and service providers may still
              process account and technical data.
            </p>
          </div>
        </div>
        {profile ? (
          <form className="mt-7 space-y-5" onSubmit={handleSave}>
            <Input
              id="profile-username"
              label="Anonymous username"
              autoComplete="username"
              hint="3–32 letters, numbers, or underscores."
              value={username}
              onChange={(event) => {
                setUsername(event.target.value)
                setAvailability('unknown')
                setSuccess(false)
              }}
              required
              disabled={saving}
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                className="min-h-10 px-3"
                onClick={() => {
                  setUsername(generateAnonymousUsername())
                  setAvailability('unknown')
                }}
                disabled={saving}
              >
                <Dices size={16} aria-hidden="true" />
                Generate
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="min-h-10 px-3"
                onClick={checkUsername}
                disabled={saving || checking}
              >
                {checking ? 'Checking...' : 'Check availability'}
              </Button>
            </div>
            {availability === 'available' && (
              <p className="text-xs text-emerald-300">Username is available.</p>
            )}
            {availability === 'taken' && (
              <p className="text-xs text-red-300">Username is already taken.</p>
            )}
            {error && (
              <p role="alert" className="rounded-xl border border-red-400/20 bg-red-500/[0.08] px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="rounded-xl border border-emerald-400/20 bg-emerald-500/[0.08] px-3 py-2 text-sm text-emerald-200">
                Anonymous username updated.
              </p>
            )}
            <Button type="submit" disabled={saving}>
              {saving ? (
                <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
              ) : (
                <Save size={17} aria-hidden="true" />
              )}
              {saving ? 'Saving...' : 'Save username'}
            </Button>
          </form>
        ) : (
          <div className="mt-7 rounded-xl border border-amber-400/20 bg-amber-500/[0.08] p-4 text-sm text-amber-100">
            Your anonymous profile is unavailable. Reload the page to retry
            automatic guest-session and profile creation.
          </div>
        )}
      </Card>
    </div>
  )
}
