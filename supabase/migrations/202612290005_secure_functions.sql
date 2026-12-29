CREATE OR REPLACE FUNCTION public.join_class_with_invite(
  p_class_id uuid,
  p_invite_code text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_hash text;
  v_profile_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_invite_code IS NULL OR char_length(p_invite_code) < 8 THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  SELECT c.invite_code_hash
  INTO v_hash
  FROM public.classes c
  WHERE c.id = p_class_id AND c.status = 'active';

  IF v_hash IS NULL OR extensions.crypt(p_invite_code, v_hash) <> v_hash THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  INSERT INTO public.class_members(class_id, profile_id, role)
  VALUES (p_class_id, v_profile_id, 'member')
  ON CONFLICT (class_id, profile_id) DO NOTHING;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_class_admin(
  p_class_id uuid,
  p_profile_id uuid,
  p_role public.class_role
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_class_admin(p_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can change roles';
  END IF;

  UPDATE public.class_members
  SET role = p_role
  WHERE class_id = p_class_id AND profile_id = p_profile_id;

  RETURN FOUND;
END;
$$;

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

CREATE OR REPLACE FUNCTION public.get_class_replies(
  p_post_id uuid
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
  ORDER BY r.created_at ASC;
$$;

CREATE OR REPLACE FUNCTION public.moderate_post(
  p_post_id uuid,
  p_action public.moderation_action,
  p_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_class_id uuid;
  v_status public.visibility_status;
BEGIN
  SELECT class_id INTO v_class_id
  FROM public.posts
  WHERE id = p_post_id;

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Post not found';
  END IF;

  IF NOT public.is_class_admin(v_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can moderate posts';
  END IF;

  v_status := CASE p_action
    WHEN 'hide' THEN 'hidden'::public.visibility_status
    WHEN 'restore' THEN 'visible'::public.visibility_status
    WHEN 'remove' THEN 'removed'::public.visibility_status
  END;

  UPDATE public.posts
  SET visibility_status = v_status,
      removed_at = CASE WHEN p_action = 'remove' THEN now() ELSE NULL END
  WHERE id = p_post_id;

  INSERT INTO public.moderation_actions(
    class_id,
    admin_profile_id,
    target_type,
    target_id,
    action,
    reason
  )
  VALUES (
    v_class_id,
    public.auth_profile_id(),
    'post',
    p_post_id,
    p_action,
    p_reason
  );

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.moderate_reply(
  p_reply_id uuid,
  p_action public.moderation_action,
  p_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_class_id uuid;
  v_status public.visibility_status;
BEGIN
  SELECT class_id INTO v_class_id
  FROM public.replies
  WHERE id = p_reply_id;

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Reply not found';
  END IF;

  IF NOT public.is_class_admin(v_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can moderate replies';
  END IF;

  v_status := CASE p_action
    WHEN 'hide' THEN 'hidden'::public.visibility_status
    WHEN 'restore' THEN 'visible'::public.visibility_status
    WHEN 'remove' THEN 'removed'::public.visibility_status
  END;

  UPDATE public.replies
  SET visibility_status = v_status,
      removed_at = CASE WHEN p_action = 'remove' THEN now() ELSE NULL END
  WHERE id = p_reply_id;

  INSERT INTO public.moderation_actions(
    class_id,
    admin_profile_id,
    target_type,
    target_id,
    action,
    reason
  )
  VALUES (
    v_class_id,
    public.auth_profile_id(),
    'reply',
    p_reply_id,
    p_action,
    p_reason
  );

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.review_report(
  p_report_id uuid,
  p_status public.report_status
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_class_id uuid;
BEGIN
  SELECT class_id INTO v_class_id
  FROM public.post_reports
  WHERE id = p_report_id;

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Report not found';
  END IF;

  IF NOT public.is_class_admin(v_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can review reports';
  END IF;

  UPDATE public.post_reports
  SET status = p_status
  WHERE id = p_report_id;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.join_class_with_invite(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.set_class_admin(uuid, uuid, public.class_role) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_feed(uuid, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_replies(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.moderate_post(uuid, public.moderation_action, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.moderate_reply(uuid, public.moderation_action, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.review_report(uuid, public.report_status) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.join_class_with_invite(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_class_admin(uuid, uuid, public.class_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_class_feed(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_class_replies(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_post(uuid, public.moderation_action, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_reply(uuid, public.moderation_action, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.review_report(uuid, public.report_status) TO authenticated;
