import { createFileRoute } from "@tanstack/react-router";
import { ContractDetailPage } from "@/components/contracts-ui";
export const Route = createFileRoute("/contracts/$contractId")({
  head: ({ params }) => ({
    meta: [
      { title: `Contrato #${params.contractId} — Locatto` },
      {
        name: "description",
        content: "Condições, reajuste, renovação e rescisão do contrato de locação.",
      },
    ],
  }),
  component: ContractRoute,
});
function ContractRoute() {
  const { contractId } = Route.useParams();
  return <ContractDetailPage contractId={contractId} />;
}
