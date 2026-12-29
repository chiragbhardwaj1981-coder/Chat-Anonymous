CREATE OR REPLACE FUNCTION public.leave_class(
  p_class_id uuid
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_profile_id uuid;
  v_role public.class_role;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_profile_id := public.auth_profile_id();
  IF v_profile_id IS NULL THEN
    RAISE EXCEPTION 'Profile required';
  END IF;

  SELECT role INTO v_role
  FROM public.class_members
  WHERE class_id = p_class_id
    AND profile_id = v_profile_id;

  IF v_role IS NULL THEN
    RAISE EXCEPTION 'You are not a member of this class';
  END IF;

  IF v_role = 'admin' THEN
    RAISE EXCEPTION 'Admins cannot leave. Delete the class or transfer admin first.';
  END IF;

  DELETE FROM public.class_members
  WHERE class_id = p_class_id
    AND profile_id = v_profile_id;

  RETURN FOUND;
END;
$$;

CREATE OR REPLACE FUNCTION public.delete_class(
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
    RAISE EXCEPTION 'Only a class admin can delete a class';
  END IF;

  DELETE FROM public.classes
  WHERE id = p_class_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Class not found';
  END IF;

  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.leave_class(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.delete_class(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.leave_class(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_class(uuid) TO authenticated;
