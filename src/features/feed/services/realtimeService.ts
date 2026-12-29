import type { RealtimeChannel } from '@supabase/supabase-js'
import { getSupabaseClient } from '../../../lib/supabase'

export type RealtimeStatus =
  | 'SUBSCRIBED'
  | 'TIMED_OUT'
  | 'CLOSED'
  | 'CHANNEL_ERROR'

type RealtimeCallbacks = {
  onInsert: (postId: string) => void
  onUpdate: (postId: string) => void
  onRemove: (postId: string) => void
  onStatus: (status: RealtimeStatus) => void
}

export function subscribeToClassPosts(
  classId: string,
  callbacks: RealtimeCallbacks,
): RealtimeChannel {
  const client = getSupabaseClient()
  const channel = client
    .channel(`class-feed:${classId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'posts',
        filter: `class_id=eq.${classId}`,
      },
      (payload) => {
        const post = payload.new as { id?: string; visibility_status?: string }
        if (post.id && post.visibility_status === 'visible') {
          callbacks.onInsert(post.id)
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'posts',
        filter: `class_id=eq.${classId}`,
      },
      (payload) => {
        const post = payload.new as { id?: string; visibility_status?: string }
        if (post.id && post.visibility_status === 'visible') {
          callbacks.onUpdate(post.id)
        } else {
          if (post.id) callbacks.onRemove(post.id)
        }
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'DELETE',
        schema: 'public',
        table: 'posts',
        filter: `class_id=eq.${classId}`,
      },
      (payload) => {
        const deleted = payload.old as { id?: string }
        if (deleted.id) callbacks.onRemove(deleted.id)
      },
    )
    .subscribe((status) => {
      if (
        status === 'SUBSCRIBED' ||
        status === 'TIMED_OUT' ||
        status === 'CLOSED' ||
        status === 'CHANNEL_ERROR'
      ) {
        callbacks.onStatus(status)
      }
    })

  return channel
}
