import { toAppError } from '../../../lib/errors'
import { getSupabaseClient } from '../../../lib/supabase'
import type { ReportCategory, ReportStatus } from '../../../types/database'

export type ModerationReport = {
  id: string
  class_id: string
  reporter_id: string | null
  target_type: 'post' | 'reply'
  target_id: string
  category: ReportCategory
  reason: string
  details: string | null
  status: ReportStatus
  target_content: string | null
  target_author_id: string | null
  target_author_username: string | null
  created_at: string
  updated_at: string
}

export type ModerationAction = {
  id: string
  class_id: string
  admin_profile_id: string | null
  target_type: 'post' | 'reply' | 'profile'
  target_id: string
  action: 'hide' | 'restore' | 'remove' | 'suspend'
  reason: string | null
  created_at: string
}

function requireNoError(error: { message: string } | null) {
  if (error) throw new Error(error.message)
}

export const moderationService = {
  async getReports(
    classId: string,
    status: ReportStatus = 'open',
  ): Promise<ModerationReport[]> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'get_moderation_reports',
        { p_class_id: classId, p_status: status, p_limit: 50, p_offset: 0 },
      )
      requireNoError(error)
      return (data ?? []) as ModerationReport[]
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getActions(classId: string): Promise<ModerationAction[]> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'get_moderation_actions',
        { p_class_id: classId, p_limit: 50, p_offset: 0 },
      )
      requireNoError(error)
      return (data ?? []) as ModerationAction[]
    } catch (error) {
      throw toAppError(error)
    }
  },

  async moderate(
    targetType: 'post' | 'reply',
    targetId: string,
    action: 'hide' | 'restore' | 'remove',
    reason: string,
  ): Promise<void> {
    try {
      const functionName =
        targetType === 'post' ? 'moderate_post' : 'moderate_reply'
      const args =
        targetType === 'post'
          ? { p_post_id: targetId, p_action: action, p_reason: reason }
          : { p_reply_id: targetId, p_action: action, p_reason: reason }
      const { data, error } = await getSupabaseClient().rpc(
        functionName,
        args,
      )
      requireNoError(error)
      if (data !== true) throw new Error('Moderation action did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },

  async resolve(reportId: string, status: 'reviewed' | 'resolved') {
    try {
      const { data, error } = await getSupabaseClient().rpc('resolve_report', {
        p_report_id: reportId,
        p_status: status,
      })
      requireNoError(error)
      if (data !== true) throw new Error('Report resolution did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },

  async suspend(classId: string, profileId: string, reason: string) {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'suspend_class_member',
        { p_class_id: classId, p_profile_id: profileId, p_reason: reason },
      )
      requireNoError(error)
      if (data !== true) throw new Error('Suspension did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },

  async restore(classId: string, profileId: string) {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'restore_class_member',
        { p_class_id: classId, p_profile_id: profileId },
      )
      requireNoError(error)
      if (data !== true) throw new Error('Restore did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },
}
