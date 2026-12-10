import { createFileRoute } from "@tanstack/react-router";
import { MaintenancePage } from "@/components/ops-ui";
export const Route = createFileRoute("/maintenance/")({
  component: MaintenancePage,
});
