CREATE OR REPLACE FUNCTION public.is_username_available(p_username text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    char_length(p_username) BETWEEN 3 AND 32
    AND p_username ~ '^[A-Za-z0-9_]+$'
    AND NOT EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE lower(p.anonymous_username) = lower(p_username)
    );
$$;

CREATE OR REPLACE FUNCTION public.create_profile(p_username text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_profile_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_username IS NULL
    OR char_length(p_username) NOT BETWEEN 3 AND 32
    OR p_username !~ '^[A-Za-z0-9_]+$' THEN
    RAISE EXCEPTION 'Invalid anonymous username';
  END IF;

  SELECT id INTO v_profile_id
  FROM public.profiles
  WHERE auth_user_id = v_user_id;

  IF v_profile_id IS NOT NULL THEN
    RETURN v_profile_id;
  END IF;

  INSERT INTO public.profiles(auth_user_id, anonymous_username)
  VALUES (v_user_id, p_username)
  RETURNING id INTO v_profile_id;

  RETURN v_profile_id;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Anonymous username is already taken';
END;
$$;

CREATE OR REPLACE FUNCTION public.update_username(p_username text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id uuid := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_username IS NULL
    OR char_length(p_username) NOT BETWEEN 3 AND 32
    OR p_username !~ '^[A-Za-z0-9_]+$' THEN
    RAISE EXCEPTION 'Invalid anonymous username';
  END IF;

  UPDATE public.profiles
  SET anonymous_username = p_username
  WHERE auth_user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  RETURN true;
EXCEPTION
  WHEN unique_violation THEN
    RAISE EXCEPTION 'Anonymous username is already taken';
END;
$$;

REVOKE ALL ON FUNCTION public.is_username_available(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_profile(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_username(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.is_username_available(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_profile(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_username(text) TO authenticated;
