import { createFileRoute } from "@tanstack/react-router";
import { TenantsPage } from "@/components/registry-ui";
export const Route = createFileRoute("/tenants")({
  head: () => ({
    meta: [
      { title: "Inquilinos — Locatto" },
      {
        name: "description",
        content: "Acompanhe contratos, pagamentos e solicitações dos inquilinos.",
      },
      { property: "og:title", content: "Inquilinos — Locatto" },
      {
        property: "og:description",
        content: "Acompanhe contratos, pagamentos e solicitações dos inquilinos.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TenantsPage,
});
