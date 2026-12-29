export class AppError extends Error {
  readonly code: string

  constructor(message: string, code = 'APP_ERROR') {
    super(message)
    this.name = 'AppError'
    this.code = code
  }
}

export class SupabaseConfigurationError extends AppError {
  constructor() {
    super(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      'SUPABASE_NOT_CONFIGURED',
    )
    this.name = 'SupabaseConfigurationError'
  }
}

export function toAppError(error: unknown, fallback = 'Something went wrong.') {
  if (error instanceof AppError) {
    return error
  }

  if (error instanceof Error && error.message) {
    return new AppError(error.message)
  }

  return new AppError(fallback)
}
