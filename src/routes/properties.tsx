import { createFileRoute, Outlet } from "@tanstack/react-router";
export const Route = createFileRoute("/properties")({
  head: () => ({
    meta: [
      { title: "Imóveis — Locatto" },
      { name: "description", content: "Gestão completa da carteira de imóveis para locação." },
      { property: "og:title", content: "Imóveis — Locatto" },
      {
        property: "og:description",
        content: "Gestão completa da carteira de imóveis para locação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Outlet,
});
