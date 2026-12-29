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

  PERFORM public.check_rate_limit(
    'post:' || v_profile_id::text,
    10,
    3600
  );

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

REVOKE ALL ON FUNCTION public.create_post(uuid, public.post_kind, public.post_category, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_post(uuid, public.post_kind, public.post_category, text) TO authenticated;
