// Regras de Manutenções, Documentos e Relatórios fiscais.
// Valores em centavos; datas ISO. Prazos de atendimento são padrões configuráveis.
import { addDays, daysBetween } from "./contract-rules";

// ---------- manutenção ----------

export type Urgency = "emergencia" | "alta" | "normal" | "baixa";
export type Cause = "desgaste" | "estrutural" | "vicio-anterior" | "mau-uso" | "nao-sei";
export type Responsible = "proprietario" | "inquilino" | "a-definir";

export const urgencyLabel: Record<Urgency, string> = {
  emergencia: "Emergência",
  alta: "Alta",
  normal: "Normal",
  baixa: "Baixa",
};

/** Dias para concluir, por urgência (padrão configurável). */
export const slaDays: Record<Urgency, number> = { emergencia: 1, alta: 3, normal: 7, baixa: 15 };

/**
 * Quem paga o reparo (Lei 8.245): desgaste natural, problema estrutural e vício anterior à
 * locação são do proprietário (art. 22); dano por mau uso é do inquilino (art. 23).
 */
export function responsibleFor(cause: Cause): Responsible {
  if (cause === "mau-uso") return "inquilino";
  if (cause === "nao-sei") return "a-definir";
  return "proprietario";
}

export function postingFor(r: Responsible): string {
  if (r === "inquilino") return "Cobrança no próximo boleto do inquilino";
  if (r === "proprietario") return "Despesa descontada no próximo repasse do proprietário";
  return "Defina o responsável antes de lançar";
}

export type ApprovalNeed = "dispensada" | "necessaria" | "emergencia";

/** Acima do limite combinado no contrato de administração, o proprietário aprova antes. */
export function approvalNeed(input: {
  quoteCents: number;
  limitCents: number;
  emergency: boolean;
  responsible: Responsible;
}): ApprovalNeed {
  if (input.responsible === "inquilino") return "dispensada";
  if (input.quoteCents <= input.limitCents) return "dispensada";
  return input.emergency ? "emergencia" : "necessaria";
}

export interface Quote {
  vendor: string;
  cents: number;
  days: number;
}

/** Menor preço; empate, o mais rápido. */
export function bestQuote(quotes: Quote[]): Quote | undefined {
  return [...quotes].sort((a, b) => a.cents - b.cents || a.days - b.days)[0];
}

export function slaState(input: {
  openedIso: string;
  urgency: Urgency;
  todayIso: string;
  closedIso?: string | undefined;
}): { dueIso: string; late: boolean; daysLeft: number } {
  const dueIso = addDays(input.openedIso, slaDays[input.urgency]);
  const ref = input.closedIso ?? input.todayIso;
  return { dueIso, late: ref > dueIso, daysLeft: daysBetween(input.todayIso, dueIso) };
}

export type MaintenanceStage =
  | "triagem"
  | "orcamento"
  | "aprovacao"
  | "agendamento"
  | "execucao"
  | "lancamento"
  | "concluido"
  | "recusado";

export const stageLabel: Record<MaintenanceStage, string> = {
  triagem: "Triagem",
  orcamento: "Orçamentos",
  aprovacao: "Aprovação do proprietário",
  agendamento: "Agendamento",
  execucao: "Em execução",
  lancamento: "Lançamento financeiro",
  concluido: "Concluído",
  recusado: "Recusado pelo proprietário",
};

// ---------- documentos ----------

export interface Signer {
  name: string;
  role: string;
  signedIso?: string | undefined;
}

export type SignatureState = "rascunho" | "parcial" | "assinado" | "aguardando";

export function signatureState(signers: Signer[], sent: boolean): SignatureState {
  if (!sent) return "rascunho";
  const signed = signers.filter((s) => s.signedIso).length;
  if (signed === signers.length && signers.length > 0) return "assinado";
  return signed > 0 ? "parcial" : "aguardando";
}

export function expiryState(
  expiresIso: string,
  todayIso: string,
): "vencido" | "vence-em-breve" | "em-dia" {
  if (expiresIso < todayIso) return "vencido";
  if (daysBetween(todayIso, expiresIso) <= 30) return "vence-em-breve";
  return "em-dia";
}

// ---------- informe de rendimentos e DIMOB ----------

export interface MonthRecord {
  month: number; // 1..12
  grossCents: number;
  feeCents: number;
  withheldCents: number;
}

export interface IncomeReport {
  months: Array<MonthRecord & { netCents: number }>;
  totalGrossCents: number;
  totalFeeCents: number;
  totalWithheldCents: number;
  totalNetCents: number;
}

export function incomeReport(records: MonthRecord[]): IncomeReport {
  const months = Array.from({ length: 12 }, (_, i) => {
    const r = records.find((x) => x.month === i + 1) ?? {
      month: i + 1,
      grossCents: 0,
      feeCents: 0,
      withheldCents: 0,
    };
    return { ...r, netCents: r.grossCents - r.feeCents - r.withheldCents };
  });
  const sum = (k: "grossCents" | "feeCents" | "withheldCents" | "netCents") =>
    months.reduce((a, m) => a + m[k], 0);
  return {
    months,
    totalGrossCents: sum("grossCents"),
    totalFeeCents: sum("feeCents"),
    totalWithheldCents: sum("withheldCents"),
    totalNetCents: sum("netCents"),
  };
}

export interface DimobRow {
  contractId: string;
  ownerName: string;
  ownerDoc: string;
  tenantName: string;
  tenantDoc: string;
  propertyAddress: string;
  share: number;
  declaredGrossCents: number;
  declaredFeeCents: number;
  paidOutCents: number;
}

export interface DimobIssue {
  contractId: string;
  severity: "bloqueia" | "atencao";
  message: string;
}

const brl = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** Conferência antes de exportar os dados da DIMOB. */
export function dimobIssues(rows: DimobRow[]): DimobIssue[] {
  const issues: DimobIssue[] = [];
  const docOk = (d: string) => /\d/.test(d) && !d.includes("—") && d.trim().length > 0;
  for (const r of rows) {
    if (!docOk(r.ownerDoc))
      issues.push({
        contractId: r.contractId,
        severity: "bloqueia",
        message: `CPF/CNPJ do proprietário ${r.ownerName} ausente.`,
      });
    if (!docOk(r.tenantDoc))
      issues.push({
        contractId: r.contractId,
        severity: "bloqueia",
        message: `CPF/CNPJ do inquilino ${r.tenantName} ausente.`,
      });
    if (r.declaredGrossCents < 0 || r.declaredFeeCents < 0)
      issues.push({
        contractId: r.contractId,
        severity: "bloqueia",
        message: "Rendimento ou comissão negativos.",
      });
    const expectedNet = r.declaredGrossCents - r.declaredFeeCents;
    if (Math.abs(expectedNet - r.paidOutCents) > 100)
      issues.push({
        contractId: r.contractId,
        severity: "atencao",
        message: `Repasses do ano (${brl(r.paidOutCents)}) diferem de aluguel menos comissão (${brl(expectedNet)}).`,
      });
    if (!r.propertyAddress.trim())
      issues.push({
        contractId: r.contractId,
        severity: "bloqueia",
        message: "Endereço do imóvel ausente.",
      });
  }
  return issues;
}

/** CSV com ponto e vírgula (Excel em português). */
export function toCsv(header: string[], rows: Array<Array<string | number>>): string {
  const esc = (v: string | number) => {
    const s = String(v);
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [header, ...rows].map((r) => r.map(esc).join(";")).join("\n");
}

/** Prazo da DIMOB: último dia útil de fevereiro do ano seguinte ao ano-calendário. */
export function dimobDeadline(calendarYear: number): string {
  const year = calendarYear + 1;
  const last = new Date(Date.UTC(year, 2, 0)); // último dia de fevereiro
  while (last.getUTCDay() === 0 || last.getUTCDay() === 6) last.setUTCDate(last.getUTCDate() - 1);
  return last.toISOString().slice(0, 10);
}
