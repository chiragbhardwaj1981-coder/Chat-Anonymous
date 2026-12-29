ALTER TABLE public.classes
  ALTER COLUMN invite_code_hash DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS invite_code_revoked boolean NOT NULL DEFAULT false;

DROP POLICY IF EXISTS classes_select_member ON public.classes;

DROP VIEW IF EXISTS public.class_directory;
CREATE VIEW public.class_directory
WITH (security_invoker = false)
AS
SELECT
  c.id,
  c.name,
  c.status,
  c.created_at,
  c.updated_at
FROM public.classes c
WHERE public.is_class_member(c.id);

REVOKE ALL ON public.class_directory FROM PUBLIC;
GRANT SELECT ON public.class_directory TO authenticated;

CREATE OR REPLACE FUNCTION public.get_my_classes()
RETURNS TABLE (
  class_id uuid,
  name text,
  status public.class_status,
  role public.class_role,
  joined_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    c.id,
    c.name,
    c.status,
    cm.role,
    cm.joined_at
  FROM public.class_members cm
  JOIN public.classes c ON c.id = cm.class_id
  WHERE cm.profile_id = public.auth_profile_id()
  ORDER BY cm.joined_at DESC;
$$;

CREATE OR REPLACE FUNCTION public.create_class(
  p_name text,
  p_invite_code text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_class_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  IF p_name IS NULL OR char_length(p_name) NOT BETWEEN 2 AND 80 THEN
    RAISE EXCEPTION 'Class name must be 2–80 characters';
  END IF;

  IF p_invite_code IS NULL OR char_length(p_invite_code) < 16 THEN
    RAISE EXCEPTION 'Invite code must be at least 16 characters';
  END IF;

  INSERT INTO public.classes(
    name,
    invite_code_hash,
    invite_code_revoked,
    status
  )
  VALUES (
    p_name,
    extensions.crypt(p_invite_code, extensions.gen_salt('bf')),
    false,
    'active'
  )
  RETURNING id INTO v_class_id;

  INSERT INTO public.class_members(class_id, profile_id, role)
  VALUES (v_class_id, v_profile_id, 'admin');

  RETURN v_class_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.regenerate_class_invite(
  p_class_id uuid,
  p_invite_code text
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
    RAISE EXCEPTION 'Only a class admin can regenerate invite codes';
  END IF;

  IF p_invite_code IS NULL OR char_length(p_invite_code) < 16 THEN
    RAISE EXCEPTION 'Invite code must be at least 16 characters';
  END IF;

  UPDATE public.classes
  SET invite_code_hash =
        extensions.crypt(p_invite_code, extensions.gen_salt('bf')),
      invite_code_revoked = false
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_class_invite(
  p_class_id uuid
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
    RAISE EXCEPTION 'Only a class admin can revoke invite codes';
  END IF;

  UPDATE public.classes
  SET invite_code_hash = NULL,
      invite_code_revoked = true
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_class_name(
  p_class_id uuid,
  p_name text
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
    RAISE EXCEPTION 'Only a class admin can update a class';
  END IF;

  IF p_name IS NULL OR char_length(p_name) NOT BETWEEN 2 AND 80 THEN
    RAISE EXCEPTION 'Class name must be 2–80 characters';
  END IF;

  UPDATE public.classes
  SET name = p_name
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.archive_class(
  p_class_id uuid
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
    RAISE EXCEPTION 'Only a class admin can archive a class';
  END IF;

  UPDATE public.classes
  SET status = 'archived',
      invite_code_revoked = true,
      invite_code_hash = NULL
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

DROP FUNCTION IF EXISTS public.join_class_with_invite(uuid, text);

CREATE OR REPLACE FUNCTION public.join_class_with_invite(
  p_invite_code text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_class_id uuid;
  v_class record;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_invite_code IS NULL OR char_length(p_invite_code) < 16 THEN
    RAISE EXCEPTION 'Invalid invite code';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  FOR v_class IN
    SELECT c.id, c.invite_code_hash
    FROM public.classes c
    WHERE c.status = 'active'
      AND c.invite_code_revoked = false
      AND c.invite_code_hash IS NOT NULL
  LOOP
    IF extensions.crypt(p_invite_code, v_class.invite_code_hash)
       = v_class.invite_code_hash THEN
      v_class_id := v_class.id;
      EXIT;
    END IF;
  END LOOP;

  IF v_class_id IS NULL THEN
    RAISE EXCEPTION 'Invalid or revoked invite code';
  END IF;

  INSERT INTO public.class_members(class_id, profile_id, role)
  VALUES (v_class_id, v_profile_id, 'member')
  ON CONFLICT (class_id, profile_id) DO NOTHING;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.get_my_classes() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_class(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.regenerate_class_invite(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.revoke_class_invite(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.update_class_name(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.archive_class(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.join_class_with_invite(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_my_classes() TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_class(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_class_invite(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_class_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_class_name(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.archive_class(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_class_with_invite(text) TO authenticated;
