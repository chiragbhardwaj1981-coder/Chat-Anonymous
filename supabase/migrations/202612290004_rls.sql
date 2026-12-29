ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles FORCE ROW LEVEL SECURITY;
ALTER TABLE public.classes FORCE ROW LEVEL SECURITY;
ALTER TABLE public.class_members FORCE ROW LEVEL SECURITY;
ALTER TABLE public.posts FORCE ROW LEVEL SECURITY;
ALTER TABLE public.replies FORCE ROW LEVEL SECURITY;
ALTER TABLE public.post_reports FORCE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions FORCE ROW LEVEL SECURITY;

CREATE POLICY profiles_select_own
ON public.profiles FOR SELECT TO authenticated
USING (auth_user_id = auth.uid());

CREATE POLICY profiles_insert_own
ON public.profiles FOR INSERT TO authenticated
WITH CHECK (auth_user_id = auth.uid());

CREATE POLICY profiles_update_own
ON public.profiles FOR UPDATE TO authenticated
USING (auth_user_id = auth.uid())
WITH CHECK (auth_user_id = auth.uid());

CREATE POLICY classes_select_member
ON public.classes FOR SELECT TO authenticated
USING (public.is_class_member(id));

CREATE POLICY class_members_select_own_or_admin
ON public.class_members FOR SELECT TO authenticated
USING (
  profile_id = public.auth_profile_id()
  OR public.is_class_admin(class_id)
);

CREATE POLICY posts_select_visible_member_or_admin
ON public.posts FOR SELECT TO authenticated
USING (
  (
    public.is_class_member(class_id)
    AND visibility_status = 'visible'
  )
  OR public.is_class_admin(class_id)
);

CREATE POLICY posts_insert_member_own_author
ON public.posts FOR INSERT TO authenticated
WITH CHECK (
  public.is_class_member(class_id)
  AND author_id = public.auth_profile_id()
);

CREATE POLICY replies_select_visible_member_or_admin
ON public.replies FOR SELECT TO authenticated
USING (
  (
    public.is_class_member(class_id)
    AND visibility_status = 'visible'
  )
  OR public.is_class_admin(class_id)
);

CREATE POLICY replies_insert_member_own_author
ON public.replies FOR INSERT TO authenticated
WITH CHECK (
  public.is_class_member(class_id)
  AND author_id = public.auth_profile_id()
  AND EXISTS (
    SELECT 1
    FROM public.posts p
    WHERE p.id = post_id
      AND p.class_id = class_id
      AND p.visibility_status = 'visible'
  )
);

CREATE POLICY post_reports_select_own_or_admin
ON public.post_reports FOR SELECT TO authenticated
USING (
  reporter_id = public.auth_profile_id()
  OR public.is_class_admin(class_id)
);

CREATE POLICY post_reports_insert_member_own_reporter
ON public.post_reports FOR INSERT TO authenticated
WITH CHECK (
  reporter_id = public.auth_profile_id()
  AND public.is_class_member(class_id)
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

CREATE POLICY moderation_actions_select_admin
ON public.moderation_actions FOR SELECT TO authenticated
USING (public.is_class_admin(class_id));
