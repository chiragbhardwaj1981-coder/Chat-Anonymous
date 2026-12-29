CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL DEFAULT now(),
  count integer NOT NULL DEFAULT 0,
  CONSTRAINT rate_limits_count_nonnegative CHECK (count >= 0)
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limits FORCE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_window timestamptz;
  v_count integer;
BEGIN
  INSERT INTO public.rate_limits(key, window_started_at, count)
  VALUES (p_key, now(), 1)
  ON CONFLICT (key) DO UPDATE
  SET
    window_started_at =
      CASE
        WHEN public.rate_limits.window_started_at
             + make_interval(secs => p_window_seconds) <= now()
        THEN now()
        ELSE public.rate_limits.window_started_at
      END,
    count =
      CASE
        WHEN public.rate_limits.window_started_at
             + make_interval(secs => p_window_seconds) <= now()
        THEN 1
        ELSE public.rate_limits.count + 1
      END
  RETURNING window_started_at, count INTO v_window, v_count;

  IF v_count > p_limit THEN
    RAISE EXCEPTION 'Rate limit exceeded. Please wait before posting again.';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) TO authenticated;

DROP FUNCTION IF EXISTS public.get_class_feed(uuid, integer, integer);

CREATE OR REPLACE FUNCTION public.get_class_feed(
  p_class_id uuid,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0,
  p_category public.post_category DEFAULT NULL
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
    AND (p_category IS NULL OR p.category = p_category)
  ORDER BY p.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
  OFFSET greatest(0, coalesce(p_offset, 0));
$$;

DROP FUNCTION IF EXISTS public.get_class_replies(uuid);

CREATE OR REPLACE FUNCTION public.get_class_replies(
  p_post_id uuid,
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  post_id uuid,
  class_id uuid,
  author_id uuid,
  author_username text,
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
    r.id,
    r.post_id,
    r.class_id,
    r.author_id,
    pr.anonymous_username,
    r.content,
    r.visibility_status,
    r.created_at,
    r.updated_at
  FROM public.replies r
  LEFT JOIN public.profiles pr ON pr.id = r.author_id
  WHERE r.post_id = p_post_id
    AND r.visibility_status = 'visible'
    AND public.is_class_member(r.class_id)
    AND EXISTS (
      SELECT 1 FROM public.posts p
      WHERE p.id = p_post_id
        AND p.class_id = r.class_id
        AND p.visibility_status = 'visible'
    )
  ORDER BY r.created_at ASC
  LIMIT greatest(1, least(coalesce(p_limit, 20), 100))
  OFFSET greatest(0, coalesce(p_offset, 0));
$$;

CREATE OR REPLACE FUNCTION public.create_reply(
  p_post_id uuid,
  p_content text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_class_id uuid;
  v_reply_id uuid;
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
  WHERE id = p_post_id AND visibility_status = 'visible';

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Post not found';
  END IF;

  IF NOT public.is_class_member(v_class_id) THEN
    RAISE EXCEPTION 'You must be a class member to reply';
  END IF;

  IF p_content IS NULL OR char_length(p_content) NOT BETWEEN 1 AND 2000 THEN
    RAISE EXCEPTION 'Reply content must be 1–2000 characters';
  END IF;

  PERFORM public.check_rate_limit(
    'reply:' || v_profile_id::text,
    20,
    3600
  );

  INSERT INTO public.replies(post_id, class_id, author_id, content)
  VALUES (p_post_id, v_class_id, v_profile_id, p_content)
  RETURNING id INTO v_reply_id;

  RETURN v_reply_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_own_reply(
  p_reply_id uuid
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

  UPDATE public.replies
  SET visibility_status = 'removed',
      removed_at = now()
  WHERE id = p_reply_id
    AND author_id = v_profile_id
    AND visibility_status = 'visible';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Reply not found or you cannot delete it';
  END IF;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.report_reply(
  p_reply_id uuid,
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
  FROM public.replies
  WHERE id = p_reply_id AND visibility_status = 'visible';

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Reply not found';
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
    'reply',
    p_reply_id,
    p_reason,
    p_details,
    'open'
  )
  RETURNING id INTO v_report_id;

  RETURN v_report_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'You have already reported this reply';
END;
$$;

REVOKE ALL ON FUNCTION public.get_class_feed(uuid, integer, integer, public.post_category) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_replies(uuid, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_reply(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_own_reply(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.report_reply(uuid, text, text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_class_feed(uuid, integer, integer, public.post_category) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_class_replies(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_reply(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_own_reply(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_reply(uuid, text, text) TO authenticated;
