import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export const Route = createFileRoute("/api/check-purchase")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = await request.json().catch(() => ({}));
          const email = String(body?.email ?? "").trim().toLowerCase();
          if (!email || !email.includes("@")) {
            return json({ entitled: false, message: "E-mail inválido." }, 400);
          }

          const supabaseUrl = process.env["VITE_SUPABASE_URL"] || process.env["SUPABASE_URL"];
          const serviceRoleKey = process.env["SUPABASE_SERVICE_ROLE_KEY"];
          if (!supabaseUrl || !serviceRoleKey) {
            return json({ entitled: false, message: "Servidor não configurado." }, 500);
          }

          const admin = createClient(supabaseUrl, serviceRoleKey, {
            auth: { autoRefreshToken: false, persistSession: false },
          });

          const { data, error } = await admin
            .from("subscriptions")
            .select("status")
            .ilike("email", email)
            .eq("status", "active")
            .limit(1)
            .maybeSingle();

          if (error) {
            console.error("[Access] subscription lookup failed", error.message);
            return json({ entitled: false, message: "Não foi possível validar a compra." }, 500);
          }

          return json({ entitled: data?.status === "active" });
        } catch (error) {
          console.error("[Access] unexpected error", error);
          return json({ entitled: false, message: "Não foi possível validar a compra." }, 500);
        }
      },
    },
  },
});
