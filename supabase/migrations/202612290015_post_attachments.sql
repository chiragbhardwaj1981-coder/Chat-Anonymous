ALTER TABLE public.posts
  ADD COLUMN IF NOT EXISTS attachment_path text,
  ADD COLUMN IF NOT EXISTS attachment_name text,
  ADD COLUMN IF NOT EXISTS attachment_type text,
  ADD COLUMN IF NOT EXISTS attachment_size bigint,
  ADD CONSTRAINT posts_attachment_size_limit CHECK (
    attachment_size IS NULL OR attachment_size <= 10485760
  );

INSERT INTO storage.buckets(
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
VALUES (
  'class-attachments',
  'class-attachments',
  false,
  10485760,
  null
)
ON CONFLICT (id) DO UPDATE
SET public = false,
    file_size_limit = 10485760,
    allowed_mime_types = null;

DROP POLICY IF EXISTS class_attachment_insert ON storage.objects;
CREATE POLICY class_attachment_insert
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'class-attachments'
  AND public.is_class_member(
    split_part(name, '/', 1)::uuid
  )
  AND split_part(name, '/', 2) = public.auth_profile_id()::text
);

DROP POLICY IF EXISTS class_attachment_select ON storage.objects;
CREATE POLICY class_attachment_select
ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'class-attachments'
  AND public.is_class_member(
    split_part(name, '/', 1)::uuid
  )
);

DROP POLICY IF EXISTS class_attachment_delete ON storage.objects;
CREATE POLICY class_attachment_delete
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'class-attachments'
  AND public.is_class_member(
    split_part(name, '/', 1)::uuid
  )
  AND split_part(name, '/', 2) = public.auth_profile_id()::text
);

CREATE OR REPLACE FUNCTION public.create_post_with_attachment(
  p_class_id uuid,
  p_content text,
  p_attachment_path text DEFAULT NULL,
  p_attachment_name text DEFAULT NULL,
  p_attachment_type text DEFAULT NULL,
  p_attachment_size bigint DEFAULT NULL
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

  IF p_attachment_path IS NULL
    AND (p_content IS NULL OR char_length(p_content) < 1) THEN
    RAISE EXCEPTION 'Write a message or add an attachment';
  END IF;

  IF p_content IS NOT NULL AND char_length(p_content) > 4000 THEN
    RAISE EXCEPTION 'Post content must be 4000 characters or fewer';
  END IF;

  IF p_attachment_path IS NOT NULL THEN
    IF split_part(p_attachment_path, '/', 1) <> p_class_id::text
      OR split_part(p_attachment_path, '/', 2) <> v_profile_id::text THEN
      RAISE EXCEPTION 'Invalid attachment path';
    END IF;
    IF p_attachment_name IS NULL
      OR p_attachment_type IS NULL
      OR p_attachment_size IS NULL
      OR p_attachment_size <= 0
      OR p_attachment_size > 10485760 THEN
      RAISE EXCEPTION 'Invalid attachment metadata';
    END IF;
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
    visibility_status,
    attachment_path,
    attachment_name,
    attachment_type,
    attachment_size
  )
  VALUES (
    p_class_id,
    v_profile_id,
    'message',
    'general',
    COALESCE(p_content, ''),
    'visible',
    p_attachment_path,
    p_attachment_name,
    p_attachment_type,
    p_attachment_size
  )
  RETURNING id INTO v_post_id;

  RETURN v_post_id;
END;
$$;

DROP FUNCTION IF EXISTS public.get_class_feed(uuid, integer, integer, public.post_category);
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
  attachment_path text,
  attachment_name text,
  attachment_type text,
  attachment_size bigint,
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
    p.attachment_path,
    p.attachment_name,
    p.attachment_type,
    p.attachment_size,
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

DROP FUNCTION IF EXISTS public.get_post_public(uuid);
CREATE OR REPLACE FUNCTION public.get_post_public(
  p_post_id uuid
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
  attachment_path text,
  attachment_name text,
  attachment_type text,
  attachment_size bigint,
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
    p.attachment_path,
    p.attachment_name,
    p.attachment_type,
    p.attachment_size,
    p.created_at,
    p.updated_at
  FROM public.posts p
  LEFT JOIN public.profiles pr ON pr.id = p.author_id
  WHERE p.id = p_post_id
    AND p.visibility_status = 'visible'
    AND public.is_class_member(p.class_id);
$$;

REVOKE ALL ON FUNCTION public.create_post_with_attachment(uuid, text, text, text, text, bigint) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_class_feed(uuid, integer, integer, public.post_category) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_post_public(uuid) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.create_post_with_attachment(uuid, text, text, text, text, bigint) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_class_feed(uuid, integer, integer, public.post_category) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_post_public(uuid) TO authenticated;
