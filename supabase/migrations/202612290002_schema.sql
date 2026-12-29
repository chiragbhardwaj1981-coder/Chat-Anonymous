CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  anonymous_username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_username_length CHECK (
    char_length(anonymous_username) BETWEEN 3 AND 32
  ),
  CONSTRAINT profiles_username_format CHECK (
    anonymous_username ~ '^[A-Za-z0-9_]+$'
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS profiles_anonymous_username_ci
  ON public.profiles (lower(anonymous_username));

CREATE TABLE IF NOT EXISTS public.classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  invite_code_hash text NOT NULL,
  status public.class_status NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT classes_name_length CHECK (char_length(name) BETWEEN 2 AND 80),
  CONSTRAINT classes_invite_code_hash_not_empty CHECK (
    char_length(invite_code_hash) > 0
  )
);

CREATE TABLE IF NOT EXISTS public.class_members (
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role public.class_role NOT NULL DEFAULT 'member',
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (class_id, profile_id)
);

CREATE INDEX IF NOT EXISTS class_members_profile_id_idx
  ON public.class_members(profile_id);
CREATE INDEX IF NOT EXISTS class_members_class_role_idx
  ON public.class_members(class_id, role);

CREATE TABLE IF NOT EXISTS public.posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  kind public.post_kind NOT NULL,
  content text NOT NULL,
  visibility_status public.visibility_status NOT NULL DEFAULT 'visible',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz,
  CONSTRAINT posts_content_length CHECK (
    char_length(content) BETWEEN 1 AND 4000
  ),
  CONSTRAINT posts_removed_state CHECK (
    (visibility_status = 'removed' AND removed_at IS NOT NULL)
    OR (visibility_status <> 'removed' AND removed_at IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS posts_class_feed_idx
  ON public.posts(class_id, created_at DESC)
  WHERE visibility_status = 'visible';
CREATE INDEX IF NOT EXISTS posts_author_idx
  ON public.posts(author_id);

CREATE TABLE IF NOT EXISTS public.replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  author_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  content text NOT NULL,
  visibility_status public.visibility_status NOT NULL DEFAULT 'visible',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  removed_at timestamptz,
  CONSTRAINT replies_content_length CHECK (
    char_length(content) BETWEEN 1 AND 4000
  ),
  CONSTRAINT replies_removed_state CHECK (
    (visibility_status = 'removed' AND removed_at IS NOT NULL)
    OR (visibility_status <> 'removed' AND removed_at IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS replies_post_created_idx
  ON public.replies(post_id, created_at ASC)
  WHERE visibility_status = 'visible';
CREATE INDEX IF NOT EXISTS replies_class_idx
  ON public.replies(class_id, created_at DESC);
CREATE INDEX IF NOT EXISTS replies_author_idx
  ON public.replies(author_id);

CREATE TABLE IF NOT EXISTS public.post_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type public.target_type NOT NULL,
  target_id uuid NOT NULL,
  reason text NOT NULL,
  details text,
  status public.report_status NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT post_reports_reason_length CHECK (
    char_length(reason) BETWEEN 2 AND 80
  ),
  CONSTRAINT post_reports_details_length CHECK (
    details IS NULL OR char_length(details) <= 2000
  ),
  CONSTRAINT post_reports_unique_report UNIQUE (
    class_id,
    reporter_id,
    target_type,
    target_id
  )
);

CREATE INDEX IF NOT EXISTS post_reports_class_status_idx
  ON public.post_reports(class_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS post_reports_target_idx
  ON public.post_reports(target_type, target_id);

CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id uuid NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  admin_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  target_type public.target_type NOT NULL,
  target_id uuid NOT NULL,
  action public.moderation_action NOT NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT moderation_actions_reason_length CHECK (
    reason IS NULL OR char_length(reason) <= 2000
  )
);

CREATE INDEX IF NOT EXISTS moderation_actions_class_created_idx
  ON public.moderation_actions(class_id, created_at DESC);
CREATE INDEX IF NOT EXISTS moderation_actions_target_idx
  ON public.moderation_actions(target_type, target_id);
