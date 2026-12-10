import { createFileRoute } from "@tanstack/react-router";
import { PropertyDetailPage } from "@/components/registry-ui";
export const Route = createFileRoute("/properties/$propertyId")({
  head: () => ({
    meta: [
      { title: "Apartamento 302 — Locatto" },
      { name: "description", content: "Detalhes operacionais e financeiros do imóvel." },
      { property: "og:title", content: "Apartamento 302 — Locatto" },
      { property: "og:description", content: "Detalhes operacionais e financeiros do imóvel." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PropertyRoute,
});
function PropertyRoute() {
  const { propertyId } = Route.useParams();
  return <PropertyDetailPage propertyId={propertyId} />;
}
