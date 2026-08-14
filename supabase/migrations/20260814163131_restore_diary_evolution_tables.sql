CREATE TABLE IF NOT EXISTS public.player_state (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  xp INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_log_date DATE,
  attr_disciplina INTEGER NOT NULL DEFAULT 0,
  attr_impulso INTEGER NOT NULL DEFAULT 0,
  attr_consistencia INTEGER NOT NULL DEFAULT 0,
  attr_visao INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.journal (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  mood TEXT NOT NULL DEFAULT 'neutro',
  title TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quest_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  quest_key TEXT NOT NULL,
  quest_date DATE NOT NULL DEFAULT CURRENT_DATE,
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, quest_key, quest_date)
);

CREATE TABLE IF NOT EXISTS public.achievements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  achievement_key TEXT NOT NULL,
  unlocked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, achievement_key)
);

ALTER TABLE public.player_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.journal ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_state TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.journal TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quest_log TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.achievements TO authenticated;
GRANT ALL ON public.player_state TO service_role;
GRANT ALL ON public.journal TO service_role;
GRANT ALL ON public.quest_log TO service_role;
GRANT ALL ON public.achievements TO service_role;

DROP POLICY IF EXISTS "own player state" ON public.player_state;
CREATE POLICY "own player state" ON public.player_state FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "own journal" ON public.journal;
CREATE POLICY "own journal" ON public.journal FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "own quest log" ON public.quest_log;
CREATE POLICY "own quest log" ON public.quest_log FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "own achievements" ON public.achievements;
CREATE POLICY "own achievements" ON public.achievements FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS journal_user_date_idx ON public.journal (user_id, entry_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS quest_log_user_date_idx ON public.quest_log (user_id, quest_date DESC);
CREATE INDEX IF NOT EXISTS achievements_user_idx ON public.achievements (user_id);

DROP TRIGGER IF EXISTS player_state_updated_at ON public.player_state;
CREATE TRIGGER player_state_updated_at BEFORE UPDATE ON public.player_state FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS journal_updated_at ON public.journal;
CREATE TRIGGER journal_updated_at BEFORE UPDATE ON public.journal FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
