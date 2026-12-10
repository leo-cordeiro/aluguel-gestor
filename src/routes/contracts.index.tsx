import { createFileRoute } from "@tanstack/react-router";
import { ContractsPage } from "@/components/contracts-ui";
export const Route = createFileRoute("/contracts/")({
  component: ContractsPage,
});
