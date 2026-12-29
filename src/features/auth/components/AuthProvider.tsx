import { useEffect, useState, type PropsWithChildren } from 'react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured } from '../../../lib/env'
import { SupabaseConfigurationError, toAppError } from '../../../lib/errors'
import { authService } from '../services/authService'
import { profileService } from '../services/profileService'
import { AuthContext, type AuthContextValue } from '../hooks/useAuth'

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState<AuthContextValue['error']>(
    isSupabaseConfigured ? null : new SupabaseConfigurationError(),
  )

  useEffect(() => {
    let active = true

    if (!isSupabaseConfigured) {
      return () => {
        active = false
      }
    }

    async function bootstrap() {
      try {
        let initialSession = await authService.getSession()
        if (
          initialSession &&
          initialSession.user.is_anonymous !== true
        ) {
          await authService.signOut()
          initialSession = null
        }
        if (!initialSession) {
          const response = await authService.signInAnonymously()
          initialSession = response.data.session
        }
        if (!initialSession) {
          throw new Error('Anonymous sign-in did not return a session.')
        }
        await profileService.ensureProfile()
        if (active) {
          setSession(initialSession)
          setError(null)
          setLoading(false)
        }
      } catch (caughtError: unknown) {
        if (active) {
          setError(toAppError(caughtError))
          setLoading(false)
        }
      }
    }

    const unsubscribe = authService.onAuthStateChange((nextSession) => {
      if (active) {
        if (
          nextSession &&
          nextSession.user.is_anonymous !== true
        ) {
          void authService.signOut().then(() => {
            if (active) {
              void authService.signInAnonymously().then((response) => {
                if (active && response.data.session) {
                  setSession(response.data.session)
                  setError(null)
                  setLoading(false)
                  void profileService.ensureProfile()
                }
              })
            }
          })
        } else {
          setSession(nextSession)
          setError(null)
          setLoading(false)
        }
      }
    })
    void bootstrap()

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
