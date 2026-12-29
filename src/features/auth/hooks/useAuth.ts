import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { AppError } from '../../../lib/errors'

export type AuthContextValue = {
  session: Session | null
  user: User | null
  loading: boolean
  error: AppError | null
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider.')
  }

  return context
}
