import { BookOpen, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { JournalRow } from "@/components/JournalDialog";

type Props = {
  pages: JournalRow[];
  onEdit: (page: JournalRow) => void;
  onRemove: (id: string) => void;
};

export function JournalTab({ pages, onEdit, onRemove }: Props) {
  if (pages.length === 0) {
    return (
      <div className="system-window p-10 text-center">
        <BookOpen className="mx-auto h-8 w-8 text-primary" />
        <p className="mt-4 text-lg font-extrabold">Seu diário está em branco</p>
        <p className="mt-2 text-sm font-medium text-muted-foreground">
          Escreva a primeira página e ganhe XP em Visão de Futuro.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {pages.map((p) => (
        <article
          key={p.id}
          className="relative rounded-md border border-border bg-card/40 p-6 pl-8 backdrop-blur-sm"
        >
          <span className="absolute left-3 top-6 bottom-6 w-px bg-primary/40" />
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-muted-foreground">
                {p.entry_date.split("-").reverse().join("/")} · {p.mood}
              </p>
              <h3 className="mt-2 text-xl font-extrabold tracking-tight">
                {p.title || "Sem título"}
              </h3>
            </div>
            <div className="flex shrink-0 gap-1">
              <Button variant="ghost" size="icon" aria-label="Editar" onClick={() => onEdit(p)}>
                <Pencil />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Excluir"
                onClick={() => onRemove(p.id)}
              >
                <Trash2 />
              </Button>
            </div>
          </div>
          <p className="mt-4 whitespace-pre-wrap text-sm font-medium leading-7 text-foreground/90">
            {p.body}
          </p>
        </article>
      ))}
    </div>
  );
}
