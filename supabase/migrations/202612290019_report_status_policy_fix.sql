DROP POLICY IF EXISTS post_reports_insert_member_own_reporter
ON public.post_reports;

CREATE POLICY post_reports_insert_member_own_reporter
ON public.post_reports FOR INSERT TO authenticated
WITH CHECK (
  reporter_id = public.auth_profile_id()
  AND public.is_class_member(class_id)
  AND status = 'open'
  AND (
    (
      target_type = 'post'
      AND EXISTS (
        SELECT 1 FROM public.posts p
        WHERE p.id = target_id
          AND p.class_id = class_id
          AND p.visibility_status = 'visible'
      )
    )
    OR (
      target_type = 'reply'
      AND EXISTS (
        SELECT 1 FROM public.replies r
        WHERE r.id = target_id
          AND r.class_id = class_id
          AND r.visibility_status = 'visible'
      )
    )
  )
);
