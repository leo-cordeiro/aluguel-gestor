import { createFileRoute } from "@tanstack/react-router";
import { TransferDetailPage } from "@/components/transfers-ui";
export const Route = createFileRoute("/transfers/$ownerId")({
  head: () => ({
    meta: [
      { title: "Demonstrativo do proprietário — Locatto" },
      { name: "description", content: "Demonstrativo financeiro detalhado do repasse." },
      { property: "og:title", content: "Demonstrativo do proprietário — Locatto" },
      { property: "og:description", content: "Demonstrativo financeiro detalhado do repasse." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OwnerTransfer,
});

function OwnerTransfer() {
  const { ownerId } = Route.useParams();
  return <TransferDetailPage ownerId={ownerId} />;
}
