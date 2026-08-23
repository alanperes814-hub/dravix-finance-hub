import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Entrar — Diário Financeiro Dravix" },
    { name: "description", content: "Acesse sua conta do Diário Financeiro Dravix ou crie uma em segundos." },
    { property: "og:title", content: "Entrar — Diário Financeiro Dravix" },
    { property: "og:description", content: "Acesse sua conta do Diário Financeiro Dravix ou crie uma em segundos." },
  ]}),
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
  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "reset">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hash = window.location.hash;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reset") === "1" || hash.includes("type=recovery")) {
      setMode("reset");
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/diario", replace: true });
    });
  }, [navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "forgot") {
        const cleanEmail = email.trim().toLowerCase();
        if (!z.string().email().safeParse(cleanEmail).success) throw new Error("Informe um e-mail válido.");
        const entitled = await hasActivePurchase(cleanEmail);
        if (!entitled) throw new Error("Esse e-mail não possui uma compra ativa na Kiwify.");
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${window.location.origin}/auth?reset=1`,
        });
        if (error) throw error;
        toast.success("Enviamos um link para redefinir sua senha para o seu e-mail.");
        setMode("login");
        return;
      }

      if (mode === "reset") {
        if (newPassword.length < 6) throw new Error("A nova senha precisa ter ao menos 6 caracteres.");
        if (newPassword !== confirmPassword) throw new Error("As senhas não conferem.");
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw error;
        toast.success("Senha alterada com sucesso!");
        setPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setMode("login");
        window.history.replaceState({}, document.title, "/auth");
        return;
      }

      if (mode === "signup") {
        const parsed = signUpSchema.safeParse({ fullName, email, password });
        if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Dados inválidos"); return; }
        const entitled = await hasActivePurchase(parsed.data.email);
        if (!entitled) throw new Error("Esse e-mail não possui uma compra ativa na Kiwify.");
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: { emailRedirectTo: window.location.origin, data: { full_name: parsed.data.fullName } },
        });
        if (error) throw error;
        if (data.session) {
          sessionStorage.setItem("dravix_pin_unlocked", "0");
          navigate({ to: "/diario", replace: true });
        } else toast.success("Conta criada! Confirme seu e-mail para entrar.");
      } else {
        const cleanEmail = email.trim().toLowerCase();
        const entitled = await hasActivePurchase(cleanEmail);
        if (!entitled) throw new Error("Esse e-mail não possui uma compra ativa na Kiwify.");
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) throw error;
        sessionStorage.setItem("dravix_pin_unlocked", "0");
        navigate({ to: "/diario", replace: true });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível continuar");
    } finally { setLoading(false); }
  }

  const title = mode === "signup" ? "Criar conta" : mode === "forgot" ? "Recuperar senha" : mode === "reset" ? "Nova senha" : "Entrar";

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-14">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-8 block text-center text-xs font-semibold uppercase tracking-[0.28em] text-muted-foreground">Dravix</Link>
        <div className="surface-card p-8">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">
            {mode === "forgot" ? "Digite o e-mail da sua compra para receber um link de redefinição." : mode === "reset" ? "Escolha uma nova senha para acessar o Diário Financeiro." : "Use o mesmo e-mail informado na compra."}
          </p>
          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            {mode === "signup" && <div className="space-y-2"><Label htmlFor="name">Nome</Label><Input id="name" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Seu nome completo" maxLength={80}/></div>}
            {(mode === "login" || mode === "signup" || mode === "forgot") && <div className="space-y-2"><Label htmlFor="email">E-mail da compra</Label><Input id="email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="voce@email.com" maxLength={255}/></div>}
            {mode === "signup" && <div className="space-y-2"><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" maxLength={72}/></div>}
            {mode === "login" && <div className="space-y-2"><Label htmlFor="password">Senha</Label><Input id="password" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" maxLength={72}/></div>}
            {mode === "reset" && <><div className="space-y-2"><Label htmlFor="new-password">Nova senha</Label><Input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="••••••••" maxLength={72}/></div><div className="space-y-2"><Label htmlFor="confirm-password">Confirmar nova senha</Label><Input id="confirm-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="••••••••" maxLength={72}/></div></>}
            <Button type="submit" variant="brand" size="lg" className="w-full" disabled={loading}>{loading ? "Aguarde..." : mode === "login" ? "Entrar" : mode === "signup" ? "Criar conta" : mode === "forgot" ? "Enviar link de recuperação" : "Salvar nova senha"}</Button>
          </form>
          {mode === "login" && <button type="button" onClick={()=>setMode("forgot")} className="mt-4 w-full text-center text-sm font-semibold text-primary">Esqueci minha senha</button>}
          {mode === "forgot" && <button type="button" onClick={()=>setMode("login")} className="mt-4 w-full text-center text-sm font-semibold text-primary">Voltar para entrar</button>}
          {mode === "reset" && <button type="button" onClick={()=>setMode("login")} className="mt-4 w-full text-center text-sm font-semibold text-primary">Voltar para entrar</button>}
          {(mode === "login" || mode === "signup") && <button type="button" onClick={()=>setMode(mode === "login" ? "signup" : "login")} className="mt-6 w-full text-center text-sm font-semibold text-primary">{mode === "login" ? "Primeiro acesso — criar conta" : "Já tenho conta — entrar"}</button>}
        </div>
      </div>
    </main>
  );
}
