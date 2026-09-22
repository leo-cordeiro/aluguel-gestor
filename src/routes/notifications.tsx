import { createFileRoute } from "@tanstack/react-router";
import { GenericPage } from "@/components/rental-ui";
export const Route = createFileRoute("/notifications")({
  head: () => ({
    meta: [
      { title: "Notificações — Locatto" },
      {
        name: "description",
        content: "Prioridades financeiras, contratuais e operacionais da carteira.",
      },
      { property: "og:title", content: "Notificações — Locatto" },
      {
        property: "og:description",
        content: "Prioridades financeiras, contratuais e operacionais da carteira.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <GenericPage kind="notifications" />,
});
