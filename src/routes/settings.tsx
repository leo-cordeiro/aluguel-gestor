import { createFileRoute } from "@tanstack/react-router";
import { GenericPage } from "@/components/rental-ui";
export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Configurações — Locatto" },
      { name: "description", content: "Gerencie regras, usuários e preferências da imobiliária." },
      { property: "og:title", content: "Configurações — Locatto" },
      {
        property: "og:description",
        content: "Gerencie regras, usuários e preferências da imobiliária.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <GenericPage kind="settings" />,
});
