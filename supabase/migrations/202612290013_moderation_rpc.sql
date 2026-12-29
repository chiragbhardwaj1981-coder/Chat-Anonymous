CREATE OR REPLACE FUNCTION public.is_class_suspended(p_class_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.class_members cm
    WHERE cm.class_id = p_class_id
      AND cm.profile_id = public.auth_profile_id()
      AND cm.suspended_at IS NOT NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.validate_moderation_target()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.target_type = 'post' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.posts
      WHERE id = NEW.target_id AND class_id = NEW.class_id
    ) THEN
      RAISE EXCEPTION 'Moderation target post does not belong to this class';
    END IF;
  ELSIF NEW.target_type = 'reply' THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.replies
      WHERE id = NEW.target_id AND class_id = NEW.class_id
    ) THEN
      RAISE EXCEPTION 'Moderation target reply does not belong to this class';
    END IF;
  ELSE
    IF NOT EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = NEW.target_id
    ) THEN
      RAISE EXCEPTION 'Moderation target profile does not exist';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.prevent_suspended_post_or_reply()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF public.is_class_suspended(NEW.class_id) THEN
    RAISE EXCEPTION 'Your class posting access is suspended';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER posts_prevent_suspended_member
BEFORE INSERT ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.prevent_suspended_post_or_reply();

CREATE TRIGGER replies_prevent_suspended_member
BEFORE INSERT ON public.replies
FOR EACH ROW EXECUTE FUNCTION public.prevent_suspended_post_or_reply();

CREATE OR REPLACE FUNCTION public.get_moderation_reports(
  p_class_id uuid,
  p_status public.report_status DEFAULT 'open',
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  class_id uuid,
  reporter_id uuid,
  target_type public.target_type,
  target_id uuid,
  category public.report_category,
  reason text,
  details text,
  status public.report_status,
  target_content text,
  target_author_id uuid,
  target_author_username text,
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
    r.class_id,
    r.reporter_id,
    r.target_type,
    r.target_id,
    r.category,
    r.reason,
    r.details,
    r.status,
    CASE
      WHEN r.target_type = 'post' THEN p.content
      ELSE rp.content
    END,
    CASE
      WHEN r.target_type = 'post' THEN p.author_id
      ELSE rp.author_id
    END,
    CASE
      WHEN r.target_type = 'post' THEN pp.anonymous_username
      ELSE rpp.anonymous_username
    END,
    r.created_at,
    r.updated_at
  FROM public.post_reports r
  LEFT JOIN public.posts p
    ON r.target_type = 'post' AND p.id = r.target_id
  LEFT JOIN public.replies rp
    ON r.target_type = 'reply' AND rp.id = r.target_id
  LEFT JOIN public.profiles pp ON pp.id = p.author_id
  LEFT JOIN public.profiles rpp ON rpp.id = rp.author_id
  WHERE r.class_id = p_class_id
    AND r.status = p_status
    AND public.is_class_admin(p_class_id)
  ORDER BY r.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 50), 100))
  OFFSET greatest(0, coalesce(p_offset, 0));
$$;

CREATE OR REPLACE FUNCTION public.get_moderation_actions(
  p_class_id uuid,
  p_limit integer DEFAULT 50,
  p_offset integer DEFAULT 0
)
RETURNS TABLE (
  id uuid,
  class_id uuid,
  admin_profile_id uuid,
  target_type public.target_type,
  target_id uuid,
  action public.moderation_action,
  reason text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    a.id,
    a.class_id,
    a.admin_profile_id,
    a.target_type,
    a.target_id,
    a.action,
    a.reason,
    a.created_at
  FROM public.moderation_actions a
  WHERE a.class_id = p_class_id
    AND public.is_class_admin(p_class_id)
  ORDER BY a.created_at DESC
  LIMIT greatest(1, least(coalesce(p_limit, 50), 100))
  OFFSET greatest(0, coalesce(p_offset, 0));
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
  SELECT class_id INTO v_class_id FROM public.posts WHERE id = p_post_id;
  IF v_class_id IS NULL THEN RAISE EXCEPTION 'Post not found'; END IF;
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
    class_id, admin_profile_id, target_type, target_id, action, reason
  ) VALUES (
    v_class_id, public.auth_profile_id(), 'post', p_post_id, p_action, p_reason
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
  SELECT class_id INTO v_class_id FROM public.replies WHERE id = p_reply_id;
  IF v_class_id IS NULL THEN RAISE EXCEPTION 'Reply not found'; END IF;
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
    class_id, admin_profile_id, target_type, target_id, action, reason
  ) VALUES (
    v_class_id, public.auth_profile_id(), 'reply', p_reply_id, p_action, p_reason
  );
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_report(
  p_report_id uuid,
  p_status public.report_status DEFAULT 'resolved'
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
  FROM public.post_reports WHERE id = p_report_id;
  IF v_class_id IS NULL THEN RAISE EXCEPTION 'Report not found'; END IF;
  IF NOT public.is_class_admin(v_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can resolve reports';
  END IF;
  IF p_status NOT IN ('reviewed', 'resolved') THEN
    RAISE EXCEPTION 'Only reviewed or resolved status is allowed';
  END IF;
  UPDATE public.post_reports SET status = p_status WHERE id = p_report_id;
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.suspend_class_member(
  p_class_id uuid,
  p_profile_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_class_admin(p_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can suspend members';
  END IF;
  IF p_profile_id = public.auth_profile_id() THEN
    RAISE EXCEPTION 'An admin cannot suspend themselves';
  END IF;
  UPDATE public.class_members
  SET suspended_at = now(),
      suspension_reason = p_reason,
      suspended_by = public.auth_profile_id()
  WHERE class_id = p_class_id
    AND profile_id = p_profile_id
    AND role <> 'admin';
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found or cannot suspend an admin'; END IF;
  INSERT INTO public.moderation_actions(
    class_id, admin_profile_id, target_type, target_id, action, reason
  ) VALUES (
    p_class_id, public.auth_profile_id(), 'profile', p_profile_id, 'suspend', p_reason
  );
  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.restore_class_member(
  p_class_id uuid,
  p_profile_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF NOT public.is_class_admin(p_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can restore members';
  END IF;
  UPDATE public.class_members
  SET suspended_at = NULL,
      suspension_reason = NULL,
      suspended_by = NULL
  WHERE class_id = p_class_id AND profile_id = p_profile_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member not found'; END IF;
  INSERT INTO public.moderation_actions(
    class_id, admin_profile_id, target_type, target_id, action, reason
  ) VALUES (
    p_class_id, public.auth_profile_id(), 'profile', p_profile_id, 'restore', NULL
  );
  RETURN true;
END;
$$;

DROP FUNCTION IF EXISTS public.report_post(uuid, text, text);
CREATE OR REPLACE FUNCTION public.report_post(
  p_post_id uuid,
  p_reason text,
  p_details text DEFAULT NULL,
  p_category public.report_category DEFAULT 'other'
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
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN RAISE EXCEPTION 'Profile required'; END IF;
  SELECT class_id INTO v_class_id FROM public.posts
  WHERE id = p_post_id AND visibility_status = 'visible';
  IF v_class_id IS NULL THEN RAISE EXCEPTION 'Post not found'; END IF;
  IF NOT public.is_class_member(v_class_id) THEN
    RAISE EXCEPTION 'You must be a class member to report';
  END IF;
  IF p_reason IS NULL OR char_length(p_reason) NOT BETWEEN 2 AND 80 THEN
    RAISE EXCEPTION 'Report reason must be 2–80 characters';
  END IF;
  IF p_details IS NOT NULL AND char_length(p_details) > 2000 THEN
    RAISE EXCEPTION 'Report details must be 2000 characters or fewer';
  END IF;
  PERFORM public.check_rate_limit('report:' || v_profile_id::text, 10, 3600);
  INSERT INTO public.post_reports(
    class_id, reporter_id, target_type, target_id, category, reason, details, status
  ) VALUES (
    v_class_id, v_profile_id, 'post', p_post_id, p_category, p_reason, p_details, 'open'
  ) RETURNING id INTO v_report_id;
  RETURN v_report_id;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'You have already reported this post';
END;
$$;

DROP FUNCTION IF EXISTS public.report_reply(uuid, text, text);
CREATE OR REPLACE FUNCTION public.report_reply(
  p_reply_id uuid,
  p_reason text,
  p_details text DEFAULT NULL,
  p_category public.report_category DEFAULT 'other'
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
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN RAISE EXCEPTION 'Profile required'; END IF;
  SELECT class_id INTO v_class_id FROM public.replies
  WHERE id = p_reply_id AND visibility_status = 'visible';
  IF v_class_id IS NULL THEN RAISE EXCEPTION 'Reply not found'; END IF;
  IF NOT public.is_class_member(v_class_id) THEN
    RAISE EXCEPTION 'You must be a class member to report';
  END IF;
  IF p_reason IS NULL OR char_length(p_reason) NOT BETWEEN 2 AND 80 THEN
    RAISE EXCEPTION 'Report reason must be 2–80 characters';
  END IF;
  IF p_details IS NOT NULL AND char_length(p_details) > 2000 THEN
    RAISE EXCEPTION 'Report details must be 2000 characters or fewer';
  END IF;
  PERFORM public.check_rate_limit('report:' || v_profile_id::text, 10, 3600);
  INSERT INTO public.post_reports(
    class_id, reporter_id, target_type, target_id, category, reason, details, status
  ) VALUES (
    v_class_id, v_profile_id, 'reply', p_reply_id, p_category, p_reason, p_details, 'open'
  ) RETURNING id INTO v_report_id;
  RETURN v_report_id;
EXCEPTION WHEN unique_violation THEN
  RAISE EXCEPTION 'You have already reported this reply';
END;
$$;

REVOKE ALL ON FUNCTION public.is_class_suspended(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_moderation_reports(uuid, public.report_status, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_moderation_actions(uuid, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.moderate_post(uuid, public.moderation_action, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.moderate_reply(uuid, public.moderation_action, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.resolve_report(uuid, public.report_status) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.suspend_class_member(uuid, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.restore_class_member(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.report_post(uuid, text, text, public.report_category) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.report_reply(uuid, text, text, public.report_category) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_class_suspended(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_moderation_reports(uuid, public.report_status, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_moderation_actions(uuid, integer, integer) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_post(uuid, public.moderation_action, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_reply(uuid, public.moderation_action, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_report(uuid, public.report_status) TO authenticated;
GRANT EXECUTE ON FUNCTION public.suspend_class_member(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.restore_class_member(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_post(uuid, text, text, public.report_category) TO authenticated;
GRANT EXECUTE ON FUNCTION public.report_reply(uuid, text, text, public.report_category) TO authenticated;
