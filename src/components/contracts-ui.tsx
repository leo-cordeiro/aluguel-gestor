// Fluxos de Contratos: lista com filas de trabalho, assistente de novo contrato,
// reajuste anual, renovação e rescisão com acerto final.
// Regras em src/lib/contract-rules.ts; dados de demonstração em src/lib/contracts-data.ts.
import { Link, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, Check, Plus, Search, Trash2, Undo2 } from "lucide-react";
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
  DetailSection,
  Kpi,
  PageHeader,
  SectionTitle,
  StatusBadge,
  Stepper,
  ToneIcon,
} from "@/components/rental-ui";
import { cn } from "@/lib/utils";
import {
  addDays,
  addMonths,
  contractAlerts,
  contractPhase,
  daysBetween,
  draftWarnings,
  formatDate,
  formatMoney,
  formatMonth,
  formatPct,
  guaranteeLabel,
  indexWindow,
  nextAnniversary,
  readjustRent,
  terminationSettlement,
  todayIso,
  validateDraft,
  type ContractDraft,
  type ContractKind,
  type GuaranteeType,
  type IndexName,
  type ReadjustDecision,
} from "@/lib/contract-rules";
import {
  addContract,
  demoIndexSeries,
  updateContract,
  useContracts,
  type Contract,
  type Intent,
} from "@/lib/contracts-data";

// ---------- utilidades de tela ----------

const RENEWAL_WINDOW_DAYS = 90;

function statusOf(c: Contract, today: string): string {
  if (c.pendingSigners.length > 0) return "Aguardando assinaturas";
  const phase = contractPhase({
    endIso: c.endIso,
    noticeIso: c.notice?.noticeIso,
    closed: c.closed,
    todayIso: today,
    renewalWindowDays: RENEWAL_WINDOW_DAYS,
  });
  return {
    vigente: "Ativo",
    renovacao: "Renovação próxima",
    "prazo-indeterminado": "Prazo indeterminado",
    "aviso-de-saida": "Aviso de saída",
    encerrado: "Encerrado",
  }[phase];
}

/** Aniversário do contrato no mês corrente, se houver. */
function anniversaryThisMonth(c: Contract, today: string): string | null {
  if (c.closed) return null;
  if (c.startIso.slice(5, 7) !== today.slice(5, 7)) return null;
  if (c.startIso.slice(0, 4) >= today.slice(0, 4)) return null;
  const years = Number(today.slice(0, 4)) - Number(c.startIso.slice(0, 4));
  return addMonths(c.startIso, 12 * years);
}

function alertsOf(c: Contract, today: string) {
  const anniversary = anniversaryThisMonth(c, today);
  return contractAlerts({
    kind: c.kind,
    startIso: c.startIso,
    endIso: c.endIso,
    todayIso: today,
    guarantee: c.guarantee,
    guarantorStatus: c.guarantor?.status,
    guarantorNoticeIso: c.guarantor?.noticeIso,
    pendingSigners: c.pendingSigners,
    accumulatedIndexAtAnniversary:
      anniversary && !c.lastReadjust
        ? demoIndexSeries[c.index].reduce((a, r) => a * (1 + r), 1) - 1
        : undefined,
    forSale: c.forSale,
  });
}

function reais(cents: number): string {
  return (cents / 100).toFixed(2);
}

function toCents(value: string): number {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function NativeSelect({
  value,
  onChange,
  children,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  children: ReactNode;
  label: string;
}) {
  return (
    <select
      className="native-select"
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      {children}
    </select>
  );
}

function FormField({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string | undefined;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small className="field-hint">{hint}</small>}
    </label>
  );
}

function Notes({ items, tone }: { items: string[]; tone: "danger" | "warning" | "info" }) {
  if (items.length === 0) return null;
  return (
    <ul
      className={cn("rule-notes", `rule-notes-${tone}`)}
      role={tone === "danger" ? "alert" : undefined}
    >
      {items.map((t) => (
        <li key={t}>
          <ToneIcon tone={tone} />
          {t}
        </li>
      ))}
    </ul>
  );
}

const intentLabel: Record<Intent, string> = {
  renovar: "Quer renovar",
  sair: "Não vai renovar",
  "sem-resposta": "Sem resposta",
};

// ---------- lista ----------

type TabKey = "todos" | "reajustes" | "renovacoes" | "encerramentos";

export function ContractsPage() {
  const contracts = useContracts();
  const today = todayIso();
  const [tab, setTab] = useState<TabKey>("todos");
  const [query, setQuery] = useState("");

  const readjustQueue = contracts.filter((c) => anniversaryThisMonth(c, today));
  const renewals = contracts.filter((c) =>
    ["Renovação próxima", "Prazo indeterminado"].includes(statusOf(c, today)),
  );
  const exits = contracts.filter((c) => c.notice && !c.closed);
  const pendingReadjust = readjustQueue.filter((c) => !c.lastReadjust).length;

  const tabs: Array<[TabKey, string, number | null]> = [
    ["todos", "Todos", null],
    ["reajustes", "Reajustes do mês", pendingReadjust],
    ["renovacoes", "Renovações", renewals.length],
    ["encerramentos", "Encerramentos", exits.length],
  ];

  const filtered = contracts.filter((c) =>
    [c.id, c.property, ...c.tenants.map((t) => t.name), ...c.owners.map((o) => o.name)]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );

  return (
    <AppShell>
      <PageHeader
        title="Contratos de locação"
        subtitle="Acompanhe vigências, reajustes, renovações e encerramentos."
      >
        <Button asChild>
          <Link to="/contracts/new">
            <Plus />
            Novo contrato
          </Link>
        </Button>
      </PageHeader>
      <section className="kpi-grid">
        <Kpi label="Contratos ativos" value={String(contracts.filter((c) => !c.closed).length)} />
        <Kpi label="Reajustes pendentes no mês" value={String(pendingReadjust)} />
        <Kpi
          label={`Renovações em ${RENEWAL_WINDOW_DAYS} dias ou vencidos`}
          value={String(renewals.length)}
        />
        <Kpi label="Avisos de saída" value={String(exits.length)} />
      </section>
      <div className="tabs" role="tablist" aria-label="Filas de contratos">
        {tabs.map(([key, label, count]) => (
          <button
            key={key}
            role="tab"
            aria-selected={tab === key}
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
          >
            {label}
            {count !== null && <span className="tab-count">{count}</span>}
          </button>
        ))}
      </div>

      {tab === "todos" && (
        <>
          <div className="toolbar">
            <div className="table-search">
              <Search
                aria-hidden
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                className="pl-9"
                aria-label="Buscar contratos"
                placeholder="Buscar por contrato, imóvel, inquilino ou proprietário"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
          <div className="data-panel">
            <div className="desktop-table">
              <table>
                <thead>
                  <tr>
                    <th>Contrato</th>
                    <th>Imóvel</th>
                    <th>Inquilino</th>
                    <th>Aluguel</th>
                    <th>Vigência</th>
                    <th>Status</th>
                    <th>Pontos de atenção</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((c) => {
                    const alerts = alertsOf(c, today).filter((a) => a.tone !== "info");
                    const first = alerts[0];
                    return (
                      <tr key={c.id}>
                        <td>
                          <Link
                            className="row-link"
                            to="/contracts/$contractId"
                            params={{ contractId: c.id }}
                          >
                            <b>#{c.id}</b>
                          </Link>
                          <small>{c.kind === "comercial" ? "Comercial" : "Residencial"}</small>
                        </td>
                        <td>{c.property}</td>
                        <td>{c.tenants.map((t) => t.name).join(", ")}</td>
                        <td>
                          <b>{formatMoney(c.rentCents)}</b>
                        </td>
                        <td>
                          {formatDate(c.startIso)}
                          <small>até {formatDate(c.endIso)}</small>
                        </td>
                        <td>
                          <StatusBadge>{statusOf(c, today)}</StatusBadge>
                        </td>
                        <td>
                          {!first ? (
                            <span className="muted">Nenhum</span>
                          ) : (
                            <span className="attention-count">
                              <ToneIcon tone={first.tone} />
                              {first.title}
                              {alerts.length > 1 && ` +${alerts.length - 1}`}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filtered.length === 0 && (
                <div className="search-empty">
                  <Search />
                  <b>Nenhum contrato encontrado</b>
                </div>
              )}
            </div>
            <div className="mobile-cards">
              {filtered.map((c) => (
                <Link
                  className="record-card"
                  key={c.id}
                  to="/contracts/$contractId"
                  params={{ contractId: c.id }}
                >
                  <div>
                    <b>
                      #{c.id} · {c.property}
                    </b>
                    <StatusBadge>{statusOf(c, today)}</StatusBadge>
                  </div>
                  <p>{c.tenants.map((t) => t.name).join(", ")}</p>
                  <div>
                    <span>{formatMoney(c.rentCents)}</span>
                    <small>até {formatDate(c.endIso)}</small>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </>
      )}
      {tab === "reajustes" && <ReadjustQueue contracts={readjustQueue} today={today} />}
      {tab === "renovacoes" && <RenewalQueue contracts={renewals} today={today} />}
      {tab === "encerramentos" && <ExitQueue contracts={exits} today={today} />}
    </AppShell>
  );
}

// ---------- fila de reajuste ----------

interface RowDecision {
  decision: ReadjustDecision;
  negotiated: string;
}

function ReadjustQueue({ contracts, today }: { contracts: Contract[]; today: string }) {
  const [decisions, setDecisions] = useState<Record<string, RowDecision>>({});
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);

  const rows = contracts.map((c) => {
    const anniversary = anniversaryThisMonth(c, today) as string;
    const window = indexWindow(anniversary);
    const d = decisions[c.id];
    let result: ReturnType<typeof readjustRent> | null = null;
    let error = "";
    try {
      result = readjustRent({
        rentCents: c.lastReadjust ? c.lastReadjust.fromCents : c.rentCents,
        monthlyRates: demoIndexSeries[c.index],
        keepOnNegative: c.keepOnNegative,
        decision: d?.decision,
        negotiatedCents: d ? toCents(d.negotiated) : undefined,
      });
    } catch (e) {
      error = (e as Error).message;
    }
    return { c, anniversary, window, result, error, decision: d };
  });
  const open = rows.filter((r) => !r.c.lastReadjust);
  const chosen = open.filter((r) => selected.includes(r.c.id) && r.result);

  const apply = () => {
    chosen.forEach(({ c, result }) => {
      if (!result) return;
      updateContract(c.id, (x) => ({
        ...x,
        rentCents: result.newRentCents,
        lastReadjust: {
          dateIso: today,
          pct: result.newRentCents / x.rentCents - 1,
          decision: result.decision,
          fromCents: x.rentCents,
        },
        history: [
          {
            dateIso: today,
            text:
              result.decision === "manter"
                ? `Reajuste anual: valor mantido em ${formatMoney(x.rentCents)} (${result.note})`
                : `Reajuste anual: ${formatMoney(x.rentCents)} → ${formatMoney(result.newRentCents)}`,
          },
          ...x.history,
        ],
      }));
    });
    toast.success(
      `${chosen.length} reajuste(s) aplicado(s). Cartas enviadas aos inquilinos e aviso aos proprietários.`,
    );
    setSelected([]);
    setConfirm(false);
  };

  if (rows.length === 0) {
    return (
      <div className="panel search-empty">
        <Check />
        <b>Nenhum contrato faz aniversário este mês</b>
      </div>
    );
  }

  return (
    <>
      <div className="queue-intro">
        <p>
          Contratos com aniversário em <b>{formatMonth(today)}</b>. O reajuste usa o acumulado dos
          12 meses encerrados no mês anterior, porque o índice do mês ainda não saiu. Revise cada
          linha antes de aplicar.
        </p>
        <Button disabled={chosen.length === 0} onClick={() => setConfirm(true)}>
          <Check />
          Aplicar selecionados{chosen.length ? ` (${chosen.length})` : ""}
        </Button>
      </div>
      <p className="demo-note">
        Série de índices de demonstração. Na fase com banco, os índices oficiais (FGV e IBGE) serão
        importados.
      </p>
      <div className="data-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>
                  <Checkbox
                    aria-label="Selecionar todos os reajustes pendentes"
                    checked={open.length > 0 && open.every((r) => selected.includes(r.c.id))}
                    onCheckedChange={(v) => setSelected(v ? open.map((r) => r.c.id) : [])}
                  />
                </th>
                <th>Contrato</th>
                <th>Aniversário</th>
                <th>Índice acumulado</th>
                <th>Aluguel atual</th>
                <th>Decisão</th>
                <th>Novo aluguel</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, anniversary, window, result, error, decision }) => {
                const done = Boolean(c.lastReadjust);
                const negative = (result?.accumulated ?? 0) < 0;
                const current = done && c.lastReadjust ? c.lastReadjust.fromCents : c.rentCents;
                return (
                  <tr key={c.id}>
                    <td>
                      <Checkbox
                        aria-label={`Selecionar contrato ${c.id}`}
                        disabled={done}
                        checked={selected.includes(c.id)}
                        onCheckedChange={(v) =>
                          setSelected((s) => (v ? [...s, c.id] : s.filter((x) => x !== c.id)))
                        }
                      />
                    </td>
                    <td>
                      <Link
                        className="row-link"
                        to="/contracts/$contractId"
                        params={{ contractId: c.id }}
                      >
                        <b>#{c.id}</b>
                      </Link>
                      <small>
                        {c.property} · {c.tenants[0]?.name ?? ""}
                      </small>
                    </td>
                    <td>{formatDate(anniversary)}</td>
                    <td>
                      <b className={negative ? "text-info" : undefined}>
                        {c.index} {result ? formatPct(result.accumulated) : "—"}
                      </b>
                      <small>
                        {formatMonth(window.from)} a {formatMonth(window.to)}
                      </small>
                    </td>
                    <td>{formatMoney(current)}</td>
                    <td>
                      {done ? (
                        <StatusBadge>
                          {c.lastReadjust?.decision === "manter"
                            ? "Valor mantido"
                            : "Reajuste aplicado"}
                        </StatusBadge>
                      ) : (
                        <div className="decision-cell">
                          <NativeSelect
                            label={`Decisão do contrato ${c.id}`}
                            value={decision?.decision ?? result?.decision ?? "indice"}
                            onChange={(v) =>
                              setDecisions((s) => ({
                                ...s,
                                [c.id]: {
                                  decision: v as ReadjustDecision,
                                  negotiated: s[c.id]?.negotiated ?? "",
                                },
                              }))
                            }
                          >
                            <option value="indice">Aplicar índice</option>
                            <option value="manter">Manter valor</option>
                            <option value="negociado">Valor negociado</option>
                          </NativeSelect>
                          {(decision?.decision ?? result?.decision) === "negociado" && (
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              aria-label={`Valor negociado do contrato ${c.id}`}
                              placeholder="R$"
                              value={decision?.negotiated ?? ""}
                              onChange={(e) =>
                                setDecisions((s) => ({
                                  ...s,
                                  [c.id]: { decision: "negociado", negotiated: e.target.value },
                                }))
                              }
                            />
                          )}
                          {negative &&
                            c.keepOnNegative &&
                            (decision?.decision ?? result?.decision) === "manter" && (
                              <small>Contrato prevê manter o valor com índice negativo.</small>
                            )}
                        </div>
                      )}
                    </td>
                    <td>
                      {error ? (
                        <small className="text-danger">{error}</small>
                      ) : (
                        <>
                          <b>
                            {formatMoney(done ? c.rentCents : (result?.newRentCents ?? current))}
                          </b>
                          {!done && result && result.newRentCents !== current && (
                            <small>
                              {result.newRentCents > current ? "+" : "−"}
                              {formatMoney(Math.abs(result.newRentCents - current))} por mês
                            </small>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Aplicar {chosen.length} reajuste(s)?</DialogTitle>
            <DialogDescription>
              Os novos valores passam a valer a partir da próxima cobrança. Cada inquilino recebe a
              carta de reajuste e cada proprietário, o aviso.
            </DialogDescription>
          </DialogHeader>
          <div className="statement">
            {chosen.map(({ c, result }) => (
              <div className="statement-line" key={c.id}>
                <span>
                  #{c.id} · {c.property}
                </span>
                <b>
                  {formatMoney(c.rentCents)} → {formatMoney(result?.newRentCents ?? c.rentCents)}
                </b>
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Cancelar
            </Button>
            <Button onClick={apply}>Confirmar reajustes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ---------- filas de renovação e encerramento ----------

function RenewalQueue({ contracts, today }: { contracts: Contract[]; today: string }) {
  if (contracts.length === 0)
    return (
      <div className="panel search-empty">
        <Check />
        <b>Nenhum contrato perto do fim</b>
      </div>
    );
  return (
    <div className="data-panel">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Contrato</th>
              <th>Término</th>
              <th>Proprietário</th>
              <th>Inquilino</th>
              <th>Próximo passo</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((c) => {
              const days = daysBetween(today, c.endIso);
              const owner = c.renewal?.ownerIntent ?? "sem-resposta";
              const tenant = c.renewal?.tenantIntent ?? "sem-resposta";
              const next =
                days < 0
                  ? "Propor aditivo ou formalizar prazo indeterminado"
                  : owner === "sair"
                    ? "Notificar o inquilino da não renovação"
                    : tenant === "sair"
                      ? "Registrar aviso de saída"
                      : owner === "renovar" && tenant === "renovar"
                        ? "Enviar proposta de renovação"
                        : "Cobrar resposta das partes";
              return (
                <tr key={c.id}>
                  <td>
                    <Link
                      className="row-link"
                      to="/contracts/$contractId"
                      params={{ contractId: c.id }}
                    >
                      <b>#{c.id}</b>
                    </Link>
                    <small>{c.property}</small>
                  </td>
                  <td>
                    {formatDate(c.endIso)}
                    <small>{days < 0 ? `vencido há ${-days} dias` : `em ${days} dias`}</small>
                  </td>
                  <td>{intentLabel[owner]}</td>
                  <td>{intentLabel[tenant]}</td>
                  <td className="action-cell">{next}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const stageLabel = {
  aviso: "Aviso registrado",
  vistoria: "Vistoria de saída",
  chaves: "Entrega das chaves",
  acerto: "Acerto final",
} as const;

function ExitQueue({ contracts, today }: { contracts: Contract[]; today: string }) {
  if (contracts.length === 0)
    return (
      <div className="panel search-empty">
        <Check />
        <b>Nenhum aviso de saída em andamento</b>
      </div>
    );
  return (
    <div className="data-panel">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Contrato</th>
              <th>Aviso</th>
              <th>Saída prevista</th>
              <th>Etapa</th>
              <th>Acerto estimado</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((c) => {
              const s = settlementOf(c);
              return (
                <tr key={c.id}>
                  <td>
                    <Link
                      className="row-link"
                      to="/contracts/$contractId"
                      params={{ contractId: c.id }}
                    >
                      <b>#{c.id}</b>
                    </Link>
                    <small>{c.property}</small>
                  </td>
                  <td>{c.notice ? formatDate(c.notice.noticeIso) : "—"}</td>
                  <td>
                    {c.notice ? formatDate(c.notice.moveOutIso) : "—"}
                    {c.notice && <small>em {daysBetween(today, c.notice.moveOutIso)} dias</small>}
                  </td>
                  <td>{c.notice ? stageLabel[c.notice.stage] : "—"}</td>
                  <td>
                    {s ? (
                      <>
                        <b>{formatMoney(Math.abs(s.totalCents))}</b>
                        <small>
                          {s.direction === "devolver-ao-inquilino"
                            ? "a devolver ao inquilino"
                            : "a receber"}
                          {s.penaltyWaived && " · multa dispensada"}
                        </small>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function settlementOf(c: Contract) {
  if (!c.notice) return null;
  try {
    const s = terminationSettlement({
      rentCents: c.rentCents,
      penaltyRents: c.notice.waivedByAgreement ? 0 : c.penaltyRents,
      startIso: c.termStartIso ?? c.startIso,
      endIso: c.endIso,
      noticeIso: c.notice.noticeIso,
      moveOutIso: c.notice.moveOutIso,
      employerTransfer: c.notice.employerTransfer,
      openDebtsCents: c.openDebtsCents,
      repairsCents: c.notice.repairsCents,
      depositCents: c.depositCents,
    });
    return s;
  } catch {
    return null;
  }
}

// ---------- detalhe ----------

export function ContractDetailPage({ contractId }: { contractId: string }) {
  const contracts = useContracts();
  const c = contracts.find((x) => x.id === contractId);
  const today = todayIso();
  const [dialog, setDialog] = useState<null | "reajuste" | "renovacao" | "saida">(null);

  if (!c) {
    return (
      <AppShell>
        <div className="breadcrumb">
          <Link to="/contracts">
            <ArrowLeft />
            Contratos
          </Link>
        </div>
        <div className="panel search-empty">
          <Search />
          <b>Contrato #{contractId} não encontrado</b>
          <Button asChild variant="outline">
            <Link to="/contracts">Voltar para contratos</Link>
          </Button>
        </div>
      </AppShell>
    );
  }

  const status = statusOf(c, today);
  const alerts = alertsOf(c, today);
  const anniversary = anniversaryThisMonth(c, today);
  const nextReadjust = anniversary ?? nextAnniversary(c.startIso, today);
  const canRenew = ["Renovação próxima", "Prazo indeterminado"].includes(status);
  const addHistory = (text: string) =>
    updateContract(c.id, (x) => ({ ...x, history: [{ dateIso: today, text }, ...x.history] }));

  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/contracts">
          <ArrowLeft />
          Contratos
        </Link>
        <span>/</span>#{c.id}
      </div>
      <PageHeader
        title={`Contrato #${c.id}`}
        subtitle={`${c.property} · ${c.tenants.map((t) => t.name).join(", ")}`}
      >
        {!c.closed && (
          <>
            {anniversary && !c.lastReadjust && (
              <Button variant="outline" onClick={() => setDialog("reajuste")}>
                Reajustar
              </Button>
            )}
            {canRenew && !c.notice && (
              <Button onClick={() => setDialog("renovacao")}>Renovar contrato</Button>
            )}
            {!c.notice && (
              <Button
                variant="outline"
                className="danger-outline"
                onClick={() => setDialog("saida")}
              >
                Registrar aviso de saída
              </Button>
            )}
          </>
        )}
      </PageHeader>
      <div className="title-status">
        <StatusBadge>{status}</StatusBadge>
        <span>
          {c.kind === "comercial" ? "Comercial" : "Residencial"} · vigência de{" "}
          {formatDate(c.startIso)} a {formatDate(c.endIso)}
        </span>
      </div>

      <div className="detail-grid">
        <div>
          {(alerts.length > 0 || c.pendingSigners.length > 0) && (
            <section className="panel contract-alerts" aria-label="Pontos de atenção">
              <SectionTitle
                title="Pontos de atenção"
                subtitle="O que precisa de decisão neste contrato"
              />
              {alerts.map((a) => (
                <div className={cn("alert-row", `alert-${a.tone}`)} key={a.title}>
                  <ToneIcon tone={a.tone} />
                  <div>
                    <b>{a.title}</b>
                    <p>{a.detail}</p>
                    {a.title === "Garantia precisa ser substituída" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          addHistory(
                            "Inquilino notificado para apresentar nova garantia em 30 dias",
                          );
                          toast.success("Notificação enviada ao inquilino com prazo de 30 dias.");
                        }}
                      >
                        Notificar inquilino
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              {c.pendingAmendment && (
                <div className="alert-row alert-info">
                  <ToneIcon tone="info" />
                  <div>
                    <b>Aditivo de renovação aguardando assinaturas</b>
                    <p>
                      Novo prazo até {formatDate(c.pendingAmendment.endIso)}, aluguel de{" "}
                      {formatMoney(c.pendingAmendment.rentCents)} e garantia{" "}
                      {guaranteeLabel[c.pendingAmendment.guarantee].toLowerCase()}. Entra em vigor
                      na última assinatura.
                    </p>
                  </div>
                </div>
              )}
              {c.pendingSigners.length > 0 && (
                <div className="signer-list">
                  {c.pendingSigners.map((s) => (
                    <div key={s}>
                      <span>{s}</span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          updateContract(c.id, (x) => {
                            const remaining = x.pendingSigners.filter((p) => p !== s);
                            const history = [
                              { dateIso: today, text: `${s} assinou` },
                              ...x.history,
                            ];
                            if (remaining.length > 0 || !x.pendingAmendment)
                              return { ...x, pendingSigners: remaining, history };
                            const a = x.pendingAmendment;
                            return {
                              ...x,
                              pendingSigners: remaining,
                              pendingAmendment: undefined,
                              termStartIso: a.startIso,
                              endIso: a.endIso,
                              rentCents: a.rentCents,
                              guarantee: a.guarantee,
                              guarantor: a.guarantee === "fiador" ? x.guarantor : undefined,
                              history: [
                                {
                                  dateIso: today,
                                  text: `Aditivo assinado por todos: ${formatMoney(a.rentCents)} até ${formatDate(a.endIso)}`,
                                },
                                ...history,
                              ],
                            };
                          });
                          toast.success(`Assinatura de ${s} registrada.`);
                        }}
                      >
                        Registrar assinatura
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {c.notice && <ExitPanel c={c} today={today} />}

          <DetailSection
            title="Condições"
            items={[
              ["Aluguel", formatMoney(c.rentCents)],
              ["Vencimento", `Dia ${c.dueDay}`],
              ["Índice de reajuste", c.index],
              ["Próximo reajuste", formatDate(nextReadjust)],
              ["Índice negativo", c.keepOnNegative ? "Mantém o valor" : "Aplica a redução"],
              ["Multa rescisória", `${c.penaltyRents} aluguéis, proporcional ao tempo que falta`],
              ["Taxa de administração", `${c.adminFeePct}%`],
              [
                "Último reajuste",
                c.lastReadjust
                  ? `${formatDate(c.lastReadjust.dateIso)} · ${c.lastReadjust.decision === "manter" ? "valor mantido" : formatPct(c.lastReadjust.pct)}`
                  : "—",
              ],
            ]}
          />
          <section className="panel">
            <SectionTitle title="Partes e garantia" />
            <div className="info-grid">
              {c.owners.map((o) => (
                <div className="info" key={o.name}>
                  <span>Proprietário · {o.share}%</span>
                  <b>{o.name}</b>
                </div>
              ))}
              {c.tenants.map((t) => (
                <div className="info" key={t.name}>
                  <span>{c.tenantIsCompany ? "Inquilino (pessoa jurídica)" : "Inquilino"}</span>
                  <b>{t.name}</b>
                </div>
              ))}
              <div className="info">
                <span>Garantia</span>
                <b>{guaranteeLabel[c.guarantee]}</b>
              </div>
              {c.guarantee === "caucao" && (
                <div className="info">
                  <span>Caução</span>
                  <b>{formatMoney(c.depositCents)}</b>
                </div>
              )}
              {c.guarantor && (
                <div className="info">
                  <span>Fiador</span>
                  <b>{c.guarantor.name}</b>
                </div>
              )}
              {c.insurer && (
                <div className="info">
                  <span>Seguradora</span>
                  <b>{c.insurer}</b>
                </div>
              )}
            </div>
            {c.tenantIsCompany && (
              <p className="panel-note">
                Inquilino pessoa jurídica: ele retém o imposto de renda sobre o aluguel pago a
                proprietário pessoa física e emite o informe de rendimentos.
              </p>
            )}
          </section>
          <section className="panel timeline">
            <SectionTitle title="Histórico" />
            {[...c.history]
              .sort((a, b) => (a.dateIso < b.dateIso ? 1 : a.dateIso > b.dateIso ? -1 : 0))
              .map((h, i) => (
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
            <SectionTitle title="Próximos marcos" />
            {[
              ["Próximo reajuste", formatDate(nextReadjust), "info"],
              [
                c.notice ? "Saída prevista" : "Fim do prazo",
                formatDate(c.notice ? c.notice.moveOutIso : c.endIso),
                c.notice ? "warning" : "info",
              ],
              [
                "Janela de renovação",
                today > c.endIso
                  ? "Prazo indeterminado"
                  : `a partir de ${formatDate(addDays(c.endIso, -RENEWAL_WINDOW_DAYS))}`,
                "info",
              ],
            ].map(([label, value, tone]) => (
              <div className="event-row" key={label}>
                <ToneIcon tone={tone} className={cn("event-icon", `tone-${tone}`)} />
                <div>
                  <b>{label}</b>
                  <p>{value}</p>
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>

      {dialog === "reajuste" && anniversary && (
        <ReadjustDialog
          c={c}
          anniversary={anniversary}
          today={today}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "renovacao" && (
        <RenewalFlow c={c} today={today} onClose={() => setDialog(null)} />
      )}
      {dialog === "saida" && <ExitDialog c={c} today={today} onClose={() => setDialog(null)} />}
    </AppShell>
  );
}

function ReadjustDialog({
  c,
  anniversary,
  today,
  onClose,
}: {
  c: Contract;
  anniversary: string;
  today: string;
  onClose: () => void;
}) {
  const [decision, setDecision] = useState<ReadjustDecision | undefined>(undefined);
  const [negotiated, setNegotiated] = useState("");
  const window = indexWindow(anniversary);
  let result: ReturnType<typeof readjustRent> | null = null;
  let error = "";
  try {
    result = readjustRent({
      rentCents: c.rentCents,
      monthlyRates: demoIndexSeries[c.index],
      keepOnNegative: c.keepOnNegative,
      decision,
      negotiatedCents: toCents(negotiated),
    });
  } catch (e) {
    error = (e as Error).message;
  }
  const current = decision ?? result?.decision ?? "indice";
  const apply = () => {
    if (!result) return;
    updateContract(c.id, (x) => ({
      ...x,
      rentCents: result.newRentCents,
      lastReadjust: {
        dateIso: today,
        pct: result.newRentCents / x.rentCents - 1,
        decision: result.decision,
        fromCents: x.rentCents,
      },
      history: [
        {
          dateIso: today,
          text:
            result.decision === "manter"
              ? `Reajuste anual: valor mantido em ${formatMoney(x.rentCents)}`
              : `Reajuste anual: ${formatMoney(x.rentCents)} → ${formatMoney(result.newRentCents)}`,
        },
        ...x.history,
      ],
    }));
    toast.success("Reajuste aplicado. Carta enviada ao inquilino e aviso ao proprietário.");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reajuste anual do contrato #{c.id}</DialogTitle>
          <DialogDescription>
            Aniversário em {formatDate(anniversary)}. {c.index} acumulado de{" "}
            {formatMonth(window.from)} a {formatMonth(window.to)} (série de demonstração).
          </DialogDescription>
        </DialogHeader>
        <div className="statement">
          <div className="statement-line">
            <span>Aluguel atual</span>
            <b>{formatMoney(c.rentCents)}</b>
          </div>
          <div className="statement-line">
            <span>{c.index} acumulado em 12 meses</span>
            <b>{result ? formatPct(result.accumulated) : "—"}</b>
          </div>
        </div>
        <div className="choice-list" role="radiogroup" aria-label="Decisão do reajuste">
          {(
            [
              ["indice", "Aplicar o índice", "Valor muda conforme o acumulado."],
              [
                "manter",
                "Manter o valor",
                c.keepOnNegative
                  ? "O contrato prevê manter quando o índice é negativo."
                  : "Exige concordância do proprietário.",
              ],
              ["negociado", "Valor negociado", "Acordo entre as partes, registrado em aditivo."],
            ] as const
          ).map(([value, title, hint]) => (
            <label className={cn("choice", current === value && "selected")} key={value}>
              <input
                type="radio"
                name="decisao"
                checked={current === value}
                onChange={() => setDecision(value)}
              />
              <span>
                <b>{title}</b>
                <small>{hint}</small>
              </span>
            </label>
          ))}
        </div>
        {current === "negociado" && (
          <FormField label="Novo aluguel (R$)">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={negotiated}
              onChange={(e) => setNegotiated(e.target.value)}
            />
          </FormField>
        )}
        {error ? (
          <Notes tone="danger" items={[error]} />
        ) : (
          result && (
            <div className="result-line">
              <span>Novo aluguel</span>
              <b>{formatMoney(result.newRentCents)}</b>
              <small>{result.note}</small>
            </div>
          )
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={!result} onClick={apply}>
            Aplicar reajuste
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RenewalFlow({ c, today, onClose }: { c: Contract; today: string; onClose: () => void }) {
  const [step, setStep] = useState(1);
  const [ownerIntent, setOwnerIntent] = useState<Intent>(c.renewal?.ownerIntent ?? "sem-resposta");
  const [tenantIntent, setTenantIntent] = useState<Intent>(
    c.renewal?.tenantIntent ?? "sem-resposta",
  );
  const [term, setTerm] = useState("30");
  const [rent, setRent] = useState(reais(c.rentCents));
  const guarantorGone = c.guarantor && c.guarantor.status !== "ok";
  const [guarantee, setGuarantee] = useState<GuaranteeType>(
    guarantorGone ? "seguro-fianca" : c.guarantee,
  );
  const signers = [
    ...c.tenants.map((t) => `${t.name} (inquilino)`),
    ...(guarantee === "fiador" && c.guarantor && !guarantorGone
      ? [`${c.guarantor.name} (fiador)`]
      : []),
    ...c.owners.map((o) => `${o.name} (proprietário)`),
  ];
  const start = today > c.endIso ? today : addDays(c.endIso, 1);
  const newEnd = addDays(addMonths(start, Number(term)), -1);
  const blockers: string[] = [];
  if (step >= 1 && (ownerIntent !== "renovar" || tenantIntent !== "renovar"))
    blockers.push("A renovação precisa da concordância do proprietário e do inquilino.");
  if (toCents(rent) <= 0) blockers.push("Informe o novo aluguel.");
  if (guarantee === "fiador" && guarantorGone)
    blockers.push("O fiador atual saiu: escolha outra garantia ou cadastre um novo fiador.");

  const saveIntents = () =>
    updateContract(c.id, (x) => ({ ...x, renewal: { ownerIntent, tenantIntent } }));

  const finish = () => {
    updateContract(c.id, (x) => ({
      ...x,
      pendingAmendment: { startIso: start, endIso: newEnd, rentCents: toCents(rent), guarantee },
      renewal: undefined,
      pendingSigners: signers,
      history: [
        {
          dateIso: today,
          text: `Aditivo de renovação enviado para assinatura: ${term} meses, ${formatMoney(toCents(rent))}, até ${formatDate(newEnd)}`,
        },
        ...x.history,
      ],
    }));
    toast.success(
      "Aditivo enviado para assinatura. O contrato fica aguardando todas as assinaturas.",
    );
    onClose();
  };

  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Renovar contrato #{c.id}</DialogTitle>
          <DialogDescription>
            {today > c.endIso
              ? `Prazo encerrado em ${formatDate(c.endIso)}: hoje o contrato segue por prazo indeterminado.`
              : `Prazo termina em ${formatDate(c.endIso)}.`}
          </DialogDescription>
        </DialogHeader>
        <Stepper step={step} labels={["Intenção das partes", "Proposta", "Assinaturas"]} />
        {step === 1 && (
          <div className="form-grid">
            <FormField label="Proprietário(s)">
              <NativeSelect
                label="Intenção do proprietário"
                value={ownerIntent}
                onChange={(v) => setOwnerIntent(v as Intent)}
              >
                <option value="sem-resposta">Sem resposta</option>
                <option value="renovar">Quer renovar</option>
                <option value="sair">Não vai renovar</option>
              </NativeSelect>
            </FormField>
            <FormField label="Inquilino(s)">
              <NativeSelect
                label="Intenção do inquilino"
                value={tenantIntent}
                onChange={(v) => setTenantIntent(v as Intent)}
              >
                <option value="sem-resposta">Sem resposta</option>
                <option value="renovar">Quer renovar</option>
                <option value="sair">Não vai renovar</option>
              </NativeSelect>
            </FormField>
            <div className="span-2">
              {tenantIntent === "sair" && (
                <Notes
                  tone="info"
                  items={[
                    "Inquilino não vai renovar: registre o aviso de saída para iniciar a vistoria e o acerto.",
                  ]}
                />
              )}
              {ownerIntent === "sair" && (
                <Notes
                  tone="warning"
                  items={[
                    c.kind === "residencial"
                      ? "Sem renovação, o contrato segue por prazo indeterminado; a retomada depende das regras dos arts. 46 e 47."
                      : "Locação comercial: confira o direito à ação renovatória (art. 51) antes de recusar.",
                  ]}
                />
              )}
            </div>
          </div>
        )}
        {step === 2 && (
          <div className="form-grid">
            <FormField label="Novo prazo">
              <NativeSelect label="Novo prazo" value={term} onChange={setTerm}>
                <option value="12">12 meses</option>
                <option value="24">24 meses</option>
                <option value="30">30 meses</option>
                <option value="36">36 meses</option>
              </NativeSelect>
            </FormField>
            <FormField label="Novo aluguel (R$)" hint={`Atual: ${formatMoney(c.rentCents)}`}>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={rent}
                onChange={(e) => setRent(e.target.value)}
              />
            </FormField>
            <FormField
              label="Garantia"
              hint={
                guarantorGone ? "O fiador atual pediu saída ou não pode mais garantir." : undefined
              }
            >
              <NativeSelect
                label="Garantia"
                value={guarantee}
                onChange={(v) => setGuarantee(v as GuaranteeType)}
              >
                {(Object.keys(guaranteeLabel) as GuaranteeType[]).map((g) => (
                  <option key={g} value={g}>
                    {guaranteeLabel[g]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            <div className="info">
              <span>Nova vigência</span>
              <b>
                {formatDate(start)} a {formatDate(newEnd)}
              </b>
            </div>
            <div className="span-2">
              <Notes tone="danger" items={blockers.filter((b) => !b.startsWith("A renovação"))} />
            </div>
          </div>
        )}
        {step === 3 && (
          <div className="signature-review left">
            <h3>Quem precisa assinar o aditivo</h3>
            <p>
              Todos os inquilinos e garantidores precisam assinar. Uma renovação assinada só por
              parte deles não vale contra quem não assinou; o contrato só é atualizado depois da
              última assinatura.
            </p>
            <ul className="signer-preview">
              {signers.map((s) => (
                <li key={s}>
                  <Check />
                  {s}
                </li>
              ))}
            </ul>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => (step > 1 ? setStep(step - 1) : onClose())}>
            {step > 1 ? "Voltar" : "Cancelar"}
          </Button>
          {step === 1 && (
            <Button
              variant="outline"
              onClick={() => {
                saveIntents();
                toast.success("Intenções registradas.");
                onClose();
              }}
            >
              Salvar e sair
            </Button>
          )}
          <Button
            disabled={
              (step === 1 && (ownerIntent !== "renovar" || tenantIntent !== "renovar")) ||
              (step === 2 && blockers.length > 0)
            }
            onClick={() => (step < 3 ? setStep(step + 1) : finish())}
          >
            {step < 3 ? "Continuar" : "Enviar aditivo para assinatura"}
            <ArrowRight />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ExitDialog({ c, today, onClose }: { c: Contract; today: string; onClose: () => void }) {
  const [noticeIso, setNoticeIso] = useState(today);
  const [moveOutIso, setMoveOutIso] = useState(addDays(today, 30));
  const [transfer, setTransfer] = useState(false);
  const [agreement, setAgreement] = useState(false);
  const [debts, setDebts] = useState(reais(c.openDebtsCents));
  const indeterminate = moveOutIso > c.endIso;
  let preview: ReturnType<typeof terminationSettlement> | null = null;
  let error = "";
  try {
    preview = terminationSettlement({
      rentCents: c.rentCents,
      penaltyRents: agreement ? 0 : c.penaltyRents,
      startIso: c.termStartIso ?? c.startIso,
      endIso: c.endIso,
      noticeIso,
      moveOutIso,
      employerTransfer: transfer,
      openDebtsCents: toCents(debts),
      repairsCents: 0,
      depositCents: c.depositCents,
    });
  } catch (e) {
    error = (e as Error).message;
  }
  const save = () => {
    updateContract(c.id, (x) => ({
      ...x,
      openDebtsCents: toCents(debts),
      notice: {
        noticeIso,
        moveOutIso,
        employerTransfer: transfer,
        waivedByAgreement: agreement,
        repairsCents: 0,
        stage: "aviso",
      },
      history: [
        {
          dateIso: today,
          text: `Aviso de saída registrado: entrega prevista em ${formatDate(moveOutIso)}${transfer ? " (transferência de trabalho)" : ""}${agreement ? " · multa dispensada em acordo" : ""}`,
        },
        ...x.history,
      ],
    }));
    toast.success("Aviso registrado. Próximo passo: agendar a vistoria de saída.");
    onClose();
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Aviso de saída · contrato #{c.id}</DialogTitle>
          <DialogDescription>
            O acerto é recalculado conforme as datas. Ele só é cobrado depois da vistoria e da
            entrega das chaves.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Data do aviso por escrito">
            <Input type="date" value={noticeIso} onChange={(e) => setNoticeIso(e.target.value)} />
          </FormField>
          <FormField label="Entrega das chaves prevista">
            <Input type="date" value={moveOutIso} onChange={(e) => setMoveOutIso(e.target.value)} />
          </FormField>
          {!indeterminate && (
            <label className="check-line span-2">
              <Checkbox checked={transfer} onCheckedChange={(v) => setTransfer(Boolean(v))} />
              <span>
                Transferido pelo empregador para outra cidade
                <small>
                  Dispensa a multa com aviso de 30 dias e comprovante da empresa (art. 4º).
                </small>
              </span>
            </label>
          )}
          {!indeterminate && (
            <label className="check-line span-2">
              <Checkbox checked={agreement} onCheckedChange={(v) => setAgreement(Boolean(v))} />
              <span>
                Proprietário aceitou dispensar a multa (distrato)
                <small>Registre o acordo por escrito.</small>
              </span>
            </label>
          )}
          <FormField label="Débitos em aberto (R$)">
            <Input
              type="number"
              min="0"
              step="0.01"
              value={debts}
              onChange={(e) => setDebts(e.target.value)}
            />
          </FormField>
          <div className="info">
            <span>Caução a abater</span>
            <b>{c.depositCents ? formatMoney(c.depositCents) : "Não há"}</b>
          </div>
        </div>
        {error ? (
          <Notes tone="danger" items={[error]} />
        ) : (
          preview && <SettlementView s={preview} />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button disabled={!preview} onClick={save}>
            Registrar aviso
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SettlementView({ s }: { s: ReturnType<typeof terminationSettlement> }) {
  return (
    <div className="settlement">
      <Notes tone="warning" items={s.warnings} />
      {s.lines.map((l) => (
        <div className="statement-line" key={l.label}>
          <span>
            {l.label}
            {l.note && <small>{l.note}</small>}
          </span>
          <b>{l.cents < 0 ? `− ${formatMoney(-l.cents)}` : formatMoney(l.cents)}</b>
        </div>
      ))}
      <div className="statement-line total">
        <span>
          {s.direction === "devolver-ao-inquilino"
            ? "A devolver ao inquilino"
            : s.direction === "quitado"
              ? "Saldo"
              : "Inquilino paga"}
        </span>
        <b>{formatMoney(Math.abs(s.totalCents))}</b>
      </div>
    </div>
  );
}

const stageOrder = ["aviso", "vistoria", "chaves", "acerto"] as const;
const stageAction = {
  aviso: "Agendar vistoria de saída",
  vistoria: "Registrar vistoria de saída",
  chaves: "Confirmar entrega das chaves",
  acerto: "",
} as const;
const stageDone = {
  aviso: "Vistoria de saída agendada",
  vistoria: "Vistoria de saída registrada",
  chaves: "Chaves entregues",
  acerto: "",
} as const;

function ExitPanel({ c, today }: { c: Contract; today: string }) {
  const notice = c.notice as NonNullable<Contract["notice"]>;
  const [repairs, setRepairs] = useState(reais(notice.repairsCents));
  const s = settlementOf(c);
  const idx = stageOrder.indexOf(notice.stage);
  const advance = () => {
    const next = stageOrder[idx + 1] ?? "acerto";
    updateContract(c.id, (x) => ({
      ...x,
      notice: { ...notice, stage: next, repairsCents: toCents(repairs) },
      history: [{ dateIso: today, text: stageDone[notice.stage] }, ...x.history],
    }));
  };
  const close = (withPending: boolean) => {
    updateContract(c.id, (x) => ({
      ...x,
      closed: true,
      history: [
        {
          dateIso: today,
          text: withPending
            ? "Contrato encerrado com pendência; saldo enviado para cobrança"
            : "Termo de quitação emitido; contrato encerrado",
        },
        ...x.history,
      ],
    }));
    toast.success(
      withPending ? "Contrato encerrado; a pendência segue em Cobranças." : "Contrato encerrado.",
    );
  };
  const undo = () => {
    updateContract(c.id, (x) => ({
      ...x,
      notice: undefined,
      history: [
        { dateIso: today, text: "Rescisão desfeita: o contrato continua vigente" },
        ...x.history,
      ],
    }));
    toast.success("Rescisão desfeita.");
  };
  if (c.closed)
    return (
      <section className="panel">
        <SectionTitle title="Rescisão concluída" />
        {s && <SettlementView s={s} />}
      </section>
    );
  return (
    <section className="panel exit-panel" aria-label="Rescisão em andamento">
      <SectionTitle
        title="Rescisão em andamento"
        subtitle={`Aviso em ${formatDate(notice.noticeIso)} · entrega das chaves em ${formatDate(notice.moveOutIso)}`}
        {...(idx < 3
          ? {
              action: (
                <Button size="sm" variant="ghost" onClick={undo}>
                  <Undo2 />
                  Desfazer rescisão
                </Button>
              ),
            }
          : {})}
      />
      <ol className="stage-list">
        {stageOrder.map((st, i) => (
          <li key={st} className={cn(i < idx && "done", i === idx && "current")}>
            <span>{i < idx ? <Check /> : i + 1}</span>
            {stageLabel[st]}
          </li>
        ))}
      </ol>
      {notice.stage === "vistoria" && (
        <FormField
          label="Reparos apontados na vistoria de saída (R$)"
          hint="Compare com a vistoria de entrada; desgaste natural não é cobrado."
        >
          <Input
            type="number"
            min="0"
            step="0.01"
            value={repairs}
            onChange={(e) => setRepairs(e.target.value)}
          />
        </FormField>
      )}
      {s && <SettlementView s={s} />}
      <div className="exit-actions">
        {idx < 3 && (
          <Button onClick={advance}>
            {stageAction[notice.stage]}
            <ArrowRight />
          </Button>
        )}
        {idx === 3 && (
          <>
            <Button onClick={() => close(false)}>Acerto pago: encerrar contrato</Button>
            {s && s.direction === "inquilino-paga" && (
              <Button variant="outline" onClick={() => close(true)}>
                Encerrar com pendência
              </Button>
            )}
          </>
        )}
      </div>
    </section>
  );
}

// ---------- novo contrato ----------

interface OwnerRow {
  name: string;
  share: string;
}

export function NewContractPage() {
  const navigate = useNavigate();
  const today = todayIso();
  const [step, setStep] = useState(1);
  const [property, setProperty] = useState("Apartamento 1204");
  const [owners, setOwners] = useState<OwnerRow[]>([{ name: "Mariana Silva", share: "100" }]);
  const [tenants, setTenants] = useState<string[]>(["Juliana Prado"]);
  const [tenantIsCompany, setTenantIsCompany] = useState(false);
  const [kind, setKind] = useState<ContractKind>("residencial");
  const [rent, setRent] = useState("3500.00");
  const [startIso, setStartIso] = useState(addDays(today, 15));
  const [term, setTerm] = useState("30");
  const [dueDay, setDueDay] = useState("10");
  const [index, setIndex] = useState<IndexName>("IPCA");
  const [keepOnNegative, setKeepOnNegative] = useState(true);
  const [penalty, setPenalty] = useState("3");
  const [guarantees, setGuarantees] = useState<GuaranteeType[]>(["seguro-fianca"]);
  const [deposit, setDeposit] = useState("");
  const [guarantor, setGuarantor] = useState("");
  const [fee, setFee] = useState("8");
  const [spendLimit, setSpendLimit] = useState("500.00");

  const draft: ContractDraft = {
    kind,
    rentCents: toCents(rent),
    termMonths: Number(term),
    dueDay: Number(dueDay),
    penaltyRents: Number(penalty),
    ownerShares: owners.map((o) => Number(o.share) || 0),
    tenants: tenants.filter((t) => t.trim()).length,
    guarantees,
    depositCents: toCents(deposit),
    guarantorCount: guarantor.trim() ? 1 : 0,
    adminFeePct: Number(fee),
  };
  const guarantee: GuaranteeType = guarantees[0] ?? "sem-garantia";
  const errors = validateDraft(draft);
  const warnings = draftWarnings(draft);
  const endIso = addDays(addMonths(startIso, Number(term) || 0), -1);
  const shareSum = owners.reduce((a, o) => a + (Number(o.share) || 0), 0);

  const stepErrors: Record<number, string[]> = {
    1: errors.filter((e) => e.includes("proprietário")),
    2: errors.filter((e) => e.includes("inquilino")),
    3: errors.filter((e) => /aluguel|prazo|vencimento/i.test(e)),
    4: errors.filter((e) => /garantia|caução|fiador/i.test(e)),
    5: errors.filter((e) => e.includes("Taxa")),
    6: errors,
  };

  const labels = [
    "Imóvel e proprietários",
    "Inquilinos",
    "Condições",
    "Garantia",
    "Administração",
    "Revisão",
  ];
  const hints = [
    "Participação soma 100%",
    "Quem assina como locatário",
    "Valor, prazo e reajuste",
    "Uma única modalidade",
    "Taxa e limite de gastos",
    "Confira e envie",
  ];

  const create = () => {
    const id = String(49000 + Math.floor(Math.random() * 900));
    const signerNames = [
      ...tenants.filter((t) => t.trim()).map((t) => `${t} (inquilino)`),
      ...(guarantee === "fiador" && guarantor.trim() ? [`${guarantor} (fiador)`] : []),
      ...owners.map((o) => `${o.name} (proprietário)`),
    ];
    addContract({
      id,
      property,
      address: "Endereço do cadastro do imóvel",
      kind,
      owners: owners.map((o) => ({ name: o.name, doc: "—", share: Number(o.share) })),
      tenants: tenants.filter((t) => t.trim()).map((t) => ({ name: t, doc: "—" })),
      tenantIsCompany,
      rentCents: toCents(rent),
      startIso,
      endIso,
      dueDay: Number(dueDay),
      index,
      keepOnNegative,
      penaltyRents: Number(penalty),
      adminFeePct: Number(fee),
      guarantee,
      depositCents: guarantee === "caucao" ? toCents(deposit) : 0,
      ...(guarantee === "fiador" ? { guarantor: { name: guarantor, status: "ok" as const } } : {}),
      pendingSigners: signerNames,
      openDebtsCents: 0,
      forSale: false,
      closed: false,
      history: [{ dateIso: today, text: "Minuta gerada e enviada para assinatura" }],
    });
    toast.success(
      "Minuta enviada para assinatura. O contrato fica ativo após a última assinatura.",
    );
    navigate({ to: "/contracts/$contractId", params: { contractId: id } });
  };

  const contents: ReactNode[] = [
    <div className="form-stack" key="1">
      <FormField label="Imóvel">
        <NativeSelect label="Imóvel" value={property} onChange={setProperty}>
          <option>Apartamento 1204</option>
          <option>Casa 22</option>
          <option>Loja 3</option>
        </NativeSelect>
      </FormField>
      <div className="owner-rows">
        {owners.map((o, i) => (
          <div className="owner-row" key={i}>
            <FormField label={`Proprietário ${i + 1}`}>
              <Input
                value={o.name}
                onChange={(e) =>
                  setOwners((s) => s.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))
                }
              />
            </FormField>
            <FormField label="Participação (%)">
              <Input
                type="number"
                min="0"
                max="100"
                value={o.share}
                onChange={(e) =>
                  setOwners((s) => s.map((x, j) => (j === i ? { ...x, share: e.target.value } : x)))
                }
              />
            </FormField>
            {owners.length > 1 && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Remover proprietário ${i + 1}`}
                onClick={() => setOwners((s) => s.filter((_, j) => j !== i))}
              >
                <Trash2 />
              </Button>
            )}
          </div>
        ))}
        <div className="owner-footer">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setOwners((s) => [...s, { name: "", share: "0" }])}
          >
            <Plus />
            Adicionar proprietário
          </Button>
          <span className={cn("share-sum", Math.abs(shareSum - 100) > 0.001 && "text-danger")}>
            Soma: {shareSum}%
          </span>
        </div>
      </div>
      <p className="panel-note">
        Repasses, informe de rendimentos e DIMOB são divididos por essa participação.
      </p>
    </div>,
    <div className="form-stack" key="2">
      {tenants.map((t, i) => (
        <div className="owner-row" key={i}>
          <FormField label={`Inquilino ${i + 1}`}>
            <Input
              value={t}
              onChange={(e) => setTenants((s) => s.map((x, j) => (j === i ? e.target.value : x)))}
            />
          </FormField>
          {tenants.length > 1 && (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remover inquilino ${i + 1}`}
              onClick={() => setTenants((s) => s.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          )}
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="self-start"
        onClick={() => setTenants((s) => [...s, ""])}
      >
        <Plus />
        Adicionar inquilino
      </Button>
      <label className="check-line">
        <Checkbox
          checked={tenantIsCompany}
          onCheckedChange={(v) => setTenantIsCompany(Boolean(v))}
        />
        <span>
          Inquilino é pessoa jurídica
          <small>
            Com proprietário pessoa física, a empresa retém o IR sobre o aluguel e emite o informe.
          </small>
        </span>
      </label>
      <p className="panel-note">A análise cadastral de cada inquilino fica em Inquilinos.</p>
    </div>,
    <div className="form-grid" key="3">
      <FormField label="Tipo de locação">
        <NativeSelect
          label="Tipo de locação"
          value={kind}
          onChange={(v) => setKind(v as ContractKind)}
        >
          <option value="residencial">Residencial</option>
          <option value="comercial">Comercial</option>
        </NativeSelect>
      </FormField>
      <FormField label="Aluguel mensal (R$)">
        <Input
          type="number"
          min="0"
          step="0.01"
          value={rent}
          onChange={(e) => setRent(e.target.value)}
        />
      </FormField>
      <FormField label="Início">
        <Input type="date" value={startIso} onChange={(e) => setStartIso(e.target.value)} />
      </FormField>
      <FormField label="Prazo (meses)" hint={`Término em ${formatDate(endIso)}`}>
        <Input type="number" min="1" value={term} onChange={(e) => setTerm(e.target.value)} />
      </FormField>
      <FormField label="Dia de vencimento">
        <Input
          type="number"
          min="1"
          max="28"
          value={dueDay}
          onChange={(e) => setDueDay(e.target.value)}
        />
      </FormField>
      <FormField label="Índice de reajuste" hint="Anual, no aniversário do contrato.">
        <NativeSelect
          label="Índice de reajuste"
          value={index}
          onChange={(v) => setIndex(v as IndexName)}
        >
          <option value="IPCA">IPCA</option>
          <option value="IGP-M">IGP-M</option>
          <option value="INPC">INPC</option>
          <option value="IVAR">IVAR</option>
        </NativeSelect>
      </FormField>
      <FormField
        label="Multa rescisória (aluguéis)"
        hint="Cobrada proporcionalmente ao tempo que falta."
      >
        <Input
          type="number"
          min="0"
          max="12"
          value={penalty}
          onChange={(e) => setPenalty(e.target.value)}
        />
      </FormField>
      <label className="check-line">
        <Checkbox checked={keepOnNegative} onCheckedChange={(v) => setKeepOnNegative(Boolean(v))} />
        <span>
          Manter o valor se o índice for negativo
          <small>Cláusula comum para proteger o proprietário na deflação.</small>
        </span>
      </label>
    </div>,
    <div className="form-stack" key="4">
      <div className="choice-list" role="radiogroup" aria-label="Garantia">
        {(Object.keys(guaranteeLabel) as GuaranteeType[]).map((g) => (
          <label className={cn("choice", guarantee === g && "selected")} key={g}>
            <input
              type="radio"
              name="garantia"
              checked={guarantee === g}
              onChange={() => setGuarantees([g])}
            />
            <span>
              <b>{guaranteeLabel[g]}</b>
              <small>
                {{
                  caucao: "Até 3 aluguéis, depositados em poupança e devolvidos corrigidos.",
                  fiador: "Pessoa que responde pela dívida; costuma-se pedir renda de 3× o pacote.",
                  "seguro-fianca": "Seguradora cobre as obrigações do inquilino.",
                  "titulo-capitalizacao": "Valor aplicado e resgatável no fim do contrato.",
                  "sem-garantia": "Permite cobrar o aluguel antecipadamente.",
                }[g] ?? ""}
              </small>
            </span>
          </label>
        ))}
      </div>
      {guarantee === "caucao" && (
        <FormField
          label="Valor da caução (R$)"
          hint={`Máximo: ${formatMoney(toCents(rent) * 3)} (3 aluguéis)`}
        >
          <Input
            type="number"
            min="0"
            step="0.01"
            value={deposit}
            onChange={(e) => setDeposit(e.target.value)}
          />
        </FormField>
      )}
      {guarantee === "fiador" && (
        <FormField label="Nome do fiador">
          <Input value={guarantor} onChange={(e) => setGuarantor(e.target.value)} />
        </FormField>
      )}
      <p className="panel-note">
        A lei proíbe exigir mais de uma garantia no mesmo contrato (art. 37).
      </p>
    </div>,
    <div className="form-grid" key="5">
      <FormField label="Taxa de administração (%)">
        <Input
          type="number"
          min="0"
          max="100"
          step="0.5"
          value={fee}
          onChange={(e) => setFee(e.target.value)}
        />
      </FormField>
      <FormField
        label="Limite de gasto sem consultar o proprietário (R$)"
        hint="Manutenções acima disso pedem aprovação."
      >
        <Input
          type="number"
          min="0"
          step="0.01"
          value={spendLimit}
          onChange={(e) => setSpendLimit(e.target.value)}
        />
      </FormField>
    </div>,
    <div className="form-stack" key="6">
      <DetailSection
        title="Resumo"
        items={[
          ["Imóvel", property],
          ["Proprietários", owners.map((o) => `${o.name} (${o.share}%)`).join(", ")],
          ["Inquilinos", tenants.filter((t) => t.trim()).join(", ")],
          ["Tipo", kind === "comercial" ? "Comercial" : "Residencial"],
          ["Aluguel", formatMoney(toCents(rent))],
          ["Vigência", `${formatDate(startIso)} a ${formatDate(endIso)}`],
          ["Vencimento", `Dia ${dueDay}`],
          ["Reajuste", `${index}${keepOnNegative ? " · mantém valor se negativo" : ""}`],
          ["Multa rescisória", `${penalty} aluguéis, proporcional`],
          ["Garantia", guaranteeLabel[guarantee]],
          ["Administração", `${fee}% · limite ${formatMoney(toCents(spendLimit))}`],
        ]}
      />
      <Notes tone="warning" items={warnings} />
    </div>,
  ];

  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/contracts">
          <ArrowLeft />
          Contratos
        </Link>
        <span>/</span>Novo contrato
      </div>
      <PageHeader
        title="Novo contrato de locação"
        subtitle="Monte o contrato em etapas; nada é enviado antes da revisão."
      />
      <div className="creation-layout">
        <aside className="step-sidebar">
          {labels.map((label, i) => (
            <div className={cn(i + 1 === step && "current", i + 1 < step && "done")} key={label}>
              <span>{i + 1 < step ? <Check /> : i + 1}</span>
              <div>
                <b>{label}</b>
                <small>{hints[i]}</small>
              </div>
            </div>
          ))}
        </aside>
        <section className="panel wizard-page">
          <div>
            <p className="eyebrow">ETAPA {step} DE 6</p>
            <h2>{labels[step - 1]}</h2>
            <p>{hints[step - 1]}.</p>
          </div>
          {contents[step - 1]}
          <Notes tone="danger" items={stepErrors[step] ?? []} />
          <div className="wizard-footer">
            <Button
              variant="outline"
              onClick={() => (step === 1 ? navigate({ to: "/contracts" }) : setStep(step - 1))}
            >
              {step === 1 ? "Cancelar" : "Voltar"}
            </Button>
            <Button
              disabled={(stepErrors[step] ?? []).length > 0}
              onClick={() => (step < 6 ? setStep(step + 1) : create())}
            >
              {step < 6 ? "Continuar" : "Gerar minuta e enviar para assinatura"}
              <ArrowRight />
            </Button>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
