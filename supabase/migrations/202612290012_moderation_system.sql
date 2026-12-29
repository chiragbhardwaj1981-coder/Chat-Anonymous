DO $$ BEGIN
  CREATE TYPE public.report_category AS ENUM (
    'bullying_harassment',
    'spam',
    'personal_information',
    'inappropriate_content',
    'other'
  );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TYPE public.target_type ADD VALUE IF NOT EXISTS 'profile';
ALTER TYPE public.moderation_action ADD VALUE IF NOT EXISTS 'suspend';

ALTER TABLE public.post_reports
  ADD COLUMN IF NOT EXISTS category public.report_category NOT NULL DEFAULT 'other';

ALTER TABLE public.class_members
  ADD COLUMN IF NOT EXISTS suspended_at timestamptz,
  ADD COLUMN IF NOT EXISTS suspension_reason text,
  ADD COLUMN IF NOT EXISTS suspended_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  ADD CONSTRAINT class_members_suspension_reason_length CHECK (
    suspension_reason IS NULL OR char_length(suspension_reason) <= 2000
  );

CREATE INDEX IF NOT EXISTS class_members_suspended_idx
  ON public.class_members(class_id, suspended_at)
  WHERE suspended_at IS NOT NULL;
