import { describe, expect, it } from "vitest";
import {
  approvalNeed,
  bestQuote,
  dimobDeadline,
  dimobIssues,
  expiryState,
  incomeReport,
  responsibleFor,
  signatureState,
  slaState,
  toCsv,
  type DimobRow,
} from "./ops-rules";

describe("manutenção", () => {
  it("desgaste e estrutura são do proprietário; mau uso, do inquilino", () => {
    expect(responsibleFor("desgaste")).toBe("proprietario");
    expect(responsibleFor("vicio-anterior")).toBe("proprietario");
    expect(responsibleFor("mau-uso")).toBe("inquilino");
    expect(responsibleFor("nao-sei")).toBe("a-definir");
  });
  it("pede aprovação acima do limite", () => {
    const base = { limitCents: 50000, emergency: false, responsible: "proprietario" as const };
    expect(approvalNeed({ ...base, quoteCents: 50000 })).toBe("dispensada");
    expect(approvalNeed({ ...base, quoteCents: 50001 })).toBe("necessaria");
    expect(approvalNeed({ ...base, quoteCents: 90000, emergency: true })).toBe("emergencia");
  });
  it("não pede aprovação do proprietário quando o inquilino paga", () =>
    expect(
      approvalNeed({
        quoteCents: 900000,
        limitCents: 1,
        emergency: false,
        responsible: "inquilino",
      }),
    ).toBe("dispensada"));
  it("escolhe o menor orçamento e, no empate, o mais rápido", () =>
    expect(
      bestQuote([
        { vendor: "A", cents: 40000, days: 5 },
        { vendor: "B", cents: 38000, days: 4 },
        { vendor: "C", cents: 38000, days: 2 },
      ])?.vendor,
    ).toBe("C"));
  it("calcula o prazo de atendimento", () => {
    expect(
      slaState({ openedIso: "2026-12-01", urgency: "alta", todayIso: "2026-12-10" }).late,
    ).toBe(true);
    expect(
      slaState({ openedIso: "2026-12-08", urgency: "normal", todayIso: "2026-12-10" }),
    ).toEqual({
      dueIso: "2026-12-15",
      late: false,
      daysLeft: 5,
    });
  });
});

describe("documentos", () => {
  const signers = [
    { name: "A", role: "inquilino", signedIso: "2026-12-01" },
    { name: "B", role: "proprietário" },
  ];
  it("acompanha assinaturas por signatário", () => {
    expect(signatureState(signers, false)).toBe("rascunho");
    expect(signatureState(signers, true)).toBe("parcial");
    expect(
      signatureState(
        signers.map((s) => ({ ...s, signedIso: "2026-12-02" })),
        true,
      ),
    ).toBe("assinado");
  });
  it("avisa vencimentos em 30 dias", () => {
    expect(expiryState("2026-12-01", "2026-12-10")).toBe("vencido");
    expect(expiryState("2027-01-05", "2026-12-10")).toBe("vence-em-breve");
    expect(expiryState("2027-06-01", "2026-12-10")).toBe("em-dia");
  });
});

describe("informe de rendimentos e DIMOB", () => {
  it("fecha o ano com 12 meses e líquido", () => {
    const r = incomeReport([
      { month: 1, grossCents: 300000, feeCents: 24000, withheldCents: 0 },
      { month: 2, grossCents: 300000, feeCents: 24000, withheldCents: 1500 },
    ]);
    expect(r.months).toHaveLength(12);
    expect(r.totalNetCents).toBe(550500);
  });
  const row: DimobRow = {
    contractId: "1",
    ownerName: "Ana",
    ownerDoc: "123.456.789-00",
    tenantName: "Bia",
    tenantDoc: "987.654.321-00",
    propertyAddress: "Rua X, 1",
    share: 100,
    declaredGrossCents: 3600000,
    declaredFeeCents: 288000,
    paidOutCents: 3312000,
  };
  it("aceita dados consistentes", () => expect(dimobIssues([row])).toEqual([]));
  it("bloqueia documento ausente", () =>
    expect(dimobIssues([{ ...row, tenantDoc: "—" }])[0]?.severity).toBe("bloqueia"));
  it("aponta repasse diferente de aluguel menos comissão", () =>
    expect(dimobIssues([{ ...row, paidOutCents: 3000000 }])[0]?.severity).toBe("atencao"));
  it("gera CSV com ponto e vírgula e aspas quando precisa", () =>
    expect(toCsv(["a", "b"], [["x;y", 2]])).toBe('a;b\n"x;y";2'));
});

describe("prazo da DIMOB", () => {
  it("cai no último dia útil de fevereiro do ano seguinte", () => {
    expect(dimobDeadline(2025)).toBe("2026-02-27");
    expect(dimobDeadline(2026)).toBe("2027-02-26");
  });
});
