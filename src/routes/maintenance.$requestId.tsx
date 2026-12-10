import { createFileRoute } from "@tanstack/react-router";
import { MaintenanceDetailPage } from "@/components/ops-ui";
export const Route = createFileRoute("/maintenance/$requestId")({
  head: ({ params }) => ({
    meta: [
      { title: `Chamado #${params.requestId} — Locatto` },
      { name: "description", content: "Triagem, orçamentos, aprovação e execução da manutenção." },
    ],
  }),
  component: RequestRoute,
});
function RequestRoute() {
  const { requestId } = Route.useParams();
  return <MaintenanceDetailPage requestId={requestId} />;
}
