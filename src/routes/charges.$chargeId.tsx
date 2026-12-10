import { createFileRoute } from "@tanstack/react-router";
import { ChargeDetailPage } from "@/components/billing-ui";
export const Route = createFileRoute("/charges/$chargeId")({
  head: ({ params }) => ({
    meta: [
      { title: `Cobrança #${params.chargeId} — Locatto` },
      { name: "description", content: "Composição, encargos, régua de cobrança e acordos." },
    ],
  }),
  component: ChargeRoute,
});
function ChargeRoute() {
  const { chargeId } = Route.useParams();
  return <ChargeDetailPage chargeId={chargeId} />;
}
