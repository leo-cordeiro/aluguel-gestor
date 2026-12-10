// Fluxos de Cobranças e Pagamentos (conciliação).
// Regras em src/lib/billing-rules.ts; dados em src/lib/billing-data.ts.
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  SectionTitle,
  StatusBadge,
  ToneIcon,
} from "@/components/rental-ui";
import { FormField, NativeSelect, Notes } from "@/components/form-bits";
import { cn } from "@/lib/utils";
import {
  addDays,
  addMonths,
  daysInMonth,
  formatDate,
  formatMoney,
  formatMonth,
  guaranteeLabel,
  todayIso,
} from "@/lib/contract-rules";
import {
  allocatePayment,
  buildBill,
  canPurgeArrears,
  dunningPlan,
  installments,
  lateFees,
  reconcile,
  type MatchKind,
} from "@/lib/billing-rules";
import {
  chargeStatus,
  dueOn,
  paidOf,
  setBilling,
  updateCharge,
  useBilling,
  type Charge,
} from "@/lib/billing-data";
import { useContracts } from "@/lib/contracts-data";

function toCents(value: string): number {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** Saldo em aberto hoje, com multa e juros sobre o que falta. */
function openBalance(c: Charge, today: string) {
  const paid = paidOf(c);
  const fees = lateFees({
    amountCents: c.amountCents,
    dueIso: c.dueIso,
    payIso: today,
    finePct: c.finePct,
    monthlyInterestPct: c.interestPct,
  });
  if (c.agreement) {
    const rest = c.agreement.parts.filter((p) => !p.paidIso).reduce((a, p) => a + p.cents, 0);
    return { fees, balance: rest };
  }
  return { fees, balance: Math.max(0, fees.totalCents - paid) };
}

// ---------- cobranças ----------

export function ChargesPage() {
  const { charges } = useBilling();
  const contracts = useContracts();
  const today = todayIso();
  const month = `${today.slice(0, 7)}-01`;
  const [tab, setTab] = useState<"mes" | "atraso" | "acordos" | "todas">("mes");
  const [query, setQuery] = useState("");
  const [generate, setGenerate] = useState(false);
  const status = (c: Charge) => chargeStatus(c, today);
  const lists = {
    mes: charges.filter((c) => c.competenceIso === month),
    atraso: charges.filter((c) => ["Atrasada", "Paga parcialmente"].includes(status(c))),
    acordos: charges.filter((c) => c.agreement),
    todas: charges,
  };
  const list = lists[tab].filter((c) =>
    `${c.id} ${c.tenant} ${c.property}`.toLowerCase().includes(query.toLowerCase()),
  );
  const monthCharges = lists.mes;
  const expected = monthCharges.reduce((a, c) => a + c.amountCents, 0);
  const received = monthCharges.reduce((a, c) => a + paidOf(c), 0);
  const overdue = lists.atraso.reduce((a, c) => a + openBalance(c, today).balance, 0);
  const next = addMonths(month, 1);
  const alreadyNext = charges.some((c) => c.competenceIso === next);

  return (
    <AppShell>
      <PageHeader
        title="Cobranças"
        subtitle="Emissão mensal, régua de cobrança, inadimplência e acordos."
      >
        <Button disabled={alreadyNext} onClick={() => setGenerate(true)}>
          <Plus />
          {alreadyNext
            ? `Cobranças de ${formatMonth(next)} emitidas`
            : `Gerar cobranças de ${formatMonth(next)}`}
        </Button>
      </PageHeader>
      <section className="kpi-grid">
        <Kpi label={`Previsto em ${formatMonth(month)}`} value={formatMoney(expected)} />
        <Kpi
          label="Recebido no mês"
          value={formatMoney(received)}
          {...(received ? { tone: "success" as const } : {})}
        />
        <Kpi
          label="Em atraso (com encargos)"
          value={formatMoney(overdue)}
          {...(overdue ? { tone: "danger" as const } : {})}
        />
        <Kpi
          label="Inadimplência do mês"
          value={`${expected ? ((monthCharges.filter((c) => status(c) === "Atrasada").reduce((a, c) => a + c.amountCents, 0) / expected) * 100).toFixed(1) : "0"}%`}
        />
      </section>
      <div className="tabs" role="tablist" aria-label="Filtro de cobranças">
        {(
          [
            ["mes", `Do mês`, lists.mes.length],
            ["atraso", "Em atraso", lists.atraso.length],
            ["acordos", "Acordos", lists.acordos.length],
            ["todas", "Todas", lists.todas.length],
          ] as const
        ).map(([k, label, n]) => (
          <button
            key={k}
            role="tab"
            aria-selected={tab === k}
            className={tab === k ? "active" : ""}
            onClick={() => setTab(k)}
          >
            {label}
            <span className="tab-count">{n}</span>
          </button>
        ))}
      </div>
      <div className="toolbar">
        <div className="table-search">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            className="pl-9"
            aria-label="Buscar cobranças"
            placeholder="Buscar por número, inquilino ou imóvel"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      <div className="data-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Cobrança</th>
                <th>Inquilino</th>
                <th>Competência</th>
                <th>Vencimento</th>
                <th>Valor</th>
                <th>Em aberto hoje</th>
                <th>Situação</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => {
                const st = status(c);
                const { fees, balance } = openBalance(c, today);
                return (
                  <tr key={c.id}>
                    <td>
                      <Link
                        className="row-link"
                        to="/charges/$chargeId"
                        params={{ chargeId: c.id }}
                      >
                        <b>#{c.id}</b>
                      </Link>
                      <small>Contrato #{c.contractId}</small>
                    </td>
                    <td>
                      {c.tenant}
                      <small>{c.property}</small>
                    </td>
                    <td>{formatMonth(c.competenceIso)}</td>
                    <td>
                      {formatDate(c.dueIso)}
                      {fees.daysLate > 0 && st !== "Paga" && (
                        <small className="text-danger">{fees.daysLate} dias de atraso</small>
                      )}
                    </td>
                    <td>{formatMoney(c.amountCents)}</td>
                    <td>
                      {st === "Paga" ? (
                        <span className="muted">—</span>
                      ) : (
                        <b>{formatMoney(balance)}</b>
                      )}
                    </td>
                    <td>
                      <StatusBadge>{st}</StatusBadge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {list.length === 0 && (
            <div className="search-empty">
              <Check />
              <b>Nenhuma cobrança nesta lista</b>
            </div>
          )}
        </div>
      </div>
      {generate && (
        <GenerateDialog
          competenceIso={next}
          contracts={contracts}
          onClose={() => setGenerate(false)}
        />
      )}
    </AppShell>
  );
}

function GenerateDialog({
  competenceIso,
  contracts,
  onClose,
}: {
  competenceIso: string;
  contracts: ReturnType<typeof useContracts>;
  onClose: () => void;
}) {
  const { charges } = useBilling();
  const rows = contracts.map((c) => {
    const skip = c.closed
      ? "Contrato encerrado"
      : c.pendingSigners.length > 0 && c.history.length <= 1
        ? "Contrato ainda não assinado"
        : c.notice && c.notice.moveOutIso < competenceIso
          ? "Chaves entregues antes da competência"
          : null;
    const template = [...charges].reverse().find((x) => x.contractId === c.id);
    const extras = (template?.lines ?? []).filter(
      (l) => !l.label.startsWith("Aluguel") && !l.label.startsWith("Reparo"),
    );
    const firstMonth =
      c.startIso.slice(0, 7) === competenceIso.slice(0, 7) ? c.startIso : undefined;
    const credit = charges
      .filter((x) => x.contractId === c.id)
      .reduce(
        (a, x) => a + Math.max(0, paidOf(x) - dueOn(x, x.payments.at(-1)?.dateIso ?? x.dueIso)),
        0,
      );
    const leaving =
      c.notice && c.notice.moveOutIso.slice(0, 7) === competenceIso.slice(0, 7)
        ? c.notice.moveOutIso
        : undefined;
    const rentCents = leaving
      ? Math.round((c.rentCents * Number(leaving.slice(8, 10))) / daysInMonth(leaving))
      : c.rentCents;
    const bill = buildBill({
      rentCents,
      extras,
      creditCents: credit,
      firstMonthStartIso: firstMonth,
    });
    if (leaving && bill.lines[0])
      bill.lines[0] = {
        ...bill.lines[0],
        label: `Aluguel até a entrega das chaves (${formatDate(leaving)})`,
      };
    return { c, skip, bill, credit };
  });
  const emit = rows.filter((r) => !r.skip);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Gerar cobranças de {formatMonth(competenceIso)}</DialogTitle>
          <DialogDescription>
            Prévia antes de emitir. O aluguel já considera os reajustes aplicados.
          </DialogDescription>
        </DialogHeader>
        <div className="table-scroll">
          <table className="compact fit">
            <thead>
              <tr>
                <th>Contrato</th>
                <th>Composição</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ c, skip, bill, credit }) => (
                <tr key={c.id} className={cn(skip && "muted")}>
                  <td>
                    <b>#{c.id}</b>
                    <small>{c.property}</small>
                  </td>
                  <td>
                    {skip ? (
                      <span className="attention-count">
                        <ToneIcon tone="info" />
                        Não gera: {skip.toLowerCase()}
                      </span>
                    ) : (
                      <small>
                        {bill.lines.map((l) => `${l.label} ${formatMoney(l.cents)}`).join(" · ")}
                        {credit > 0 && " · crédito abatido"}
                      </small>
                    )}
                  </td>
                  <td>{skip ? "—" : <b>{formatMoney(bill.totalCents)}</b>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              const today = todayIso();
              setBilling((s) => ({
                ...s,
                charges: [
                  ...s.charges,
                  ...emit.map(({ c, bill }, i) => {
                    const id = String(95000 + s.charges.length + i);
                    return {
                      id,
                      contractId: c.id,
                      tenant: c.tenants.map((x) => x.name).join(", "),
                      property: c.property,
                      competenceIso,
                      dueIso: `${competenceIso.slice(0, 7)}-${String(c.dueDay).padStart(2, "0")}`,
                      lines: bill.lines,
                      amountCents: bill.totalCents,
                      finePct: 10,
                      interestPct: 1,
                      reference: `LOC${id}`,
                      payments: [],
                      history: [{ dateIso: today, text: "Cobrança emitida (boleto e Pix)" }],
                    } satisfies Charge;
                  }),
                ],
              }));
              toast.success(
                `${emit.length} cobranças emitidas. O lembrete sai 5 dias antes de cada vencimento.`,
              );
              onClose();
            }}
          >
            Emitir {emit.length} cobranças
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ChargeDetailPage({ chargeId }: { chargeId: string }) {
  const { charges } = useBilling();
  const contracts = useContracts();
  const c = charges.find((x) => x.id === chargeId);
  const today = todayIso();
  const [dialog, setDialog] = useState<null | "pagamento" | "acordo">(null);

  if (!c) {
    return (
      <AppShell>
        <div className="breadcrumb">
          <Link to="/charges">
            <ArrowLeft />
            Cobranças
          </Link>
        </div>
        <div className="panel search-empty">
          <Search />
          <b>Cobrança #{chargeId} não encontrada</b>
        </div>
      </AppShell>
    );
  }
  const contract = contracts.find((x) => x.id === c.contractId);
  const st = chargeStatus(c, today);
  const { fees, balance } = openBalance(c, today);
  const paused = Boolean(c.agreement);
  // A última etapa (jurídico) é manual: só conta como feita quando registrada.
  const plan = dunningPlan(c.dueIso, today, paused).map((s) =>
    s.offset >= 30 && s.state === "feita" && !c.legalIso
      ? { ...s, state: "aguardando" as const }
      : s,
  );
  const log = (text: string, change: (x: Charge) => Charge = (x) => x) =>
    updateCharge(c.id, (x) => ({
      ...change(x),
      history: [{ dateIso: today, text }, ...x.history],
    }));
  const open = st !== "Paga";
  const guarantee = contract?.guarantee ?? "sem-garantia";

  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/charges">
          <ArrowLeft />
          Cobranças
        </Link>
        <span>/</span>#{c.id}
      </div>
      <PageHeader
        title={`Cobrança #${c.id}`}
        subtitle={`${c.tenant} · ${c.property} · ${formatMonth(c.competenceIso)}`}
      >
        {open && (
          <>
            <Button
              variant="outline"
              onClick={() =>
                toast.success(
                  `Segunda via enviada com valor atualizado de ${formatMoney(balance)}.`,
                )
              }
            >
              Enviar segunda via
            </Button>
            {!c.agreement && fees.daysLate > 0 && (
              <Button variant="outline" onClick={() => setDialog("acordo")}>
                Propor acordo
              </Button>
            )}
            <Button onClick={() => setDialog("pagamento")}>Registrar pagamento</Button>
          </>
        )}
      </PageHeader>
      <div className="title-status">
        <StatusBadge>{st}</StatusBadge>
        <span>
          Vencimento {formatDate(c.dueIso)}
          {fees.daysLate > 0 && open ? ` · ${fees.daysLate} dias de atraso` : ""} · contrato{" "}
          <Link
            className="row-link"
            to="/contracts/$contractId"
            params={{ contractId: c.contractId }}
          >
            #{c.contractId}
          </Link>
        </span>
      </div>
      <div className="detail-grid">
        <div>
          <section className="panel">
            <SectionTitle
              title="Composição"
              subtitle={`Boleto e Pix · identificador ${c.reference}`}
            />
            {c.lines.map((l) => (
              <div className="statement-line" key={l.label}>
                <span>{l.label}</span>
                <b>{l.cents < 0 ? `− ${formatMoney(-l.cents)}` : formatMoney(l.cents)}</b>
              </div>
            ))}
            {open && fees.daysLate > 0 && !c.agreement && (
              <>
                <div className="statement-line">
                  <span>
                    Multa por atraso
                    <small>{c.finePct}% conforme contrato</small>
                  </span>
                  <b>{formatMoney(fees.fineCents)}</b>
                </div>
                <div className="statement-line">
                  <span>
                    Juros de mora
                    <small>
                      {c.interestPct}% ao mês × {fees.daysLate} dias
                    </small>
                  </span>
                  <b>{formatMoney(fees.interestCents)}</b>
                </div>
              </>
            )}
            {c.payments.map((p, i) => (
              <div className="statement-line" key={i}>
                <span>
                  Pagamento {p.method}
                  <small>{formatDate(p.dateIso)}</small>
                </span>
                <b>− {formatMoney(p.cents)}</b>
              </div>
            ))}
            <div className="statement-line total">
              <span>{open ? "Em aberto hoje" : "Quitada"}</span>
              <b>{formatMoney(open ? balance : paidOf(c))}</b>
            </div>
          </section>

          {c.agreement && (
            <section className="panel">
              <SectionTitle
                title="Acordo"
                subtitle={`Assinado em ${formatDate(c.agreement.createdIso)} · a régua fica pausada enquanto estiver em dia`}
              />
              {c.agreement.parts.map((p, i) => {
                const late = !p.paidIso && p.dueIso < today;
                return (
                  <div className="key-row" key={i}>
                    <div>
                      <b>
                        Parcela {i + 1} de {c.agreement?.parts.length} · {formatMoney(p.cents)}
                      </b>
                      <p>Vence {formatDate(p.dueIso)}</p>
                    </div>
                    <StatusBadge>{p.paidIso ? "Paga" : late ? "Atrasada" : "Aberta"}</StatusBadge>
                    {!p.paidIso && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          log(`Parcela ${i + 1} do acordo paga`, (x) => {
                            const parts = (x.agreement?.parts ?? []).map((y, j) =>
                              j === i ? { ...y, paidIso: today } : y,
                            );
                            const done = parts.every((y) => y.paidIso);
                            const part = parts[i];
                            return {
                              ...x,
                              agreement: x.agreement ? { ...x.agreement, parts } : undefined,
                              payments: part
                                ? [
                                    ...x.payments,
                                    {
                                      dateIso: today,
                                      cents: part.cents,
                                      method: "Parcela do acordo",
                                    },
                                  ]
                                : x.payments,
                              settledByAgreementIso: done ? today : undefined,
                            };
                          })
                        }
                      >
                        Registrar pagamento
                      </Button>
                    )}
                  </div>
                );
              })}
              {c.agreement.parts.some((p) => !p.paidIso && p.dueIso < today) && (
                <>
                  <Notes
                    tone="danger"
                    items={[
                      "Parcela atrasada: o acordo pode ser quebrado e a régua volta a correr sobre o saldo.",
                    ]}
                  />
                  <Button
                    className="self-start"
                    variant="outline"
                    onClick={() =>
                      log("Acordo quebrado; régua reativada", (x) => ({
                        ...x,
                        agreement: undefined,
                      }))
                    }
                  >
                    Quebrar acordo
                  </Button>
                </>
              )}
            </section>
          )}

          <section className="panel timeline">
            <SectionTitle title="Histórico" />
            {c.history.map((h, i) => (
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
            <SectionTitle
              title="Régua de cobrança"
              {...(paused
                ? { subtitle: "Pausada pelo acordo" }
                : !open
                  ? { subtitle: "Encerrada: cobrança quitada" }
                  : {})}
            />
            {plan.map((s) => (
              <div className="event-row" key={s.offset}>
                <ToneIcon
                  tone={
                    !open || s.state === "feita"
                      ? "success"
                      : s.state === "aguardando"
                        ? "warning"
                        : s.state === "pausada"
                          ? "neutral"
                          : "info"
                  }
                  className={cn(
                    "event-icon",
                    !open || s.state === "feita"
                      ? "tone-success"
                      : s.state === "aguardando"
                        ? "tone-warning"
                        : "tone-info",
                  )}
                />
                <div>
                  <b>
                    {s.offset < 0 ? `D${s.offset}` : `D+${s.offset}`} · {s.label}
                  </b>
                  <p>
                    {formatDate(s.dateIso)} · {s.channel}
                    {open && s.state === "aguardando" ? " · aguardando sua decisão" : ""}
                  </p>
                </div>
              </div>
            ))}
          </section>
          {open && fees.daysLate >= 15 && !c.agreement && (
            <section className="panel">
              <SectionTitle title="Garantia e jurídico" subtitle={guaranteeLabel[guarantee]} />
              {guarantee === "seguro-fianca" && (
                <Notes
                  tone="warning"
                  items={[
                    "Comunique a seguradora dentro do prazo da apólice para não perder a cobertura.",
                  ]}
                />
              )}
              {guarantee === "fiador" && (
                <Notes
                  tone="warning"
                  items={["Envie a notificação também ao fiador, que responde pela dívida."]}
                />
              )}
              {guarantee === "caucao" && (
                <Notes
                  tone="info"
                  items={[
                    "A caução só é usada no acerto final da rescisão; enquanto o contrato segue, cobre o inquilino.",
                  ]}
                />
              )}
              {guarantee === "sem-garantia" && (
                <Notes
                  tone="danger"
                  items={[
                    "Contrato sem garantia: cabe pedido de despejo liminar por falta de pagamento (art. 59, IX).",
                  ]}
                />
              )}
              <div className="exit-actions">
                {(guarantee === "seguro-fianca" || guarantee === "fiador") && (
                  <Button
                    size="sm"
                    disabled={Boolean(c.guaranteeNotifiedIso)}
                    onClick={() =>
                      log(
                        guarantee === "fiador"
                          ? "Fiador notificado do débito"
                          : "Seguradora comunicada (expectativa de sinistro)",
                        (x) => ({ ...x, guaranteeNotifiedIso: today }),
                      )
                    }
                  >
                    {c.guaranteeNotifiedIso
                      ? `Comunicado em ${formatDate(c.guaranteeNotifiedIso)}`
                      : guarantee === "fiador"
                        ? "Notificar fiador"
                        : "Comunicar seguradora"}
                  </Button>
                )}
                {fees.daysLate >= 30 && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={Boolean(c.legalIso)}
                    onClick={() =>
                      log(
                        "Encaminhado ao jurídico para ação de despejo por falta de pagamento",
                        (x) => ({ ...x, legalIso: today }),
                      )
                    }
                  >
                    {c.legalIso ? "No jurídico" : "Encaminhar ao jurídico"}
                  </Button>
                )}
              </div>
              <p className="panel-note">
                {canPurgeArrears(c.lastPurgeIso, today)
                  ? "Se houver ação, o inquilino ainda pode evitar o despejo pagando o débito no prazo judicial (purga da mora)."
                  : "O inquilino já purgou a mora nos últimos 24 meses: não pode usar de novo."}
              </p>
            </section>
          )}
        </aside>
      </div>
      {dialog === "pagamento" && (
        <PaymentDialog c={c} today={today} onClose={() => setDialog(null)} />
      )}
      {dialog === "acordo" && (
        <AgreementDialog c={c} today={today} balance={balance} onClose={() => setDialog(null)} />
      )}
    </AppShell>
  );
}

function PaymentDialog({ c, today, onClose }: { c: Charge; today: string; onClose: () => void }) {
  const [dateIso, setDateIso] = useState(today);
  const [value, setValue] = useState("");
  const [method, setMethod] = useState("Pix");
  const fees = lateFees({
    amountCents: c.amountCents,
    dueIso: c.dueIso,
    payIso: dateIso,
    finePct: c.finePct,
    monthlyInterestPct: c.interestPct,
  });
  const paidBefore = paidOf(c);
  const dueTotal = Math.max(0, fees.totalCents - paidBefore);
  const cents = toCents(value);
  const owed = {
    interestCents: fees.interestCents,
    fineCents: fees.fineCents,
    principalCents: c.amountCents,
  };
  const before = allocatePayment(paidBefore, owed);
  const after = allocatePayment(paidBefore + cents, owed);
  const alloc = {
    interestCents: after.interestCents - before.interestCents,
    fineCents: after.fineCents - before.fineCents,
    principalCents: after.principalCents - before.principalCents,
  };
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Registrar pagamento · #{c.id}</DialogTitle>
          <DialogDescription>
            Baixa manual (dinheiro, depósito ou pagamento fora do extrato). Devido em{" "}
            {formatDate(dateIso)}: {formatMoney(dueTotal)}.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Data do pagamento">
            <Input type="date" value={dateIso} onChange={(e) => setDateIso(e.target.value)} />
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
          <FormField label="Forma">
            <NativeSelect label="Forma de pagamento" value={method} onChange={setMethod}>
              <option>Pix</option>
              <option>Boleto</option>
              <option>TED</option>
              <option>Dinheiro</option>
            </NativeSelect>
          </FormField>
        </div>
        {cents > 0 && (
          <Notes
            tone={cents < dueTotal ? "warning" : cents > dueTotal ? "info" : "info"}
            items={[
              cents < dueTotal
                ? `Pagamento parcial: abate ${formatMoney(alloc.interestCents + alloc.fineCents)} de juros e multa e ${formatMoney(alloc.principalCents)} do aluguel (CC, art. 354). Ficam ${formatMoney(dueTotal - cents)} em aberto.`
                : cents > dueTotal
                  ? `Pagou ${formatMoney(cents - dueTotal)} a mais: vira crédito na próxima cobrança.`
                  : "Quita a cobrança.",
            ]}
          />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={cents <= 0}
            onClick={() => {
              updateCharge(c.id, (x) => ({
                ...x,
                payments: [...x.payments, { dateIso, cents, method }],
                history: [
                  {
                    dateIso: today,
                    text: `Pagamento de ${formatMoney(cents)} (${method}) registrado manualmente`,
                  },
                  ...x.history,
                ],
              }));
              toast.success("Pagamento registrado.");
              onClose();
            }}
          >
            Registrar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AgreementDialog({
  c,
  today,
  balance,
  onClose,
}: {
  c: Charge;
  today: string;
  balance: number;
  onClose: () => void;
}) {
  const [n, setN] = useState("3");
  const [first, setFirst] = useState(addDays(today, 3));
  const parts = installments(balance, Number(n), first);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Acordo de pagamento · #{c.id}</DialogTitle>
          <DialogDescription>
            Saldo atualizado de {formatMoney(balance)}, com multa e juros até hoje. A régua pausa
            enquanto o acordo estiver em dia.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Parcelas">
            <NativeSelect label="Parcelas" value={n} onChange={setN}>
              {[1, 2, 3, 4, 5, 6].map((x) => (
                <option key={x} value={x}>
                  {x}x
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Primeira parcela">
            <Input type="date" value={first} onChange={(e) => setFirst(e.target.value)} />
          </FormField>
        </div>
        <div className="statement">
          {parts.map((p, i) => (
            <div className="statement-line" key={i}>
              <span>
                Parcela {i + 1} · {formatDate(p.dueIso)}
              </span>
              <b>{formatMoney(p.cents)}</b>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={first < today}
            onClick={() => {
              updateCharge(c.id, (x) => ({
                ...x,
                agreement: { parts, createdIso: today },
                history: [
                  {
                    dateIso: today,
                    text: `Acordo em ${n} parcela(s) enviado para assinatura; régua pausada`,
                  },
                  ...x.history,
                ],
              }));
              toast.success("Acordo registrado. Envie o termo para assinatura do inquilino.");
              onClose();
            }}
          >
            Registrar acordo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- pagamentos (conciliação) ----------

const kindLabel: Record<MatchKind, string> = {
  exato: "Exato",
  parcial: "Parcial",
  "a-maior": "A maior",
  duplicado: "Duplicado",
  "sem-identificacao": "Sem identificação",
};

export function PaymentsPage() {
  const { charges, credits } = useBilling();
  const today = todayIso();
  const [assign, setAssign] = useState<Record<string, string>>({});
  const openCharges = charges.filter((c) => chargeStatus(c, today) !== "Paga");
  const pending = credits.filter((cr) => cr.status === "pendente");
  const matches = reconcile(
    pending,
    openCharges.map((c) => ({
      id: c.id,
      reference: c.reference,
      amountCents: c.amountCents,
      dueIso: c.dueIso,
    })),
    (oc, payIso) => {
      const ch = charges.find((x) => x.id === oc.id);
      return ch ? dueOn(ch, payIso) - paidOf(ch) : oc.amountCents;
    },
  );
  const exact = matches.filter((m) => m.kind === "exato");
  const settled = credits.filter((c) => c.status !== "pendente");

  const settle = (creditId: string, chargeId: string | undefined, kind: MatchKind | "vinculo") => {
    const cr = credits.find((x) => x.id === creditId);
    if (!cr) return;
    setBilling((s) => ({
      charges: s.charges.map((c) =>
        c.id === chargeId
          ? {
              ...c,
              payments: [
                ...c.payments,
                { dateIso: cr.dateIso, cents: cr.amountCents, method: cr.method, creditId },
              ],
              history: [
                {
                  dateIso: today,
                  text:
                    kind === "parcial"
                      ? `Pagamento parcial de ${formatMoney(cr.amountCents)} conciliado; saldo segue em aberto`
                      : kind === "a-maior"
                        ? `Pagamento a maior conciliado; diferença vira crédito`
                        : `Pagamento ${cr.method} de ${formatMoney(cr.amountCents)} conciliado`,
                },
                ...c.history,
              ],
            }
          : c,
      ),
      credits: s.credits.map((x) =>
        x.id === creditId
          ? { ...x, status: kind === "a-maior" ? "credito-gerado" : "conciliado", chargeId }
          : x,
      ),
    }));
  };

  return (
    <AppShell>
      <PageHeader
        title="Pagamentos"
        subtitle="Conciliação do extrato com as cobranças. Só o que está conciliado libera repasse."
      >
        <Button
          disabled={exact.length === 0}
          onClick={() => {
            exact.forEach((m) => settle(m.creditId, m.chargeId, "exato"));
            toast.success(`${exact.length} pagamento(s) conciliado(s).`);
          }}
        >
          <Check />
          Conciliar exatos ({exact.length})
        </Button>
      </PageHeader>
      <section className="kpi-grid">
        <Kpi label="Créditos a conciliar" value={String(pending.length)} />
        <Kpi label="Casados automaticamente" value={String(exact.length)} />
        <Kpi
          label="Exceções"
          value={String(matches.length - exact.length)}
          {...(matches.length - exact.length ? { tone: "danger" as const } : {})}
        />
        <Kpi
          label="Conciliado (libera repasse)"
          value={formatMoney(settled.reduce((a, c) => a + c.amountCents, 0))}
        />
      </section>
      <p className="demo-note">
        Extrato de demonstração (Pix, boleto e TED). Na fase com banco, o extrato chega pela
        integração bancária.
      </p>
      <div className="data-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Crédito</th>
                <th>Valor</th>
                <th>Cobrança sugerida</th>
                <th>Resultado</th>
                <th>Ação</th>
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => {
                const cr = pending.find((x) => x.id === m.creditId);
                const ch = charges.find((x) => x.id === m.chargeId);
                if (!cr) return null;
                return (
                  <tr key={m.creditId}>
                    <td>
                      <b>{cr.payer}</b>
                      <small>
                        {cr.method} · {formatDate(cr.dateIso)}
                        {cr.reference ? ` · ${cr.reference}` : " · sem identificador"}
                      </small>
                    </td>
                    <td>
                      <b>{formatMoney(cr.amountCents)}</b>
                    </td>
                    <td>
                      {ch ? (
                        <Link
                          className="row-link"
                          to="/charges/$chargeId"
                          params={{ chargeId: ch.id }}
                        >
                          #{ch.id} · {ch.property}
                        </Link>
                      ) : (
                        <NativeSelect
                          label={`Vincular crédito de ${cr.payer}`}
                          value={assign[cr.id] ?? ""}
                          onChange={(v) => setAssign((s) => ({ ...s, [cr.id]: v }))}
                        >
                          <option value="">Escolher cobrança…</option>
                          {openCharges.map((oc) => (
                            <option key={oc.id} value={oc.id}>
                              #{oc.id} · {oc.tenant} ·{" "}
                              {formatMoney(dueOn(oc, cr.dateIso) - paidOf(oc))}
                            </option>
                          ))}
                        </NativeSelect>
                      )}
                    </td>
                    <td>
                      <StatusBadge>{kindLabel[m.kind]}</StatusBadge>
                      {m.kind === "parcial" && (
                        <small>faltam {formatMoney(-m.differenceCents)} (encargos de atraso)</small>
                      )}
                      {m.kind === "a-maior" && (
                        <small>{formatMoney(m.differenceCents)} a mais</small>
                      )}
                      {m.kind === "duplicado" && <small>cobrança já quitada</small>}
                    </td>
                    <td>
                      {m.kind === "exato" && (
                        <Button size="sm" onClick={() => settle(cr.id, m.chargeId, "exato")}>
                          Conciliar
                        </Button>
                      )}
                      {m.kind === "parcial" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => settle(cr.id, m.chargeId, "parcial")}
                        >
                          Baixa parcial
                        </Button>
                      )}
                      {m.kind === "a-maior" && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => settle(cr.id, m.chargeId, "a-maior")}
                        >
                          Baixar e gerar crédito
                        </Button>
                      )}
                      {m.kind === "duplicado" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="danger-outline"
                          onClick={() => {
                            setBilling((s) => ({
                              ...s,
                              credits: s.credits.map((x) =>
                                x.id === cr.id ? { ...x, status: "estorno" } : x,
                              ),
                            }));
                            toast.success("Marcado para devolução ao pagador.");
                          }}
                        >
                          Devolver ao pagador
                        </Button>
                      )}
                      {m.kind === "sem-identificacao" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!assign[cr.id]}
                          onClick={() => settle(cr.id, assign[cr.id], "vinculo")}
                        >
                          Vincular
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {matches.length === 0 && (
            <div className="search-empty">
              <Check />
              <b>Extrato todo conciliado</b>
            </div>
          )}
        </div>
      </div>
      {settled.length > 0 && (
        <section className="panel settled-panel">
          <SectionTitle title="Conciliados nesta sessão" />
          {settled.map((cr) => (
            <div className="key-row" key={cr.id}>
              <div>
                <b>
                  {cr.payer} · {formatMoney(cr.amountCents)}
                </b>
                <p>
                  {cr.method} · {formatDate(cr.dateIso)}
                  {cr.chargeId ? ` · cobrança #${cr.chargeId}` : ""}
                </p>
              </div>
              <StatusBadge>
                {cr.status === "estorno"
                  ? "Devolução"
                  : cr.status === "credito-gerado"
                    ? "Crédito gerado"
                    : "Conciliado"}
              </StatusBadge>
            </div>
          ))}
        </section>
      )}
    </AppShell>
  );
}
