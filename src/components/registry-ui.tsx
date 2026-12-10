// Fluxos de Imóveis, Proprietários e Inquilinos.
// Regras em src/lib/registry-rules.ts; dados de demonstração em src/lib/registry-data.ts.
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, Check, KeyRound, Plus, Search } from "lucide-react";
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
  SectionTitle,
  StatusBadge,
  ToneIcon,
} from "@/components/rental-ui";
import { FormField, NativeSelect, Notes } from "@/components/form-bits";
import { cn } from "@/lib/utils";
import { addDays, formatDate, formatMoney, todayIso } from "@/lib/contract-rules";
import {
  compareInspections,
  conditionScale,
  overdueLoans,
  rentTaxRule,
  screenTenant,
  splitByShares,
  type Condition,
  type InspectionItem,
} from "@/lib/registry-rules";
import {
  setRegistry,
  updateOwner,
  updateProperty,
  useRegistry,
  type Application,
  type Owner,
  type Property,
} from "@/lib/registry-data";

const INCOME_MULTIPLIER = 3;

function toCents(value: string): number {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

function pendingOf(p: Property, today: string): string[] {
  const list: string[] = [];
  const late = overdueLoans(p.keys.loans, today);
  if (late.length) list.push(`Chave fora do prazo com ${late.map((l) => l.holder).join(", ")}`);
  const missing = p.documents.filter((d) => !d.ok);
  if (missing.length) list.push(`Documento pendente: ${missing.map((d) => d.name).join(", ")}`);
  if (p.status === "Ocupado" && !p.inspections.some((i) => i.kind === "entrada"))
    list.push("Sem vistoria de entrada");
  return list;
}

function bankStatus(o: Owner): string {
  if (!o.bank.holderMatches) return "Titular diferente";
  return o.bank.verified ? "Verificada" : "Pendente";
}

// ---------- imóveis ----------

export function PropertiesPage() {
  const { properties, owners, tenants } = useRegistry();
  const today = todayIso();
  const [tab, setTab] = useState<"todos" | "disponiveis" | "pendencias">("todos");
  const [query, setQuery] = useState("");
  const ownerName = (id: string) => owners.find((o) => o.id === id)?.name ?? id;
  const withPending = properties.filter((p) => pendingOf(p, today).length > 0);
  const lateKeys = properties.filter((p) => overdueLoans(p.keys.loans, today).length > 0).length;
  const list = (
    tab === "disponiveis"
      ? properties.filter((p) => p.status === "Disponível")
      : tab === "pendencias"
        ? withPending
        : properties
  ).filter((p) => `${p.name} ${p.address}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <AppShell>
      <PageHeader title="Imóveis" subtitle="Carteira, proprietários, encargos, chaves e vistorias.">
        <Button asChild>
          <Link to="/properties/new">
            <Plus />
            Adicionar imóvel
          </Link>
        </Button>
      </PageHeader>
      <section className="kpi-grid">
        <Kpi label="Imóveis" value={String(properties.length)} />
        <Kpi
          label="Ocupados"
          value={String(properties.filter((p) => p.status === "Ocupado").length)}
        />
        <Kpi
          label="Disponíveis"
          value={String(properties.filter((p) => p.status === "Disponível").length)}
        />
        <Kpi
          label="Chaves fora do prazo"
          value={String(lateKeys)}
          {...(lateKeys ? { tone: "danger" as const } : {})}
        />
      </section>
      <div className="tabs" role="tablist" aria-label="Filtro de imóveis">
        {(
          [
            ["todos", "Todos", null],
            [
              "disponiveis",
              "Disponíveis",
              properties.filter((p) => p.status === "Disponível").length,
            ],
            ["pendencias", "Com pendências", withPending.length],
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
            {count !== null && <span className="tab-count">{count}</span>}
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
            aria-label="Buscar imóveis"
            placeholder="Buscar por nome ou endereço"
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
                <th>Imóvel</th>
                <th>Proprietários</th>
                <th>Inquilino</th>
                <th>Aluguel</th>
                <th>Status</th>
                <th>Pendências</th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => {
                const pend = pendingOf(p, today);
                return (
                  <tr key={p.id}>
                    <td>
                      <Link
                        className="row-link"
                        to="/properties/$propertyId"
                        params={{ propertyId: p.id }}
                      >
                        <b>{p.name}</b>
                      </Link>
                      <small>{p.address}</small>
                    </td>
                    <td>
                      {p.owners.map((o) => (
                        <span className="owner-chip" key={o.ownerId}>
                          {ownerName(o.ownerId)} · {o.share}%
                        </span>
                      ))}
                    </td>
                    <td>
                      {tenants.find((t) => t.id === p.tenantId)?.name ?? (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <b>{formatMoney(p.rentCents)}</b>
                    </td>
                    <td>
                      <StatusBadge>{p.status}</StatusBadge>
                    </td>
                    <td>
                      {pend.length === 0 ? (
                        <span className="muted">Nenhuma</span>
                      ) : (
                        <span className="attention-count">
                          <ToneIcon tone="warning" />
                          {pend[0]}
                          {pend.length > 1 && ` +${pend.length - 1}`}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {list.length === 0 && (
            <div className="search-empty">
              <Check />
              <b>Nenhum imóvel nesta lista</b>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

export function PropertyDetailPage({ propertyId }: { propertyId: string }) {
  const { properties, owners, tenants } = useRegistry();
  const p = properties.find((x) => x.id === propertyId);
  const today = todayIso();
  const [dialog, setDialog] = useState<null | "chave" | "vistoria">(null);

  if (!p) {
    return (
      <AppShell>
        <div className="breadcrumb">
          <Link to="/properties">
            <ArrowLeft />
            Imóveis
          </Link>
        </div>
        <div className="panel search-empty">
          <Search />
          <b>Imóvel não encontrado</b>
        </div>
      </AppShell>
    );
  }

  const tenant = tenants.find((t) => t.id === p.tenantId);
  const pend = pendingOf(p, today);
  const ownersOf = p.owners.map((o) => ({ ...o, owner: owners.find((x) => x.id === o.ownerId) }));
  const gross = splitByShares(
    p.rentCents,
    p.owners.map((o) => o.share),
  );
  const billTotal =
    p.rentCents +
    p.charges.filter((c) => c.payer === "inquilino" && c.inBill).reduce((a, c) => a + c.cents, 0);
  const entry = p.inspections.find((i) => i.kind === "entrada");
  const exit = p.inspections.find((i) => i.kind === "saida");
  const diffs = entry && exit ? compareInspections(entry.items, exit.items) : [];
  const late = overdueLoans(p.keys.loans, today);

  return (
    <AppShell>
      <div className="breadcrumb">
        <Link to="/properties">
          <ArrowLeft />
          Imóveis
        </Link>
        <span>/</span>
        {p.name}
      </div>
      <PageHeader title={p.name} subtitle={p.address}>
        <Button variant="outline" onClick={() => setDialog("chave")}>
          <KeyRound />
          Registrar retirada de chave
        </Button>
        <Button onClick={() => setDialog("vistoria")}>Nova vistoria</Button>
      </PageHeader>
      <div className="title-status">
        <StatusBadge>{p.status}</StatusBadge>
        <span>
          {p.type}
          {p.contractId && (
            <>
              {" · "}
              <Link
                className="row-link"
                to="/contracts/$contractId"
                params={{ contractId: p.contractId }}
              >
                contrato #{p.contractId}
              </Link>
            </>
          )}
          {tenant && ` · ${tenant.name}`}
        </span>
      </div>

      <div className="detail-grid">
        <div>
          {pend.length > 0 && (
            <section className="panel contract-alerts">
              <SectionTitle title="Pendências" />
              <Notes tone="warning" items={pend} />
            </section>
          )}

          <section className="panel">
            <SectionTitle
              title="Proprietários e repasse"
              subtitle={`Aluguel de ${formatMoney(p.rentCents)} dividido pela participação`}
            />
            <div className="table-scroll">
              <table className="compact">
                <thead>
                  <tr>
                    <th>Proprietário</th>
                    <th>Participação</th>
                    <th>Aluguel bruto</th>
                    <th>Taxa de adm.</th>
                    <th>Repasse estimado</th>
                    <th>Conta</th>
                  </tr>
                </thead>
                <tbody>
                  {ownersOf.map((o, i) => {
                    const g = gross[i] ?? 0;
                    const fee = Math.round((g * (o.owner?.adminFeePct ?? 0)) / 100);
                    return (
                      <tr key={o.ownerId}>
                        <td>
                          <b>{o.owner?.name}</b>
                          <small>
                            {o.owner?.type === "PJ" ? "Pessoa jurídica" : "Pessoa física"}
                          </small>
                        </td>
                        <td>{o.share}%</td>
                        <td>{formatMoney(g)}</td>
                        <td>
                          − {formatMoney(fee)}
                          <small>{o.owner?.adminFeePct}%</small>
                        </td>
                        <td>
                          <b>{formatMoney(g - fee)}</b>
                        </td>
                        <td>{o.owner && <StatusBadge>{bankStatus(o.owner)}</StatusBadge>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {tenant && ownersOf[0]?.owner && (
              <p className="panel-note">
                Imposto de renda: {rentTaxRule(ownersOf[0].owner.type, tenant.type).detail}
              </p>
            )}
          </section>

          <section className="panel">
            <SectionTitle
              title="Encargos"
              subtitle={`Boleto do inquilino: ${formatMoney(billTotal)} por mês`}
            />
            <div className="table-scroll">
              <table className="compact">
                <thead>
                  <tr>
                    <th>Encargo</th>
                    <th>Valor</th>
                    <th>Quem paga</th>
                    <th>No boleto</th>
                  </tr>
                </thead>
                <tbody>
                  {p.charges.map((c, i) => (
                    <tr key={c.label}>
                      <td>{c.label}</td>
                      <td>{formatMoney(c.cents)}</td>
                      <td>
                        <NativeSelect
                          label={`Quem paga ${c.label}`}
                          value={c.payer}
                          onChange={(v) =>
                            updateProperty(p.id, (x) => ({
                              ...x,
                              charges: x.charges.map((y, j) =>
                                j === i ? { ...y, payer: v as "inquilino" | "proprietario" } : y,
                              ),
                            }))
                          }
                        >
                          <option value="inquilino">Inquilino</option>
                          <option value="proprietario">Proprietário</option>
                        </NativeSelect>
                      </td>
                      <td>
                        <Checkbox
                          aria-label={`${c.label} no boleto`}
                          checked={c.inBill}
                          onCheckedChange={(v) =>
                            updateProperty(p.id, (x) => ({
                              ...x,
                              charges: x.charges.map((y, j) =>
                                j === i ? { ...y, inBill: Boolean(v) } : y,
                              ),
                            }))
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="panel-note">
              Despesas ordinárias de condomínio são do inquilino; extraordinárias (obras, fachada,
              segurança) e o seguro incêndio são do proprietário, salvo cláusula em contrário (Lei
              8.245, arts. 22 e 23).
            </p>
          </section>

          <section className="panel">
            <SectionTitle
              title="Vistorias"
              {...(entry && exit
                ? { subtitle: "Entrada × saída: só aparecem os itens que pioraram" }
                : {})}
            />
            {p.inspections.length === 0 && <p className="muted">Nenhuma vistoria registrada.</p>}
            <div className="inspection-list">
              {p.inspections.map((i) => (
                <div className="inspection-row" key={i.kind + i.dateIso}>
                  <b>Vistoria de {i.kind}</b>
                  <span>
                    {formatDate(i.dateIso)} · {i.inspector} · {i.items.length} itens
                  </span>
                  <StatusBadge>{i.signedByTenant ? "Assinada" : "Sem assinatura"}</StatusBadge>
                </div>
              ))}
            </div>
            {entry && exit && (
              <>
                {diffs.length === 0 ? (
                  <Notes tone="info" items={["Nenhum item piorou entre a entrada e a saída."]} />
                ) : (
                  <div className="table-scroll">
                    <table className="compact">
                      <thead>
                        <tr>
                          <th>Cômodo</th>
                          <th>Item</th>
                          <th>Entrada</th>
                          <th>Saída</th>
                          <th>Avaliação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diffs.map((d) => (
                          <tr key={d.room + d.item}>
                            <td>{d.room}</td>
                            <td>{d.item}</td>
                            <td>{d.entry}</td>
                            <td>
                              <b>{d.exit}</b>
                            </td>
                            <td>
                              <span className="attention-count">
                                <ToneIcon tone={d.likelyDamage ? "danger" : "info"} />
                                {d.likelyDamage
                                  ? "Provável dano: cobrar reparo"
                                  : "Pode ser desgaste natural"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {p.contractId && diffs.some((d) => d.likelyDamage) && (
                  <p className="panel-note">
                    Leve o orçamento dos reparos para o{" "}
                    <Link
                      className="row-link"
                      to="/contracts/$contractId"
                      params={{ contractId: p.contractId }}
                    >
                      acerto da rescisão do contrato #{p.contractId}
                    </Link>
                    . Desgaste natural não é cobrado do inquilino.
                  </p>
                )}
              </>
            )}
          </section>
        </div>

        <aside>
          <section className="panel">
            <SectionTitle
              title="Chaves"
              subtitle={`${p.keys.copies} cópia(s) · ${p.keys.location}`}
            />
            {p.keys.loans.length === 0 && <p className="muted">Nenhuma retirada registrada.</p>}
            {[...p.keys.loans].reverse().map((l, idx) => {
              const i = p.keys.loans.length - 1 - idx;
              const isLate = late.includes(l);
              return (
                <div className="key-row" key={l.holder + l.outIso}>
                  <div>
                    <b>{l.holder}</b>
                    <p>
                      {l.reason} · saiu {formatDate(l.outIso)} · volta até {formatDate(l.dueIso)}
                    </p>
                  </div>
                  <StatusBadge>
                    {l.returnedIso ? "Devolvida" : isLate ? "Fora do prazo" : "Com retirada"}
                  </StatusBadge>
                  {!l.returnedIso && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        updateProperty(p.id, (x) => ({
                          ...x,
                          keys: {
                            ...x.keys,
                            loans: x.keys.loans.map((y, j) =>
                              j === i ? { ...y, returnedIso: today } : y,
                            ),
                          },
                        }));
                        toast.success(`Devolução da chave por ${l.holder} registrada.`);
                      }}
                    >
                      Registrar devolução
                    </Button>
                  )}
                </div>
              );
            })}
          </section>
          <section className="panel">
            <SectionTitle title="Documentos do imóvel" />
            {p.documents.map((d) => (
              <div className="event-row" key={d.name}>
                <ToneIcon
                  tone={d.ok ? "success" : "warning"}
                  className={cn("event-icon", d.ok ? "tone-success" : "tone-warning")}
                />
                <div>
                  <b>{d.name}</b>
                  <p>{d.ok ? "Recebido" : "Pendente"}</p>
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>
      {dialog === "chave" && <KeyDialog p={p} today={today} onClose={() => setDialog(null)} />}
      {dialog === "vistoria" && (
        <InspectionDialog p={p} today={today} onClose={() => setDialog(null)} />
      )}
    </AppShell>
  );
}

function KeyDialog({ p, today, onClose }: { p: Property; today: string; onClose: () => void }) {
  const [holder, setHolder] = useState("");
  const [reason, setReason] = useState("Visita com cliente");
  const [due, setDue] = useState(addDays(today, 1));
  const errors = [
    ...(holder.trim() ? [] : ["Informe quem está retirando a chave."]),
    ...(due < today ? ["A devolução não pode ser antes de hoje."] : []),
  ];
  const outNow = p.keys.loans.filter((l) => !l.returnedIso).length;
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Retirada de chave · {p.name}</DialogTitle>
          <DialogDescription>
            {outNow >= p.keys.copies
              ? "Todas as cópias já estão fora. Registre a devolução de alguma antes."
              : `${p.keys.copies - outNow} de ${p.keys.copies} cópia(s) disponível(is).`}
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Quem retira">
            <Input value={holder} onChange={(e) => setHolder(e.target.value)} />
          </FormField>
          <FormField label="Motivo">
            <NativeSelect label="Motivo" value={reason} onChange={setReason}>
              <option>Visita com cliente</option>
              <option>Vistoria</option>
              <option>Manutenção</option>
              <option>Entrega ao inquilino</option>
            </NativeSelect>
          </FormField>
          <FormField label="Devolução prevista">
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </FormField>
        </div>
        <Notes tone="danger" items={holder ? errors : []} />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={errors.length > 0 || outNow >= p.keys.copies}
            onClick={() => {
              updateProperty(p.id, (x) => ({
                ...x,
                keys: {
                  ...x.keys,
                  loans: [...x.keys.loans, { holder, reason, outIso: today, dueIso: due }],
                },
              }));
              toast.success("Retirada registrada.");
              onClose();
            }}
          >
            Registrar retirada
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const inspectionTemplate: Array<[string, string[]]> = [
  ["Sala", ["Piso", "Pintura", "Janelas"]],
  ["Cozinha", ["Armários", "Torneira", "Fogão"]],
  ["Quarto 1", ["Piso", "Pintura", "Porta"]],
  ["Banheiro", ["Box", "Louças", "Chuveiro"]],
];

function InspectionDialog({
  p,
  today,
  onClose,
}: {
  p: Property;
  today: string;
  onClose: () => void;
}) {
  const hasEntry = p.inspections.some((i) => i.kind === "entrada");
  const [kind, setKind] = useState<"entrada" | "saida">(hasEntry ? "saida" : "entrada");
  const [items, setItems] = useState<InspectionItem[]>(
    inspectionTemplate.flatMap(([room, list]) =>
      list.map((item) => ({ room, item, condition: "Bom" as Condition })),
    ),
  );
  const [signed, setSigned] = useState(false);
  const entry = p.inspections.find((i) => i.kind === "entrada");
  const preview = kind === "saida" && entry ? compareInspections(entry.items, items) : [];
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Nova vistoria · {p.name}</DialogTitle>
          <DialogDescription>
            Registre o estado de cada item. Fotos entram na fase com banco de dados.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Tipo">
            <NativeSelect
              label="Tipo de vistoria"
              value={kind}
              onChange={(v) => setKind(v as "entrada" | "saida")}
            >
              <option value="entrada">Entrada</option>
              <option value="saida">Saída</option>
            </NativeSelect>
          </FormField>
          <label className="check-line">
            <Checkbox checked={signed} onCheckedChange={(v) => setSigned(Boolean(v))} />
            <span>
              Assinada pelo inquilino
              <small>Sem assinatura, o laudo vale menos numa disputa.</small>
            </span>
          </label>
        </div>
        {kind === "saida" && !entry && (
          <Notes
            tone="warning"
            items={["Não há vistoria de entrada: a comparação não será possível."]}
          />
        )}
        <div className="inspection-grid">
          {items.map((it, i) => (
            <label key={it.room + it.item}>
              <span>
                {it.room} · {it.item}
              </span>
              <NativeSelect
                label={`${it.room} ${it.item}`}
                value={it.condition}
                onChange={(v) =>
                  setItems((s) =>
                    s.map((x, j) => (j === i ? { ...x, condition: v as Condition } : x)),
                  )
                }
              >
                {conditionScale.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </NativeSelect>
            </label>
          ))}
        </div>
        {preview.length > 0 && (
          <Notes
            tone="warning"
            items={preview.map(
              (d) =>
                `${d.room} · ${d.item}: ${d.entry} → ${d.exit}${d.likelyDamage ? " (provável dano)" : ""}`,
            )}
          />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              updateProperty(p.id, (x) => ({
                ...x,
                inspections: [
                  ...x.inspections.filter((i) => i.kind !== kind),
                  {
                    kind,
                    dateIso: today,
                    inspector: "Equipe Locatto",
                    signedByTenant: signed,
                    items,
                  },
                ],
              }));
              toast.success(`Vistoria de ${kind} registrada.`);
              onClose();
            }}
          >
            Salvar vistoria
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- proprietários ----------

export function LandlordsPage() {
  const { owners, properties, tenants } = useRegistry();
  const [open, setOpen] = useState<string | null>(null);
  const rows = owners.map((o) => {
    const mine = properties.filter((p) => p.owners.some((x) => x.ownerId === o.id));
    const monthly = mine.reduce((sum, p) => {
      const share = p.owners.find((x) => x.ownerId === o.id)?.share ?? 0;
      return sum + (p.status === "Ocupado" ? Math.round((p.rentCents * share) / 100) : 0);
    }, 0);
    return { o, mine, monthly };
  });
  const blocked = rows.filter((r) => bankStatus(r.o) !== "Verificada").length;
  const current = rows.find((r) => r.o.id === open);

  return (
    <AppShell>
      <PageHeader
        title="Proprietários"
        subtitle="Participação nos imóveis, conta para repasse e regras de administração."
      />
      <section className="kpi-grid">
        <Kpi label="Proprietários" value={String(owners.length)} />
        <Kpi label="Pessoa jurídica" value={String(owners.filter((o) => o.type === "PJ").length)} />
        <Kpi
          label="Repasse bloqueado por conta"
          value={String(blocked)}
          {...(blocked ? { tone: "danger" as const } : {})}
        />
        <Kpi
          label="Aluguel administrado/mês"
          value={formatMoney(rows.reduce((a, r) => a + r.monthly, 0))}
        />
      </section>
      <div className="data-panel">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Proprietário</th>
                <th>Imóveis</th>
                <th>Aluguel atribuído</th>
                <th>Taxa</th>
                <th>Limite sem consulta</th>
                <th>Conta para repasse</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ o, mine, monthly }) => (
                <tr key={o.id}>
                  <td>
                    <button className="row-link link-button" onClick={() => setOpen(o.id)}>
                      <b>{o.name}</b>
                    </button>
                    <small>
                      {o.type} · {o.doc}
                    </small>
                  </td>
                  <td>
                    {mine.map((p) => (
                      <span className="owner-chip" key={p.id}>
                        {p.name} · {p.owners.find((x) => x.ownerId === o.id)?.share}%
                      </span>
                    ))}
                  </td>
                  <td>{formatMoney(monthly)}</td>
                  <td>{o.adminFeePct}%</td>
                  <td>{formatMoney(o.spendLimitCents)}</td>
                  <td>
                    <StatusBadge>{bankStatus(o)}</StatusBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {current && (
        <Dialog open onOpenChange={(v) => !v && setOpen(null)}>
          <DialogContent className="wizard-dialog">
            <DialogHeader>
              <DialogTitle>{current.o.name}</DialogTitle>
              <DialogDescription>
                {current.o.type === "PJ" ? "Pessoa jurídica" : "Pessoa física"} · {current.o.doc} ·{" "}
                {current.o.email}
              </DialogDescription>
            </DialogHeader>
            <section>
              <SectionTitle title="Conta para repasse" />
              <div className="key-row">
                <div>
                  <b>{current.o.bank.label}</b>
                  <p>Chave Pix: {current.o.bank.pix}</p>
                </div>
                <StatusBadge>{bankStatus(current.o)}</StatusBadge>
                {bankStatus(current.o) === "Pendente" && (
                  <Button
                    size="sm"
                    onClick={() => {
                      updateOwner(current.o.id, (x) => ({
                        ...x,
                        bank: { ...x.bank, verified: true },
                      }));
                      toast.success("Titularidade confirmada. Repasses liberados.");
                    }}
                  >
                    Confirmar titularidade
                  </Button>
                )}
              </div>
              {!current.o.bank.holderMatches && (
                <Notes
                  tone="danger"
                  items={[
                    `O titular da conta não corresponde ao proprietário (${current.o.name}). Repasses ficam bloqueados até receber uma conta em nome dele ou uma procuração.`,
                  ]}
                />
              )}
              {current.o.bank.holderMatches && !current.o.bank.verified && (
                <Notes
                  tone="warning"
                  items={["Repasses bloqueados até confirmar a titularidade da conta."]}
                />
              )}
            </section>
            <section>
              <SectionTitle title="Imóveis e imposto de renda" />
              {current.mine.map((p) => {
                const tenant = tenants.find((t) => t.id === p.tenantId);
                const rule = tenant ? rentTaxRule(current.o.type, tenant.type) : null;
                return (
                  <div className="key-row" key={p.id}>
                    <div>
                      <b>
                        {p.name} · {p.owners.find((x) => x.ownerId === current.o.id)?.share}%
                      </b>
                      <p>
                        {rule
                          ? `${rule.who}: ${rule.detail}`
                          : "Imóvel disponível, sem aluguel no momento."}
                      </p>
                    </div>
                  </div>
                );
              })}
            </section>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(null)}>
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </AppShell>
  );
}

// ---------- inquilinos e análise cadastral ----------

const verdictLabel = {
  aprovado: "Aprovado",
  "aprovado-com-garantia": "Aprovado com garantia",
  reprovado: "Reprovado",
  "sem-consentimento": "Sem autorização",
} as const;

export function TenantsPage() {
  const { tenants, properties, applications, owners } = useRegistry();
  const taxFor = (propertyId: string, tenantType: "PF" | "PJ") => {
    const ownerId = properties.find((p) => p.id === propertyId)?.owners[0]?.ownerId;
    const ownerType = owners.find((o) => o.id === ownerId)?.type ?? "PF";
    return rentTaxRule(ownerType, tenantType);
  };
  const [tab, setTab] = useState<"inquilinos" | "analises">("inquilinos");
  const [newOpen, setNewOpen] = useState(false);
  const prop = (id: string) => properties.find((p) => p.id === id);
  const screened = (a: Application) => {
    const p = prop(a.propertyId);
    const condo = p?.charges.find((c) => c.label.startsWith("Condomínio"))?.cents ?? 0;
    const iptu = p?.charges.find((c) => c.label === "IPTU")?.cents ?? 0;
    return screenTenant({
      incomesCents: a.incomesCents,
      rentCents: p?.rentCents ?? 0,
      condoCents: condo,
      iptuCents: iptu,
      score: a.score,
      restrictions: a.restrictions,
      consent: a.consent,
      incomeMultiplier: INCOME_MULTIPLIER,
    });
  };

  return (
    <AppShell>
      <PageHeader
        title="Inquilinos"
        subtitle="Locatários ativos e análise cadastral de candidatos."
      >
        <Button
          onClick={() => {
            setTab("analises");
            setNewOpen(true);
          }}
        >
          <Plus />
          Nova análise cadastral
        </Button>
      </PageHeader>
      <div className="tabs" role="tablist" aria-label="Inquilinos">
        <button
          role="tab"
          aria-selected={tab === "inquilinos"}
          className={tab === "inquilinos" ? "active" : ""}
          onClick={() => setTab("inquilinos")}
        >
          Inquilinos<span className="tab-count">{tenants.length}</span>
        </button>
        <button
          role="tab"
          aria-selected={tab === "analises"}
          className={tab === "analises" ? "active" : ""}
          onClick={() => setTab("analises")}
        >
          Análises cadastrais<span className="tab-count">{applications.length}</span>
        </button>
      </div>
      {tab === "inquilinos" ? (
        <div className="data-panel">
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Inquilino</th>
                  <th>Imóvel</th>
                  <th>Contrato</th>
                  <th>Pagamento</th>
                  <th>Imposto de renda</th>
                </tr>
              </thead>
              <tbody>
                {tenants.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <b>{t.name}</b>
                      <small>
                        {t.type} · {t.doc}
                      </small>
                    </td>
                    <td>
                      <Link
                        className="row-link"
                        to="/properties/$propertyId"
                        params={{ propertyId: t.propertyId }}
                      >
                        {prop(t.propertyId)?.name}
                      </Link>
                    </td>
                    <td>
                      <Link
                        className="row-link"
                        to="/contracts/$contractId"
                        params={{ contractId: t.contractId }}
                      >
                        #{t.contractId}
                      </Link>
                    </td>
                    <td>
                      <StatusBadge>{t.payment}</StatusBadge>
                    </td>
                    <td>
                      {taxFor(t.propertyId, t.type).withholding ? (
                        "Retém IR na fonte e emite informe"
                      ) : (
                        <span className="muted">Sem retenção</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <>
          <p className="demo-note">
            Renda mínima: {INCOME_MULTIPLIER}× o pacote (aluguel + condomínio + IPTU), padrão
            configurável. Consulta de crédito de demonstração.
          </p>
          <div className="data-panel">
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Candidato</th>
                    <th>Imóvel</th>
                    <th>Renda</th>
                    <th>Pacote mensal</th>
                    <th>Score</th>
                    <th>Parecer</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => {
                    const r = screened(a);
                    return (
                      <tr key={a.id}>
                        <td>
                          <b>{a.candidate}</b>
                          <small>{formatDate(a.createdIso)}</small>
                        </td>
                        <td>{prop(a.propertyId)?.name}</td>
                        <td>
                          {formatMoney(r.incomeCents)}
                          <small>
                            {r.ratio.toFixed(1)}× o pacote
                            {a.incomesCents.length > 1 ? ` · ${a.incomesCents.length} rendas` : ""}
                          </small>
                        </td>
                        <td>{formatMoney(r.packageCents)}</td>
                        <td>{a.score}</td>
                        <td>
                          <StatusBadge>{verdictLabel[r.verdict]}</StatusBadge>
                          {r.issues[0] && <small>{r.issues[0]}</small>}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      {newOpen && <ScreeningDialog onClose={() => setNewOpen(false)} />}
    </AppShell>
  );
}

function ScreeningDialog({ onClose }: { onClose: () => void }) {
  const { properties } = useRegistry();
  const available = properties.filter((p) => p.status === "Disponível");
  const [candidate, setCandidate] = useState("");
  const [propertyId, setPropertyId] = useState(available[0]?.id ?? "");
  const [incomes, setIncomes] = useState<string[]>([""]);
  const [score, setScore] = useState("650");
  const [restrictions, setRestrictions] = useState<Application["restrictions"]>("nenhuma");
  const [consent, setConsent] = useState(false);
  const p = properties.find((x) => x.id === propertyId);
  const result = screenTenant({
    incomesCents: incomes.map(toCents),
    rentCents: p?.rentCents ?? 0,
    condoCents: p?.charges.find((c) => c.label.startsWith("Condomínio"))?.cents ?? 0,
    iptuCents: p?.charges.find((c) => c.label === "IPTU")?.cents ?? 0,
    score: Number(score) || 0,
    restrictions,
    consent,
    incomeMultiplier: INCOME_MULTIPLIER,
  });
  const canSave = candidate.trim() && p && consent && incomes.some((i) => toCents(i) > 0);
  return (
    <Dialog open onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="wizard-dialog">
        <DialogHeader>
          <DialogTitle>Nova análise cadastral</DialogTitle>
          <DialogDescription>
            Some a renda de quem vai morar no imóvel. O parecer sugere a garantia.
          </DialogDescription>
        </DialogHeader>
        <div className="form-grid">
          <FormField label="Candidato">
            <Input value={candidate} onChange={(e) => setCandidate(e.target.value)} />
          </FormField>
          <FormField
            label="Imóvel"
            hint={
              p
                ? `Pacote: ${formatMoney(result.packageCents)} · renda mínima ${formatMoney(result.requiredIncomeCents)}`
                : undefined
            }
          >
            <NativeSelect label="Imóvel" value={propertyId} onChange={setPropertyId}>
              {available.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          {incomes.map((v, i) => (
            <FormField
              key={i}
              label={i === 0 ? "Renda mensal comprovada (R$)" : `Renda de outro morador ${i} (R$)`}
            >
              <Input
                type="number"
                min="0"
                step="0.01"
                value={v}
                onChange={(e) => setIncomes((s) => s.map((x, j) => (j === i ? e.target.value : x)))}
              />
            </FormField>
          ))}
          {incomes.length < 3 && (
            <Button
              variant="outline"
              size="sm"
              className="self-start"
              onClick={() => setIncomes((s) => [...s, ""])}
            >
              <Plus />
              Somar renda de outro morador
            </Button>
          )}
          <FormField label="Score de crédito">
            <Input
              type="number"
              min="0"
              max="1000"
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </FormField>
          <FormField label="Restrições">
            <NativeSelect
              label="Restrições"
              value={restrictions}
              onChange={(v) => setRestrictions(v as Application["restrictions"])}
            >
              <option value="nenhuma">Nenhuma</option>
              <option value="antiga-quitada">Antiga, já quitada</option>
              <option value="ativa">Ativa</option>
            </NativeSelect>
          </FormField>
          <label className="check-line span-2">
            <Checkbox checked={consent} onCheckedChange={(v) => setConsent(Boolean(v))} />
            <span>
              Candidato autorizou a consulta de crédito
              <small>Exigido pela LGPD; a autorização fica registrada com data.</small>
            </span>
          </label>
        </div>
        <div className={cn("screening-result", `verdict-${result.verdict}`)}>
          <StatusBadge>{verdictLabel[result.verdict]}</StatusBadge>
          <ul>
            {result.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {result.suggestedGuarantees.length > 0 && (
            <p>Garantias indicadas: {result.suggestedGuarantees.join(", ")}.</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={!canSave}
            onClick={() => {
              setRegistry((s) => ({
                ...s,
                applications: [
                  {
                    id: `a${Date.now()}`,
                    candidate,
                    propertyId,
                    incomesCents: incomes.map(toCents).filter((x) => x > 0),
                    score: Number(score) || 0,
                    restrictions,
                    consent,
                    createdIso: todayIso(),
                  },
                  ...s.applications,
                ],
              }));
              toast.success(
                `Análise de ${candidate} salva: ${verdictLabel[result.verdict].toLowerCase()}.`,
              );
              onClose();
            }}
          >
            Salvar análise
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
