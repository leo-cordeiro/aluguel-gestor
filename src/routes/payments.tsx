import { createFileRoute } from "@tanstack/react-router";
import { ListingPage } from "@/components/rental-ui";
export const Route = createFileRoute("/payments")({
  head: () => ({
    meta: [
      { title: "Pagamentos — Locatto" },
      { name: "description", content: "Conciliação de pagamentos da carteira de locações." },
      { property: "og:title", content: "Pagamentos — Locatto" },
      { property: "og:description", content: "Conciliação de pagamentos da carteira de locações." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ListingPage type="payments" />,
});
