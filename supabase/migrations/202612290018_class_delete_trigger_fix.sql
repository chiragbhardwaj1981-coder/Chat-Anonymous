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
    IF NOT EXISTS (
      SELECT 1 FROM public.classes WHERE id = OLD.class_id
    ) THEN
      RETURN OLD;
    END IF;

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
