import { createFileRoute } from "@tanstack/react-router";
import { Dashboard } from "@/components/rental-ui";

// No head() here: the home route inherits title/description/og/twitter from
// __root.tsx, and ships no og:image so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Visão geral — Locatto" },
      {
        name: "description",
        content: "Central de comando da carteira de locações, pagamentos, contratos e repasses.",
      },
      { property: "og:title", content: "Visão geral — Locatto" },
      {
        property: "og:description",
        content: "Central de comando da carteira de locações, pagamentos, contratos e repasses.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});
