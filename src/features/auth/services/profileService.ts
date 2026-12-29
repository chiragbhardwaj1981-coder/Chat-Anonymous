import type { PublicProfile } from '../../../types/database'
import { AppError, toAppError } from '../../../lib/errors'
import { generateAnonymousUsername } from '../../../lib/username'
import { getSupabaseClient } from '../../../lib/supabase'

function requireNoError(error: { message: string } | null) {
  if (error) {
    throw new AppError(error.message, 'SUPABASE_PROFILE_ERROR')
  }
}

export const profileService = {
  async getOwnProfile(): Promise<PublicProfile | null> {
    try {
      const { data, error } = await getSupabaseClient()
        .from('profiles')
        .select('id, auth_user_id, anonymous_username, created_at, updated_at')
        .maybeSingle()
      requireNoError(error)
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async isUsernameAvailable(username: string): Promise<boolean> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'is_username_available',
        { p_username: username },
      )
      requireNoError(error)
      return data === true
    } catch (error) {
      throw toAppError(error)
    }
  },

  async createProfile(username: string): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc('create_profile', {
        p_username: username,
      })
      requireNoError(error)
      if (!data) {
        throw new AppError('Profile creation did not return an ID.')
      }
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async ensureProfile(): Promise<string> {
    const existing = await this.getOwnProfile()
    if (existing) {
      return existing.id
    }

    let username = generateAnonymousUsername()
    for (let attempt = 0; attempt < 5; attempt += 1) {
      if (await this.isUsernameAvailable(username)) {
        return this.createProfile(username)
      }
      username = generateAnonymousUsername()
    }

    throw new AppError('Could not generate an available username.')
  },

  async updateUsername(username: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc('update_username', {
        p_username: username,
      })
      requireNoError(error)
      if (data !== true) {
        throw new AppError('Username update did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },
}
