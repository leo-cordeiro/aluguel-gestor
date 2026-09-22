import { createFileRoute } from "@tanstack/react-router";
import { TransferDetail } from "@/components/rental-ui";
export const Route = createFileRoute("/transfers/$ownerId")({
  head: () => ({
    meta: [
      { title: "Repasse de Mariana Silva — Locatto" },
      { name: "description", content: "Demonstrativo financeiro detalhado do repasse." },
      { property: "og:title", content: "Repasse de Mariana Silva — Locatto" },
      { property: "og:description", content: "Demonstrativo financeiro detalhado do repasse." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TransferDetail,
});
