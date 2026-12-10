import { createFileRoute, Outlet } from "@tanstack/react-router";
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
  component: Outlet,
});
