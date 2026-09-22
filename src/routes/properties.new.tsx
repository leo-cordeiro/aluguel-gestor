import { createFileRoute } from "@tanstack/react-router";
import { NewProperty } from "@/components/rental-ui";
export const Route = createFileRoute("/properties/new")({
  head: () => ({
    meta: [
      { title: "Novo imóvel — Locatto" },
      {
        name: "description",
        content: "Cadastre um imóvel com proprietário e configuração de locação.",
      },
      { property: "og:title", content: "Novo imóvel — Locatto" },
      {
        property: "og:description",
        content: "Cadastre um imóvel com proprietário e configuração de locação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewProperty,
});
