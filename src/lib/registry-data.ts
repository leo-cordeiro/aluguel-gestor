// Cadastros de demonstração: imóveis, proprietários, inquilinos e análises cadastrais.
// Datas relativas a hoje; armazenamento em memória para as ações aparecerem entre telas.
import { useSyncExternalStore } from "react";
import { addDays, todayIso } from "./contract-rules";
import type { Condition, InspectionItem, KeyLoan, PersonType } from "./registry-rules";

export interface Owner {
  id: string;
  name: string;
  type: PersonType;
  doc: string;
  email: string;
  bank: { label: string; pix: string; verified: boolean; holderMatches: boolean };
  adminFeePct: number;
  spendLimitCents: number;
}

export interface Charge {
  label: string;
  cents: number;
  payer: "inquilino" | "proprietario";
  inBill: boolean;
}

export interface Inspection {
  kind: "entrada" | "saida";
  dateIso: string;
  inspector: string;
  signedByTenant: boolean;
  items: InspectionItem[];
}

export interface Property {
  id: string;
  name: string;
  address: string;
  type: "Apartamento" | "Casa" | "Sala comercial" | "Loja";
  rentCents: number;
  owners: Array<{ ownerId: string; share: number }>;
  contractId?: string | undefined;
  tenantId?: string | undefined;
  status: "Ocupado" | "Disponível" | "Manutenção";
  charges: Charge[];
  documents: Array<{ name: string; ok: boolean }>;
  keys: { copies: number; location: string; loans: KeyLoan[] };
  inspections: Inspection[];
}

export interface Tenant {
  id: string;
  name: string;
  type: PersonType;
  doc: string;
  contractId: string;
  propertyId: string;
  payment: "Em dia" | "Atrasado";
}

export interface Application {
  id: string;
  candidate: string;
  propertyId: string;
  incomesCents: number[];
  score: number;
  restrictions: "nenhuma" | "antiga-quitada" | "ativa";
  consent: boolean;
  createdIso: string;
}

const t = todayIso();

const rooms: Array<[string, string[]]> = [
  ["Sala", ["Piso", "Pintura", "Janelas"]],
  ["Cozinha", ["Armários", "Torneira", "Fogão"]],
  ["Quarto 1", ["Piso", "Pintura", "Porta"]],
  ["Banheiro", ["Box", "Louças", "Chuveiro"]],
];

function inspection(
  kind: "entrada" | "saida",
  dateIso: string,
  worse: Record<string, Condition> = {},
): Inspection {
  return {
    kind,
    dateIso,
    inspector: kind === "entrada" ? "Vistorias BH" : "Vistorias BH",
    signedByTenant: kind === "entrada",
    items: rooms.flatMap(([room, items]) =>
      items.map((item) => ({
        room,
        item,
        condition: worse[`${room}/${item}`] ?? (item === "Pintura" ? "Novo" : "Bom"),
      })),
    ),
  };
}

const owners: Owner[] = [
  {
    id: "mariana",
    name: "Mariana Silva",
    type: "PF",
    doc: "•••.482.196-••",
    email: "mariana@exemplo.com",
    bank: {
      label: "Itaú · ag. 0451 · c/c •••••-3",
      pix: "CPF",
      verified: true,
      holderMatches: true,
    },
    adminFeePct: 8,
    spendLimitCents: 50000,
  },
  {
    id: "joao",
    name: "João Pereira",
    type: "PF",
    doc: "•••.119.430-••",
    email: "joao@exemplo.com",
    bank: {
      label: "Bradesco · ag. 1120 · c/c •••••-0",
      pix: "E-mail",
      verified: true,
      holderMatches: true,
    },
    adminFeePct: 8,
    spendLimitCents: 80000,
  },
  {
    id: "helena",
    name: "Helena Pereira",
    type: "PF",
    doc: "•••.119.588-••",
    email: "helena@exemplo.com",
    bank: { label: "Nubank · c/c •••••-9", pix: "Celular", verified: false, holderMatches: true },
    adminFeePct: 8,
    spendLimitCents: 80000,
  },
  {
    id: "ricardo",
    name: "Martins Participações Ltda.",
    type: "PJ",
    doc: "45.112.908/0001-33",
    email: "financeiro@martinspart.com",
    bank: {
      label: "Santander · ag. 3301 · c/c •••••-5",
      pix: "CNPJ",
      verified: true,
      holderMatches: false,
    },
    adminFeePct: 6,
    spendLimitCents: 150000,
  },
  {
    id: "beatriz",
    name: "Beatriz Souza",
    type: "PF",
    doc: "•••.381.920-••",
    email: "beatriz@exemplo.com",
    bank: { label: "Inter · c/c •••••-7", pix: "CPF", verified: true, holderMatches: true },
    adminFeePct: 8,
    spendLimitCents: 40000,
  },
  {
    id: "carlos",
    name: "Carlos Nogueira",
    type: "PF",
    doc: "•••.207.551-••",
    email: "carlos@exemplo.com",
    bank: {
      label: "Caixa · ag. 0087 · poupança •••••-1",
      pix: "CPF",
      verified: true,
      holderMatches: true,
    },
    adminFeePct: 10,
    spendLimitCents: 30000,
  },
];

const defaultCharges = (condo: number, iptu: number): Charge[] => [
  { label: "Condomínio (despesas ordinárias)", cents: condo, payer: "inquilino", inBill: true },
  {
    label: "Fundo de obras / extraordinárias",
    cents: Math.round(condo * 0.1),
    payer: "proprietario",
    inBill: false,
  },
  { label: "IPTU", cents: iptu, payer: "inquilino", inBill: true },
  { label: "Seguro incêndio", cents: 4500, payer: "proprietario", inBill: false },
];

const properties: Property[] = [
  {
    id: "apt-302",
    name: "Apartamento 302",
    address: "Rua Pernambuco, 1234 — Savassi, Belo Horizonte",
    type: "Apartamento",
    rentCents: 320000,
    owners: [{ ownerId: "mariana", share: 100 }],
    contractId: "48291",
    tenantId: "roberto",
    status: "Ocupado",
    charges: defaultCharges(78000, 18000),
    documents: [
      { name: "Matrícula atualizada", ok: true },
      { name: "Carnê de IPTU", ok: true },
      { name: "Autorização de administração", ok: true },
    ],
    keys: { copies: 2, location: "Cofre 1 · gancho 14", loans: [] },
    inspections: [inspection("entrada", addDays(t, -355))],
  },
  {
    id: "casa-18",
    name: "Casa 18",
    address: "Rua dos Inconfidentes, 18 — Lourdes, Belo Horizonte",
    type: "Casa",
    rentCents: 580000,
    owners: [
      { ownerId: "joao", share: 60 },
      { ownerId: "helena", share: 40 },
    ],
    contractId: "48177",
    tenantId: "ana",
    status: "Ocupado",
    charges: defaultCharges(0, 42000).filter(
      (c) => !c.label.startsWith("Condomínio") && !c.label.startsWith("Fundo"),
    ),
    documents: [
      { name: "Matrícula atualizada", ok: true },
      { name: "Carnê de IPTU", ok: true },
      { name: "Autorização de administração", ok: false },
    ],
    keys: { copies: 3, location: "Cofre 2 · gancho 03", loans: [] },
    inspections: [inspection("entrada", addDays(t, -850))],
  },
  {
    id: "casa-7",
    name: "Casa 7",
    address: "Rua Maranhão, 7 — Santa Efigênia, Belo Horizonte",
    type: "Casa",
    rentCents: 450000,
    owners: [{ ownerId: "beatriz", share: 100 }],
    contractId: "46511",
    tenantId: "paulo",
    status: "Ocupado",
    charges: defaultCharges(0, 31000).filter(
      (c) => !c.label.startsWith("Condomínio") && !c.label.startsWith("Fundo"),
    ),
    documents: [
      { name: "Matrícula atualizada", ok: true },
      { name: "Carnê de IPTU", ok: true },
      { name: "Autorização de administração", ok: true },
    ],
    keys: {
      copies: 2,
      location: "Com o inquilino",
      loans: [
        {
          holder: "Vistorias BH",
          reason: "Vistoria de saída",
          outIso: addDays(t, -1),
          dueIso: addDays(t, 1),
        },
      ],
    },
    inspections: [
      inspection("entrada", addDays(t, -330)),
      inspection("saida", addDays(t, -1), {
        "Sala/Pintura": "Regular",
        "Cozinha/Torneira": "Ruim",
        "Quarto 1/Piso": "Regular",
      }),
    ],
  },
  {
    id: "sala-603",
    name: "Sala 603",
    address: "Av. Afonso Pena, 3000 — Centro, Belo Horizonte",
    type: "Sala comercial",
    rentCents: 420000,
    owners: [{ ownerId: "ricardo", share: 100 }],
    contractId: "47410",
    tenantId: "alves",
    status: "Ocupado",
    charges: defaultCharges(95000, 26000),
    documents: [
      { name: "Matrícula atualizada", ok: true },
      { name: "AVCB do edifício", ok: false },
      { name: "Autorização de administração", ok: true },
    ],
    keys: { copies: 1, location: "Com o inquilino", loans: [] },
    inspections: [inspection("entrada", addDays(t, -1540))],
  },
  {
    id: "apt-1204",
    name: "Apartamento 1204",
    address: "Rua Paraíba, 1204 — Funcionários, Belo Horizonte",
    type: "Apartamento",
    rentCents: 350000,
    owners: [
      { ownerId: "carlos", share: 50 },
      { ownerId: "mariana", share: 50 },
    ],
    status: "Disponível",
    charges: defaultCharges(100000, 50000),
    documents: [
      { name: "Matrícula atualizada", ok: true },
      { name: "Carnê de IPTU", ok: true },
      { name: "Autorização de administração", ok: true },
    ],
    keys: {
      copies: 3,
      location: "Cofre 1 · gancho 22",
      loans: [
        {
          holder: "Rafael (corretor)",
          reason: "Visita com cliente",
          outIso: addDays(t, -4),
          dueIso: addDays(t, -3),
        },
        {
          holder: "Bianca (corretora)",
          reason: "Visita com cliente",
          outIso: t,
          dueIso: addDays(t, 1),
        },
      ],
    },
    inspections: [],
  },
];

const tenants: Tenant[] = [
  {
    id: "roberto",
    name: "Roberto Almeida",
    type: "PF",
    doc: "•••.315.774-••",
    contractId: "48291",
    propertyId: "apt-302",
    payment: "Em dia",
  },
  {
    id: "ana",
    name: "Ana Beatriz Costa",
    type: "PF",
    doc: "•••.902.661-••",
    contractId: "48177",
    propertyId: "casa-18",
    payment: "Em dia",
  },
  {
    id: "paulo",
    name: "Paulo Mendes",
    type: "PF",
    doc: "•••.266.017-••",
    contractId: "46511",
    propertyId: "casa-7",
    payment: "Em dia",
  },
  {
    id: "alves",
    name: "Alves & Prado Advogados Ltda.",
    type: "PJ",
    doc: "12.345.678/0001-90",
    contractId: "47410",
    propertyId: "sala-603",
    payment: "Atrasado",
  },
];

const applications: Application[] = [
  {
    id: "a1",
    candidate: "Juliana Prado",
    propertyId: "apt-1204",
    incomesCents: [1650000],
    score: 742,
    restrictions: "nenhuma",
    consent: true,
    createdIso: addDays(t, -2),
  },
  {
    id: "a2",
    candidate: "Diego Martins",
    propertyId: "apt-1204",
    incomesCents: [900000, 380000],
    score: 585,
    restrictions: "antiga-quitada",
    consent: true,
    createdIso: addDays(t, -1),
  },
  {
    id: "a3",
    candidate: "Patrícia Gomes",
    propertyId: "apt-1204",
    incomesCents: [700000],
    score: 410,
    restrictions: "ativa",
    consent: true,
    createdIso: t,
  },
];

interface State {
  owners: Owner[];
  properties: Property[];
  tenants: Tenant[];
  applications: Application[];
}

let state: State = { owners, properties, tenants, applications };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function setRegistry(change: (s: State) => State): void {
  state = change(state);
  emit();
}

export function updateProperty(id: string, change: (p: Property) => Property): void {
  setRegistry((s) => ({
    ...s,
    properties: s.properties.map((p) => (p.id === id ? change(p) : p)),
  }));
}

export function updateOwner(id: string, change: (o: Owner) => Owner): void {
  setRegistry((s) => ({ ...s, owners: s.owners.map((o) => (o.id === id ? change(o) : o)) }));
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useRegistry(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}
