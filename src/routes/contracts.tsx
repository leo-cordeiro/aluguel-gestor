import { createFileRoute } from "@tanstack/react-router";
import { ListingPage } from "@/components/rental-ui";
export const Route = createFileRoute("/contracts")({
  head: () => ({
    meta: [
      { title: "Contratos — Locatto" },
      { name: "description", content: "Gestão de vigências, reajustes e renovações de contratos." },
      { property: "og:title", content: "Contratos — Locatto" },
      {
        property: "og:description",
        content: "Gestão de vigências, reajustes e renovações de contratos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ListingPage type="contracts" />,
});
