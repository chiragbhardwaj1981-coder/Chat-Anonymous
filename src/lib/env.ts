type SupabaseEnvironment = {
  url: string
  anonKey: string
}

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey)

export function getSupabaseEnvironment(): SupabaseEnvironment | null {
  if (!url || !anonKey) {
    return null
  }

  return { url, anonKey }
}
