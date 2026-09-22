import { createFileRoute } from "@tanstack/react-router";
import { ContractDetail } from "@/components/rental-ui";
export const Route = createFileRoute("/contracts/$contractId")({
  head: () => ({
    meta: [
      { title: "Contrato #48291 — Locatto" },
      { name: "description", content: "Condições, eventos e renovação do contrato de locação." },
      { property: "og:title", content: "Contrato #48291 — Locatto" },
      {
        property: "og:description",
        content: "Condições, eventos e renovação do contrato de locação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContractDetail,
});
