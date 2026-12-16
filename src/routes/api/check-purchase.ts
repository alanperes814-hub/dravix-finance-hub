import { createFileRoute } from "@tanstack/react-router";

// Legacy Kiwify purchase verification is intentionally disabled.
// Numa currently uses authenticated Free access; billing will be added later via Stripe.
export const Route = createFileRoute("/api/check-purchase")({
  server: {
    handlers: {
      POST: async () => Response.json(
        { error: "LEGACY_BILLING_DISABLED", message: "Verificação de compras desativada." },
        { status: 410, headers: { "Cache-Control": "no-store" } },
      ),
    },
  },
});
