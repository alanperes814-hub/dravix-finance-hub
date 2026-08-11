import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ShieldCheck, LineChart, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Diário Financeiro Dravix — Controle diário de gastos" },
      {
        name: "description",
        content:
          "Registre entradas e gastos, acompanhe totais do dia, mês e ano e proteja tudo com um PIN de 4 dígitos.",
      },
      { property: "og:title", content: "Diário Financeiro Dravix" },
      {
        property: "og:description",
        content: "Registre entradas e gastos e acompanhe seus totais com segurança por PIN.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/diario", replace: true });
      else setChecking(false);
    });
  }, [navigate]);

  if (checking) return <div className="min-h-screen" />;

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-20 text-center">
      <span className="rounded-full border border-border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">
        Dravix
      </span>
      <h1 className="mt-8 text-5xl font-extrabold leading-[1.05] sm:text-7xl">
        <span className="text-gradient-brand">Diário Financeiro</span>
      </h1>
      <p className="mt-6 max-w-xl text-lg font-medium text-muted-foreground">
        Registre cada entrada e cada gasto, veja quanto saiu no dia, no mês e no ano — e mantenha
        tudo trancado com um PIN de 4 dígitos.
      </p>

      <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg" variant="brand">
          <Link to="/auth">Criar minha conta</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link to="/auth" search={{ mode: "login" }}>
            Já tenho conta
          </Link>
        </Button>
      </div>

      <div className="mt-16 grid w-full gap-4 sm:grid-cols-3">
        {[
          { icon: Wallet, title: "Lançamentos", text: "Valor, categoria, descrição e data." },
          { icon: LineChart, title: "Evolução", text: "Gráficos por mês e por categoria." },
          { icon: ShieldCheck, title: "PIN de acesso", text: "Cadeado a cada nova sessão." },
        ].map((f) => (
          <div key={f.title} className="surface-card p-6 text-left">
            <f.icon className="h-6 w-6 text-primary" />
            <h2 className="mt-4 text-lg font-bold">{f.title}</h2>
            <p className="mt-1 text-sm font-medium text-muted-foreground">{f.text}</p>
          </div>
        ))}
      </div>
    </main>
  );
}
