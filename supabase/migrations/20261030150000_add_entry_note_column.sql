-- The UI already sends and reads the optional note field for each financial entry.
-- Add it in a backward-compatible way so existing records remain intact.
ALTER TABLE public.entries
  ADD COLUMN IF NOT EXISTS note TEXT NOT NULL DEFAULT '';

COMMENT ON COLUMN public.entries.note IS
  'Optional private note/reflection attached to this user financial entry.';
