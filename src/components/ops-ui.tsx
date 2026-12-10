// Fluxos de Manutenções, Documentos e Relatórios fiscais.
// Regras em src/lib/ops-rules.ts; dados de demonstração em src/lib/ops-data.ts.
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Download, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AppShell,
  Kpi,
  PageHeader,
  ReportsGrid,
  SectionTitle,
  StatusBadge,
  ToneIcon,
} from "@/components/rental-ui";
import { FormField, NativeSelect, Notes } from "@/components/form-bits";
import { cn } from "@/lib/utils";
import { addDays, formatDate, formatMoney, todayIso } from "@/lib/contract-rules";
import {
  approvalNeed,
  bestQuote,
  dimobDeadline,
  dimobIssues,
  expiryState,
  incomeReport,
  postingFor,
  responsibleFor,
  signatureState,
  slaState,
  stageLabel,
  toCsv,
  urgencyLabel,
  type Cause,
  type DimobRow,
  type MaintenanceStage,
  type MonthRecord,
  type Urgency,
} from "@/lib/ops-rules";
import { setOps, templates, updateRequest, useOps, type MaintenanceRequest } from "@/lib/ops-data";
import { useRegistry } from "@/lib/registry-data";
import { useContracts } from "@/lib/contracts-data";

function toCents(value: string): number {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function download(name: string, csv: string) {
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

const causeLabel: Record<Cause, string> = {
  desgaste: "Desgaste natural",
  estrutural: "Problema estrutural",
  "vicio-anterior": "Defeito anterior à locação",
  "mau-uso": "Dano por mau uso",
  "nao-sei": "Ainda não sabemos",
};

const responsibleLabel = {
  proprietario: "Proprietário",
  inquilino: "Inquilino",
  "a-definir": "A definir",
};

/** Menor limite entre os proprietários do imóvel: o mais restritivo vale. */
function useLimitFor(propertyId: string): number {
  const { properties, owners } = useRegistry();
  const p = properties.find((x) => x.id === propertyId);
  const limits = (p?.owners ?? []).map(
    (o) => owners.find((x) => x.id === o.ownerId)?.spendLimitCents ?? 0,
  );
  return limits.length ? Math.min(...limits) : 0;
}

// ---------- manutenções ----------

const groups: Array<[string, string, MaintenanceStage[]]> = [
  ["abertos", "Abertos", ["triagem", "orcamento"]],
  ["aprovacao", "Aguardando proprietário", ["aprovacao"]],
  ["andamento", "Em andamento", ["agendamento", "execucao", "lancamento"]],
  ["concluidos", "Concluídos", ["concluido", "recusado"]],
];

export function MaintenancePage() {
  const { requests } = useOps();
  const today = todayIso();
  const [tab, setTab] = useState("abertos");
  const [newOpen, setNewOpen] = useState(false);
  const stages = groups.find((g) => g[0] === tab)?.[2] ?? [];
  const list = requests.filter((r) => stages.includes(r.stage));
  const late = requests.filter(
    (r) =>
      !["concluido", "recusado"].includes(r.stage) &&
      slaState({ openedIso: r.openedIso, urgency: r.urgency, todayIso: today }).late,
  ).length;

  return (
    <AppShell>
      <PageHeader
        title="Manutenções"
        subtitle="Da solicitação ao lançamento no repasse ou no boleto."
      >
        <Button onClick={() => setNewOpen(true)}>
          <Plus />
          Novo chamado
        </Button>
      </PageHeader>
      <section className="kpi-grid">
        <Kpi
          label="Abertos"
          value={String(requests.filter((r) => ["triagem", "orcamento"].includes(r.stage)).length)}
        />
        <Kpi
          label="Aguardando proprietário"
          value={String(requests.filter((r) => r.stage === "aprovacao").length)}
        />
        <Kpi
          label="Em andamento"
          value={String(
            requests.filter((r) => ["agendamento", "execucao", "lancamento"].includes(r.stage))
              .length,
          )}
        />
        <Kpi
          label="Fora do prazo"
          value={String(late)}
          {...(late ? { tone: "danger" as const } : {})}
        />
      </section>
      <div className="tabs" role="tablist" aria-label="Etapas dos chamados">
        {groups.map(([key, label, st]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
            <span className="tab-count">{requests.filter((r) => st.includes(r.stage)).length}</span>
          </button>
        ))}
      </div>
      <div className="data-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Chamado</th>
                <th>Imóvel</th>
                <th>Urgência</th>
                <th>Quem paga</th>
                <th>Prazo</th>
                <th>Etapa</th>
              </tr>
            </thead>
            <tbody>
              {list.map((r) => {
                const sla = slaState({
                  openedIso: r.openedIso,
                  urgency: r.urgency,
                  todayIso: today,
                  closedIso: r.closedIso,
                });
                return (
                  <tr key={r.id}>
                    <td>
                      <Link
                        className="row-link"
                        to="/maintenance/$requestId"
                        params={{ requestId: r.id }}
                      >
                        <b>
                          #{r.id} · {r.category}
                        </b>
                      </Link>
                      <small>{r.description}</small>
                    </td>
                    <td>
                      {r.property}
                      <small>{r.tenant}</small>
                    </td>
                    <td>{urgencyLabel[r.urgency]}</td>
                    <td>{responsibleLabel[responsibleFor(r.cause)]}</td>
                    <td>
                      {r.closedIso ? (
                        <span className="muted">Encerrado em {formatDate(r.closedIso)}</span>
                      ) : (
                        <>
                          <StatusBadge>{sla.late ? "Atrasado" : "Em dia"}</StatusBadge>
                          <small>até {formatDate(sla.dueIso)}</small>
                        </>
                      )}
                    </td>
                    <td>
                      <StatusBadge>{stageLabel[r.stage]}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {list.length === 0 && (
            <div className="search-empty">
              <Check />
              <b>Nenhum chamado nesta etapa</b>
            </div>
          )}
        </div>
      </div>
      {newOpen && <NewRequestDialog onClose={() => setNewOpen(false)} />}
    </AppShell>
  );
}

function NewRequestDialog({ onClose }: { onClose: () => void }) {
  const { properties, tenants } = useRegistry();
  const [propertyId, setPropertyId] = useState(properties[0]?.id ?? "");
  const [category, setCategory] = useState("Hidráulica");
  const [urgency, setUrgency] = useState<Urgency>("normal");
  const [cause, setCause] = useState<Cause>("nao-sei");
  const [description, setDescription] = useState("");
  const p = properties.find((x) => x.id === propertyId);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Novo chamado de manutenção</DialogTitle>
          <DialogDescription>
            Registre o problema; a triagem define quem paga e se precisa de aprovação.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Imóvel">
            <NativeSelect label="Imóvel" value={propertyId} onChange={setPropertyId}>
              {properties.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Categoria">
            <NativeSelect label="Categoria" value={category} onChange={setCategory}>
              {[
                "Hidráulica",
                "Elétrica",
                "Ar-condicionado",
                "Pintura",
                "Estrutural",
                "Serralheria",
                "Eletrodoméstico",
              ].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Urgência"
            hint="Emergência: vazamento grave, falta de energia, risco à segurança."
          >
            <NativeSelect
              label="Urgência"
              value={urgency}
              onChange={(v) => setUrgency(v as Urgency)}
            >
              {(Object.keys(urgencyLabel) as Urgency[]).map((u) => (
                <option key={u} value={u}>
                  {urgencyLabel[u]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField
            label="Causa provável"
            hint={`Quem paga: ${responsibleLabel[responsibleFor(cause)]}`}
          >
            <NativeSelect
              label="Causa provável"
              value={cause}
              onChange={(v) => setCause(v as Cause)}
            >
              {(Object.keys(causeLabel) as Cause[]).map((c) => (
                <option key={c} value={c}>
                  {causeLabel[c]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Descrição">
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="O que aconteceu e onde"
            />
          </FormField>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!description.trim() || !p}
            onClick={() => {
              const id = String(1300 + Math.floor(Math.random() * 600));
              const today = todayIso();
              setOps((s) => ({
                ...s,
                requests: [
                  {
                    id,
                    propertyId,
                    property: p?.name ?? "",
                    tenant: tenants.find((x) => x.id === p?.tenantId)?.name ?? "—",
                    category,
                    description,
                    urgency,
                    openedIso: today,
                    cause,
                    quotes: [],
                    emergency: urgency === "emergencia",
                    stage: "triagem",
                    history: [{ dateIso: today, text: "Chamado aberto pela equipe" }],
                  },
                  ...s.requests,
                ],
              }));
              toast.success(`Chamado #${id} aberto.`);
              onClose();
            }}
          >
            Abrir chamado
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const flow: MaintenanceStage[] = [
  "triagem",
  "orcamento",
  "aprovacao",
  "agendamento",
  "execucao",
  "lancamento",
  "concluido",
];

export function MaintenanceDetailPage({ requestId }: { requestId: string }) {
  const { requests } = useOps();
  const r = requests.find((x) => x.id === requestId);
  const limit = useLimitFor(r?.propertyId ?? "");
  const today = todayIso();
  const [vendor, setVendor] = useState("");
  const [value, setValue] = useState("");
  const [days, setDays] = useState("3");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState(addDays(today, 2));
  const [finalValue, setFinalValue] = useState("");
  const [invoice, setInvoice] = useState("");

  if (!r) {
    return (
      <AppShell>
        <div className="breadcrumb">
          <Link to="/maintenance">
            <ArrowLeft />
            Manutenções
          </Link>
        </div>
        <div className="panel search-empty">
          <Search />
          <b>Chamado #{requestId} não encontrado</b>
        </div>
      </AppShell>
    );
  }

  const responsible = responsibleFor(r.cause);
  const sla = slaState({
    openedIso: r.openedIso,
    urgency: r.urgency,
    todayIso: today,
    closedIso: r.closedIso,
  });
  const chosen = r.quotes.find((q) => q.vendor === r.chosenVendor) ?? bestQuote(r.quotes);
  const log = (text: string, change: (x: MaintenanceRequest) => MaintenanceRequest) =>
    updateRequest(r.id, (x) => ({
      ...change(x),
      history: [{ dateIso: today, text }, ...x.history],
    }));
  const need = chosen
    ? approvalNeed({
        quoteCents: chosen.cents,
        limitCents: limit,
        emergency: r.emergency,
        responsible,
      })
    : "dispensada";
  const idx = flow.indexOf(r.stage);

  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/maintenance">
          <ArrowLeft />
          Manutenções
        </Link>
        <span>/</span>#{r.id}
      </div>
      <PageHeader title={`#${r.id} · ${r.category}`} subtitle={`${r.property} · ${r.tenant}`} />
      <div className="title-status">
        <StatusBadge>{stageLabel[r.stage]}</StatusBadge>
        <span>
          {urgencyLabel[r.urgency]} · aberto em {formatDate(r.openedIso)} · prazo{" "}
          {formatDate(sla.dueIso)}
          {sla.late && !r.closedIso ? " (atrasado)" : ""}
        </span>
      </div>
      <ol className="stage-list" aria-label="Etapas do chamado">
        {flow.map((st, i) => (
          <li
            key={st}
            className={cn(r.stage !== "recusado" && i < idx && "done", st === r.stage && "current")}
          >
            <span>{r.stage !== "recusado" && i < idx ? <Check /> : i + 1}</span>
            {stageLabel[st]}
          </li>
        ))}
      </ol>
      <div className="detail-grid">
        <div>
          <section className="panel">
            <SectionTitle title="Próximo passo" subtitle={r.description} />

            {r.stage === "triagem" && (
              <div className="form-stack">
                <FormField label="Causa" hint="Define quem paga (Lei 8.245, arts. 22 e 23).">
                  <NativeSelect
                    label="Causa"
                    value={r.cause}
                    onChange={(v) => updateRequest(r.id, (x) => ({ ...x, cause: v as Cause }))}
                  >
                    {(Object.keys(causeLabel) as Cause[]).map((c) => (
                      <option key={c} value={c}>
                        {causeLabel[c]}
                      </option>
                    ))}
                  </NativeSelect>
                </FormField>
                <label className="check-line">
                  <Checkbox
                    checked={r.emergency}
                    onCheckedChange={(v) =>
                      updateRequest(r.id, (x) => ({ ...x, emergency: Boolean(v) }))
                    }
                  />
                  <span>
                    É emergência
                    <small>
                      Permite executar acima do limite sem esperar o proprietário, com
                      justificativa.
                    </small>
                  </span>
                </label>
                <Notes
                  tone={responsible === "a-definir" ? "warning" : "info"}
                  items={[
                    `Quem paga: ${responsibleLabel[responsible]}. ${postingFor(responsible)}.`,
                  ]}
                />
                <Button
                  className="self-start"
                  disabled={responsible === "a-definir"}
                  onClick={() =>
                    log(
                      `Triagem: ${causeLabel[r.cause].toLowerCase()}; paga o ${responsibleLabel[responsible].toLowerCase()}`,
                      (x) => ({ ...x, stage: "orcamento" }),
                    )
                  }
                >
                  Confirmar triagem
                  <ArrowRight />
                </Button>
              </div>
            )}

            {r.stage === "orcamento" && (
              <div className="form-stack">
                {r.quotes.length > 0 && (
                  <div className="choice-list" role="radiogroup" aria-label="Orçamentos">
                    {r.quotes.map((q) => (
                      <label
                        className={cn("choice", chosen?.vendor === q.vendor && "selected")}
                        key={q.vendor}
                      >
                        <input
                          type="radio"
                          name="orcamento"
                          checked={chosen?.vendor === q.vendor}
                          onChange={() =>
                            updateRequest(r.id, (x) => ({ ...x, chosenVendor: q.vendor }))
                          }
                        />
                        <span>
                          <b>
                            {q.vendor} · {formatMoney(q.cents)}
                          </b>
                          <small>
                            {q.days} dia(s) para executar
                            {bestQuote(r.quotes)?.vendor === q.vendor ? " · menor preço" : ""}
                          </small>
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                <div className="quote-form">
                  <FormField label="Fornecedor">
                    <Input value={vendor} onChange={(e) => setVendor(e.target.value)} />
                  </FormField>
                  <FormField label="Valor (R$)">
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Prazo (dias)">
                    <Input
                      type="number"
                      min="1"
                      value={days}
                      onChange={(e) => setDays(e.target.value)}
                    />
                  </FormField>
                  <Button
                    variant="outline"
                    disabled={!vendor.trim() || toCents(value) <= 0}
                    onClick={() => {
                      updateRequest(r.id, (x) => ({
                        ...x,
                        quotes: [
                          ...x.quotes,
                          { vendor, cents: toCents(value), days: Number(days) || 1 },
                        ],
                      }));
                      setVendor("");
                      setValue("");
                    }}
                  >
                    <Plus />
                    Adicionar orçamento
                  </Button>
                </div>
                {chosen && (
                  <>
                    <Notes
                      tone={need === "dispensada" ? "info" : "warning"}
                      items={[
                        responsible === "inquilino"
                          ? "O inquilino paga: não precisa da aprovação do proprietário."
                          : need === "dispensada"
                            ? `Dentro do limite de ${formatMoney(limit)}: aprovação do proprietário dispensada.`
                            : need === "emergencia"
                              ? `Acima do limite de ${formatMoney(limit)}, mas é emergência: pode executar já, com justificativa, e o proprietário é avisado.`
                              : `Acima do limite de ${formatMoney(limit)}: o proprietário precisa aprovar antes de acionar o fornecedor.`,
                      ]}
                    />
                    {need === "emergencia" && (
                      <FormField label="Justificativa da emergência">
                        <Input
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Ex.: vazamento atingindo o apartamento de baixo"
                        />
                      </FormField>
                    )}
                    <Button
                      className="self-start"
                      disabled={need === "emergencia" && !reason.trim()}
                      onClick={() => {
                        if (need === "necessaria")
                          log(
                            `Orçamento de ${formatMoney(chosen.cents)} (${chosen.vendor}) enviado ao proprietário`,
                            (x) => ({
                              ...x,
                              chosenVendor: chosen.vendor,
                              approvedCents: chosen.cents,
                              stage: "aprovacao",
                              approval: { sentIso: today, reminders: 0 },
                            }),
                          );
                        else
                          log(
                            need === "emergencia"
                              ? `Emergência: ${chosen.vendor} acionado sem aprovação prévia (${reason}); proprietário avisado`
                              : `${chosen.vendor} escolhido; aprovação dispensada`,
                            (x) => ({
                              ...x,
                              chosenVendor: chosen.vendor,
                              approvedCents: chosen.cents,
                              emergencyReason: reason || undefined,
                              stage: "agendamento",
                            }),
                          );
                      }}
                    >
                      {need === "necessaria" ? "Enviar ao proprietário" : "Seguir para agendamento"}
                      <ArrowRight />
                    </Button>
                  </>
                )}
              </div>
            )}

            {r.stage === "aprovacao" && r.approval && (
              <div className="form-stack">
                <Notes
                  tone="warning"
                  items={[
                    `Enviado em ${formatDate(r.approval.sentIso)}: ${chosen?.vendor ?? ""} por ${formatMoney(r.approvedCents ?? 0)}. Aguardando há ${Math.max(0, Math.round((Date.parse(today) - Date.parse(r.approval.sentIso)) / 864e5))} dia(s); ${r.approval.reminders} lembrete(s).`,
                  ]}
                />
                <div className="exit-actions">
                  <Button
                    onClick={() =>
                      log("Proprietário aprovou o orçamento", (x) => ({
                        ...x,
                        stage: "agendamento",
                      }))
                    }
                  >
                    Registrar aprovação
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      log("Lembrete enviado ao proprietário", (x) => ({
                        ...x,
                        approval: x.approval
                          ? { ...x.approval, reminders: x.approval.reminders + 1 }
                          : x.approval,
                      }));
                      toast.success("Lembrete enviado por e-mail e WhatsApp.");
                    }}
                  >
                    Enviar lembrete
                  </Button>
                  <Button
                    variant="outline"
                    className="danger-outline"
                    onClick={() =>
                      log("Proprietário recusou o orçamento", (x) => ({ ...x, stage: "recusado" }))
                    }
                  >
                    Registrar recusa
                  </Button>
                </div>
              </div>
            )}

            {r.stage === "recusado" && (
              <div className="form-stack">
                <Notes
                  tone="danger"
                  items={[
                    "O proprietário recusou. Reparos necessários continuam sendo obrigação dele (art. 22): busque outro orçamento ou registre a decisão por escrito.",
                  ]}
                />
                <Button
                  className="self-start"
                  variant="outline"
                  onClick={() =>
                    log("Chamado reaberto para novo orçamento", (x) => ({
                      ...x,
                      stage: "orcamento",
                      chosenVendor: undefined,
                    }))
                  }
                >
                  Reabrir com novo orçamento
                </Button>
              </div>
            )}

            {r.stage === "agendamento" && (
              <div className="form-stack">
                <FormField label="Data combinada com o inquilino">
                  <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
                </FormField>
                <Button
                  className="self-start"
                  onClick={() =>
                    log(`Visita agendada para ${formatDate(date)}`, (x) => ({
                      ...x,
                      scheduledIso: date,
                      stage: "execucao",
                    }))
                  }
                >
                  Confirmar agendamento
                  <ArrowRight />
                </Button>
              </div>
            )}

            {r.stage === "execucao" && (
              <div className="form-stack">
                <div className="form-grid">
                  <FormField
                    label="Valor final (R$)"
                    hint={`Aprovado: ${formatMoney(r.approvedCents ?? 0)}`}
                  >
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={finalValue}
                      onChange={(e) => setFinalValue(e.target.value)}
                    />
                  </FormField>
                  <FormField label="Nota fiscal">
                    <Input value={invoice} onChange={(e) => setInvoice(e.target.value)} />
                  </FormField>
                </div>
                {toCents(finalValue) > Math.round((r.approvedCents ?? 0) * 1.1) &&
                  responsible === "proprietario" &&
                  toCents(finalValue) > limit && (
                    <Notes
                      tone="warning"
                      items={[
                        "Valor final mais de 10% acima do aprovado: peça nova aprovação ao proprietário antes de lançar.",
                      ]}
                    />
                  )}
                <Button
                  className="self-start"
                  disabled={toCents(finalValue) <= 0 || !invoice.trim()}
                  onClick={() => {
                    const over =
                      toCents(finalValue) > Math.round((r.approvedCents ?? 0) * 1.1) &&
                      responsible === "proprietario" &&
                      toCents(finalValue) > limit;
                    if (over)
                      log(
                        `Valor final de ${formatMoney(toCents(finalValue))} enviado para nova aprovação`,
                        (x) => ({
                          ...x,
                          approvedCents: toCents(finalValue),
                          finalCents: toCents(finalValue),
                          invoice,
                          stage: "aprovacao",
                          approval: { sentIso: today, reminders: 0 },
                        }),
                      );
                    else
                      log(
                        `Serviço concluído: ${formatMoney(toCents(finalValue))}, ${invoice}`,
                        (x) => ({
                          ...x,
                          finalCents: toCents(finalValue),
                          invoice,
                          stage: "lancamento",
                        }),
                      );
                  }}
                >
                  {toCents(finalValue) > Math.round((r.approvedCents ?? 0) * 1.1) &&
                  responsible === "proprietario" &&
                  toCents(finalValue) > limit
                    ? "Enviar para nova aprovação"
                    : "Concluir serviço"}
                  <ArrowRight />
                </Button>
              </div>
            )}

            {r.stage === "lancamento" && (
              <div className="form-stack">
                <Notes
                  tone="info"
                  items={[`${postingFor(responsible)}: ${formatMoney(r.finalCents ?? 0)}.`]}
                />
                <Button
                  className="self-start"
                  onClick={() =>
                    log(`${postingFor(responsible)} lançado`, (x) => ({
                      ...x,
                      stage: "concluido",
                      closedIso: today,
                    }))
                  }
                >
                  Lançar e encerrar
                </Button>
              </div>
            )}

            {r.stage === "concluido" && (
              <Notes
                tone="info"
                items={[
                  `Encerrado em ${formatDate(r.closedIso ?? today)}. ${postingFor(responsible)}: ${formatMoney(r.finalCents ?? 0)}.`,
                ]}
              />
            )}
          </section>
          <section className="panel timeline">
            <SectionTitle title="Histórico" />
            {r.history.map((h, i) => (
              <div className="timeline-row" key={`${h.dateIso}-${i}`}>
                <span className={i === 0 ? "active" : ""} />
                <div>
                  <small>{formatDate(h.dateIso)}</small>
                  <b>{h.text}</b>
                </div>
              </div>
            ))}
          </section>
        </div>
        <aside>
          <section className="panel">
            <SectionTitle title="Resumo" />
            <div className="info">
              <span>Causa</span>
              <b>{causeLabel[r.cause]}</b>
            </div>
            <div className="info">
              <span>Quem paga</span>
              <b>{responsibleLabel[responsible]}</b>
            </div>
            <div className="info">
              <span>Limite sem consulta</span>
              <b>{formatMoney(limit)}</b>
            </div>
            <div className="info">
              <span>Fornecedor</span>
              <b>{r.chosenVendor ?? "—"}</b>
            </div>
            <div className="info">
              <span>Valor</span>
              <b>
                {r.finalCents
                  ? formatMoney(r.finalCents)
                  : r.approvedCents
                    ? formatMoney(r.approvedCents)
                    : "—"}
              </b>
            </div>
            <Link
              className="row-link"
              to="/properties/$propertyId"
              params={{ propertyId: r.propertyId }}
            >
              Ver imóvel
            </Link>
          </section>
        </aside>
      </div>
    </AppShell>
  );
}

// ---------- documentos ----------

const signatureLabel = {
  rascunho: "Rascunho",
  aguardando: "Aguardando assinaturas",
  parcial: "Assinatura parcial",
  assinado: "Assinado",
};
const expiryLabel = { vencido: "Vencido", "vence-em-breve": "Vence em breve", "em-dia": "Em dia" };

export function DocumentsPage() {
  const { documents, expiries } = useOps();
  const contracts = useContracts();
  const today = todayIso();
  const [tab, setTab] = useState<"docs" | "modelos" | "vencimentos">("docs");
  const [openDoc, setOpenDoc] = useState<string | null>(null);
  const [template, setTemplate] = useState<string | null>(null);
  const [contractId, setContractId] = useState(contracts[0]?.id ?? "");
  const doc = documents.find((d) => d.id === openDoc);
  const expAlerts = expiries.filter((e) => expiryState(e.expiresIso, today) !== "em-dia").length;

  return (
    <AppShell>
      <PageHeader
        title="Documentos"
        subtitle="Modelos, assinaturas por signatário e vencimentos."
      />
      <div className="tabs" role="tablist" aria-label="Documentos">
        {(
          [
            ["docs", "Documentos", documents.length],
            ["modelos", "Modelos", templates.length],
            ["vencimentos", "Vencimentos", expAlerts],
          ] as const
        ).map(([key, label, count]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
            <span className="tab-count">{count}</span>
          </button>
        ))}
      </div>

      {tab === "docs" && (
        <div className="data-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Referência</th>
                  <th>Assinaturas</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => {
                  const st = signatureState(d.signers, Boolean(d.sentIso));
                  const signed = d.signers.filter((s) => s.signedIso).length;
                  return (
                    <tr key={d.id}>
                      <td>
                        <button className="row-link link-button" onClick={() => setOpenDoc(d.id)}>
                          <b>{d.name}</b>
                        </button>
                        <small>
                          {d.kind}
                          {d.sentIso ? ` · enviado em ${formatDate(d.sentIso)}` : " · não enviado"}
                        </small>
                      </td>
                      <td>{d.reference}</td>
                      <td>
                        {d.signers.length === 0 ? (
                          <span className="muted">Só aviso, sem assinatura</span>
                        ) : (
                          `${signed} de ${d.signers.length}`
                        )}
                      </td>
                      <td>
                        {d.signers.length === 0 ? (
                          <StatusBadge>Concluído</StatusBadge>
                        ) : (
                          <StatusBadge>{signatureLabel[st]}</StatusBadge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "modelos" && (
        <div className="template-grid">
          {templates.map((tp) => (
            <section className="panel template-card" key={tp.id}>
              <b>{tp.name}</b>
              <p>{tp.hint}</p>
              <Button variant="outline" size="sm" onClick={() => setTemplate(tp.id)}>
                Gerar a partir de um contrato
              </Button>
            </section>
          ))}
        </div>
      )}

      {tab === "vencimentos" && (
        <div className="data-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Referência</th>
                  <th>Vencimento</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {[...expiries]
                  .sort((a, b) => (a.expiresIso < b.expiresIso ? -1 : 1))
                  .map((e) => (
                    <tr key={e.item + e.reference}>
                      <td>
                        <b>{e.item}</b>
                      </td>
                      <td>{e.reference}</td>
                      <td>{formatDate(e.expiresIso)}</td>
                      <td>
                        <StatusBadge>{expiryLabel[expiryState(e.expiresIso, today)]}</StatusBadge>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {doc && (
        <Dialog open onOpenChange={(v) => !v && setOpenDoc(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{doc.name}</DialogTitle>
              <DialogDescription>
                {doc.reference} ·{" "}
                {signatureLabel[signatureState(doc.signers, Boolean(doc.sentIso))]}. O documento só
                vale depois de todas as assinaturas.
              </DialogDescription>
            </DialogHeader>
            <div className="signer-list">
              {doc.signers.length === 0 && (
                <p className="muted">Documento informativo, sem assinatura.</p>
              )}
              {doc.signers.map((s, i) => (
                <div key={s.name}>
                  <span>
                    {s.name} · {s.role}
                    {s.signedIso && ` · assinou em ${formatDate(s.signedIso)}`}
                  </span>
                  {s.signedIso ? (
                    <StatusBadge>Assinada</StatusBadge>
                  ) : doc.sentIso ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setOps((st) => ({
                          ...st,
                          documents: st.documents.map((d) =>
                            d.id === doc.id
                              ? {
                                  ...d,
                                  signers: d.signers.map((x, j) =>
                                    j === i ? { ...x, signedIso: today } : x,
                                  ),
                                }
                              : d,
                          ),
                        }))
                      }
                    >
                      Registrar assinatura
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
            <DialogFooter>
              {!doc.sentIso && doc.signers.length > 0 && (
                <Button
                  onClick={() => {
                    setOps((st) => ({
                      ...st,
                      documents: st.documents.map((d) =>
                        d.id === doc.id ? { ...d, sentIso: today } : d,
                      ),
                    }));
                    toast.success("Enviado para assinatura.");
                  }}
                >
                  Enviar para assinatura
                </Button>
              )}
              {doc.sentIso && doc.signers.some((s) => !s.signedIso) && (
                <Button
                  variant="outline"
                  onClick={() => toast.success("Lembrete enviado a quem ainda não assinou.")}
                >
                  Lembrar pendentes
                </Button>
              )}
              <Button variant="outline" onClick={() => setOpenDoc(null)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {template && (
        <Dialog open onOpenChange={(v) => !v && setTemplate(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{templates.find((x) => x.id === template)?.name}</DialogTitle>
              <DialogDescription>
                Os dados vêm do contrato; quem precisa assinar é preenchido automaticamente.
              </DialogDescription>
            </DialogHeader>
            <FormField label="Contrato">
              <NativeSelect label="Contrato" value={contractId} onChange={setContractId}>
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} · {c.property}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <DialogFooter>
              <Button variant="outline" onClick={() => setTemplate(null)}>
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  const c = contracts.find((x) => x.id === contractId);
                  const tp = templates.find((x) => x.id === template);
                  if (!c || !tp) return;
                  const needsSign = !["reajuste", "notificacao"].includes(tp.id);
                  setOps((st) => ({
                    ...st,
                    documents: [
                      {
                        id: `d${Date.now()}`,
                        name: `${tp.name} · #${c.id}`,
                        kind: tp.name,
                        reference: c.property,
                        sentIso: undefined,
                        signers: needsSign
                          ? [
                              ...c.tenants.map((x) => ({ name: x.name, role: "Inquilino" })),
                              ...c.owners.map((x) => ({ name: x.name, role: "Proprietário" })),
                            ]
                          : [],
                      },
                      ...st.documents,
                    ],
                  }));
                  toast.success("Documento gerado como rascunho. Revise e envie para assinatura.");
                  setTemplate(null);
                  setTab("docs");
                }}
              >
                Gerar rascunho
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </AppShell>
  );
}

// ---------- relatórios fiscais ----------

function useFiscal(year: number) {
  const { owners, properties, tenants } = useRegistry();
  const contracts = useContracts();
  const records: Record<string, MonthRecord[]> = {};
  const dimob: DimobRow[] = [];
  for (const p of properties) {
    const c = contracts.find((x) => x.id === p.contractId);
    if (!c) continue;
    const startYear = Number(c.startIso.slice(0, 4));
    if (startYear > year) continue;
    const firstMonth = startYear === year ? Number(c.startIso.slice(5, 7)) : 1;
    const tenant = tenants.find((x) => x.id === p.tenantId);
    for (const o of p.owners) {
      const owner = owners.find((x) => x.id === o.ownerId);
      if (!owner) continue;
      const gross = Math.round((p.rentCents * o.share) / 100);
      const fee = Math.round((gross * owner.adminFeePct) / 100);
      const list = (records[owner.id] ??= []);
      let g = 0;
      let f = 0;
      for (let m = firstMonth; m <= 12; m++) {
        const prev = list.find((x) => x.month === m);
        if (prev) {
          prev.grossCents += gross;
          prev.feeCents += fee;
        } else list.push({ month: m, grossCents: gross, feeCents: fee, withheldCents: 0 });
        g += gross;
        f += fee;
      }
      // Demonstração: um repasse de dezembro da Sala 603 ficou retido por atraso do inquilino.
      const paidOut = g - f - (tenant?.payment === "Atrasado" ? gross - fee : 0);
      dimob.push({
        contractId: c.id,
        ownerName: owner.name,
        ownerDoc: owner.doc,
        tenantName: tenant?.name ?? c.tenants[0]?.name ?? "",
        tenantDoc: tenant?.doc ?? c.tenants[0]?.doc ?? "",
        propertyAddress: p.address,
        share: o.share,
        declaredGrossCents: g,
        declaredFeeCents: f,
        paidOutCents: paidOut,
      });
    }
  }
  return { owners, records, dimob };
}

export function ReportsPage() {
  // Até fevereiro, o foco é o ano anterior (prazo da DIMOB); depois, o ano corrente.
  const today = todayIso();
  const year = Number(today.slice(0, 4)) - (Number(today.slice(5, 7)) <= 2 ? 1 : 0);
  const { owners, records, dimob } = useFiscal(year);
  const fullest = [...owners].sort(
    (a, b) =>
      incomeReport(records[b.id] ?? []).totalGrossCents -
      incomeReport(records[a.id] ?? []).totalGrossCents,
  )[0];
  const [ownerId, setOwnerId] = useState(fullest?.id ?? owners[0]?.id ?? "");
  const owner = owners.find((o) => o.id === ownerId);
  const report = incomeReport(records[ownerId] ?? []);
  const issues = dimobIssues(dimob);
  const blocking = issues.filter((i) => i.severity === "bloqueia");
  const months = [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez",
  ];

  return (
    <AppShell>
      <PageHeader
        title="Relatórios"
        subtitle="Indicadores da carteira e obrigações fiscais do ano."
      />
      <section className="panel fiscal-panel">
        <SectionTitle
          title={`Informe de rendimentos ${year}`}
          subtitle="Aluguéis recebidos em nome do proprietário, taxa de administração e valor repassado"
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                download(
                  `informe-${year}-${ownerId}.csv`,
                  toCsv(
                    [
                      "Mês",
                      "Aluguel bruto",
                      "Taxa de administração",
                      "IR retido",
                      "Líquido repassado",
                    ],
                    report.months.map((m) => [
                      months[m.month - 1] ?? "",
                      m.grossCents / 100,
                      m.feeCents / 100,
                      m.withheldCents / 100,
                      m.netCents / 100,
                    ]),
                  ),
                )
              }
            >
              <Download />
              Baixar CSV
            </Button>
          }
        />
        <FormField label="Proprietário">
          <NativeSelect label="Proprietário" value={ownerId} onChange={setOwnerId}>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <div className="table-scroll">
          <table className="compact">
            <thead>
              <tr>
                <th>Mês</th>
                <th>Aluguel bruto</th>
                <th>Taxa de adm.</th>
                <th>Líquido repassado</th>
              </tr>
            </thead>
            <tbody>
              {report.months.map((m) => (
                <tr key={m.month}>
                  <td>{months[m.month - 1]}</td>
                  <td>{formatMoney(m.grossCents)}</td>
                  <td>{formatMoney(m.feeCents)}</td>
                  <td>{formatMoney(m.netCents)}</td>
                </tr>
              ))}
              <tr className="total-row">
                <td>Total</td>
                <td>{formatMoney(report.totalGrossCents)}</td>
                <td>{formatMoney(report.totalFeeCents)}</td>
                <td>{formatMoney(report.totalNetCents)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="panel-note">
          {owner?.type === "PJ"
            ? "Proprietário pessoa jurídica: o aluguel entra na receita da empresa."
            : "Use na declaração anual; a taxa de administração paga à imobiliária pode ser deduzida. Se o inquilino for empresa, o IR retido vem do informe dela."}{" "}
          Valores de demonstração.
        </p>
      </section>

      <section className="panel fiscal-panel">
        <SectionTitle
          title={`Conferência da DIMOB ${year}`}
          subtitle={`Prazo de entrega: ${formatDate(dimobDeadline(year))} (último dia útil de fevereiro), pelo programa da Receita Federal`}
          action={
            <Button
              size="sm"
              disabled={blocking.length > 0}
              onClick={() =>
                download(
                  `dimob-${year}.csv`,
                  toCsv(
                    [
                      "Contrato",
                      "Proprietário",
                      "CPF/CNPJ proprietário",
                      "Inquilino",
                      "CPF/CNPJ inquilino",
                      "Endereço",
                      "Participação %",
                      "Aluguel no ano",
                      "Comissão no ano",
                    ],
                    dimob.map((d) => [
                      d.contractId,
                      d.ownerName,
                      d.ownerDoc,
                      d.tenantName,
                      d.tenantDoc,
                      d.propertyAddress,
                      d.share,
                      d.declaredGrossCents / 100,
                      d.declaredFeeCents / 100,
                    ]),
                  ),
                )
              }
            >
              <Download />
              Exportar dados
            </Button>
          }
        />
        {issues.length === 0 ? (
          <Notes
            tone="info"
            items={["Nenhuma divergência: os dados estão prontos para exportar."]}
          />
        ) : (
          <>
            <Notes
              tone={blocking.length ? "danger" : "warning"}
              items={[
                blocking.length
                  ? `${blocking.length} pendência(s) impedem a exportação.`
                  : `${issues.length} ponto(s) de atenção; a exportação está liberada.`,
              ]}
            />
            <div className="table-scroll">
              <table className="compact">
                <thead>
                  <tr>
                    <th>Contrato</th>
                    <th>Gravidade</th>
                    <th>O que conferir</th>
                  </tr>
                </thead>
                <tbody>
                  {issues.map((i, k) => (
                    <tr key={k}>
                      <td>
                        <Link
                          className="row-link"
                          to="/contracts/$contractId"
                          params={{ contractId: i.contractId }}
                        >
                          #{i.contractId}
                        </Link>
                      </td>
                      <td>
                        <span className="attention-count">
                          <ToneIcon tone={i.severity === "bloqueia" ? "danger" : "warning"} />
                          {i.severity === "bloqueia" ? "Bloqueia" : "Atenção"}
                        </span>
                      </td>
                      <td>{i.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="panel-note">
          {dimob.length} linhas (uma por contrato e proprietário). Na fase com banco, os valores vêm
          dos recebimentos e repasses reais.
        </p>
      </section>

      <SectionTitle title="Indicadores" />
      <ReportsGrid />
    </AppShell>
  );
}
