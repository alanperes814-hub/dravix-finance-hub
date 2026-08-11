import { useEffect, useRef, useState } from "react";
import { KeyRound, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

type Props = {
  hasPin: boolean;
  onUnlocked: () => void;
  onSignOut: () => void;
};

function PinDots({ value }: { value: string }) {
  return (
    <div className="flex justify-center gap-4">
      {[0, 1, 2, 3].map((i) => (
        <span
          key={i}
          className={
            "h-4 w-4 rounded-full transition-all " +
            (i < value.length ? "bg-gradient-brand scale-110" : "bg-secondary")
          }
        />
      ))}
    </div>
  );
}

export function PinGate({ hasPin, onUnlocked, onSignOut }: Props) {
  const [step, setStep] = useState<"create" | "confirm" | "verify" | "reset">(
    hasPin ? "verify" : "create",
  );
  const [value, setValue] = useState("");
  const [first, setFirst] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function confirmPassword() {
    const { data: userData } = await supabase.auth.getUser();
    const email = userData.user?.email;
    if (!email) {
      toast.error("Sessão expirada. Entre novamente.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (error) {
      toast.error("Senha incorreta.");
      return;
    }
    setPassword("");
    setFirst("");
    setValue("");
    setStep("create");
    toast.success("Identidade confirmada. Crie um novo PIN.");
  }


  useEffect(() => {
    inputRef.current?.focus();
  }, [step]);

  useEffect(() => {
    if (step === "reset" || value.length !== 4 || busy) return;
    void submit(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, step]);


  async function submit(pin: string) {
    setBusy(true);
    try {
      if (step === "create") {
        setFirst(pin);
        setValue("");
        setStep("confirm");
        return;
      }
      if (step === "confirm") {
        if (pin !== first) {
          toast.error("Os PINs não conferem. Tente novamente.");
          setFirst("");
          setValue("");
          setStep("create");
          return;
        }
        const { error } = await supabase.rpc("set_pin", { _pin: pin });
        if (error) throw error;
        toast.success("PIN criado com sucesso.");
        onUnlocked();
        return;
      }
      const { data, error } = await supabase.rpc("verify_pin", { _pin: pin });
      if (error) throw error;
      if (data === true) {
        onUnlocked();
      } else {
        toast.error("PIN incorreto.");
        setValue("");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao validar o PIN");
      setValue("");
    } finally {
      setBusy(false);
    }
  }

  const title =
    step === "verify"
      ? "Digite seu PIN"
      : step === "create"
        ? "Crie seu PIN"
        : step === "reset"
          ? "Recuperar acesso"
          : "Confirme seu PIN";

  const subtitle =
    step === "verify"
      ? "Camada extra de segurança do seu Diário Financeiro."
      : step === "create"
        ? "Escolha 4 dígitos que só você sabe."
        : step === "reset"
          ? "Confirme a senha da sua conta para criar um novo PIN."
          : "Repita os 4 dígitos para confirmar.";

  const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-14">
      <div className="w-full max-w-sm text-center">
        <div className="surface-card px-7 py-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-brand glow-ring">
            {step === "verify" ? (
              <Lock className="h-6 w-6 text-primary-foreground" />
            ) : step === "reset" ? (
              <KeyRound className="h-6 w-6 text-primary-foreground" />
            ) : (
              <ShieldCheck className="h-6 w-6 text-primary-foreground" />
            )}
          </div>
          <h1 className="mt-6 text-2xl font-extrabold">{title}</h1>
          <p className="mt-2 text-sm font-medium text-muted-foreground">{subtitle}</p>

          {step === "reset" ? (
            <div className="mt-8 space-y-3 text-left">
              <Input
                type="password"
                autoComplete="current-password"
                placeholder="Senha da conta"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && password.length >= 6) void confirmPassword();
                }}
              />
              <Button
                variant="brand"
                size="lg"
                className="w-full"
                disabled={busy || password.length < 6}
                onClick={() => void confirmPassword()}
              >
                {busy ? "Confirmando..." : "Confirmar senha"}
              </Button>
              <Button
                variant="ghost"
                className="w-full text-muted-foreground"
                onClick={() => {
                  setPassword("");
                  setValue("");
                  setStep("verify");
                }}
              >
                Voltar
              </Button>
            </div>
          ) : (
            <>
              <div className="mt-8">
                <PinDots value={value} />
              </div>

              <input
                ref={inputRef}
                className="sr-only"
                inputMode="numeric"
                value={value}
                onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 4))}
              />

              <div className="mt-9 grid grid-cols-3 gap-3">
                {digits.map((d, i) =>
                  d === "" ? (
                    <span key={i} />
                  ) : (
                    <button
                      key={i}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        setValue((v) => (d === "⌫" ? v.slice(0, -1) : (v + d).slice(0, 4)))
                      }
                      className="h-14 rounded-2xl border border-border bg-card/50 text-xl font-bold transition-all hover:bg-accent active:scale-95 disabled:opacity-50"
                    >
                      {d}
                    </button>
                  ),
                )}
              </div>
            </>
          )}
        </div>

        {step === "verify" && (
          <Button
            variant="ghost"
            className="mt-4 w-full text-muted-foreground"
            onClick={() => {
              setValue("");
              setStep("reset");
            }}
          >
            Esqueci meu PIN
          </Button>
        )}

        <Button variant="ghost" className="mt-2 text-muted-foreground" onClick={onSignOut}>
          Sair da conta
        </Button>

      </div>
    </main>
  );
}
