import { createFileRoute } from "@tanstack/react-router";
import { PropertiesPage } from "@/components/registry-ui";
export const Route = createFileRoute("/properties/")({
  component: PropertiesPage,
});
