import { Check, Swords } from "lucide-react";
import { DAILY_QUESTS } from "@/lib/game";

type Props = {
  doneToday: Set<string>;
  onComplete: (key: string) => void;
};

export function QuestBoard({ doneToday, onComplete }: Props) {
  const total = DAILY_QUESTS.length;
  const done = DAILY_QUESTS.filter((q) => doneToday.has(q.key)).length;

  return (
    <div className="system-window animate-system-in p-6">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.4em] text-system">
          <Swords className="h-4 w-4" /> Missões Diárias
        </p>
        <p className="text-xs font-extrabold text-muted-foreground">
          {done}/{total}
        </p>
      </div>

      <ul className="mt-5 space-y-3">
        {DAILY_QUESTS.map((q) => {
          const complete = doneToday.has(q.key);
          return (
            <li
              key={q.key}
              className={
                "flex items-start gap-3 rounded-xl border p-4 transition-all " +
                (complete ? "border-primary/50 bg-primary/10" : "border-border bg-card/40")
              }
            >
              <div
                className={
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border " +
                  (complete ? "border-transparent bg-gradient-brand" : "border-border")
                }
              >
                {complete && <Check className="h-4 w-4 text-primary-foreground" />}
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={
                    "text-sm font-extrabold " + (complete ? "text-muted-foreground line-through" : "")
                  }
                >
                  {q.name}
                </p>
                <p className="mt-0.5 text-xs font-medium text-muted-foreground">{q.desc}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xs font-extrabold text-system">+{q.xp} XP</p>
                {!complete && !q.auto && (
                  <button
                    type="button"
                    onClick={() => onComplete(q.key)}
                    className="mt-2 rounded-lg border border-primary/50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-widest text-system transition-all hover:bg-primary/15"
                  >
                    Concluir
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-[11px] font-medium text-muted-foreground">
        Missões automáticas são concluídas quando você registra um lançamento ou escreve no diário.
      </p>
    </div>
  );
}
