// Cobranças e extrato bancário de demonstração, derivados dos contratos e imóveis de demonstração.
import { useSyncExternalStore } from "react";
import { addDays, addMonths, todayIso } from "./contract-rules";
import { getContracts } from "./contracts-data";
import {
  buildBill,
  effectiveDueDate,
  lateFees,
  type BankCredit,
  type BillLine,
} from "./billing-rules";

export interface Payment {
  dateIso: string;
  cents: number;
  method: string;
  creditId?: string | undefined;
}

export interface Charge {
  id: string;
  contractId: string;
  tenant: string;
  property: string;
  competenceIso: string; // AAAA-MM-01
  dueIso: string;
  lines: BillLine[];
  amountCents: number;
  finePct: number;
  interestPct: number;
  reference: string; // nosso número / txid
  payments: Payment[];
  agreement?:
    | {
        parts: Array<{ dueIso: string; cents: number; paidIso?: string | undefined }>;
        createdIso: string;
      }
    | undefined;
  guaranteeNotifiedIso?: string | undefined;
  legalIso?: string | undefined;
  lastPurgeIso?: string | undefined;
  settledByAgreementIso?: string | undefined;
  history: Array<{ dateIso: string; text: string }>;
}

export interface Credit extends BankCredit {
  status: "pendente" | "conciliado" | "credito-gerado" | "estorno";
  chargeId?: string | undefined;
}

/** Valor devido numa data: saldo com multa e juros se estiver atrasado. */
export function dueOn(c: Charge, payIso: string): number {
  const fees = lateFees({
    amountCents: c.amountCents,
    dueIso: c.dueIso,
    payIso,
    finePct: c.finePct,
    monthlyInterestPct: c.interestPct,
  });
  return fees.totalCents;
}

export function paidOf(c: Charge): number {
  return c.payments.reduce((a, p) => a + p.cents, 0);
}

export function chargeStatus(c: Charge, today: string): string {
  if (c.settledByAgreementIso) return "Paga";
  const paid = paidOf(c);
  const lastPay = c.payments.at(-1)?.dateIso ?? today;
  if (paid > 0 && paid >= dueOn(c, lastPay)) return "Paga";
  if (c.agreement) return "Em acordo";
  if (paid > 0) return "Paga parcialmente";
  if (today > effectiveDueDate(c.dueIso)) return "Atrasada";
  if (today === c.dueIso) return "Vence hoje";
  return "Aberta";
}

const BILL_EXTRAS: Record<string, BillLine[]> = {
  "48291": [
    { label: "Condomínio", cents: 78000 },
    { label: "IPTU", cents: 18000 },
  ],
  "47982": [
    { label: "Condomínio", cents: 64000 },
    { label: "IPTU", cents: 15000 },
  ],
  "48177": [{ label: "IPTU", cents: 42000 }],
  "47410": [
    { label: "Condomínio", cents: 95000 },
    { label: "IPTU", cents: 26000 },
  ],
  "46820": [
    { label: "Condomínio", cents: 82000 },
    { label: "IPTU", cents: 21000 },
  ],
  "46511": [
    { label: "IPTU", cents: 31000 },
    { label: "Reparo da torneira (vistoria de saída)", cents: 18000 },
  ],
};

function build() {
  const t = todayIso();
  const month = `${t.slice(0, 7)}-01`;
  const prev = addMonths(month, -1);
  const contracts = getContracts();
  const charges: Charge[] = [];
  let seq = 93000;
  const make = (contractId: string, competenceIso: string, extra: Partial<Charge> = {}): Charge => {
    const c = contracts.find((x) => x.id === contractId);
    if (!c) throw new Error(contractId);
    const bill = buildBill({ rentCents: c.rentCents, extras: BILL_EXTRAS[contractId] ?? [] });
    const id = String(seq++);
    return {
      id,
      contractId,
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
      history: [{ dateIso: addDays(competenceIso, -10), text: "Cobrança emitida (boleto e Pix)" }],
      ...extra,
    };
  };

  // Mês anterior: a maioria paga; Sala 603 em atraso grave; Apto 102 em acordo.
  for (const id of ["48291", "48177", "46820", "46511"]) {
    const ch = make(id, prev);
    ch.payments = [{ dateIso: ch.dueIso, cents: ch.amountCents, method: "Pix" }];
    ch.history.unshift({ dateIso: ch.dueIso, text: "Pagamento conciliado automaticamente" });
    charges.push(ch);
  }
  const sala = make("47410", prev);
  sala.history.unshift(
    { dateIso: addDays(sala.dueIso, 15), text: "Notificação extrajudicial enviada (AR)" },
    { dateIso: addDays(sala.dueIso, 5), text: "Cobrança com segunda via enviada" },
    { dateIso: addDays(sala.dueIso, 1), text: "Aviso de atraso enviado" },
  );
  charges.push(sala);
  const apto102 = make("47982", prev);
  const owed = dueOn(apto102, addDays(t, -6));
  const parts = [0, 1, 2].map((i) => ({
    dueIso: addMonths(addDays(t, -5), i),
    cents: Math.floor(owed / 3) + (i === 0 ? owed - Math.floor(owed / 3) * 3 : 0),
    paidIso: i === 0 ? addDays(t, -5) : undefined,
  }));
  apto102.agreement = { parts, createdIso: addDays(t, -6) };
  apto102.payments = [
    { dateIso: addDays(t, -5), cents: parts[0]?.cents ?? 0, method: "Parcela do acordo" },
  ];
  apto102.history.unshift({
    dateIso: addDays(t, -6),
    text: "Acordo em 3 parcelas assinado; régua pausada",
  });
  charges.push(apto102);

  // Mês corrente.
  for (const id of ["48291", "47982", "48177", "47410", "46820", "46511"])
    charges.push(make(id, month));

  const cur = (id: string) =>
    charges.find((c) => c.contractId === id && c.competenceIso === month) as Charge;
  const credits: Credit[] = [
    {
      id: "b1",
      dateIso: addDays(t, -1),
      amountCents: cur("46820").amountCents,
      method: "Pix",
      payer: "Fernanda Lima",
      reference: cur("46820").reference,
      status: "pendente",
    },
    {
      id: "b2",
      dateIso: t,
      amountCents: cur("48291").amountCents,
      method: "Boleto",
      payer: "Roberto Almeida",
      reference: cur("48291").reference,
      status: "pendente",
    },
    {
      id: "b3",
      dateIso: addDays(cur("47982").dueIso, 4),
      amountCents: cur("47982").amountCents,
      method: "TED",
      payer: "Lucas Ribeiro",
      reference: cur("47982").reference,
      status: "pendente",
    },
    {
      id: "b4",
      dateIso: t,
      amountCents: cur("46820").amountCents,
      method: "Pix",
      payer: "Fernanda Lima",
      reference: cur("46820").reference,
      status: "pendente",
    },
    {
      id: "b5",
      dateIso: t,
      amountCents: 123400,
      method: "TED",
      payer: "Maria P. Souza",
      status: "pendente",
    },
    {
      id: "b6",
      dateIso: t,
      amountCents: cur("48177").amountCents + 10000,
      method: "Pix",
      payer: "Ana Beatriz Costa",
      reference: cur("48177").reference,
      status: "pendente",
    },
  ].filter((b) => b.dateIso <= t) as Credit[];
  return { charges, credits };
}

let state = build();
const listeners = new Set<() => void>();

export function setBilling(change: (s: typeof state) => typeof state): void {
  state = change(state);
  listeners.forEach((l) => l());
}

export function updateCharge(id: string, change: (c: Charge) => Charge): void {
  setBilling((s) => ({ ...s, charges: s.charges.map((c) => (c.id === id ? change(c) : c)) }));
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useBilling() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}
