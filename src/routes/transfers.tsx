import { createFileRoute } from "@tanstack/react-router";
import { ListingPage } from "@/components/rental-ui";
export const Route = createFileRoute("/transfers")({
  head: () => ({
    meta: [
      { title: "Repasses — Locatto" },
      { name: "description", content: "Valores disponíveis e transferidos aos proprietários." },
      { property: "og:title", content: "Repasses — Locatto" },
      {
        property: "og:description",
        content: "Valores disponíveis e transferidos aos proprietários.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ListingPage type="transfers" />,
});
