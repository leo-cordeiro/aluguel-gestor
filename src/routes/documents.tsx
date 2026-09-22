import { createFileRoute } from "@tanstack/react-router";
import { GenericPage } from "@/components/rental-ui";
export const Route = createFileRoute("/documents")({
  head: () => ({
    meta: [
      { title: "Documentos — Locatto" },
      { name: "description", content: "Organize contratos, laudos, autorizações e comprovantes." },
      { property: "og:title", content: "Documentos — Locatto" },
      {
        property: "og:description",
        content: "Organize contratos, laudos, autorizações e comprovantes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <GenericPage kind="documents" />,
});
