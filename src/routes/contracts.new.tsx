import { createFileRoute } from "@tanstack/react-router";
import { NewContractPage } from "@/components/contracts-ui";
export const Route = createFileRoute("/contracts/new")({
  head: () => ({ meta: [{ title: "Novo contrato — Locatto" }] }),
  component: NewContractPage,
});
