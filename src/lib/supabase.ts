import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../types/database'
import { SupabaseConfigurationError } from './errors'
import { getSupabaseEnvironment } from './env'

const environment = getSupabaseEnvironment()

export const supabase: SupabaseClient<Database> | null = environment
  ? createClient<Database>(environment.url, environment.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export function getSupabaseClient(): SupabaseClient<Database> {
  if (!supabase) {
    throw new SupabaseConfigurationError()
  }

  return supabase
}
