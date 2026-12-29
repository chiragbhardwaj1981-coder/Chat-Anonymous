DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN
    CREATE PUBLICATION supabase_realtime FOR TABLE public.posts;
END $$;

DROP VIEW IF EXISTS public.realtime_posts;
CREATE VIEW public.realtime_posts
WITH (security_invoker = false)
AS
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
  p.updated_at,
  p.removed_at
FROM public.posts p
LEFT JOIN public.profiles pr ON pr.id = p.author_id
WHERE p.visibility_status = 'visible'
  AND public.is_class_member(p.class_id);

REVOKE ALL ON public.realtime_posts FROM PUBLIC;
GRANT SELECT ON public.realtime_posts TO authenticated;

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
  WHERE p.id = p_post_id
    AND p.visibility_status = 'visible'
    AND public.is_class_member(p.class_id);
$$;

REVOKE ALL ON FUNCTION public.get_post_public(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_post_public(uuid) TO authenticated;
