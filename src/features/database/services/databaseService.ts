import type { Post, PublicProfile, Reply } from '../../../types/database'
import { AppError, toAppError } from '../../../lib/errors'
import { getSupabaseClient } from '../../../lib/supabase'

function requireNoError(error: { message: string } | null) {
  if (error) {
    throw new AppError(error.message, 'SUPABASE_DATABASE_ERROR')
  }
}

export const databaseService = {
  async getPublicProfile(
    publicProfileId: string,
  ): Promise<Pick<
    PublicProfile,
    'id' | 'anonymous_username' | 'created_at' | 'updated_at'
  > | null> {
    try {
      const { data, error } = await getSupabaseClient()
        .from('profiles')
        .select('id, anonymous_username, created_at, updated_at')
        .eq('id', publicProfileId)
        .maybeSingle()
      requireNoError(error)
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async listClassPosts(
    classId: string,
    offset = 0,
    limit = 20,
  ): Promise<Post[]> {
    try {
      const { data, error } = await getSupabaseClient()
        .from('posts')
        .select('*')
        .eq('class_id', classId)
        .eq('visibility_status', 'visible')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)
      requireNoError(error)
      return data ?? []
    } catch (error) {
      throw toAppError(error)
    }
  },

  async listPostReplies(postId: string): Promise<Reply[]> {
    try {
      const { data, error } = await getSupabaseClient()
        .from('replies')
        .select('*')
        .eq('post_id', postId)
        .eq('visibility_status', 'visible')
        .order('created_at', { ascending: true })
      requireNoError(error)
      return data ?? []
    } catch (error) {
      throw toAppError(error)
    }
  },
}
