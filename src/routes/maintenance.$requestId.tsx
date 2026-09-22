import { createFileRoute } from "@tanstack/react-router";
import { AppShell, PageHeader, StatusBadge } from "@/components/rental-ui";
import { Button } from "@/components/ui/button";
export const Route = createFileRoute("/maintenance/$requestId")({
  head: () => ({
    meta: [
      { title: "Manutenção #1284 — Locatto" },
      { name: "description", content: "Detalhes e aprovação da solicitação de manutenção." },
      { property: "og:title", content: "Manutenção #1284 — Locatto" },
      { property: "og:description", content: "Detalhes e aprovação da solicitação de manutenção." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <AppShell>
      <PageHeader title="Manutenção #1284" subtitle="Apartamento 302 · Roberto Almeida">
        <Button variant="outline">Rejeitar</Button>
        <Button>Aprovar orçamento</Button>
      </PageHeader>
      <div className="title-status">
        <StatusBadge>Aguardando aprovação</StatusBadge>
        <span>Aberta em 15 set 2026</span>
      </div>
      <div className="detail-grid">
        <section className="panel">
          <h2>Vazamento na torneira da cozinha</h2>
          <p className="mt-2 text-muted-foreground">
            O registro não fecha completamente e há gotejamento contínuo.
          </p>
          <div className="info-grid mt-5">
            <div className="info">
              <span>Categoria</span>
              <b>Hidráulica</b>
            </div>
            <div className="info">
              <span>Orçamento</span>
              <b>R$ 380</b>
            </div>
            <div className="info">
              <span>Prestador</span>
              <b>HidroMinas Serviços</b>
            </div>
            <div className="info">
              <span>Visita sugerida</span>
              <b>24 set · 14h</b>
            </div>
          </div>
        </section>
        <aside>
          <section className="panel">
            <h2>Linha do tempo</h2>
            <div className="mt-4 space-y-3 text-sm">
              <p>Solicitação recebida</p>
              <p>Gestor entrou em contato</p>
              <p>Prestador designado</p>
              <p>Orçamento recebido</p>
              <b>Aguardando aprovação do proprietário</b>
            </div>
          </section>
        </aside>
      </div>
    </AppShell>
  ),
});
