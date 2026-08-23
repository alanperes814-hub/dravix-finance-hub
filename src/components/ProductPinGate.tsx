import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

const API = "https://okdvshuhkqrscpwcmqat.supabase.co/functions/v1/product-pin";
const call = async (body: unknown) => { const r = await fetch(API,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body)}); const d=await r.json().catch(()=>({})); if(!r.ok) throw new Error(d.message||"Não foi possível continuar."); return d; };

export function ProductPinGate({ children }: { children: React.ReactNode }) {
  const [ready,setReady]=useState(false); const [hasPin,setHasPin]=useState(false); const [email,setEmail]=useState(""); const [pin,setPin]=useState(""); const [confirm,setConfirm]=useState(""); const [creating,setCreating]=useState(false);
  useEffect(()=>{(async()=>{const {data}=await supabase.auth.getUser(); const e=data.user?.email?.trim().toLowerCase(); if(!e){setReady(true);return} setEmail(e); try{const s=await call({action:"status",email:e});setHasPin(s.hasPin)}catch{} setReady(true)})()},[]);
  if(!ready)return null;
  const unlocked=sessionStorage.getItem("dravix_pin_unlocked")==="1";
  if(unlocked)return <>{children}</>;
  async function unlock(){try{await call({action:"verify",email,pin});sessionStorage.setItem("dravix_pin_unlocked","1");location.reload()}catch(e){toast.error(e instanceof Error?e.message:"PIN incorreto")}}
  async function create(){if(!/^\d{4}$/.test(pin)||pin!==confirm){toast.error(pin!==confirm?"Os PINs não conferem.":"O PIN precisa ter exatamente 4 dígitos.");return}setCreating(true);try{await call({action:"create",email,pin});sessionStorage.setItem("dravix_pin_unlocked","1");location.reload()}catch(e){toast.error(e instanceof Error?e.message:"Não foi possível criar o PIN")}finally{setCreating(false)}}
  async function forgot(){const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/auth?reset_pin=1"});if(error)toast.error(error.message);else toast.success("Enviamos as instruções de recuperação para seu e-mail.")}
  return <main className="flex min-h-screen items-center justify-center px-5 py-14"><div className="surface-card w-full max-w-md p-8"><div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">🔐</div><h1 className="text-center text-2xl font-extrabold">{hasPin?"Digite sua senha":"Crie sua senha"}</h1><p className="mt-2 text-center text-sm text-muted-foreground">{hasPin?"Use seu PIN de 4 dígitos para acessar o Diário Financeiro.":"Depois da validação da compra, crie um PIN de 4 dígitos. Ele será usado nos próximos acessos."}</p><Input className="mt-6 text-center text-2xl tracking-[0.5em]" inputMode="numeric" maxLength={4} type="password" placeholder="••••" value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,"").slice(0,4))}/>{!hasPin&&<Input className="mt-3 text-center text-2xl tracking-[0.5em]" inputMode="numeric" maxLength={4} type="password" placeholder="Confirme" value={confirm} onChange={e=>setConfirm(e.target.value.replace(/\D/g,"").slice(0,4))}/>}<Button className="mt-4 w-full" size="lg" variant="brand" disabled={creating||pin.length!==4||(!hasPin&&confirm.length!==4)} onClick={hasPin?unlock:create}>{hasPin?"Entrar":"Criar senha"}</Button>{hasPin&&<button className="mt-4 w-full text-sm font-semibold text-primary" onClick={forgot}>Esqueci minha senha</button>}<p className="mt-5 text-center text-xs text-muted-foreground">E-mail: {email}</p></div></main>;
}
