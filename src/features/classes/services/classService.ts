import { toAppError } from '../../../lib/errors'
import { getSupabaseClient } from '../../../lib/supabase'

export type JoinedClass = {
  class_id: string
  name: string
  status: 'active' | 'archived'
  role: 'member' | 'admin'
  joined_at: string
}

function requireNoError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message)
  }
}

export const classService = {
  async getMyClasses(): Promise<JoinedClass[]> {
    try {
      const { data, error } = await getSupabaseClient().rpc('get_my_classes')
      requireNoError(error)
      return (data ?? []) as JoinedClass[]
    } catch (error) {
      throw toAppError(error)
    }
  },

  async leaveClass(classId: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc('leave_class', {
        p_class_id: classId,
      })
      requireNoError(error)
      if (data !== true) throw new Error('Leave class did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },

  async deleteClass(classId: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc('delete_class', {
        p_class_id: classId,
      })
      requireNoError(error)
      if (data !== true) throw new Error('Class deletion did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getAdminInviteCode(classId: string): Promise<string | null> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'get_admin_invite_code',
        { p_class_id: classId },
      )
      requireNoError(error)
      return data ?? null
    } catch (error) {
      throw toAppError(error)
    }
  },

  async joinClass(inviteCode: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'join_class_with_invite',
        { p_invite_code: inviteCode },
      )
      requireNoError(error)
      if (data !== true) {
        throw new Error('Join request did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },

  async createClass(name: string, inviteCode: string): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc('create_class', {
        p_name: name,
        p_invite_code: inviteCode,
      })
      requireNoError(error)
      if (!data) {
        throw new Error('Class creation did not return an ID.')
      }
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async regenerateInvite(classId: string, inviteCode: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'regenerate_class_invite',
        { p_class_id: classId, p_invite_code: inviteCode },
      )
      requireNoError(error)
      if (data !== true) {
        throw new Error('Invite regeneration did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },

  async revokeInvite(classId: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'revoke_class_invite',
        { p_class_id: classId },
      )
      requireNoError(error)
      if (data !== true) {
        throw new Error('Invite revocation did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },

  async updateName(classId: string, name: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'update_class_name',
        { p_class_id: classId, p_name: name },
      )
      requireNoError(error)
      if (data !== true) {
        throw new Error('Class update did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },

  async archiveClass(classId: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc('archive_class', {
        p_class_id: classId,
      })
      requireNoError(error)
      if (data !== true) {
        throw new Error('Class archive did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },
}
