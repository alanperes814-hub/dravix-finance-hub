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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { CATEGORIES } from "@/lib/finance";

export type EntryRow = {
  id: string;
  user_id: string;
  type: "income" | "expense";
  amount: number;
  category: string;
  description: string;
  note: string;
  entry_date: string;
};

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entry: EntryRow | null;
  onSaved: (created: boolean) => void;
};

const schema = z.object({
  amount: z.number().positive("Informe um valor maior que zero"),
  category: z.string().trim().min(1).max(40),
  description: z.string().trim().max(140),
  note: z.string().trim().max(1000),
  entry_date: z.string().min(10),
});

export function EntryDialog({ open, onOpenChange, entry, onSaved }: Props) {
  const [type, setType] = useState<"income" | "expense">("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Alimentação");
  const [description, setDescription] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(entry?.type ?? "expense");
    setAmount(entry ? String(entry.amount) : "");
    setCategory(entry?.category ?? "Alimentação");
    setDescription(entry?.description ?? "");
    setNote(entry?.note ?? "");
    setDate(entry?.entry_date ?? new Date().toISOString().slice(0, 10));
  }, [open, entry]);

  async function save() {
    const parsed = schema.safeParse({
      amount: Number(amount.replace(",", ".")),
      category,
      description,
      note,
      entry_date: date,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
      return;
    }
    setSaving(true);
    try {
      if (entry) {
        const { error } = await supabase
          .from("entries")
          .update({ type, ...parsed.data })
          .eq("id", entry.id);
        if (error) throw error;
        onSaved(false);
      } else {
        const { data: userData } = await supabase.auth.getUser();
        const userId = userData.user?.id;
        if (!userId) throw new Error("Sessão expirada");
        const { error } = await supabase
          .from("entries")
          .insert({ user_id: userId, type, ...parsed.data });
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
      <DialogContent className="system-window sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-2xl font-extrabold">
            {entry ? "Editar lançamento" : "Novo lançamento"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["expense", "income"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={
                  "h-11 rounded-xl border text-sm font-bold transition-all " +
                  (type === t
                    ? "border-transparent bg-gradient-brand text-primary-foreground"
                    : "border-border bg-card/40 text-muted-foreground")
                }
              >
                {t === "expense" ? "Gasto" : "Entrada"}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Valor (R$)</Label>
            <Input
              id="amount"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0,00"
            />
          </div>

          <div className="space-y-2">
            <Label>Categoria</Label>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="desc">Descrição</Label>
            <Input
              id="desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex.: almoço com cliente"
              maxLength={140}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">Nota / reflexão (opcional)</Label>
            <Textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="Por que gastei isso? Como me senti?"
              maxLength={1000}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Data</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>


          <Button
            variant="brand"
            size="lg"
            className="w-full"
            onClick={save}
            disabled={saving}
          >
            {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
