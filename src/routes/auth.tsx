import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Diário Financeiro Dravix" },
      { name: "description", content: "Acesse sua conta do Diário Financeiro Dravix ou crie uma em segundos." },
      { property: "og:title", content: "Entrar — Diário Financeiro Dravix" },
      { property: "og:description", content: "Acesse sua conta do Diário Financeiro Dravix ou crie uma em segundos." },
    ],
  }),
  component: AuthPage,
});

const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Informe seu nome").max(80),
  email: z.string().trim().email("E-mail inválido").max(255),
  password: z.string().min(6, "A senha precisa ter ao menos 6 caracteres").max(72),
});

async function hasActivePurchase(email: string) {
  const response = await fetch("/api/check-purchase", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data?.message ?? "Não foi possível validar a compra.");
  return data?.entitled === true;
}

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/diario", replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const parsed = signUpSchema.safeParse({ fullName, email, password });
        if (!parsed.success) {
          toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos");
          return;
        }

        const entitled = await hasActivePurchase(parsed.data.email);
        if (!entitled) {
          toast.error("Esse e-mail não possui uma compra ativa na Kiwify.");
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { full_name: parsed.data.fullName },
          },
        });
        if (error) throw error;
        if (data.session) {
          sessionStorage.setItem("dravix_pin_unlocked", "0");
          navigate({ to: "/diario", replace: true });
        } else {
          toast.success("Conta criada! Confirme seu e-mail para entrar.");
        }
      } else {
        const cleanEmail = email.trim().toLowerCase();
        const entitled = await hasActivePurchase(cleanEmail);
        if (!entitled) {
          toast.error("Esse e-mail não possui uma compra ativa na Kiwify.");
          return;
        }

        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        sessionStorage.setItem("dravix_pin_unlocked", "0");
        navigate({ to: "/diario", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível continuar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-14">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 block text-center text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">
          Dravix
        </Link>
        <div className="surface-card p-8">
          <h1 className="text-3xl font-extrabold">{mode === "login" ? "Entrar" : "Criar conta"}</h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">Use o mesmo e-mail informado na compra.</p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Seu nome completo" maxLength={80} />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail da compra</Label>
              <Input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" maxLength={255} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input id="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" maxLength={72} />
            </div>

            <Button type="submit" variant="brand" size="lg" className="w-full" disabled={loading}>
              {loading ? "Validando..." : mode === "login" ? "Entrar" : "Criar conta"}
            </Button>
          </form>

          <button type="button" onClick={() => setMode(mode === "login" ? "signup" : "login")} className="mt-6 w-full text-center text-sm font-semibold text-primary">
            {mode === "login" ? "Primeiro acesso — criar conta" : "Já tenho conta — entrar"}
          </button>
        </div>
      </div>
    </main>
  );
}
