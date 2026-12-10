// Contratos de demonstração para os fluxos de Contratos.
// As datas são calculadas a partir de hoje para a demonstração não envelhecer.
// Um armazenamento simples em memória deixa as ações (reajuste, renovação, rescisão)
// visíveis entre as telas durante a sessão; a fase com banco troca só esta origem.
import { useSyncExternalStore } from "react";
import {
  addDays,
  addMonths,
  todayIso,
  type ContractKind,
  type GuaranteeType,
  type IndexName,
} from "./contract-rules";

export interface Person {
  name: string;
  doc: string;
}

export interface Owner extends Person {
  share: number;
}

export type Intent = "renovar" | "sair" | "sem-resposta";

export interface Contract {
  id: string;
  property: string;
  address: string;
  kind: ContractKind;
  owners: Owner[];
  tenants: Person[];
  tenantIsCompany: boolean;
  rentCents: number;
  startIso: string;
  /** Início do período em vigor (muda a cada renovação); base da multa proporcional. */
  termStartIso?: string | undefined;
  endIso: string;
  dueDay: number;
  index: IndexName;
  keepOnNegative: boolean;
  penaltyRents: number;
  adminFeePct: number;
  guarantee: GuaranteeType;
  depositCents: number;
  guarantor?:
    | {
        name: string;
        status: "ok" | "falecido" | "exonerado" | "insolvente";
        noticeIso?: string | undefined;
      }
    | undefined;
  insurer?: string | undefined;
  pendingSigners: string[];
  /** Condições de um aditivo que só entram em vigor após a última assinatura. */
  pendingAmendment?:
    { startIso: string; endIso: string; rentCents: number; guarantee: GuaranteeType } | undefined;
  renewal?: { ownerIntent: Intent; tenantIntent: Intent } | undefined;
  notice?:
    | {
        noticeIso: string;
        moveOutIso: string;
        employerTransfer: boolean;
        waivedByAgreement: boolean;
        repairsCents: number;
        stage: "aviso" | "vistoria" | "chaves" | "acerto";
      }
    | undefined;
  openDebtsCents: number;
  forSale: boolean;
  closed: boolean;
  lastReadjust?: { dateIso: string; pct: number; decision: string; fromCents: number } | undefined;
  history: Array<{ dateIso: string; text: string }>;
}

/**
 * Variações mensais de DEMONSTRAÇÃO (não são os índices oficiais).
 * O IGP-M foi montado com acumulado negativo para mostrar o caso de deflação.
 */
export const demoIndexSeries: Record<IndexName, number[]> = {
  "IGP-M": [
    -0.005, -0.003, 0.001, -0.004, -0.002, 0.003, -0.001, -0.006, 0.002, -0.001, -0.003, 0.0005,
  ],
  IPCA: [
    0.0042, 0.0038, 0.0031, 0.0044, 0.0026, 0.0035, 0.0029, 0.0047, 0.0033, 0.0039, 0.0041, 0.0036,
  ],
  INPC: [
    0.004, 0.0035, 0.003, 0.0041, 0.0024, 0.0032, 0.0027, 0.0044, 0.003, 0.0037, 0.0039, 0.0033,
  ],
  IVAR: [0.006, 0.004, 0.005, 0.007, 0.003, 0.004, 0.006, 0.005, 0.004, 0.006, 0.005, 0.004],
};

function build(): Contract[] {
  const t = todayIso();
  const monthStart = `${t.slice(0, 7)}-01`;
  // Aniversários neste mês: começaram no dia 20 do mesmo mês, um ano atrás.
  const anniversaryStart = addDays(addMonths(monthStart, -12), 19);
  return [
    {
      id: "48291",
      property: "Apartamento 302",
      address: "Rua Pernambuco, 1234 — Savassi, Belo Horizonte",
      kind: "residencial",
      owners: [{ name: "Mariana Silva", doc: "•••.482.196-••", share: 100 }],
      tenants: [{ name: "Roberto Almeida", doc: "•••.315.774-••" }],
      tenantIsCompany: false,
      rentCents: 320000,
      startIso: anniversaryStart,
      endIso: addDays(addMonths(anniversaryStart, 30), -1),
      dueDay: 10,
      index: "IGP-M",
      keepOnNegative: true,
      penaltyRents: 3,
      adminFeePct: 8,
      guarantee: "seguro-fianca",
      depositCents: 0,
      insurer: "Porto Seguro · apólice 8812-77",
      pendingSigners: [],
      openDebtsCents: 0,
      forSale: false,
      closed: false,
      history: [{ dateIso: anniversaryStart, text: "Contrato assinado por todas as partes" }],
    },
    {
      id: "47982",
      property: "Apartamento 102",
      address: "Rua Tomé de Souza, 845 — Funcionários, Belo Horizonte",
      kind: "residencial",
      owners: [{ name: "Carlos Nogueira", doc: "•••.207.551-••", share: 100 }],
      tenants: [
        { name: "Lucas Ribeiro", doc: "•••.640.118-••" },
        { name: "Camila Ribeiro", doc: "•••.640.302-••" },
      ],
      tenantIsCompany: false,
      rentCents: 245000,
      startIso: addDays(anniversaryStart, 5),
      endIso: addDays(addMonths(addDays(anniversaryStart, 5), 36), -1),
      dueDay: 5,
      index: "IPCA",
      keepOnNegative: true,
      penaltyRents: 3,
      adminFeePct: 10,
      guarantee: "caucao",
      depositCents: 735000,
      pendingSigners: [],
      openDebtsCents: 0,
      forSale: true,
      closed: false,
      history: [
        {
          dateIso: addDays(anniversaryStart, 5),
          text: "Contrato assinado; caução depositada em poupança",
        },
      ],
    },
    {
      id: "48177",
      property: "Casa 18",
      address: "Rua dos Inconfidentes, 18 — Lourdes, Belo Horizonte",
      kind: "residencial",
      owners: [
        { name: "João Pereira", doc: "•••.119.430-••", share: 60 },
        { name: "Helena Pereira", doc: "•••.119.588-••", share: 40 },
      ],
      tenants: [{ name: "Ana Beatriz Costa", doc: "•••.902.661-••" }],
      tenantIsCompany: false,
      rentCents: 580000,
      startIso: addMonths(t, -28),
      endIso: addDays(addMonths(t, 2), -1),
      dueDay: 15,
      index: "IPCA",
      keepOnNegative: true,
      penaltyRents: 3,
      adminFeePct: 8,
      guarantee: "fiador",
      depositCents: 0,
      guarantor: { name: "Sérgio Costa", status: "exonerado", noticeIso: addDays(t, -9) },
      pendingSigners: [],
      renewal: { ownerIntent: "renovar", tenantIntent: "sem-resposta" },
      openDebtsCents: 0,
      forSale: false,
      closed: false,
      history: [
        { dateIso: addMonths(t, -28), text: "Contrato assinado" },
        { dateIso: addDays(t, -9), text: "Fiador notificou pedido de exoneração" },
      ],
    },
    {
      id: "47410",
      property: "Sala 603",
      address: "Av. Afonso Pena, 3000 — Centro, Belo Horizonte",
      kind: "comercial",
      owners: [{ name: "Martins Participações Ltda.", doc: "45.112.908/0001-33", share: 100 }],
      tenants: [{ name: "Alves & Prado Advogados Ltda.", doc: "12.345.678/0001-90" }],
      tenantIsCompany: true,
      rentCents: 420000,
      startIso: addMonths(t, -51),
      endIso: addDays(addMonths(t, 9), -1),
      dueDay: 5,
      index: "IGP-M",
      keepOnNegative: false,
      penaltyRents: 3,
      adminFeePct: 6,
      guarantee: "seguro-fianca",
      depositCents: 0,
      insurer: "Tokio Marine · apólice 55-0193",
      pendingSigners: [],
      openDebtsCents: 0,
      forSale: false,
      closed: false,
      history: [{ dateIso: addMonths(t, -51), text: "Contrato comercial de 60 meses assinado" }],
    },
    {
      id: "46820",
      property: "Apartamento 704",
      address: "Rua Antônio de Albuquerque, 704 — Savassi, Belo Horizonte",
      kind: "residencial",
      owners: [{ name: "Mariana Silva", doc: "•••.482.196-••", share: 100 }],
      tenants: [{ name: "Fernanda Lima", doc: "•••.733.845-••" }],
      tenantIsCompany: false,
      rentCents: 390000,
      startIso: addMonths(t, -34),
      endIso: addDays(addMonths(t, -4), -1),
      dueDay: 10,
      index: "IPCA",
      keepOnNegative: true,
      penaltyRents: 3,
      adminFeePct: 8,
      guarantee: "caucao",
      depositCents: 1050000,
      pendingSigners: [],
      openDebtsCents: 0,
      forSale: false,
      closed: false,
      history: [
        { dateIso: addMonths(t, -34), text: "Contrato assinado" },
        {
          dateIso: addMonths(t, -4),
          text: "Prazo encerrado sem renovação: segue por prazo indeterminado",
        },
      ],
    },
    {
      id: "46511",
      property: "Casa 7",
      address: "Rua Maranhão, 7 — Santa Efigênia, Belo Horizonte",
      kind: "residencial",
      owners: [{ name: "Beatriz Souza", doc: "•••.381.920-••", share: 100 }],
      tenants: [{ name: "Paulo Mendes", doc: "•••.266.017-••" }],
      tenantIsCompany: false,
      rentCents: 450000,
      startIso: addMonths(t, -11),
      endIso: addDays(addMonths(t, 19), -1),
      dueDay: 20,
      index: "IPCA",
      keepOnNegative: true,
      penaltyRents: 3,
      adminFeePct: 8,
      guarantee: "titulo-capitalizacao",
      depositCents: 0,
      pendingSigners: [],
      notice: {
        noticeIso: addDays(t, -10),
        moveOutIso: addDays(t, 25),
        employerTransfer: true,
        waivedByAgreement: false,
        repairsCents: 0,
        stage: "vistoria",
      },
      openDebtsCents: 0,
      forSale: false,
      closed: false,
      history: [
        { dateIso: addMonths(t, -11), text: "Contrato assinado" },
        {
          dateIso: addDays(t, -10),
          text: "Inquilino avisou a saída por transferência de trabalho",
        },
      ],
    },
  ];
}

let state: Contract[] = build();
const listeners = new Set<() => void>();

export function getContracts(): Contract[] {
  return state;
}

export function updateContract(id: string, change: (c: Contract) => Contract): void {
  state = state.map((c) => (c.id === id ? change(c) : c));
  listeners.forEach((l) => l());
}

export function addContract(contract: Contract): void {
  state = [contract, ...state];
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useContracts(): Contract[] {
  return useSyncExternalStore(subscribe, getContracts, getContracts);
}
