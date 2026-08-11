import { Flame, Shield } from "lucide-react";
import { ATTRIBUTES, attrLevel, levelProgress, rankFor, type PlayerState } from "@/lib/game";

export function StatusPanel({ state, name }: { state: PlayerState; name: string }) {
  const { level, into, need, pct } = levelProgress(state.xp);
  const rank = rankFor(level);

  return (
    <div className="system-window animate-system-in p-6 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.45em] text-system">
            Janela de Status
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {name || "Caçador"}
          </h2>
          <p className="mt-1 text-xs font-bold uppercase tracking-[0.25em] text-muted-foreground">
            {rank.title}
          </p>
        </div>
        <div className="flex flex-col items-center rounded-xl border border-primary/40 px-4 py-3">
          <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
            Rank
          </span>
          <span className="text-3xl font-extrabold text-system">{rank.label}</span>
        </div>
      </div>

      <div className="mt-7">
        <div className="flex items-end justify-between">
          <p className="text-sm font-extrabold uppercase tracking-widest text-muted-foreground">
            Nível
          </p>
          <p className="text-5xl font-extrabold leading-none text-system">{level}</p>
        </div>
        <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-secondary">
          <div className="xp-bar h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
        <p className="mt-2 text-right text-xs font-bold text-muted-foreground">
          {into} / {need} XP para o nível {level + 1}
        </p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <Flame className="h-4 w-4 text-primary" /> Sequência
          </div>
          <p className="mt-2 text-2xl font-extrabold">{state.streak} dias</p>
        </div>
        <div className="rounded-xl border border-border bg-card/40 p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-muted-foreground">
            <Shield className="h-4 w-4 text-primary" /> Recorde
          </div>
          <p className="mt-2 text-2xl font-extrabold">{state.best_streak} dias</p>
        </div>
      </div>

      <div className="mt-6">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.4em] text-system">
          Atributos
        </p>
        <div className="mt-4 space-y-4">
          {ATTRIBUTES.map((a) => {
            const points = state[a.key];
            const lvl = attrLevel(points);
            const pctAttr = ((points % 5) / 5) * 100;
            return (
              <div key={a.key}>
                <div className="flex items-baseline justify-between">
                  <p className="text-sm font-extrabold">{a.name}</p>
                  <p className="text-sm font-extrabold text-system">Lv {lvl}</p>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                  <div className="xp-bar h-full rounded-full" style={{ width: `${pctAttr}%` }} />
                </div>
                <p className="mt-1 text-[11px] font-medium text-muted-foreground">{a.hint}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
