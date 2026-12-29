CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER classes_set_updated_at
BEFORE UPDATE ON public.classes
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER posts_set_updated_at
BEFORE UPDATE ON public.posts
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER replies_set_updated_at
BEFORE UPDATE ON public.replies
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER post_reports_set_updated_at
BEFORE UPDATE ON public.post_reports
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.prevent_profile_identity_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF NEW.id <> OLD.id OR NEW.auth_user_id <> OLD.auth_user_id THEN
    RAISE EXCEPTION 'Profile identity cannot be changed';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_prevent_identity_change
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_profile_identity_change();

CREATE OR REPLACE FUNCTION public.validate_report_target()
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
      RAISE EXCEPTION 'Report target post does not belong to this class';
    END IF;
  ELSE
    IF NOT EXISTS (
      SELECT 1 FROM public.replies
      WHERE id = NEW.target_id AND class_id = NEW.class_id
    ) THEN
      RAISE EXCEPTION 'Report target reply does not belong to this class';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER post_reports_validate_target
BEFORE INSERT OR UPDATE ON public.post_reports
FOR EACH ROW EXECUTE FUNCTION public.validate_report_target();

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
  ELSE
    IF NOT EXISTS (
      SELECT 1 FROM public.replies
      WHERE id = NEW.target_id AND class_id = NEW.class_id
    ) THEN
      RAISE EXCEPTION 'Moderation target reply does not belong to this class';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER moderation_actions_validate_target
BEFORE INSERT OR UPDATE ON public.moderation_actions
FOR EACH ROW EXECUTE FUNCTION public.validate_moderation_target();

CREATE OR REPLACE FUNCTION public.prevent_last_class_admin()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  old_role public.class_role;
  new_role public.class_role;
BEGIN
  old_role := OLD.role;

  IF TG_OP = 'DELETE' THEN
    IF old_role = 'admin'
      AND (SELECT count(*) FROM public.class_members
           WHERE class_id = OLD.class_id AND role = 'admin') <= 1 THEN
      RAISE EXCEPTION 'A class must retain at least one admin';
    END IF;
    RETURN OLD;
  END IF;

  new_role := NEW.role;
  IF old_role = 'admin' AND new_role <> 'admin'
    AND (SELECT count(*) FROM public.class_members
         WHERE class_id = OLD.class_id AND role = 'admin') <= 1 THEN
    RAISE EXCEPTION 'A class must retain at least one admin';
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER class_members_prevent_last_admin
BEFORE UPDATE OR DELETE ON public.class_members
FOR EACH ROW EXECUTE FUNCTION public.prevent_last_class_admin();

CREATE OR REPLACE FUNCTION public.auth_profile_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p.id
  FROM public.profiles p
  WHERE p.auth_user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_class_member(p_class_id uuid)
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
  );
$$;

CREATE OR REPLACE FUNCTION public.is_class_admin(p_class_id uuid)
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
      AND cm.role = 'admin'
  );
$$;

REVOKE ALL ON FUNCTION public.auth_profile_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_class_member(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_class_admin(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.auth_profile_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_class_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_class_admin(uuid) TO authenticated;
