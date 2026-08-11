import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LogOut, Plus, Pencil, Trash2, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { PinGate } from "@/components/PinGate";
import { EntryDialog, type EntryRow } from "@/components/EntryDialog";
import { brl, monthKey } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/diario")({
  component: DiarioPage,
});

const PIN_KEY = "dravix_pin_unlocked";
const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

function DiarioPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [unlocked, setUnlocked] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [name, setName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EntryRow | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, pin_hash")
        .maybeSingle();
      if (!active) return;
      if (error) toast.error("Não foi possível carregar seu perfil");
      setHasPin(Boolean(data?.pin_hash));
      setName(data?.full_name ?? "");
      setUnlocked(sessionStorage.getItem(PIN_KEY) === "1" && Boolean(data?.pin_hash));
      setProfileLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const { data: entries = [] } = useQuery({
    queryKey: ["entries"],
    enabled: unlocked,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("entries")
        .select("*")
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as EntryRow[];
    },
  });

  async function handleSignOut() {
    sessionStorage.removeItem(PIN_KEY);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const totals = useMemo(() => {
    const today = new Date();
    const iso = today.toISOString().slice(0, 10);
    const ym = iso.slice(0, 7);
    const y = iso.slice(0, 4);
    const sum = (pred: (e: EntryRow) => boolean, type: "expense" | "income") =>
      entries
        .filter((e) => e.type === type && pred(e))
        .reduce((acc, e) => acc + Number(e.amount), 0);
    return {
      day: sum((e) => e.entry_date === iso, "expense"),
      month: sum((e) => e.entry_date.startsWith(ym), "expense"),
      year: sum((e) => e.entry_date.startsWith(y), "expense"),
      incomeMonth: sum((e) => e.entry_date.startsWith(ym), "income"),
    };
  }, [entries]);

  const byMonth = useMemo(() => {
    const map = new Map<string, { mes: string; Gastos: number; Entradas: number }>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setDate(1);
      d.setMonth(d.getMonth() - i);
      const key = d.toISOString().slice(0, 7);
      map.set(key, { mes: monthKey(key), Gastos: 0, Entradas: 0 });
    }
    for (const e of entries) {
      const key = e.entry_date.slice(0, 7);
      const row = map.get(key);
      if (!row) continue;
      if (e.type === "expense") row.Gastos += Number(e.amount);
      else row.Entradas += Number(e.amount);
    }
    return [...map.values()];
  }, [entries]);

  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      if (e.type !== "expense") continue;
      map.set(e.category, (map.get(e.category) ?? 0) + Number(e.amount));
    }
    return [...map.entries()]
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [entries]);

  async function remove(id: string) {
    const { error } = await supabase.from("entries").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível excluir");
      return;
    }
    toast.success("Lançamento excluído");
    queryClient.invalidateQueries({ queryKey: ["entries"] });
  }


  if (!profileLoaded) return <div className="min-h-screen" />;

  if (!unlocked) {
    return (
      <PinGate
        hasPin={hasPin}
        onSignOut={handleSignOut}
        onUnlocked={() => {
          sessionStorage.setItem(PIN_KEY, "1");
          setHasPin(true);
          setUnlocked(true);
        }}
      />
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">
            Dravix
          </p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            {name ? `Olá, ${name.split(" ")[0]}` : "Diário Financeiro"}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button
            variant="brand"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus /> Novo lançamento
          </Button>
          <Button variant="outline" size="icon" onClick={handleSignOut} aria-label="Sair">
            <LogOut />
          </Button>
        </div>
      </header>

      <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Gasto hoje", value: totals.day, icon: TrendingDown },
          { label: "Gasto no mês", value: totals.month, icon: TrendingDown },
          { label: "Gasto no ano", value: totals.year, icon: TrendingDown },
          { label: "Entradas no mês", value: totals.incomeMonth, icon: TrendingUp },
        ].map((c) => (
          <div key={c.label} className="surface-card p-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {c.label}
              </p>
              <c.icon className="h-4 w-4 text-primary" />
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight">{brl(c.value)}</p>
          </div>
        ))}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-5">
        <div className="surface-card p-6 lg:col-span-3">
          <h2 className="text-lg font-bold">Evolução mensal</h2>
          <div className="mt-5 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} width={48} />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.3 }}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--foreground)",
                  }}
                  formatter={(v: number) => brl(v)}
                />
                <Bar dataKey="Gastos" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Entradas" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-6 lg:col-span-2">
          <h2 className="text-lg font-bold">Gastos por categoria</h2>
          {byCategory.length === 0 ? (
            <p className="mt-6 text-sm font-medium text-muted-foreground">
              Nenhum gasto registrado ainda.
            </p>
          ) : (
            <div className="mt-5 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90}>
                    {byCategory.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      border: "1px solid var(--border)",
                      borderRadius: 12,
                      color: "var(--foreground)",
                    }}
                    formatter={(v: number) => brl(v)}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      <section className="surface-card mt-6 p-6">
        <h2 className="text-lg font-bold">Lançamentos</h2>
        {entries.length === 0 ? (
          <p className="mt-6 text-sm font-medium text-muted-foreground">
            Registre sua primeira entrada ou gasto para começar.
          </p>
        ) : (
          <ul className="mt-5 divide-y divide-border">
            {entries.map((e) => (
              <li key={e.id} className="flex items-center gap-4 py-4">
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
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Editar"
                    onClick={() => {
                      setEditing(e);
                      setDialogOpen(true);
                    }}
                  >
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Excluir"
                    onClick={() => remove(e.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <EntryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        entry={editing}
        onSaved={() => queryClient.invalidateQueries({ queryKey: ["entries"] })}
      />
    </main>
  );
}
