import { createFileRoute } from "@tanstack/react-router";

const PURCHASE_ENDPOINT = "https://dravix-member-portal.vercel.app/api/check-purchase";

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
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

          // Use the central Dravix member portal as the single source of truth
          // for purchase entitlement. This avoids requiring the sensitive
          // Supabase service-role key in the Finance app's Vercel environment.
          const response = await fetch(PURCHASE_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email }),
            cache: "no-store",
          });

          const data = await response.json().catch(() => ({}));

          if (!response.ok) {
            console.error("[Access] central purchase validation failed", response.status, data);
            return json(
              { entitled: false, message: data?.message ?? "Não foi possível validar a compra." },
              502,
            );
          }

          return json({ entitled: data?.entitled === true });
        } catch (error) {
          console.error("[Access] unexpected error", error);
          return json({ entitled: false, message: "Não foi possível validar a compra." }, 500);
        }
      },
    },
  },
});
