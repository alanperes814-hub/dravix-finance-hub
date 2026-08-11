import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { systemToast } from "@/components/SystemNotice";
import {
  ACHIEVEMENTS,
  DAILY_QUESTS,
  type AttrKey,
  type PlayerState,
  levelFromXp,
  todayISO,
} from "@/lib/game";

const EMPTY: Omit<PlayerState, "user_id"> = {
  xp: 0,
  streak: 0,
  best_streak: 0,
  last_log_date: null,
  attr_disciplina: 0,
  attr_impulso: 0,
  attr_consistencia: 0,
  attr_visao: 0,
};

export function useGame(enabled: boolean) {
  const qc = useQueryClient();

  const stateQuery = useQuery({
    queryKey: ["player_state"],
    enabled,
    queryFn: async () => {
      const { data: userData } = await supabase.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) throw new Error("Sessão expirada");
      const { data, error } = await supabase.from("player_state").select("*").maybeSingle();
      if (error) throw error;
      if (data) return data as PlayerState;
      const { data: created, error: insertError } = await supabase
        .from("player_state")
        .insert({ user_id: userId, ...EMPTY })
        .select()
        .single();
      if (insertError) throw insertError;
      return created as PlayerState;
    },
  });

  const questsQuery = useQuery({
    queryKey: ["quest_log"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("quest_log").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });

  const achievementsQuery = useQuery({
    queryKey: ["achievements"],
    enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("achievements").select("*");
      if (error) throw error;
      return data ?? [];
    },
  });

  const state = stateQuery.data ?? null;
  const questLog = questsQuery.data ?? [];
  const achievements = achievementsQuery.data ?? [];
  const today = todayISO();
  const doneToday = new Set(
    questLog.filter((q) => q.quest_date === today).map((q) => q.quest_key),
  );

  const checkAchievements = useCallback(
    async (next: PlayerState, counts: { entries: number; journals: number }) => {
      const owned = new Set(achievements.map((a) => a.achievement_key));
      const ctx = {
        state: next,
        level: levelFromXp(next.xp),
        entries: counts.entries,
        journals: counts.journals,
        quests: questLog.length,
      };
      const unlocked = ACHIEVEMENTS.filter((a) => !owned.has(a.key) && a.check(ctx));
      if (unlocked.length === 0) return;
      await supabase.from("achievements").insert(
        unlocked.map((a) => ({ user_id: next.user_id, achievement_key: a.key })),
      );
      unlocked.forEach((a) => systemToast("achievement", a.name, [a.desc]));
      void qc.invalidateQueries({ queryKey: ["achievements"] });
    },
    [achievements, questLog.length, qc],
  );

  /** Aplica XP + atributo e atualiza streak, com notificações de sistema. */
  const grant = useCallback(
    async (opts: {
      xp: number;
      attr?: AttrKey;
      attrPoints?: number;
      touchStreak?: boolean;
      counts?: { entries: number; journals: number };
      label?: string;
    }) => {
      if (!state) return;
      const next: PlayerState = { ...state };
      const prevLevel = levelFromXp(next.xp);
      next.xp += opts.xp;
      if (opts.attr) next[opts.attr] += opts.attrPoints ?? 1;

      if (opts.touchStreak && next.last_log_date !== today) {
        const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        next.streak = next.last_log_date === yesterday ? next.streak + 1 : 1;
        next.best_streak = Math.max(next.best_streak, next.streak);
        next.last_log_date = today;
        next.attr_disciplina += 1;
        next.xp += 15;
        systemToast("quest", `Sequência de ${next.streak} dia${next.streak > 1 ? "s" : ""}`, [
          "+15 XP · Disciplina +1",
        ]);
      }

      const { error } = await supabase
        .from("player_state")
        .update({
          xp: next.xp,
          streak: next.streak,
          best_streak: next.best_streak,
          last_log_date: next.last_log_date,
          attr_disciplina: next.attr_disciplina,
          attr_impulso: next.attr_impulso,
          attr_consistencia: next.attr_consistencia,
          attr_visao: next.attr_visao,
        })
        .eq("user_id", next.user_id);
      if (error) return;

      qc.setQueryData(["player_state"], next);
      const newLevel = levelFromXp(next.xp);
      if (newLevel > prevLevel) {
        systemToast("level", `Nível ${newLevel}`, ["Seus atributos foram fortalecidos."]);
      } else if (opts.label) {
        systemToast("quest", opts.label, [`+${opts.xp} XP`]);
      }
      await checkAchievements(next, opts.counts ?? { entries: 0, journals: 0 });
    },
    [state, today, qc, checkAchievements],
  );

  const completeQuest = useCallback(
    async (key: string, counts?: { entries: number; journals: number }) => {
      if (!state || doneToday.has(key)) return;
      const quest = DAILY_QUESTS.find((q) => q.key === key);
      if (!quest) return;
      const { error } = await supabase.from("quest_log").insert({
        user_id: state.user_id,
        quest_key: quest.key,
        quest_date: today,
        xp_awarded: quest.xp,
      });
      if (error) return;
      void qc.invalidateQueries({ queryKey: ["quest_log"] });
      await grant({
        xp: quest.xp,
        attr: quest.attr,
        touchStreak: true,
        label: quest.name,
        ...(counts ? { counts } : {}),
      });
    },
    [state, doneToday, today, qc, grant],
  );

  return {
    state,
    loading: stateQuery.isLoading,
    questLog,
    doneToday,
    achievements,
    grant,
    completeQuest,
  };
}
