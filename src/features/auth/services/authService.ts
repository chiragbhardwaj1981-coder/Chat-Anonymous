import type { AuthResponse, Session, User } from '@supabase/supabase-js'
import { AppError, toAppError } from '../../../lib/errors'
import { getSupabaseClient } from '../../../lib/supabase'

function requireNoError(error: { message: string } | null) {
  if (error) {
    throw new AppError(error.message, 'SUPABASE_AUTH_ERROR')
  }
}

export const authService = {
  async signInAnonymously(): Promise<AuthResponse> {
    try {
      const response = await getSupabaseClient().auth.signInAnonymously()
      requireNoError(response.error)
      return response
    } catch (error) {
      throw toAppError(error)
    }
  },

  async signOut(): Promise<void> {
    try {
      const { error } = await getSupabaseClient().auth.signOut()
      requireNoError(error)
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getSession(): Promise<Session | null> {
    try {
      const { data, error } = await getSupabaseClient().auth.getSession()
      requireNoError(error)
      return data.session
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getUser(): Promise<User | null> {
    try {
      const { data, error } = await getSupabaseClient().auth.getUser()
      requireNoError(error)
      return data.user
    } catch (error) {
      throw toAppError(error)
    }
  },

  onAuthStateChange(
    callback: (session: Session | null) => void,
  ): () => void {
    const client = getSupabaseClient()
    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, session) => callback(session))

    return () => subscription.unsubscribe()
  },
}
