import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export function ProductPinGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [hasPin, setHasPin] = useState(false);
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const { data } = await supabase.auth.getUser();
      const userEmail = data.user?.email?.trim().toLowerCase() ?? "";
      if (mounted) setEmail(userEmail);
      const { data: profile } = userEmail
        ? await supabase.from("profiles").select("pin_hash").eq("id", data.user?.id ?? "").maybeSingle()
        : { data: null };
      if (mounted) setHasPin(Boolean(profile?.pin_hash));
      if (mounted) {
        const recovery = new URLSearchParams(window.location.search).get("reset_pin") === "1";
        setRecovering(recovery);
        setReady(true);
      }
    };
    void init();
    const { data: auth } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && mounted) setRecovering(true);
    });
    return () => {
      mounted = false;
      auth.subscription.unsubscribe();
    };
  }, []);

  if (!ready) return null;
  if (sessionStorage.getItem("dravix_pin_unlocked") === "1" && !recovering) return <>{children}</>;

  async function unlock() {
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("verify_pin", { _pin: pin });
      if (error) throw error;
      if (data !== true) throw new Error("PIN incorreto.");
      sessionStorage.setItem("dravix_pin_unlocked", "1");
      location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível validar o PIN.");
      setPin("");
    } finally {
      setBusy(false);
    }
  }

  async function createOrReset() {
    if (!/^\d{4}$/.test(pin)) return toast.error("A senha precisa ter exatamente 4 dígitos.");
    if (pin !== confirm) return toast.error("As senhas não conferem.");
    setBusy(true);
    try {
      const { error } = await supabase.rpc("set_pin", { _pin: pin });
      if (error) throw error;
      sessionStorage.setItem("dravix_pin_unlocked", "1");
      window.history.replaceState({}, "", window.location.pathname);
      location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a senha.");
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/diario?reset_pin=1`,
    });
    if (error) toast.error(error.message);
    else toast.success("Enviamos o link de recuperação para seu e-mail.");
  }

  const isReset = recovering;
  const isCreate = !hasPin && !isReset;

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-14">
      <div className="surface-card w-full max-w-md p-8">
        <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">🔐</div>
        <h1 className="text-center text-2xl font-extrabold">{isReset ? "Recuperar senha" : isCreate ? "Crie sua senha" : "Digite sua senha"}</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          {isReset ? "Crie uma nova senha de 4 dígitos para voltar a acessar o Diário Financeiro." : isCreate ? "Depois da validação da compra, crie uma senha de 4 dígitos." : "Use sua senha de 4 dígitos para acessar o Diário Financeiro."}
        </p>
        <Input className="mt-6 text-center text-2xl tracking-[0.5em]" inputMode="numeric" maxLength={4} type="password" placeholder="••••" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        {(isCreate || isReset) && <Input className="mt-3 text-center text-2xl tracking-[0.5em]" inputMode="numeric" maxLength={4} type="password" placeholder="Confirme a senha" value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 4))} />}
        <Button className="mt-4 w-full" size="lg" variant="brand" disabled={busy || pin.length !== 4 || ((isCreate || isReset) && confirm.length !== 4)} onClick={isCreate || isReset ? createOrReset : unlock}>
          {isReset ? "Salvar nova senha" : isCreate ? "Criar senha" : "Entrar"}
        </Button>
        {!isReset && !isCreate && <button className="mt-4 w-full text-sm font-semibold text-primary" onClick={forgot}>Recuperar senha</button>}
        <p className="mt-5 text-center text-xs text-muted-foreground">E-mail: {email}</p>
      </div>
    </main>
  );
}
