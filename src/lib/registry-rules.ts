// Regras de Imóveis, Proprietários e Inquilinos.
// Valores em centavos (inteiros). Limites de análise cadastral são padrões configuráveis,
// não regras legais: a imobiliária ajusta em Configurações.

export type PersonType = "PF" | "PJ";

/** Divide um valor pela participação de cada proprietário, sem perder centavos. */
export function splitByShares(totalCents: number, shares: number[]): number[] {
  const sum = shares.reduce((a, b) => a + b, 0);
  if (shares.length === 0 || sum <= 0) return [];
  const raw = shares.map((s) => (totalCents * s) / sum);
  const floors = raw.map((v) => Math.floor(v));
  let remainder = totalCents - floors.reduce((a, b) => a + b, 0);
  // Centavos restantes vão para as maiores frações, em ordem.
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (remainder <= 0) break;
    floors[i] = (floors[i] ?? 0) + 1;
    remainder -= 1;
  }
  return floors;
}

export function sharesError(shares: number[]): string | null {
  if (shares.length === 0) return "Inclua ao menos um proprietário.";
  if (shares.some((s) => s <= 0))
    return "Cada proprietário precisa ter participação maior que zero.";
  const sum = shares.reduce((a, b) => a + b, 0);
  if (Math.abs(sum - 100) > 0.001) return `A participação soma ${sum}%; precisa somar 100%.`;
  return null;
}

// ---------- imposto de renda sobre o aluguel ----------

export interface TaxRule {
  withholding: boolean;
  who: string;
  detail: string;
}

/**
 * Quem recolhe o IR do aluguel. A imobiliária é intermediária: a fonte pagadora é o inquilino.
 */
export function rentTaxRule(owner: PersonType, tenant: PersonType): TaxRule {
  if (owner === "PJ") {
    return {
      withholding: false,
      who: "Proprietário (empresa)",
      detail: "Aluguel entra na receita da empresa proprietária; não há retenção pelo inquilino.",
    };
  }
  if (tenant === "PJ") {
    return {
      withholding: true,
      who: "Inquilino (empresa)",
      detail:
        "A empresa inquilina retém o IR na fonte e entrega o informe de rendimentos ao proprietário.",
    };
  }
  return {
    withholding: false,
    who: "Proprietário (Carnê-Leão)",
    detail: "Sem retenção: o proprietário recolhe mensalmente pelo Carnê-Leão.",
  };
}

// ---------- análise cadastral ----------

export interface ScreeningInput {
  incomesCents: number[];
  rentCents: number;
  condoCents: number;
  iptuCents: number;
  score: number;
  restrictions: "nenhuma" | "antiga-quitada" | "ativa";
  consent: boolean;
  incomeMultiplier?: number;
}

export type ScreeningVerdict =
  "aprovado" | "aprovado-com-garantia" | "reprovado" | "sem-consentimento";

export interface ScreeningResult {
  verdict: ScreeningVerdict;
  packageCents: number;
  incomeCents: number;
  requiredIncomeCents: number;
  ratio: number;
  reasons: string[];
  /** Só os motivos que pesaram contra o candidato. */
  issues: string[];
  suggestedGuarantees: string[];
}

export function screenTenant(input: ScreeningInput): ScreeningResult {
  const multiplier = input.incomeMultiplier ?? 3;
  const packageCents = input.rentCents + input.condoCents + input.iptuCents;
  const incomeCents = input.incomesCents.reduce((a, b) => a + b, 0);
  const requiredIncomeCents = packageCents * multiplier;
  const ratio = packageCents > 0 ? incomeCents / packageCents : 0;
  const base = { packageCents, incomeCents, requiredIncomeCents, ratio };

  if (!input.consent) {
    return {
      ...base,
      verdict: "sem-consentimento",
      reasons: [
        "A consulta de crédito só pode ser feita com autorização registrada do candidato (LGPD).",
      ],
      issues: ["Sem autorização para consulta de crédito."],
      suggestedGuarantees: [],
    };
  }

  const reasons: string[] = [];
  const issues: string[] = [];
  let level = 0; // 0 aprovado, 1 com garantia reforçada, 2 reprovado
  const bump = (to: number, why: string) => {
    level = Math.max(level, to);
    reasons.push(why);
    issues.push(why);
  };

  if (ratio >= multiplier)
    reasons.push(`Renda cobre ${ratio.toFixed(1)}× o pacote (mínimo ${multiplier}×).`);
  else if (ratio >= multiplier - 0.5)
    bump(1, `Renda cobre ${ratio.toFixed(1)}× o pacote, abaixo de ${multiplier}×.`);
  else bump(2, `Renda cobre só ${ratio.toFixed(1)}× o pacote.`);

  if (input.score >= 600) reasons.push(`Score ${input.score}.`);
  else if (input.score >= 400) bump(1, `Score ${input.score}, entre 400 e 599.`);
  else bump(2, `Score ${input.score}, abaixo de 400.`);

  if (input.restrictions === "antiga-quitada") bump(1, "Restrição antiga já quitada.");
  if (input.restrictions === "ativa") bump(2, "Restrição ativa em órgão de proteção ao crédito.");

  const verdict: ScreeningVerdict =
    level === 0 ? "aprovado" : level === 1 ? "aprovado-com-garantia" : "reprovado";
  return {
    ...base,
    verdict,
    reasons,
    issues,
    suggestedGuarantees:
      verdict === "aprovado"
        ? ["Seguro-fiança", "Caução", "Fiador", "Título de capitalização"]
        : verdict === "aprovado-com-garantia"
          ? ["Seguro-fiança", "Fiador com renda e imóvel"]
          : [],
  };
}

// ---------- vistoria ----------

export const conditionScale = ["Novo", "Bom", "Regular", "Ruim"] as const;
export type Condition = (typeof conditionScale)[number];

export interface InspectionItem {
  room: string;
  item: string;
  condition: Condition;
  note?: string | undefined;
}

export interface InspectionDiff {
  room: string;
  item: string;
  entry: Condition;
  exit: Condition;
  /** Piorou mais de um nível ou chegou a "Ruim": tende a ser dano, não desgaste. */
  likelyDamage: boolean;
}

/** Compara vistoria de entrada e de saída item a item; só lista o que piorou. */
export function compareInspections(
  entry: InspectionItem[],
  exit: InspectionItem[],
): InspectionDiff[] {
  const rank = (c: Condition) => conditionScale.indexOf(c);
  const diffs: InspectionDiff[] = [];
  for (const e of entry) {
    const x = exit.find((i) => i.room === e.room && i.item === e.item);
    if (!x) continue;
    const drop = rank(x.condition) - rank(e.condition);
    if (drop > 0) {
      diffs.push({
        room: e.room,
        item: e.item,
        entry: e.condition,
        exit: x.condition,
        likelyDamage: drop >= 2 || x.condition === "Ruim",
      });
    }
  }
  return diffs;
}

// ---------- chaves ----------

export interface KeyLoan {
  holder: string;
  reason: string;
  outIso: string;
  dueIso: string;
  returnedIso?: string | undefined;
}

export function overdueLoans(loans: KeyLoan[], todayIso: string): KeyLoan[] {
  return loans.filter((l) => !l.returnedIso && l.dueIso < todayIso);
}
