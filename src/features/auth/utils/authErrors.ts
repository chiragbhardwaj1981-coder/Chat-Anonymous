export function getAuthErrorMessage(error: unknown) {
  const message =
    error instanceof Error ? error.message : 'Authentication failed.'
  const normalized = message.toLowerCase()

  if (
    normalized.includes('invalid login credentials') ||
    normalized.includes('invalid credentials')
  ) {
    return 'Email or password is incorrect.'
  }
  if (normalized.includes('email not confirmed')) {
    return 'Confirm your email before logging in.'
  }
  if (
    normalized.includes('user already registered') ||
    normalized.includes('already been registered')
  ) {
    return 'An account with this email already exists.'
  }
  if (normalized.includes('password')) {
    return 'Password must meet the account security requirements.'
  }
  if (normalized.includes('rate limit')) {
    return 'Too many attempts. Wait a moment and try again.'
  }
  if (normalized.includes('network')) {
    return 'Network error. Check your connection and try again.'
  }
  if (normalized.includes('not configured')) {
    return 'Supabase is not configured. Add the two VITE_SUPABASE variables.'
  }
  if (normalized.includes('username')) {
    return message
  }

  return message || 'Authentication failed. Please try again.'
}
