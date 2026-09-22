import { createFileRoute } from "@tanstack/react-router";
import { GenericPage } from "@/components/rental-ui";
export const Route = createFileRoute("/landlords")({
  head: () => ({
    meta: [
      { title: "Proprietários — Locatto" },
      {
        name: "description",
        content: "Centralize imóveis, receitas e repasses de cada proprietário.",
      },
      { property: "og:title", content: "Proprietários — Locatto" },
      {
        property: "og:description",
        content: "Centralize imóveis, receitas e repasses de cada proprietário.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <GenericPage kind="landlords" />,
});
