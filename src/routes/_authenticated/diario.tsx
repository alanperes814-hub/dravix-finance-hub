import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, LogOut, NotebookPen, Plus, Sparkles, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { PinGate } from "@/components/PinGate";
import { EntryDialog, type EntryRow } from "@/components/EntryDialog";
import { JournalDialog, type JournalRow } from "@/components/JournalDialog";
import { StatusPanel } from "@/components/StatusPanel";
import { QuestBoard } from "@/components/QuestBoard";
import { JournalTab } from "@/components/JournalTab";
import { LedgerTab } from "@/components/LedgerTab";
import { ProgressPanel } from "@/components/ProgressPanel";
import { useGame } from "@/hooks/useGame";
import { monthKey } from "@/lib/finance";

export const Route = createFileRoute("/_authenticated/diario")({
  component: DiarioPage,
  head: () => ({
    meta: [
      { title: "Diário Financeiro | Dravix" },
      {
        name: "description",
        content:
          "Diário de evolução financeira gamificado: suba de nível, complete missões diárias e registre suas reflexões sobre dinheiro.",
      },
      { property: "og:title", content: "Diário Financeiro | Dravix" },
      {
        property: "og:description",
        content: "Suba de nível cuidando do seu dinheiro: status, missões diárias e diário pessoal.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const PIN_KEY = "dravix_pin_unlocked";

function DiarioPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [unlocked, setUnlocked] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [name, setName] = useState("");
  const [tab, setTab] = useState("status");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EntryRow | null>(null);
  const [journalOpen, setJournalOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<JournalRow | null>(null);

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

  const { data: pages = [] } = useQuery({
    queryKey: ["journal"],
    enabled: unlocked,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("journal")
        .select("*")
        .order("entry_date", { ascending: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as JournalRow[];
    },
  });

  const game = useGame(unlocked);
  const counts = { entries: entries.length, journals: pages.length };

  async function handleSignOut() {
    sessionStorage.removeItem(PIN_KEY);
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  const totals = useMemo(() => {
    const iso = new Date().toISOString().slice(0, 10);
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

  async function removeEntry(id: string) {
    const { error } = await supabase.from("entries").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível excluir");
      return;
    }
    toast.success("Lançamento excluído");
    void queryClient.invalidateQueries({ queryKey: ["entries"] });
  }

  async function removePage(id: string) {
    const { error } = await supabase.from("journal").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível excluir");
      return;
    }
    toast.success("Página removida");
    void queryClient.invalidateQueries({ queryKey: ["journal"] });
  }

  useEffect(() => {
    if (tab !== "progresso" || !game.state) return;
    void game.completeQuest("review", counts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, game.state]);

  if (!profileLoaded)
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="system-window px-8 py-10 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.32em] text-primary">
            Dravix · Sistema
          </p>
          <p className="mt-3 animate-pulse text-lg font-extrabold">Sincronizando status...</p>
        </div>
      </main>
    );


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
          <p className="text-[10px] font-extrabold uppercase tracking-[0.45em] text-system">
            Dravix · Sistema
          </p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
            {name ? `Bem-vindo, ${name.split(" ")[0]}` : "Diário de Evolução"}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="brand"
            onClick={() => {
              setEditing(null);
              setDialogOpen(true);
            }}
          >
            <Plus /> Lançamento
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setEditingPage(null);
              setJournalOpen(true);
            }}
          >
            <NotebookPen /> Escrever
          </Button>
          <Button variant="outline" size="icon" onClick={handleSignOut} aria-label="Sair">
            <LogOut />
          </Button>
        </div>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="mt-8">
        <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4">
          <TabsTrigger value="status">
            <Swords className="mr-1.5 h-4 w-4" /> Status
          </TabsTrigger>
          <TabsTrigger value="diario">
            <BookOpen className="mr-1.5 h-4 w-4" /> Diário
          </TabsTrigger>
          <TabsTrigger value="lancamentos">Lançamentos</TabsTrigger>
          <TabsTrigger value="progresso">
            <Sparkles className="mr-1.5 h-4 w-4" /> Progresso
          </TabsTrigger>
        </TabsList>

        <TabsContent value="status" className="mt-6">
          {game.state ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <StatusPanel state={game.state} name={name} />
              <QuestBoard
                doneToday={game.doneToday}
                onComplete={(key) => void game.completeQuest(key, counts)}
              />
            </div>
          ) : (
            <div className="system-window p-10 text-center text-sm font-bold text-muted-foreground">
              Carregando sua ficha...
            </div>
          )}
        </TabsContent>

        <TabsContent value="diario" className="mt-6">
          <JournalTab
            pages={pages}
            onEdit={(p) => {
              setEditingPage(p);
              setJournalOpen(true);
            }}
            onRemove={removePage}
          />
        </TabsContent>

        <TabsContent value="lancamentos" className="mt-6">
          <LedgerTab
            entries={entries}
            totals={totals}
            onEdit={(e) => {
              setEditing(e);
              setDialogOpen(true);
            }}
            onRemove={removeEntry}
          />
        </TabsContent>

        <TabsContent value="progresso" className="mt-6">
          {game.state && (
            <ProgressPanel
              state={game.state}
              unlocked={new Set(game.achievements.map((a) => a.achievement_key))}
              byMonth={byMonth}
            />
          )}
        </TabsContent>
      </Tabs>

      <EntryDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        entry={editing}
        onSaved={(created) => {
          void queryClient.invalidateQueries({ queryKey: ["entries"] });
          if (created) {
            void game.completeQuest("log_today", {
              ...counts,
              entries: counts.entries + 1,
            });
            void game.grant({
              xp: 10,
              attr: "attr_consistencia",
              touchStreak: true,
              counts: { ...counts, entries: counts.entries + 1 },
            });
          }
        }}
      />

      <JournalDialog
        open={journalOpen}
        onOpenChange={setJournalOpen}
        page={editingPage}
        onSaved={(created) => {
          void queryClient.invalidateQueries({ queryKey: ["journal"] });
          if (created) {
            void game.completeQuest("reflect", {
              ...counts,
              journals: counts.journals + 1,
            });
            void game.grant({
              xp: 10,
              attr: "attr_visao",
              touchStreak: true,
              counts: { ...counts, journals: counts.journals + 1 },
            });
          }
        }}
      />
    </main>
  );
}
