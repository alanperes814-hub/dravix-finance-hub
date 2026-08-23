import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ProductPinGate } from "@/components/ProductPinGate";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    const email = data.user.email?.trim().toLowerCase();
    if (!email) throw redirect({ to: "/auth" });
    try {
      const response = await fetch("/api/check-purchase", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
        cache: "no-store",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.entitled !== true) {
        await supabase.auth.signOut();
        throw redirect({ to: "/auth" });
      }
    } catch (error) {
      if (error && typeof error === "object" && "isRedirect" in error) throw error;
      console.error("[Access] purchase validation failed", error);
      await supabase.auth.signOut();
      throw redirect({ to: "/auth" });
    }
    return { user: data.user };
  },
  component: () => <ProductPinGate><Outlet /></ProductPinGate>,
});
