// Regras de Cobranças e Pagamentos. Centavos e datas ISO.
// Multa e juros vêm do contrato (padrão de mercado: 10% e 1% ao mês pro rata die).
import { addDays, addMonths, daysBetween, daysInMonth, parseDate } from "./contract-rules";

export function isWeekend(iso: string): boolean {
  const d = parseDate(iso).getUTCDay();
  return d === 0 || d === 6;
}

/** Vencimento em fim de semana pode ser pago no próximo dia útil sem encargos. */
export function effectiveDueDate(dueIso: string): string {
  let d = dueIso;
  while (isWeekend(d)) d = addDays(d, 1);
  return d;
}

export interface LateFees {
  daysLate: number;
  fineCents: number;
  interestCents: number;
  totalCents: number;
}

export function lateFees(input: {
  amountCents: number;
  dueIso: string;
  payIso: string;
  finePct: number;
  monthlyInterestPct: number;
}): LateFees {
  const daysLate = Math.max(0, daysBetween(effectiveDueDate(input.dueIso), input.payIso));
  if (daysLate === 0 || input.amountCents <= 0)
    return { daysLate: 0, fineCents: 0, interestCents: 0, totalCents: input.amountCents };
  // Atraso conta a partir do vencimento original.
  const fromDue = Math.max(0, daysBetween(input.dueIso, input.payIso));
  const fineCents = Math.round((input.amountCents * input.finePct) / 100);
  const interestCents = Math.round(
    (input.amountCents * input.monthlyInterestPct * fromDue) / 100 / 30,
  );
  return {
    daysLate: fromDue,
    fineCents,
    interestCents,
    totalCents: input.amountCents + fineCents + interestCents,
  };
}

export interface BillLine {
  label: string;
  cents: number;
}

/** Aluguel do primeiro mês proporcional aos dias de ocupação. */
export function proRataRent(rentCents: number, startIso: string): number {
  const day = parseDate(startIso).getUTCDate();
  const total = daysInMonth(startIso);
  return Math.round((rentCents * (total - day + 1)) / total);
}

export function buildBill(input: {
  rentCents: number;
  extras: BillLine[];
  creditCents?: number | undefined;
  firstMonthStartIso?: string | undefined;
}): { lines: BillLine[]; totalCents: number } {
  const rent = input.firstMonthStartIso
    ? proRataRent(input.rentCents, input.firstMonthStartIso)
    : input.rentCents;
  const lines: BillLine[] = [
    { label: input.firstMonthStartIso ? "Aluguel proporcional" : "Aluguel", cents: rent },
    ...input.extras.filter((e) => e.cents !== 0),
  ];
  if (input.creditCents && input.creditCents > 0)
    lines.push({ label: "Crédito de pagamento anterior", cents: -input.creditCents });
  const totalCents = Math.max(
    0,
    lines.reduce((a, l) => a + l.cents, 0),
  );
  return { lines, totalCents };
}

/** Pagamento parcial abate primeiro juros e multa, depois o principal (CC, art. 354). */
export function allocatePayment(
  paidCents: number,
  due: { interestCents: number; fineCents: number; principalCents: number },
): { interestCents: number; fineCents: number; principalCents: number; leftoverCents: number } {
  let rest = paidCents;
  const take = (v: number) => {
    const x = Math.min(rest, v);
    rest -= x;
    return x;
  };
  const interestCents = take(due.interestCents);
  const fineCents = take(due.fineCents);
  const principalCents = take(due.principalCents);
  return { interestCents, fineCents, principalCents, leftoverCents: rest };
}

// ---------- régua ----------

export interface DunningStep {
  offset: number;
  label: string;
  channel: string;
}

export const dunningSteps: DunningStep[] = [
  { offset: -5, label: "Lembrete do vencimento com boleto e Pix", channel: "E-mail e WhatsApp" },
  { offset: 1, label: "Aviso de atraso com valor atualizado", channel: "WhatsApp" },
  { offset: 5, label: "Cobrança com segunda via", channel: "E-mail, WhatsApp e ligação" },
  { offset: 15, label: "Notificação extrajudicial e aviso à garantia", channel: "Carta com AR" },
  {
    offset: 30,
    label: "Encaminhar ao jurídico (despejo por falta de pagamento)",
    channel: "Interno",
  },
];

export function dunningPlan(dueIso: string, todayIso: string, paused: boolean) {
  return dunningSteps.map((s) => {
    const dateIso = addDays(dueIso, s.offset);
    return {
      ...s,
      dateIso,
      state: dateIso <= todayIso ? (paused ? "pausada" : "feita") : "prevista",
    } as const;
  });
}

// ---------- acordo ----------

export function installments(
  totalCents: number,
  n: number,
  firstDueIso: string,
): Array<{ dueIso: string; cents: number }> {
  if (n < 1) return [];
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  return Array.from({ length: n }, (_, i) => ({
    dueIso: addMonths(firstDueIso, i),
    cents: base + (i === 0 ? remainder : 0),
  }));
}

/** Purga da mora: o inquilino só pode usar se não usou nos 24 meses anteriores (art. 62). */
export function canPurgeArrears(lastPurgeIso: string | undefined, todayIso: string): boolean {
  if (!lastPurgeIso) return true;
  return addMonths(lastPurgeIso, 24) <= todayIso;
}

// ---------- conciliação ----------

export interface OpenCharge {
  id: string;
  reference: string;
  amountCents: number;
  dueIso: string;
}

export interface BankCredit {
  id: string;
  dateIso: string;
  amountCents: number;
  method: "Pix" | "Boleto" | "TED";
  payer: string;
  reference?: string | undefined;
}

export type MatchKind = "exato" | "parcial" | "a-maior" | "duplicado" | "sem-identificacao";

export interface Match {
  creditId: string;
  chargeId?: string | undefined;
  kind: MatchKind;
  differenceCents: number;
}

/**
 * Casa créditos do extrato com cobranças: primeiro pelo identificador (txid, nosso número),
 * depois por valor exato quando só uma cobrança tem aquele valor.
 * `expected` é o valor devido na data do crédito (com encargos, se atrasado).
 */
export function reconcile(
  credits: BankCredit[],
  charges: OpenCharge[],
  expected: (c: OpenCharge, payIso: string) => number,
): Match[] {
  const used = new Map<string, number>();
  const result: Match[] = [];
  for (const cr of credits) {
    let charge = cr.reference ? charges.find((c) => c.reference === cr.reference) : undefined;
    if (!charge) {
      const sameValue = charges.filter((c) => expected(c, cr.dateIso) === cr.amountCents);
      if (sameValue.length === 1) charge = sameValue[0];
    }
    if (!charge) {
      result.push({ creditId: cr.id, kind: "sem-identificacao", differenceCents: 0 });
      continue;
    }
    const due = expected(charge, cr.dateIso);
    const alreadyPaid = used.get(charge.id) ?? 0;
    if (alreadyPaid >= due) {
      result.push({
        creditId: cr.id,
        chargeId: charge.id,
        kind: "duplicado",
        differenceCents: cr.amountCents,
      });
      continue;
    }
    used.set(charge.id, alreadyPaid + cr.amountCents);
    const diff = cr.amountCents - (due - alreadyPaid);
    result.push({
      creditId: cr.id,
      chargeId: charge.id,
      kind: diff === 0 ? "exato" : diff < 0 ? "parcial" : "a-maior",
      differenceCents: diff,
    });
  }
  return result;
}
