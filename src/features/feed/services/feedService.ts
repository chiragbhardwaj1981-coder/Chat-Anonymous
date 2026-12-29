import { toAppError } from '../../../lib/errors'
import { getSupabaseClient } from '../../../lib/supabase'
import type {
  PostCategory,
  PostKind,
  ReportCategory,
} from '../../../types/database'
import type { Reply } from '../../../types/database'
import { profileService } from '../../auth/services/profileService'

export type FeedPost = {
  id: string
  class_id: string
  author_id: string | null
  author_username: string | null
  kind: PostKind
  category: PostCategory
  content: string
  visibility_status: 'visible'
  attachment_path: string | null
  attachment_name: string | null
  attachment_type: string | null
  attachment_size: number | null
  created_at: string
  updated_at: string
}

function requireNoError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message)
  }
}

export const feedService = {
  async getClassFeed(
    classId: string,
    offset = 0,
    limit = 20,
    category: PostCategory | null = null,
  ): Promise<FeedPost[]> {
    try {
      const { data, error } = await getSupabaseClient().rpc('get_class_feed', {
        p_class_id: classId,
        p_limit: limit,
        p_offset: offset,
        p_category: category,
      })
      requireNoError(error)
      return (data ?? []) as FeedPost[]
    } catch (error) {
      throw toAppError(error)
    }
  },

  async createPost(
    classId: string,
    kind: PostKind,
    category: PostCategory,
    content: string,
  ): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc('create_post', {
        p_class_id: classId,
        p_kind: kind,
        p_category: category,
        p_content: content,
      })
      requireNoError(error)
      if (!data) {
        throw new Error('Post creation did not return an ID.')
      }
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async createPostWithAttachment(
    classId: string,
    content: string,
    attachment: {
      path: string
      name: string
      type: string
      size: number
    } | null,
  ): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'create_post_with_attachment',
        {
          p_class_id: classId,
          p_content: content || null,
          p_attachment_path: attachment?.path ?? null,
          p_attachment_name: attachment?.name ?? null,
          p_attachment_type: attachment?.type ?? null,
          p_attachment_size: attachment?.size ?? null,
        },
      )
      requireNoError(error)
      if (!data) throw new Error('Post creation did not return an ID.')
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async uploadAttachment(classId: string, file: File): Promise<{
    path: string
    name: string
    type: string
    size: number
  }> {
    try {
      if (file.size > 10485760) {
        throw new Error('Attachment must be 10 MB or smaller.')
      }
      const profile = await profileService.getOwnProfile()
      if (!profile) throw new Error('Profile required.')
      const safeName = file.name.replace(/[^A-Za-z0-9_.-]/g, '_')
      const id =
        typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`
      const path = `${classId}/${profile.id}/${id}-${safeName}`
      const { error } = await getSupabaseClient().storage
        .from('class-attachments')
        .upload(path, file, {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type || 'application/octet-stream',
        })
      requireNoError(error)
      return {
        path,
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: file.size,
      }
    } catch (error) {
      throw toAppError(error)
    }
  },

  async deleteAttachment(path: string): Promise<void> {
    try {
      const { error } = await getSupabaseClient().storage
        .from('class-attachments')
        .remove([path])
      requireNoError(error)
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getAttachmentUrl(path: string): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().storage
        .from('class-attachments')
        .createSignedUrl(path, 3600)
      requireNoError(error)
      if (!data?.signedUrl) throw new Error('Attachment URL unavailable.')
      return data.signedUrl
    } catch (error) {
      throw toAppError(error)
    }
  },

  async deleteOwnPost(postId: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'delete_own_post',
        { p_post_id: postId },
      )
      requireNoError(error)
      if (data !== true) {
        throw new Error('Post deletion did not complete.')
      }
    } catch (error) {
      throw toAppError(error)
    }
  },

  async reportPost(
    postId: string,
    reason: string,
    details: string | null,
    category: ReportCategory,
  ): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc('report_post', {
        p_post_id: postId,
        p_reason: reason,
        p_details: details,
        p_category: category,
      })
      requireNoError(error)
      if (!data) {
        throw new Error('Report creation did not return an ID.')
      }
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getPost(postId: string): Promise<FeedPost | null> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'get_post_public',
        { p_post_id: postId },
      )
      requireNoError(error)
      return (data?.[0] ?? null) as FeedPost | null
    } catch (error) {
      throw toAppError(error)
    }
  },

  async getReplies(
    postId: string,
    offset = 0,
    limit = 20,
  ): Promise<Reply[]> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'get_class_replies',
        { p_post_id: postId, p_limit: limit, p_offset: offset },
      )
      requireNoError(error)
      return (data ?? []) as unknown as Reply[]
    } catch (error) {
      throw toAppError(error)
    }
  },

  async createReply(postId: string, content: string): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc('create_reply', {
        p_post_id: postId,
        p_content: content,
      })
      requireNoError(error)
      if (!data) throw new Error('Reply creation did not return an ID.')
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },

  async deleteOwnReply(replyId: string): Promise<void> {
    try {
      const { data, error } = await getSupabaseClient().rpc(
        'delete_own_reply',
        { p_reply_id: replyId },
      )
      requireNoError(error)
      if (data !== true) throw new Error('Reply deletion did not complete.')
    } catch (error) {
      throw toAppError(error)
    }
  },

  async reportReply(
    replyId: string,
    reason: string,
    details: string | null,
    category: ReportCategory,
  ): Promise<string> {
    try {
      const { data, error } = await getSupabaseClient().rpc('report_reply', {
        p_reply_id: replyId,
        p_reason: reason,
        p_details: details,
        p_category: category,
      })
      requireNoError(error)
      if (!data) throw new Error('Reply report did not return an ID.')
      return data
    } catch (error) {
      throw toAppError(error)
    }
  },
}
