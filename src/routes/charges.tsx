import { createFileRoute } from "@tanstack/react-router";
import { ListingPage } from "@/components/rental-ui";
export const Route = createFileRoute("/charges")({
  head: () => ({
    meta: [
      { title: "Cobranças — Locatto" },
      { name: "description", content: "Controle de cobranças previstas, recebidas e vencidas." },
      { property: "og:title", content: "Cobranças — Locatto" },
      {
        property: "og:description",
        content: "Controle de cobranças previstas, recebidas e vencidas.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ListingPage type="charges" />,
});
