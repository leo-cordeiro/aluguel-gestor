import { createFileRoute } from "@tanstack/react-router";
import { ListingPage } from "@/components/rental-ui";
export const Route = createFileRoute("/maintenance")({
  head: () => ({
    meta: [
      { title: "Manutenções — Locatto" },
      { name: "description", content: "Solicitações, orçamentos e aprovações de manutenção." },
      { property: "og:title", content: "Manutenções — Locatto" },
      {
        property: "og:description",
        content: "Solicitações, orçamentos e aprovações de manutenção.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ListingPage type="maintenance" />,
});
