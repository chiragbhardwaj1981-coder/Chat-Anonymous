CREATE TABLE IF NOT EXISTS public.private_app_secrets (
  id text PRIMARY KEY,
  secret_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.private_app_secrets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.private_app_secrets FORCE ROW LEVEL SECURITY;

INSERT INTO public.private_app_secrets(id, secret_key)
VALUES (
  'invite_code_encryption',
  encode(extensions.gen_random_bytes(32), 'hex')
)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.classes
  ADD COLUMN IF NOT EXISTS invite_code_encrypted text;

CREATE OR REPLACE FUNCTION public.get_admin_invite_code(
  p_class_id uuid
)
RETURNS text
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_encrypted text;
  v_key text;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF NOT public.is_class_admin(p_class_id) THEN
    RAISE EXCEPTION 'Only a class admin can view the invite code';
  END IF;

  SELECT c.invite_code_encrypted
  INTO v_encrypted
  FROM public.classes c
  WHERE c.id = p_class_id
    AND c.invite_code_revoked = false;

  IF v_encrypted IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT s.secret_key
  INTO v_key
  FROM public.private_app_secrets s
  WHERE s.id = 'invite_code_encryption';

  IF v_key IS NULL THEN
    RAISE EXCEPTION 'Invite encryption key unavailable';
  END IF;

  RETURN extensions.pgp_sym_decrypt(
    decode(v_encrypted, 'base64'),
    v_key
  );
END;
$$;

DROP FUNCTION IF EXISTS public.create_class(text, text);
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
  v_key text;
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

  SELECT s.secret_key
  INTO v_key
  FROM public.private_app_secrets s
  WHERE s.id = 'invite_code_encryption';

  IF v_key IS NULL THEN
    RAISE EXCEPTION 'Invite encryption key unavailable';
  END IF;

  INSERT INTO public.classes(
    name,
    invite_code_hash,
    invite_code_encrypted,
    invite_code_revoked,
    status
  )
  VALUES (
    p_name,
    extensions.crypt(p_invite_code, extensions.gen_salt('bf')),
    encode(
      extensions.pgp_sym_encrypt(p_invite_code, v_key),
      'base64'
    ),
    false,
    'active'
  )
  RETURNING id INTO v_class_id;

  INSERT INTO public.class_members(class_id, profile_id, role)
  VALUES (v_class_id, v_profile_id, 'admin');

  RETURN v_class_id;
END;
$$;

DROP FUNCTION IF EXISTS public.regenerate_class_invite(uuid, text);
CREATE OR REPLACE FUNCTION public.regenerate_class_invite(
  p_class_id uuid,
  p_invite_code text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_key text;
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

  SELECT s.secret_key
  INTO v_key
  FROM public.private_app_secrets s
  WHERE s.id = 'invite_code_encryption';

  IF v_key IS NULL THEN
    RAISE EXCEPTION 'Invite encryption key unavailable';
  END IF;

  UPDATE public.classes
  SET invite_code_hash =
        extensions.crypt(p_invite_code, extensions.gen_salt('bf')),
      invite_code_encrypted =
        encode(
          extensions.pgp_sym_encrypt(p_invite_code, v_key),
          'base64'
        ),
      invite_code_revoked = false
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

DROP FUNCTION IF EXISTS public.revoke_class_invite(uuid);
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
      invite_code_encrypted = NULL,
      invite_code_revoked = true
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

DROP FUNCTION IF EXISTS public.archive_class(uuid);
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
      invite_code_hash = NULL,
      invite_code_encrypted = NULL
  WHERE id = p_class_id;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_invite_code(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_class(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.regenerate_class_invite(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.revoke_class_invite(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.archive_class(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.get_admin_invite_code(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_class(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.regenerate_class_invite(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_class_invite(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.archive_class(uuid) TO authenticated;
