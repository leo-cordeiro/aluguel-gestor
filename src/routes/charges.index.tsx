import { createFileRoute } from "@tanstack/react-router";
import { ChargesPage } from "@/components/billing-ui";
export const Route = createFileRoute("/charges/")({
  component: ChargesPage,
});
