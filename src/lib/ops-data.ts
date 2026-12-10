// Dados de demonstração de Manutenções, Documentos e Relatórios fiscais.
import { useSyncExternalStore } from "react";
import { addDays, todayIso } from "./contract-rules";
import type { Cause, MaintenanceStage, Quote, Signer, Urgency } from "./ops-rules";

export interface MaintenanceRequest {
  id: string;
  propertyId: string;
  property: string;
  tenant: string;
  category: string;
  description: string;
  urgency: Urgency;
  openedIso: string;
  cause: Cause;
  quotes: Quote[];
  chosenVendor?: string | undefined;
  approvedCents?: number | undefined;
  emergency: boolean;
  emergencyReason?: string | undefined;
  approval?: { sentIso: string; reminders: number } | undefined;
  scheduledIso?: string | undefined;
  finalCents?: number | undefined;
  invoice?: string | undefined;
  stage: MaintenanceStage;
  closedIso?: string | undefined;
  history: Array<{ dateIso: string; text: string }>;
}

export interface DocumentRecord {
  id: string;
  name: string;
  kind: string;
  reference: string;
  sentIso?: string | undefined;
  signers: Signer[];
}

export interface Expiry {
  item: string;
  reference: string;
  expiresIso: string;
}

const t = todayIso();

const requests: MaintenanceRequest[] = [
  {
    id: "1284",
    propertyId: "apt-302",
    property: "Apartamento 302",
    tenant: "Roberto Almeida",
    category: "Hidráulica",
    description: "Vazamento sob a pia da cozinha, armário molhado.",
    urgency: "alta",
    openedIso: addDays(t, -2),
    cause: "desgaste",
    quotes: [
      { vendor: "Hidro Savassi", cents: 68000, days: 2 },
      { vendor: "Encanador Silva", cents: 72000, days: 1 },
    ],
    chosenVendor: "Hidro Savassi",
    approvedCents: 68000,
    emergency: false,
    approval: { sentIso: addDays(t, -2), reminders: 1 },
    stage: "aprovacao",
    history: [
      { dateIso: addDays(t, -2), text: "Chamado aberto pelo inquilino com 3 fotos" },
      {
        dateIso: addDays(t, -2),
        text: "Orçamento de R$ 680,00 enviado à proprietária (limite R$ 500,00)",
      },
      { dateIso: addDays(t, -1), text: "Lembrete enviado à proprietária" },
    ],
  },
  {
    id: "1290",
    propertyId: "casa-18",
    property: "Casa 18",
    tenant: "Ana Beatriz Costa",
    category: "Elétrica",
    description: "Disjuntor do chuveiro desarma com frequência.",
    urgency: "normal",
    openedIso: addDays(t, -1),
    cause: "nao-sei",
    quotes: [],
    emergency: false,
    stage: "triagem",
    history: [{ dateIso: addDays(t, -1), text: "Chamado aberto pelo inquilino" }],
  },
  {
    id: "1279",
    propertyId: "sala-603",
    property: "Sala 603",
    tenant: "Alves & Prado Advogados Ltda.",
    category: "Ar-condicionado",
    description: "Ar-condicionado da sala de reunião não liga.",
    urgency: "normal",
    openedIso: addDays(t, -9),
    cause: "desgaste",
    quotes: [{ vendor: "Clima BH", cents: 42000, days: 3 }],
    chosenVendor: "Clima BH",
    approvedCents: 42000,
    emergency: false,
    scheduledIso: addDays(t, -2),
    stage: "execucao",
    history: [
      { dateIso: addDays(t, -9), text: "Chamado aberto" },
      { dateIso: addDays(t, -7), text: "Orçamento dentro do limite: aprovação dispensada" },
      { dateIso: addDays(t, -2), text: "Visita do técnico realizada" },
    ],
  },
  {
    id: "1293",
    propertyId: "casa-7",
    property: "Casa 7",
    tenant: "Paulo Mendes",
    category: "Hidráulica",
    description: "Torneira da cozinha quebrada (vistoria de saída).",
    urgency: "baixa",
    openedIso: t,
    cause: "mau-uso",
    quotes: [],
    emergency: false,
    stage: "orcamento",
    history: [{ dateIso: t, text: "Aberto a partir da vistoria de saída" }],
  },
  {
    id: "1266",
    propertyId: "apt-1204",
    property: "Apartamento 1204",
    tenant: "—",
    category: "Pintura",
    description: "Pintura geral antes da nova locação.",
    urgency: "baixa",
    openedIso: addDays(t, -20),
    cause: "desgaste",
    quotes: [{ vendor: "Cores Pinturas", cents: 260000, days: 5 }],
    chosenVendor: "Cores Pinturas",
    approvedCents: 260000,
    emergency: false,
    approval: { sentIso: addDays(t, -18), reminders: 0 },
    scheduledIso: addDays(t, -12),
    finalCents: 260000,
    invoice: "NF 4471",
    stage: "concluido",
    closedIso: addDays(t, -8),
    history: [
      { dateIso: addDays(t, -18), text: "Proprietários aprovaram o orçamento" },
      { dateIso: addDays(t, -8), text: "Serviço concluído com fotos; despesa lançada no repasse" },
    ],
  },
];

const documents: DocumentRecord[] = [
  {
    id: "d1",
    name: "Contrato de locação #48291",
    kind: "Contrato",
    reference: "Apartamento 302",
    sentIso: addDays(t, -360),
    signers: [
      { name: "Roberto Almeida", role: "Inquilino", signedIso: addDays(t, -360) },
      { name: "Mariana Silva", role: "Proprietária", signedIso: addDays(t, -359) },
    ],
  },
  {
    id: "d2",
    name: "Laudo de vistoria de saída",
    kind: "Vistoria",
    reference: "Casa 7",
    sentIso: addDays(t, -1),
    signers: [{ name: "Paulo Mendes", role: "Inquilino" }],
  },
  {
    id: "d3",
    name: "Carta de reajuste anual",
    kind: "Notificação",
    reference: "Apartamento 102",
    sentIso: t,
    signers: [],
  },
  {
    id: "d4",
    name: "Autorização de administração",
    kind: "Autorização",
    reference: "Casa 18",
    signers: [
      { name: "João Pereira", role: "Proprietário" },
      { name: "Helena Pereira", role: "Proprietária" },
    ],
  },
];

const expiries: Expiry[] = [
  {
    item: "Seguro-fiança · apólice 8812-77",
    reference: "Apartamento 302",
    expiresIso: addDays(t, 20),
  },
  { item: "Seguro incêndio", reference: "Casa 18", expiresIso: addDays(t, -5) },
  { item: "AVCB do edifício", reference: "Sala 603", expiresIso: addDays(t, 140) },
  { item: "Seguro-fiança · apólice 55-0193", reference: "Sala 603", expiresIso: addDays(t, 210) },
];

export const templates = [
  { id: "aditivo", name: "Aditivo de contrato", hint: "Renovação, troca de índice ou de garantia" },
  { id: "reajuste", name: "Carta de reajuste", hint: "Novo valor a partir do aniversário" },
  { id: "notificacao", name: "Notificação ao inquilino", hint: "Atraso, nova garantia, vistoria" },
  { id: "entrega", name: "Termo de entrega de chaves", hint: "Assinado na devolução do imóvel" },
  { id: "distrato", name: "Distrato", hint: "Encerramento em comum acordo" },
  { id: "quitacao", name: "Termo de quitação", hint: "Fecha o acerto da rescisão" },
];

interface State {
  requests: MaintenanceRequest[];
  documents: DocumentRecord[];
  expiries: Expiry[];
}
let state: State = { requests, documents, expiries };
const listeners = new Set<() => void>();

export function setOps(change: (s: State) => State): void {
  state = change(state);
  listeners.forEach((l) => l());
}

export function updateRequest(
  id: string,
  change: (r: MaintenanceRequest) => MaintenanceRequest,
): void {
  setOps((s) => ({ ...s, requests: s.requests.map((r) => (r.id === id ? change(r) : r)) }));
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useOps(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}
