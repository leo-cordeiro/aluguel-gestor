import { describe, expect, it } from "vitest";
import {
  compareInspections,
  overdueLoans,
  rentTaxRule,
  screenTenant,
  sharesError,
  splitByShares,
} from "./registry-rules";

describe("participação dos proprietários", () => {
  it("divide sem perder centavos", () => {
    const parts = splitByShares(100001, [33.33, 33.33, 33.34]);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(100001);
  });
  it("respeita 60/40", () => expect(splitByShares(580000, [60, 40])).toEqual([348000, 232000]));
  it("exige soma de 100%", () => {
    expect(sharesError([60, 30])).toContain("90%");
    expect(sharesError([60, 40])).toBeNull();
    expect(sharesError([100, 0])).toContain("maior que zero");
  });
});

describe("imposto de renda do aluguel", () => {
  it("inquilino empresa retém quando o proprietário é pessoa física", () =>
    expect(rentTaxRule("PF", "PJ").withholding).toBe(true));
  it("entre pessoas físicas não há retenção", () =>
    expect(rentTaxRule("PF", "PF").withholding).toBe(false));
  it("proprietário empresa não sofre retenção", () =>
    expect(rentTaxRule("PJ", "PJ").withholding).toBe(false));
});

describe("análise cadastral", () => {
  const base = {
    incomesCents: [1500000],
    rentCents: 350000,
    condoCents: 100000,
    iptuCents: 50000,
    score: 720,
    restrictions: "nenhuma" as const,
    consent: true,
  };
  it("aprova com renda de 3× o pacote e bom score", () => {
    const r = screenTenant(base);
    expect(r.packageCents).toBe(500000);
    expect(r.verdict).toBe("aprovado");
  });
  it("soma a renda dos moradores", () =>
    expect(screenTenant({ ...base, incomesCents: [800000, 700000] }).verdict).toBe("aprovado"));
  it("pede garantia reforçada no limite", () =>
    expect(screenTenant({ ...base, incomesCents: [1300000] }).verdict).toBe(
      "aprovado-com-garantia",
    ));
  it("reprova renda muito baixa", () =>
    expect(screenTenant({ ...base, incomesCents: [900000] }).verdict).toBe("reprovado"));
  it("reprova restrição ativa", () =>
    expect(screenTenant({ ...base, restrictions: "ativa" }).verdict).toBe("reprovado"));
  it("não analisa sem consentimento (LGPD)", () =>
    expect(screenTenant({ ...base, consent: false }).verdict).toBe("sem-consentimento"));
  it("aceita multiplicador configurado", () =>
    expect(screenTenant({ ...base, incomesCents: [1250000], incomeMultiplier: 2.5 }).verdict).toBe(
      "aprovado",
    ));
});

describe("vistoria", () => {
  it("lista só o que piorou e marca provável dano", () => {
    const d = compareInspections(
      [
        { room: "Sala", item: "Piso", condition: "Bom" },
        { room: "Sala", item: "Pintura", condition: "Novo" },
        { room: "Cozinha", item: "Torneira", condition: "Bom" },
      ],
      [
        { room: "Sala", item: "Piso", condition: "Regular" },
        { room: "Sala", item: "Pintura", condition: "Novo" },
        { room: "Cozinha", item: "Torneira", condition: "Ruim" },
      ],
    );
    expect(d.map((x) => x.item)).toEqual(["Piso", "Torneira"]);
    expect(d.find((x) => x.item === "Piso")?.likelyDamage).toBe(false);
    expect(d.find((x) => x.item === "Torneira")?.likelyDamage).toBe(true);
  });
});

describe("chaves", () => {
  it("aponta chaves não devolvidas no prazo", () => {
    const late = overdueLoans(
      [
        { holder: "Corretor A", reason: "Visita", outIso: "2026-12-01", dueIso: "2026-12-02" },
        { holder: "Corretor B", reason: "Visita", outIso: "2026-12-09", dueIso: "2026-12-11" },
        {
          holder: "Eletricista",
          reason: "Reparo",
          outIso: "2026-12-01",
          dueIso: "2026-12-02",
          returnedIso: "2026-12-02",
        },
      ],
      "2026-12-10",
    );
    expect(late.map((l) => l.holder)).toEqual(["Corretor A"]);
  });
});
