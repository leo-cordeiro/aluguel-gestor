import { describe, expect, it } from "vitest";
import {
  accumulatedIndex,
  addMonths,
  contractAlerts,
  contractPhase,
  indexWindow,
  nextAnniversary,
  proportionalPenalty,
  readjustRent,
  terminationSettlement,
  validateDraft,
  wholeMonthsBetween,
  type ContractDraft,
} from "./contract-rules";

const twelve = (r: number) => Array.from({ length: 12 }, () => r);

describe("datas", () => {
  it("soma meses respeitando o fim do mês", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
  });
  it("conta meses completos", () => {
    expect(wholeMonthsBetween("2026-01-10", "2026-06-09")).toBe(4);
    expect(wholeMonthsBetween("2026-01-10", "2026-06-10")).toBe(5);
  });
  it("encontra o próximo aniversário", () => {
    expect(nextAnniversary("2024-10-01", "2026-12-10")).toBe("2027-10-01");
    expect(nextAnniversary("2025-12-10", "2026-12-10")).toBe("2026-12-10");
  });
  it("usa os 12 meses encerrados no mês anterior ao aniversário", () => {
    expect(indexWindow("2026-09-15")).toEqual({ from: "2025-09-01", to: "2026-08-01" });
  });
});

describe("reajuste anual", () => {
  it("acumula variações mensais de forma composta", () => {
    expect(accumulatedIndex(twelve(0.01))).toBeCloseTo(0.126825, 6);
  });
  it("aplica o índice positivo ao aluguel", () => {
    const r = readjustRent({
      rentCents: 300000,
      monthlyRates: twelve(0.005),
      keepOnNegative: true,
    });
    expect(r.decision).toBe("indice");
    expect(r.newRentCents).toBe(318503);
  });
  it("mantém o valor com índice negativo quando o contrato prevê", () => {
    const r = readjustRent({
      rentCents: 150000,
      monthlyRates: twelve(-0.003),
      keepOnNegative: true,
    });
    expect(r.decision).toBe("manter");
    expect(r.newRentCents).toBe(150000);
  });
  it("reduz o aluguel com índice negativo quando o contrato não protege", () => {
    const r = readjustRent({
      rentCents: 150000,
      monthlyRates: twelve(-0.003),
      keepOnNegative: false,
    });
    expect(r.newRentCents).toBeLessThan(150000);
  });
  it("exige 12 meses de índice", () => {
    expect(() =>
      readjustRent({ rentCents: 1, monthlyRates: [0.01], keepOnNegative: true }),
    ).toThrow();
  });
  it("aceita valor negociado e exige que seja informado", () => {
    expect(
      readjustRent({
        rentCents: 300000,
        monthlyRates: twelve(0.01),
        keepOnNegative: true,
        decision: "negociado",
        negotiatedCents: 310000,
      }).newRentCents,
    ).toBe(310000);
    expect(() =>
      readjustRent({
        rentCents: 1,
        monthlyRates: twelve(0),
        keepOnNegative: true,
        decision: "negociado",
      }),
    ).toThrow();
  });
});

describe("multa rescisória proporcional (art. 4º)", () => {
  it("reproduz o exemplo de mercado: 3 aluguéis de R$ 4.500, saída no mês 5 de 12", () => {
    expect(
      proportionalPenalty({ rentCents: 150000, penaltyRents: 3, termMonths: 12, monthsElapsed: 5 }),
    ).toBe(262500);
  });
  it("é zero depois do prazo cumprido", () => {
    expect(
      proportionalPenalty({
        rentCents: 150000,
        penaltyRents: 3,
        termMonths: 30,
        monthsElapsed: 31,
      }),
    ).toBe(0);
  });
});

describe("acerto da rescisão", () => {
  const base = {
    rentCents: 300000,
    penaltyRents: 3,
    startIso: "2026-01-01",
    endIso: "2028-06-30",
    noticeIso: "2026-06-01",
    moveOutIso: "2026-07-15",
    employerTransfer: false,
    openDebtsCents: 0,
    repairsCents: 0,
    depositCents: 0,
  };
  it("cobra pró-rata e multa proporcional em contrato com prazo", () => {
    const s = terminationSettlement(base);
    expect(s.lines.at(0)?.cents).toBe(Math.round((300000 * 15) / 31));
    // 30 meses, 6 cumpridos, faltam 24: 9.000 × 24/30 = 7.200
    expect(s.lines.at(1)?.cents).toBe(720000);
  });
  it("dispensa a multa por transferência do empregador com 30 dias de aviso", () => {
    const s = terminationSettlement({ ...base, employerTransfer: true });
    expect(s.penaltyWaived).toBe(true);
    expect(s.lines.some((l) => l.label.startsWith("Multa rescisória proporcional"))).toBe(false);
  });
  it("não dispensa a multa por transferência sem os 30 dias", () => {
    const s = terminationSettlement({ ...base, employerTransfer: true, noticeIso: "2026-07-01" });
    expect(s.penaltyWaived).toBe(false);
    expect(s.warnings.length).toBe(1);
  });
  it("em prazo indeterminado não há multa, mas cobra 1 aluguel sem aviso de 30 dias", () => {
    const s = terminationSettlement({
      ...base,
      endIso: "2026-03-31",
      noticeIso: "2026-07-01",
      moveOutIso: "2026-07-15",
    });
    expect(s.lines.find((l) => l.label.startsWith("Aviso prévio"))?.cents).toBe(300000);
    expect(s.lines.some((l) => l.label.startsWith("Multa"))).toBe(false);
  });
  it("abate a caução e indica devolução quando sobra saldo", () => {
    const s = terminationSettlement({
      ...base,
      endIso: "2026-03-31",
      noticeIso: "2026-06-01",
      moveOutIso: "2026-07-01",
      depositCents: 900000,
    });
    expect(s.direction).toBe("devolver-ao-inquilino");
    expect(s.totalCents).toBe(Math.round(300000 / 31) - 900000);
  });
  it("recusa saída anterior ao aviso", () => {
    expect(() => terminationSettlement({ ...base, moveOutIso: "2026-05-01" })).toThrow();
  });
});

describe("novo contrato", () => {
  const ok: ContractDraft = {
    kind: "residencial",
    rentCents: 300000,
    termMonths: 30,
    dueDay: 10,
    penaltyRents: 3,
    ownerShares: [50, 50],
    tenants: 1,
    guarantees: ["seguro-fianca"],
    depositCents: 0,
    guarantorCount: 0,
    adminFeePct: 8,
  };
  it("aceita um contrato completo", () => expect(validateDraft(ok)).toEqual([]));
  it("bloqueia duas garantias (art. 37)", () =>
    expect(validateDraft({ ...ok, guarantees: ["fiador", "caucao"] }).join()).toContain("art. 37"));
  it("bloqueia caução acima de 3 aluguéis (art. 38)", () =>
    expect(validateDraft({ ...ok, guarantees: ["caucao"], depositCents: 900001 }).join()).toContain(
      "art. 38",
    ));
  it("exige participação dos proprietários somando 100%", () =>
    expect(validateDraft({ ...ok, ownerShares: [50, 40] }).join()).toContain("90%"));
  it("exige vencimento que exista em todos os meses", () =>
    expect(validateDraft({ ...ok, dueDay: 31 }).length).toBe(1));
});

describe("fase e alertas", () => {
  it("entra na fila de renovação 90 dias antes do fim", () => {
    expect(contractPhase({ endIso: "2027-03-01", todayIso: "2026-12-10" })).toBe("renovacao");
    expect(contractPhase({ endIso: "2027-06-01", todayIso: "2026-12-10" })).toBe("vigente");
    expect(contractPhase({ endIso: "2026-11-30", todayIso: "2026-12-10" })).toBe(
      "prazo-indeterminado",
    );
  });
  it("pede nova garantia quando o fiador sai e informa os 120 dias", () => {
    const a = contractAlerts({
      kind: "residencial",
      startIso: "2025-01-01",
      endIso: "2027-06-30",
      todayIso: "2026-12-10",
      guarantee: "fiador",
      guarantorStatus: "exonerado",
      guarantorNoticeIso: "2026-12-01",
    });
    expect(a.at(0)?.title).toBe("Garantia precisa ser substituída");
    expect(a.at(0)?.detail).toContain("31/03/2027");
  });
  it("abre a janela da renovatória comercial entre 12 e 6 meses do fim", () => {
    const a = contractAlerts({
      kind: "comercial",
      startIso: "2022-09-01",
      endIso: "2027-08-31",
      todayIso: "2026-12-10",
      guarantee: "seguro-fianca",
    });
    expect(a.some((x) => x.title.includes("renovatória"))).toBe(true);
  });
});
