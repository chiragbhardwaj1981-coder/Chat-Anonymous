ALTER TABLE public.posts
  DROP CONSTRAINT IF EXISTS posts_content_length;

ALTER TABLE public.posts
  ADD CONSTRAINT posts_content_length CHECK (
    (
      char_length(content) BETWEEN 1 AND 4000
    )
    OR (
      char_length(content) = 0
      AND attachment_path IS NOT NULL
    )
  );
