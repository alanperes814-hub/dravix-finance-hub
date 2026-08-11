import { Pencil, Trash2, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Button as _B } from "@/components/ui/button";
import type { EntryRow } from "@/components/EntryDialog";
import { brl } from "@/lib/finance";

void _B;

type Props = {
  entries: EntryRow[];
  totals: { day: number; month: number; year: number; incomeMonth: number };
  onEdit: (entry: EntryRow) => void;
  onRemove: (id: string) => void;
};

export function LedgerTab({ entries, totals, onEdit, onRemove }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Hoje", value: totals.day },
          { label: "Este mês", value: totals.month },
          { label: "Este ano", value: totals.year },
          { label: "Entradas do mês", value: totals.incomeMonth },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card/40 p-4">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-muted-foreground">
              {c.label}
            </p>
            <p className="mt-2 text-xl font-extrabold tracking-tight">{brl(c.value)}</p>
          </div>
        ))}
      </div>

      <div className="system-window p-6">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.4em] text-system">
          Registro de lançamentos
        </p>
        {entries.length === 0 ? (
          <p className="mt-6 text-sm font-medium text-muted-foreground">
            Nenhum lançamento ainda. Registre um para iniciar sua missão do dia.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-border">
            {entries.map((e) => (
              <li key={e.id} className="py-4">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
                    <Wallet className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{e.description || e.category}</p>
                    <p className="text-xs font-medium text-muted-foreground">
                      {e.category} · {e.entry_date.split("-").reverse().join("/")}
                    </p>
                  </div>
                  <p
                    className={
                      "shrink-0 text-base font-extrabold " +
                      (e.type === "income" ? "text-success" : "text-foreground")
                    }
                  >
                    {e.type === "income" ? "+" : "−"}
                    {brl(Number(e.amount))}
                  </p>
                  <div className="flex shrink-0 gap-1">
                    <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => onEdit(e)}>
                      <Pencil />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Excluir"
                      onClick={() => onRemove(e.id)}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                {e.note && (
                  <p className="mt-3 border-l-2 border-primary/40 pl-4 text-sm font-medium italic-none leading-6 text-muted-foreground">
                    {e.note}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
