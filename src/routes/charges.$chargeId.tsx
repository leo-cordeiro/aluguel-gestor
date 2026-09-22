import { createFileRoute } from "@tanstack/react-router";
import { ChargeDetail } from "@/components/rental-ui";
export const Route = createFileRoute("/charges/$chargeId")({
  head: () => ({
    meta: [
      { title: "Cobrança #92831 — Locatto" },
      { name: "description", content: "Composição e conciliação da cobrança de aluguel." },
      { property: "og:title", content: "Cobrança #92831 — Locatto" },
      { property: "og:description", content: "Composição e conciliação da cobrança de aluguel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ChargeDetail,
});
