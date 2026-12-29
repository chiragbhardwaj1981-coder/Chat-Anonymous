export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type VisibilityStatus = 'visible' | 'hidden' | 'removed'
export type PostKind = 'message' | 'suggestion'
export type PostCategory =
  | 'general'
  | 'suggestion'
  | 'question'
  | 'announcement'
export type ClassRole = 'member' | 'admin'
export type ReportStatus = 'open' | 'reviewed' | 'resolved'
export type ReportCategory =
  | 'bullying_harassment'
  | 'spam'
  | 'personal_information'
  | 'inappropriate_content'
  | 'other'

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          auth_user_id: string
          anonymous_username: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          auth_user_id: string
          anonymous_username: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          auth_user_id?: string
          anonymous_username?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      classes: {
        Row: {
          id: string
          name: string
          invite_code_hash: string
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          invite_code_hash: string
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          invite_code_hash?: string
          status?: string
          created_at?: string
        }
        Relationships: []
      }
      class_members: {
        Row: {
          class_id: string
          profile_id: string
          role: ClassRole
          joined_at: string
        }
        Insert: {
          class_id: string
          profile_id: string
          role?: ClassRole
          joined_at?: string
        }
        Update: {
          class_id?: string
          profile_id?: string
          role?: ClassRole
          joined_at?: string
        }
        Relationships: []
      }
      posts: {
        Row: {
          id: string
          class_id: string
          author_id: string | null
          kind: PostKind
          category: PostCategory
          content: string
          visibility_status: VisibilityStatus
          attachment_path: string | null
          attachment_name: string | null
          attachment_type: string | null
          attachment_size: number | null
          created_at: string
          updated_at: string
          removed_at: string | null
        }
        Insert: {
          id?: string
          class_id: string
          author_id: string | null
          kind: PostKind
          category: PostCategory
          content: string
          visibility_status?: VisibilityStatus
          attachment_path?: string | null
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_size?: number | null
          created_at?: string
          updated_at?: string
          removed_at?: string | null
        }
        Update: {
          id?: string
          class_id?: string
          author_id?: string | null
          kind?: PostKind
          category?: PostCategory
          content?: string
          visibility_status?: VisibilityStatus
          attachment_path?: string | null
          attachment_name?: string | null
          attachment_type?: string | null
          attachment_size?: number | null
          created_at?: string
          updated_at?: string
          removed_at?: string | null
        }
        Relationships: []
      }
      replies: {
        Row: {
          id: string
          post_id: string
          class_id: string
          author_id: string | null
          content: string
          visibility_status: VisibilityStatus
          attachment_path: string | null
          attachment_name: string | null
          attachment_type: string | null
          attachment_size: number | null
          created_at: string
          removed_at: string | null
          updated_at: string
        }
        Insert: {
          id?: string
          post_id: string
          class_id: string
          author_id: string | null
          content: string
          visibility_status?: VisibilityStatus
          created_at?: string
          removed_at?: string | null
          updated_at?: string
        }
        Update: {
          id?: string
          post_id?: string
          class_id?: string
          author_id?: string | null
          content?: string
          visibility_status?: VisibilityStatus
          created_at?: string
          removed_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      post_reports: {
        Row: {
          id: string
          class_id: string
          reporter_id: string | null
          target_type: 'post' | 'reply'
          target_id: string
          reason: string
          category: ReportCategory
          details: string | null
          status: ReportStatus
          created_at: string
        }
        Insert: {
          id?: string
          class_id: string
          reporter_id: string | null
          target_type: 'post' | 'reply'
          target_id: string
          reason: string
          category?: ReportCategory
          details?: string | null
          status?: ReportStatus
          created_at?: string
        }
        Update: {
          id?: string
          class_id?: string
          reporter_id?: string | null
          target_type?: 'post' | 'reply'
          target_id?: string
          reason?: string
          category?: ReportCategory
          details?: string | null
          status?: ReportStatus
          created_at?: string
        }
        Relationships: []
      }
      moderation_actions: {
        Row: {
          id: string
          class_id: string
          admin_profile_id: string | null
          target_type: 'post' | 'reply'
          target_id: string
          action: string
          reason: string | null
          created_at: string
        }
        Insert: {
          id?: string
          class_id: string
          admin_profile_id: string | null
          target_type: 'post' | 'reply'
          target_id: string
          action: string
          reason?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          class_id?: string
          admin_profile_id?: string | null
          target_type?: 'post' | 'reply'
          target_id?: string
          action?: string
          reason?: string | null
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: {
      is_username_available: {
        Args: { p_username: string }
        Returns: boolean
      }
      create_profile: {
        Args: { p_username: string }
        Returns: string
      }
      update_username: {
        Args: { p_username: string }
        Returns: boolean
      }
      get_class_feed: {
        Args: {
          p_class_id: string
          p_limit?: number
          p_offset?: number
          p_category?: PostCategory | null
        }
        Returns: Array<{
          id: string
          class_id: string
          author_id: string | null
          author_username: string | null
          kind: PostKind
          category: PostCategory
          content: string
          visibility_status: VisibilityStatus
          created_at: string
          updated_at: string
        }>
      }
      create_post: {
        Args: {
          p_class_id: string
          p_kind: PostKind
          p_category: PostCategory
          p_content: string
        }
        Returns: string
      }
      create_post_with_attachment: {
        Args: {
          p_class_id: string
          p_content?: string | null
          p_attachment_path?: string | null
          p_attachment_name?: string | null
          p_attachment_type?: string | null
          p_attachment_size?: number | null
        }
        Returns: string
      }
      delete_own_post: {
        Args: { p_post_id: string }
        Returns: boolean
      }
      report_post: {
        Args: {
          p_post_id: string
          p_reason: string
          p_details?: string | null
          p_category?: ReportCategory
        }
        Returns: string
      }
      get_post_public: {
        Args: { p_post_id: string }
        Returns: Array<{
          id: string
          class_id: string
          author_id: string | null
          author_username: string | null
          kind: PostKind
          category: PostCategory
          content: string
          visibility_status: VisibilityStatus
          attachment_path: string | null
          attachment_name: string | null
          attachment_type: string | null
          attachment_size: number | null
          created_at: string
          updated_at: string
        }>
      }
      get_moderation_reports: {
        Args: {
          p_class_id: string
          p_status?: ReportStatus
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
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
        }>
      }
      get_moderation_actions: {
        Args: {
          p_class_id: string
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          class_id: string
          admin_profile_id: string | null
          target_type: 'post' | 'reply' | 'profile'
          target_id: string
          action: 'hide' | 'restore' | 'remove' | 'suspend'
          reason: string | null
          created_at: string
        }>
      }
      moderate_post: {
        Args: {
          p_post_id: string
          p_action: 'hide' | 'restore' | 'remove'
          p_reason?: string | null
        }
        Returns: boolean
      }
      moderate_reply: {
        Args: {
          p_reply_id: string
          p_action: 'hide' | 'restore' | 'remove'
          p_reason?: string | null
        }
        Returns: boolean
      }
      resolve_report: {
        Args: { p_report_id: string; p_status?: ReportStatus }
        Returns: boolean
      }
      suspend_class_member: {
        Args: {
          p_class_id: string
          p_profile_id: string
          p_reason?: string | null
        }
        Returns: boolean
      }
      restore_class_member: {
        Args: { p_class_id: string; p_profile_id: string }
        Returns: boolean
      }
      get_class_replies: {
        Args: {
          p_post_id: string
          p_limit?: number
          p_offset?: number
        }
        Returns: Array<{
          id: string
          post_id: string
          class_id: string
          author_id: string | null
          author_username: string | null
          content: string
          visibility_status: VisibilityStatus
          attachment_path: string | null
          attachment_name: string | null
          attachment_type: string | null
          attachment_size: number | null
          created_at: string
          updated_at: string
        }>
      }
      create_reply: {
        Args: { p_post_id: string; p_content: string }
        Returns: string
      }
      delete_own_reply: {
        Args: { p_reply_id: string }
        Returns: boolean
      }
      report_reply: {
        Args: {
          p_reply_id: string
          p_reason: string
          p_details?: string | null
          p_category?: ReportCategory
        }
        Returns: string
      }
      get_my_classes: {
        Args: Record<string, never>
        Returns: Array<{
          class_id: string
          name: string
          status: 'active' | 'archived'
          role: 'member' | 'admin'
          joined_at: string
        }>
      }
      create_class: {
        Args: { p_name: string; p_invite_code: string }
        Returns: string
      }
      get_admin_invite_code: {
        Args: { p_class_id: string }
        Returns: string | null
      }
      regenerate_class_invite: {
        Args: { p_class_id: string; p_invite_code: string }
        Returns: boolean
      }
      revoke_class_invite: {
        Args: { p_class_id: string }
        Returns: boolean
      }
      update_class_name: {
        Args: { p_class_id: string; p_name: string }
        Returns: boolean
      }
      archive_class: {
        Args: { p_class_id: string }
        Returns: boolean
      }
      leave_class: {
        Args: { p_class_id: string }
        Returns: boolean
      }
      delete_class: {
        Args: { p_class_id: string }
        Returns: boolean
      }
      join_class_with_invite: {
        Args: { p_invite_code: string }
        Returns: boolean
      }
    }
    Enums: {
      class_role: ClassRole
      post_kind: PostKind
      post_category: PostCategory
      report_status: ReportStatus
      visibility_status: VisibilityStatus
    }
    CompositeTypes: Record<string, never>
  }
}

export type PublicProfile = Database['public']['Tables']['profiles']['Row']
export type ClassEntity = Database['public']['Tables']['classes']['Row']
export type ClassMember = Database['public']['Tables']['class_members']['Row']
export type Post = Database['public']['Tables']['posts']['Row']
export type Reply = Database['public']['Tables']['replies']['Row']
export type Report = Database['public']['Tables']['post_reports']['Row']
export type ModerationAction =
  Database['public']['Tables']['moderation_actions']['Row']
