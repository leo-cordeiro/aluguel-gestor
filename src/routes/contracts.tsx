import { createFileRoute, Outlet } from "@tanstack/react-router";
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
  component: Outlet,
});
