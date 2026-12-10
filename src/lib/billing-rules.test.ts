import { describe, expect, it } from "vitest";
import {
  allocatePayment,
  buildBill,
  canPurgeArrears,
  dunningPlan,
  effectiveDueDate,
  installments,
  lateFees,
  proRataRent,
  reconcile,
} from "./billing-rules";

describe("encargos por atraso", () => {
  const base = { amountCents: 100000, dueIso: "2026-12-10", finePct: 10, monthlyInterestPct: 1 };
  it("não cobra nada pago no vencimento", () =>
    expect(lateFees({ ...base, payIso: "2026-12-10" }).totalCents).toBe(100000));
  it("cobra 10% de multa e juros de 1% ao mês por dia", () => {
    const f = lateFees({ ...base, payIso: "2026-12-25" });
    expect(f.fineCents).toBe(10000);
    expect(f.interestCents).toBe(500);
    expect(f.totalCents).toBe(110500);
  });
  it("vencimento no sábado pode ser pago na segunda sem encargos", () => {
    expect(effectiveDueDate("2026-12-12")).toBe("2026-12-14");
    expect(lateFees({ ...base, dueIso: "2026-12-12", payIso: "2026-12-14" }).totalCents).toBe(
      100000,
    );
  });
});

describe("cobrança do mês", () => {
  it("calcula o primeiro mês proporcional", () =>
    expect(proRataRent(310000, "2026-12-17")).toBe(150000));
  it("soma encargos e abate crédito", () => {
    const b = buildBill({
      rentCents: 300000,
      extras: [
        { label: "Condomínio", cents: 78000 },
        { label: "IPTU", cents: 18000 },
      ],
      creditCents: 5000,
    });
    expect(b.totalCents).toBe(391000);
  });
});

describe("pagamento parcial (CC art. 354)", () => {
  it("abate juros e multa antes do aluguel", () =>
    expect(
      allocatePayment(15000, { interestCents: 500, fineCents: 10000, principalCents: 100000 }),
    ).toEqual({
      interestCents: 500,
      fineCents: 10000,
      principalCents: 4500,
      leftoverCents: 0,
    }));
});

describe("régua e acordo", () => {
  it("marca etapas feitas e previstas; pausa durante acordo", () => {
    const plan = dunningPlan("2026-12-01", "2026-12-10", false);
    expect(plan.map((s) => s.state)).toEqual(["feita", "feita", "feita", "prevista", "prevista"]);
    expect(dunningPlan("2026-12-01", "2026-12-10", true).at(1)?.state).toBe("pausada");
  });
  it("parcela sem perder centavos", () => {
    const p = installments(100001, 3, "2027-01-10");
    expect(p.map((x) => x.cents)).toEqual([33335, 33333, 33333]);
    expect(p.at(2)?.dueIso).toBe("2027-03-10");
  });
  it("só permite purgar a mora uma vez a cada 24 meses", () => {
    expect(canPurgeArrears(undefined, "2026-12-10")).toBe(true);
    expect(canPurgeArrears("2025-06-01", "2026-12-10")).toBe(false);
    expect(canPurgeArrears("2024-12-01", "2026-12-10")).toBe(true);
  });
});

describe("conciliação", () => {
  const charges = [
    { id: "c1", reference: "TX1", amountCents: 100000, dueIso: "2026-12-10" },
    { id: "c2", reference: "TX2", amountCents: 250000, dueIso: "2026-12-10" },
    { id: "c3", reference: "TX3", amountCents: 180000, dueIso: "2026-12-10" },
  ];
  const expected = (c: { amountCents: number }) => c.amountCents;
  it("casa por identificador, por valor e aponta exceções", () => {
    const m = reconcile(
      [
        {
          id: "b1",
          dateIso: "2026-12-10",
          amountCents: 100000,
          method: "Pix",
          payer: "A",
          reference: "TX1",
        },
        {
          id: "b2",
          dateIso: "2026-12-10",
          amountCents: 200000,
          method: "Boleto",
          payer: "B",
          reference: "TX2",
        },
        { id: "b3", dateIso: "2026-12-10", amountCents: 180000, method: "TED", payer: "C" },
        {
          id: "b4",
          dateIso: "2026-12-11",
          amountCents: 100000,
          method: "Pix",
          payer: "A",
          reference: "TX1",
        },
        { id: "b5", dateIso: "2026-12-11", amountCents: 77700, method: "TED", payer: "D" },
      ],
      charges,
      expected,
    );
    expect(m.map((x) => x.kind)).toEqual([
      "exato",
      "parcial",
      "exato",
      "duplicado",
      "sem-identificacao",
    ]);
    expect(m.at(1)?.differenceCents).toBe(-50000);
  });
  it("aponta pagamento a maior", () =>
    expect(
      reconcile(
        [
          {
            id: "b",
            dateIso: "2026-12-10",
            amountCents: 110000,
            method: "Pix",
            payer: "A",
            reference: "TX1",
          },
        ],
        charges,
        expected,
      ).at(0)?.kind,
    ).toBe("a-maior"));
});
