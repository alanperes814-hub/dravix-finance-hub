export type PlayerState = {
  user_id: string;
  xp: number;
  streak: number;
  best_streak: number;
  last_log_date: string | null;
  attr_disciplina: number;
  attr_impulso: number;
  attr_consistencia: number;
  attr_visao: number;
};

/** XP necessário acumulado para chegar ao nível n (n >= 1). */
export function xpForLevel(level: number) {
  return 60 * (level - 1) * (level - 1);
}

export function levelFromXp(xp: number) {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1;
}

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const start = xpForLevel(level);
  const next = xpForLevel(level + 1);
  const into = xp - start;
  const need = next - start;
  return { level, into, need, pct: Math.min(100, Math.round((into / need) * 100)) };
}

export const RANKS = [
  { min: 1, label: "E", title: "Despertar" },
  { min: 4, label: "D", title: "Aprendiz" },
  { min: 7, label: "C", title: "Guardião" },
  { min: 11, label: "B", title: "Estrategista" },
  { min: 16, label: "A", title: "Soberano" },
  { min: 22, label: "S", title: "Monarca" },
];

export function rankFor(level: number) {
  return [...RANKS].reverse().find((r) => level >= r.min) ?? RANKS[0]!;
}

export type AttrKey = "attr_disciplina" | "attr_impulso" | "attr_consistencia" | "attr_visao";

export const ATTRIBUTES: { key: AttrKey; name: string; hint: string }[] = [
  { key: "attr_disciplina", name: "Disciplina", hint: "Sobe ao manter dias seguidos de registro" },
  { key: "attr_impulso", name: "Controle de Impulso", hint: "Sobe ao evitar gastos por impulso" },
  { key: "attr_consistencia", name: "Consistência", hint: "Sobe a cada lançamento registrado" },
  { key: "attr_visao", name: "Visão de Futuro", hint: "Sobe ao escrever reflexões no diário" },
];

export function attrLevel(points: number) {
  return Math.floor(points / 5) + 1;
}

export type Quest = {
  key: string;
  name: string;
  desc: string;
  xp: number;
  attr: AttrKey;
  auto?: "entry" | "journal";
};

export const DAILY_QUESTS: Quest[] = [
  {
    key: "log_today",
    name: "Registre os gastos de hoje",
    desc: "Anote pelo menos 1 lançamento no dia.",
    xp: 30,
    attr: "attr_consistencia",
    auto: "entry",
  },
  {
    key: "reflect",
    name: "Anote uma reflexão sobre seu dinheiro",
    desc: "Escreva uma página no Diário hoje.",
    xp: 40,
    attr: "attr_visao",
    auto: "journal",
  },
  {
    key: "no_impulse",
    name: "Um dia sem gasto por impulso",
    desc: "Declare que resistiu a compras impulsivas hoje.",
    xp: 50,
    attr: "attr_impulso",
  },
  {
    key: "review",
    name: "Revise seus números",
    desc: "Abra o Progresso e confira sua evolução.",
    xp: 20,
    attr: "attr_disciplina",
  },
];

export type Achievement = {
  key: string;
  name: string;
  desc: string;
  check: (ctx: {
    state: PlayerState;
    level: number;
    entries: number;
    journals: number;
    quests: number;
  }) => boolean;
};

export const ACHIEVEMENTS: Achievement[] = [
  { key: "first_step", name: "Primeiro Despertar", desc: "Registrou o primeiro lançamento", check: (c) => c.entries >= 1 },
  { key: "scribe", name: "Escriba", desc: "Escreveu 3 páginas de diário", check: (c) => c.journals >= 3 },
  { key: "streak_3", name: "Chama Acesa", desc: "3 dias seguidos de registro", check: (c) => c.state.best_streak >= 3 },
  { key: "streak_7", name: "Semana Perfeita", desc: "7 dias seguidos de registro", check: (c) => c.state.best_streak >= 7 },
  { key: "level_5", name: "Rank D", desc: "Alcançou o nível 5", check: (c) => c.level >= 5 },
  { key: "level_10", name: "Rank C", desc: "Alcançou o nível 10", check: (c) => c.level >= 10 },
  { key: "quest_10", name: "Caçador de Missões", desc: "Completou 10 missões", check: (c) => c.quests >= 10 },
  { key: "chronicle", name: "Crônica Financeira", desc: "50 lançamentos registrados", check: (c) => c.entries >= 50 },
];

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
}
