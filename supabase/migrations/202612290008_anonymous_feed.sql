DO $$ BEGIN
  CREATE TYPE public.post_category AS ENUM (
    'general',
    'suggestion',
    'question',
    'announcement'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS category public.post_category NOT NULL DEFAULT 'general';

CREATE INDEX IF NOT EXISTS posts_class_category_created_idx
  ON public.posts(class_id, category, created_at DESC)
  WHERE visibility_status = 'visible';

DROP FUNCTION IF EXISTS public.get_class_feed(uuid, integer, integer);

CREATE OR REPLACE FUNCTION public.get_class_feed(
  p_class_id uuid,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  class_id uuid,
  author_id uuid,
  author_username text,
  kind public.post_kind,
  category public.post_category,
  content text,
  visibility_status public.visibility_status,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    p.id,
    p.class_id,
    p.author_id,
    pr.anonymous_username,
    p.kind,
    p.category,
    p.content,
    p.visibility_status,
    p.created_at,
    p.updated_at
  FROM public.posts p
  LEFT JOIN public.profiles pr ON pr.id = p.author_id
  WHERE p.class_id = p_class_id
    AND p.visibility_status = 'visible'
    AND public.is_class_member(p_class_id)
  ORDER BY p.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
  OFFSET greatest(0, coalesce(p_offset, 0));
$$;

CREATE OR REPLACE FUNCTION public.create_post(
  p_class_id uuid,
  p_kind public.post_kind,
  p_category public.post_category,
  p_content text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_post_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  IF NOT public.is_class_member(p_class_id) THEN
    RAISE EXCEPTION 'You must be a class member to post';
  END IF;

  IF p_content IS NULL
    OR char_length(p_content) NOT BETWEEN 1 AND 4000 THEN
    RAISE EXCEPTION 'Post content must be 1–4000 characters';
  END IF;

  INSERT INTO public.posts(
    class_id,
    author_id,
    kind,
    category,
    content,
    visibility_status
  )
  VALUES (
    p_class_id,
    v_profile_id,
    p_kind,
    p_category,
    p_content,
    'visible'
  )
  RETURNING id INTO v_post_id;

  RETURN v_post_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_own_post(
  p_post_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  UPDATE public.posts
  SET visibility_status = 'removed',
      removed_at = now()
  WHERE id = p_post_id
    AND author_id = v_profile_id
    AND visibility_status = 'visible';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found or you cannot delete it';
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.report_post(
  p_post_id uuid,
  p_reason text,
  p_details text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_class_id uuid;
  v_report_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  SELECT class_id INTO v_class_id
  FROM public.posts
  WHERE id = p_post_id
    AND visibility_status = 'visible';

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Post not found';
  END IF;

  IF NOT public.is_class_member(v_class_id) THEN
    RAISE EXCEPTION 'You must be a class member to report';
  END IF;

  IF p_reason IS NULL OR char_length(p_reason) NOT BETWEEN 2 AND 80 THEN
    RAISE EXCEPTION 'Report reason must be 2–80 characters';
  END IF;

  IF p_details IS NOT NULL AND char_length(p_details) > 2000 THEN
    RAISE EXCEPTION 'Report details must be 2000 characters or fewer';
  END IF;

  INSERT INTO public.post_reports(
    class_id,
    reporter_id,
    target_type,
    target_id,
    reason,
    details,
    status
  )
  VALUES (
    v_class_id,
    v_profile_id,
    'post',
    p_post_id,
    p_reason,
    p_details,
    'open'
  )
  RETURNING id INTO v_report_id;

  RETURN v_report_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'You have already reported this post';
END;
$$;

REVOKE ALL ON FUNCTION public.get_class_feed(uuid, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_post(uuid, public.post_kind, public.post_category, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_own_post(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.report_post(uuid, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_class_feed(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_post(uuid, public.post_kind, public.post_category, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_own_post(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_post(uuid, text, text) TO authenticated;
