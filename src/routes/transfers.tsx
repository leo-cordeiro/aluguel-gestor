import { createFileRoute, Outlet } from "@tanstack/react-router";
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
  component: Outlet,
});
