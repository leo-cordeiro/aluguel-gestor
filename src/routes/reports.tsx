import { createFileRoute } from "@tanstack/react-router";
import { GenericPage } from "@/components/rental-ui";
export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: "Relatórios — Locatto" },
      {
        name: "description",
        content: "Analise o desempenho financeiro e operacional da carteira.",
      },
      { property: "og:title", content: "Relatórios — Locatto" },
      {
        property: "og:description",
        content: "Analise o desempenho financeiro e operacional da carteira.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <GenericPage kind="reports" />,
});
