// Regras de contratos de locação (Lei 8.245/1991 e Lei 10.192/2001).
// Funções puras: valores em centavos (inteiros) e datas em ISO "AAAA-MM-DD" (UTC),
// para que a fase com banco de dados reaproveite exatamente o mesmo cálculo.

export type IndexName = "IGP-M" | "IPCA" | "INPC" | "IVAR";
export type GuaranteeType =
  "caucao" | "fiador" | "seguro-fianca" | "titulo-capitalizacao" | "sem-garantia";
export type ContractKind = "residencial" | "comercial";

export const guaranteeLabel: Record<GuaranteeType, string> = {
  caucao: "Caução em dinheiro",
  fiador: "Fiador",
  "seguro-fianca": "Seguro-fiança",
  "titulo-capitalizacao": "Título de capitalização",
  "sem-garantia": "Sem garantia",
};

// ---------- datas ----------

const DAY = 86_400_000;

export function parseDate(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayIso(): string {
  const now = new Date();
  return toIso(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())));
}

/** Soma meses mantendo o dia; se o mês não tiver o dia (31/02), usa o último dia do mês. */
export function addMonths(iso: string, months: number): string {
  const d = parseDate(iso);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(
    Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0),
  ).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return toIso(target);
}

export function addDays(iso: string, days: number): string {
  return toIso(new Date(parseDate(iso).getTime() + days * DAY));
}

export function daysBetween(fromIso: string, toIsoDate: string): number {
  return Math.round((parseDate(toIsoDate).getTime() - parseDate(fromIso).getTime()) / DAY);
}

/** Meses completos entre duas datas (ex.: 01/01 → 31/01 = 0; 01/01 → 01/02 = 1). */
export function wholeMonthsBetween(fromIso: string, toIsoDate: string): number {
  const a = parseDate(fromIso);
  const b = parseDate(toIsoDate);
  let months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth());
  if (b.getUTCDate() < a.getUTCDate()) months -= 1;
  return Math.max(0, months);
}

export function daysInMonth(iso: string): number {
  const d = parseDate(iso);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}

const monthNames = [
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

export function formatDate(iso: string): string {
  const d = parseDate(iso);
  return `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}/${d.getUTCFullYear()}`;
}

export function formatMonth(iso: string): string {
  const d = parseDate(iso);
  return `${monthNames[d.getUTCMonth()]}/${d.getUTCFullYear()}`;
}

export function formatMoney(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function formatPct(value: number): string {
  return `${(value * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

// ---------- reajuste ----------

/** Acumulado de uma série de variações mensais (0,005 = 0,5%). */
export function accumulatedIndex(monthlyRates: number[]): number {
  return monthlyRates.reduce((acc, r) => acc * (1 + r), 1) - 1;
}

/** Próximo aniversário (data-base) do contrato a partir de hoje, inclusive. */
export function nextAnniversary(startIso: string, todayIsoDate: string): string {
  let years = 1;
  let candidate = addMonths(startIso, 12);
  while (candidate < todayIsoDate) {
    years += 1;
    candidate = addMonths(startIso, 12 * years);
  }
  return candidate;
}

/**
 * Janela do índice: os 12 meses encerrados no mês anterior ao aniversário,
 * porque o índice do próprio mês ainda não foi divulgado.
 */
export function indexWindow(anniversaryIso: string): { from: string; to: string } {
  const firstOfMonth = `${anniversaryIso.slice(0, 7)}-01`;
  return { from: addMonths(firstOfMonth, -12), to: addMonths(firstOfMonth, -1) };
}

export type ReadjustDecision = "indice" | "manter" | "negociado";

export interface ReadjustResult {
  accumulated: number;
  newRentCents: number;
  decision: ReadjustDecision;
  note: string;
}

export function readjustRent(input: {
  rentCents: number;
  monthlyRates: number[];
  keepOnNegative: boolean;
  decision?: ReadjustDecision | undefined;
  negotiatedCents?: number | undefined;
}): ReadjustResult {
  if (input.monthlyRates.length !== 12) {
    throw new Error("O reajuste usa exatamente 12 meses do índice.");
  }
  const accumulated = accumulatedIndex(input.monthlyRates);
  const byIndex = Math.round(input.rentCents * (1 + accumulated));
  const negative = accumulated < 0;
  const decision: ReadjustDecision =
    input.decision ?? (negative && input.keepOnNegative ? "manter" : "indice");

  if (decision === "negociado") {
    const value = input.negotiatedCents ?? 0;
    if (value <= 0) throw new Error("Informe o valor negociado.");
    return {
      accumulated,
      newRentCents: value,
      decision,
      note: "Valor negociado entre as partes; registrar em aditivo.",
    };
  }
  if (decision === "manter") {
    return {
      accumulated,
      newRentCents: input.rentCents,
      decision,
      note: negative
        ? "Índice negativo: valor mantido conforme cláusula do contrato."
        : "Valor mantido por decisão do proprietário.",
    };
  }
  return {
    accumulated,
    newRentCents: byIndex,
    decision,
    note: negative ? "Índice negativo aplicado: o aluguel diminui." : "Reajuste anual pelo índice.",
  };
}

// ---------- multa e rescisão ----------

/**
 * Multa por devolução antecipada (art. 4º): multa cheia ÷ prazo × meses que faltam.
 * Ex.: 3 aluguéis de R$ 4.500, contrato de 12 meses, saída no mês 5 → R$ 2.625.
 */
export function proportionalPenalty(input: {
  rentCents: number;
  penaltyRents: number;
  termMonths: number;
  monthsElapsed: number;
}): number {
  const { rentCents, penaltyRents, termMonths, monthsElapsed } = input;
  if (termMonths <= 0) return 0;
  const remaining = Math.min(termMonths, Math.max(0, termMonths - monthsElapsed));
  return Math.round((rentCents * penaltyRents * remaining) / termMonths);
}

export interface SettlementLine {
  label: string;
  cents: number;
  note?: string;
}

export interface Settlement {
  lines: SettlementLine[];
  totalCents: number;
  /** Positivo: o inquilino deve. Negativo: há valor a devolver ao inquilino. */
  direction: "inquilino-paga" | "devolver-ao-inquilino" | "quitado";
  penaltyWaived: boolean;
  warnings: string[];
}

export function terminationSettlement(input: {
  rentCents: number;
  penaltyRents: number;
  startIso: string;
  endIso: string;
  noticeIso: string;
  moveOutIso: string;
  employerTransfer: boolean;
  openDebtsCents: number;
  repairsCents: number;
  depositCents: number;
}): Settlement {
  const warnings: string[] = [];
  const lines: SettlementLine[] = [];
  const indeterminate = input.moveOutIso > input.endIso;
  const noticeDays = daysBetween(input.noticeIso, input.moveOutIso);

  if (input.moveOutIso < input.noticeIso) {
    throw new Error("A data de saída não pode ser anterior ao aviso.");
  }

  // Aluguel pró-rata do mês da entrega das chaves.
  const day = parseDate(input.moveOutIso).getUTCDate();
  const proRata = Math.round((input.rentCents * day) / daysInMonth(input.moveOutIso));
  lines.push({
    label: `Aluguel proporcional (${day} dias de ${formatMonth(input.moveOutIso)})`,
    cents: proRata,
  });

  let penaltyWaived = false;
  if (indeterminate) {
    if (noticeDays < 30) {
      lines.push({
        label: "Aviso prévio não cumprido (art. 6º)",
        cents: input.rentCents,
        note: `Aviso com ${noticeDays} dias; a lei pede 30.`,
      });
    }
  } else {
    const termMonths = wholeMonthsBetween(input.startIso, addDays(input.endIso, 1));
    const elapsed = wholeMonthsBetween(input.startIso, input.moveOutIso);
    if (input.employerTransfer) {
      if (noticeDays >= 30) {
        penaltyWaived = true;
        lines.push({
          label: "Multa rescisória dispensada",
          cents: 0,
          note: "Transferência pelo empregador com aviso de 30 dias (art. 4º, parágrafo único).",
        });
      } else {
        warnings.push(
          "Transferência pelo empregador só dispensa a multa com aviso escrito de 30 dias.",
        );
      }
    }
    if (!penaltyWaived) {
      const penalty = proportionalPenalty({
        rentCents: input.rentCents,
        penaltyRents: input.penaltyRents,
        termMonths,
        monthsElapsed: elapsed,
      });
      lines.push({
        label: "Multa rescisória proporcional (art. 4º)",
        cents: penalty,
        note: `${input.penaltyRents} aluguéis × ${Math.max(0, termMonths - elapsed)} de ${termMonths} meses restantes`,
      });
    }
  }

  if (input.openDebtsCents > 0) {
    lines.push({ label: "Débitos em aberto", cents: input.openDebtsCents });
  }
  if (input.repairsCents > 0) {
    lines.push({ label: "Reparos apontados na vistoria de saída", cents: input.repairsCents });
  }
  if (input.depositCents > 0) {
    lines.push({ label: "Caução a abater", cents: -input.depositCents });
  }

  const totalCents = lines.reduce((sum, l) => sum + l.cents, 0);
  return {
    lines,
    totalCents,
    direction:
      totalCents > 0 ? "inquilino-paga" : totalCents < 0 ? "devolver-ao-inquilino" : "quitado",
    penaltyWaived,
    warnings,
  };
}

// ---------- fase e alertas ----------

export type ContractPhase =
  "vigente" | "renovacao" | "prazo-indeterminado" | "aviso-de-saida" | "encerrado";

export function contractPhase(c: {
  endIso: string;
  noticeIso?: string | undefined;
  closed?: boolean | undefined;
  todayIso: string;
  renewalWindowDays?: number | undefined;
}): ContractPhase {
  if (c.closed) return "encerrado";
  if (c.noticeIso) return "aviso-de-saida";
  if (c.todayIso > c.endIso) return "prazo-indeterminado";
  if (daysBetween(c.todayIso, c.endIso) <= (c.renewalWindowDays ?? 90)) return "renovacao";
  return "vigente";
}

export interface ContractDraft {
  kind: ContractKind;
  rentCents: number;
  termMonths: number;
  dueDay: number;
  penaltyRents: number;
  ownerShares: number[];
  tenants: number;
  guarantees: GuaranteeType[];
  depositCents: number;
  guarantorCount: number;
  adminFeePct: number;
}

/** Erros que impedem gerar o contrato. */
export function validateDraft(d: ContractDraft): string[] {
  const errors: string[] = [];
  if (d.rentCents <= 0) errors.push("Informe o valor do aluguel.");
  if (d.termMonths < 1) errors.push("O prazo precisa ter ao menos 1 mês.");
  if (d.dueDay < 1 || d.dueDay > 28)
    errors.push("Use um dia de vencimento entre 1 e 28, para existir em todos os meses.");
  const shares = d.ownerShares.reduce((a, b) => a + b, 0);
  if (d.ownerShares.length === 0) errors.push("Inclua ao menos um proprietário.");
  else if (Math.abs(shares - 100) > 0.001)
    errors.push(`A participação dos proprietários soma ${shares}%; precisa somar 100%.`);
  if (d.tenants < 1) errors.push("Inclua ao menos um inquilino.");
  if (d.guarantees.length > 1)
    errors.push("Escolha uma única garantia: a lei proíbe exigir mais de uma (art. 37).");
  if (d.guarantees.length === 0) errors.push("Escolha a garantia (ou “Sem garantia”).");
  if (d.guarantees[0] === "caucao") {
    if (d.depositCents <= 0) errors.push("Informe o valor da caução.");
    if (d.depositCents > d.rentCents * 3)
      errors.push("A caução em dinheiro não pode passar de 3 aluguéis (art. 38).");
  }
  if (d.guarantees[0] === "fiador" && d.guarantorCount < 1) errors.push("Cadastre o fiador.");
  if (d.adminFeePct < 0 || d.adminFeePct > 100) errors.push("Taxa de administração inválida.");
  return errors;
}

/** Avisos que não impedem, mas pedem atenção. */
export function draftWarnings(d: ContractDraft): string[] {
  const warnings: string[] = [];
  if (d.penaltyRents > 3)
    warnings.push("Multa acima de 3 aluguéis costuma ser considerada excessiva na Justiça.");
  if (d.kind === "residencial" && d.termMonths < 30)
    warnings.push(
      "Residencial com menos de 30 meses: ao vencer, prorroga sozinho e a retomada fica restrita aos casos do art. 47.",
    );
  if (d.guarantees[0] === "sem-garantia")
    warnings.push("Sem garantia, o aluguel pode ser exigido antecipadamente (art. 42).");
  return warnings;
}

export interface ContractAlertInput {
  kind: ContractKind;
  startIso: string;
  endIso: string;
  todayIso: string;
  guarantee: GuaranteeType;
  guarantorStatus?: "ok" | "falecido" | "exonerado" | "insolvente" | undefined;
  guarantorNoticeIso?: string | undefined;
  pendingSigners?: string[] | undefined;
  accumulatedIndexAtAnniversary?: number | undefined;
  forSale?: boolean | undefined;
}

export interface ContractAlert {
  tone: "danger" | "warning" | "info";
  title: string;
  detail: string;
}

export function contractAlerts(c: ContractAlertInput): ContractAlert[] {
  const alerts: ContractAlert[] = [];
  if (c.guarantorStatus && c.guarantorStatus !== "ok") {
    const why =
      c.guarantorStatus === "falecido"
        ? "Falecimento do fiador"
        : c.guarantorStatus === "exonerado"
          ? "Fiador pediu exoneração"
          : "Fiador em insolvência";
    const until = c.guarantorNoticeIso
      ? ` Ele responde até ${formatDate(addDays(c.guarantorNoticeIso, 120))}.`
      : "";
    alerts.push({
      tone: "danger",
      title: "Garantia precisa ser substituída",
      detail: `${why}. Notifique o inquilino para apresentar nova garantia em 30 dias (art. 40).${until}`,
    });
  }
  if (c.pendingSigners && c.pendingSigners.length > 0) {
    alerts.push({
      tone: "warning",
      title: "Assinaturas pendentes",
      detail: `Falta assinar: ${c.pendingSigners.join(", ")}. O documento só passa a valer depois que todos assinarem.`,
    });
  }
  if (c.accumulatedIndexAtAnniversary !== undefined && c.accumulatedIndexAtAnniversary < 0) {
    alerts.push({
      tone: "info",
      title: "Índice negativo no próximo reajuste",
      detail: `Acumulado de ${formatPct(c.accumulatedIndexAtAnniversary)}. Decida se aplica a redução ou mantém o valor.`,
    });
  }
  if (c.kind === "comercial") {
    const term = wholeMonthsBetween(c.startIso, addDays(c.endIso, 1));
    const monthsToEnd = wholeMonthsBetween(c.todayIso, c.endIso);
    if (term >= 60 && monthsToEnd <= 12 && monthsToEnd >= 6) {
      alerts.push({
        tone: "warning",
        title: "Janela da ação renovatória aberta",
        detail: `O inquilino pode pedir a renovação judicial até ${formatDate(addMonths(c.endIso, -6))} (art. 51).`,
      });
    }
  }
  if (c.todayIso > c.endIso) {
    alerts.push({
      tone: "info",
      title: "Contrato por prazo indeterminado",
      detail:
        c.kind === "residencial"
          ? "Sem multa rescisória; a saída exige aviso de 30 dias (art. 6º)."
          : "Sem multa rescisória; qualquer parte pode denunciar com aviso de 30 dias.",
    });
  }
  if (c.forSale) {
    alerts.push({
      tone: "warning",
      title: "Imóvel à venda",
      detail:
        "O inquilino tem preferência na compra e 30 dias para aceitar a proposta (arts. 27 e 28).",
    });
  }
  if (c.guarantee === "sem-garantia") {
    alerts.push({
      tone: "info",
      title: "Contrato sem garantia",
      detail: "Falta de pagamento permite liminar de despejo (art. 59, IX).",
    });
  }
  return alerts;
}
