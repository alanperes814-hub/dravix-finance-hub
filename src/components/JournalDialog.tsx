import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

export type JournalRow = {
  id: string;
  user_id: string;
  entry_date: string;
  mood: string;
  title: string;
  body: string;
};

export const MOODS = ["motivado", "neutro", "ansioso", "orgulhoso", "arrependido"];

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  page: JournalRow | null;
  onSaved: (created: boolean) => void;
};

const schema = z.object({
  title: z.string().trim().max(80),
  body: z.string().trim().min(3, "Escreva pelo menos algumas palavras").max(4000),
  entry_date: z.string().min(10),
  mood: z.string().min(1),
});

export function JournalDialog({ open, onOpenChange, page, onSaved }: Props) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mood, setMood] = useState("neutro");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTitle(page?.title ?? "");
    setBody(page?.body ?? "");
    setMood(page?.mood ?? "neutro");
    setDate(page?.entry_date ?? new Date().toISOString().slice(0, 10));
  }, [open, page]);

  async function save() {
    const parsed = schema.safeParse({ title, body, entry_date: date, mood });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    setSaving(true);
    try {
      if (page) {
        const { error } = await supabase.from("journal").update(parsed.data).eq("id", page.id);
        if (error) throw error;
        onSaved(false);
      } else {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData.user?.id;
        if (!userId) throw new Error("Sessão expirada");
        const { error } = await supabase.from("journal").insert({ user_id: userId, ...parsed.data });
        if (error) throw error;
        onSaved(true);
      }
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="system-window sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold">
            {page ? "Editar página" : "Nova página do diário"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="j-title">Título</Label>
            <Input
              id="j-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: o dia em que segurei o impulso"
              maxLength={80}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="j-body">Reflexão</Label>
            <Textarea
              id="j-body"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={8}
              placeholder="Como me senti com o dinheiro hoje? O que aprendi?"
            />
          </div>

          <div className="space-y-2">
            <Label>Humor</Label>
            <div className="flex flex-wrap gap-2">
              {MOODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={
                    "rounded-lg border px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition-all " +
                    (mood === m
                      ? "border-transparent bg-gradient-brand text-primary-foreground"
                      : "border-border bg-card/40 text-muted-foreground")
                  }
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="j-date">Data</Label>
            <Input id="j-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>

          <Button variant="brand" size="lg" className="w-full" onClick={save} disabled={saving}>
            {saving ? "Registrando..." : "Registrar no diário"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
