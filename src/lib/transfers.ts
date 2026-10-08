import type { Tables } from '@/integrations/supabase/types';
import { transferRows } from '@/lib/rental-data';

export type Transfer = Tables<'owner_transfers'>;
export type Account = Tables<'transfer_accounts'>;
export const transferStatuses = ['Pendente', 'Em validação', 'Pronto para repasse', 'Aguardando aprovação', 'Agendado', 'Processando', 'Concluído', 'Falhou', 'Bloqueado', 'Cancelado'];
export const money = (cents: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
const cents = (value: string) => Math.round(Number(value.replace(/[^\d,]/g, '').replace(',', '.')) * 100);
export function validationReasons(t: Transfer, available: number): string[] {
  const reasons: string[] = [];
  if (t.approved_at || t.transaction_id || ['Agendado', 'Processando', 'Concluído', 'Cancelado'].includes(t.status)) reasons.push('Este repasse já foi aprovado, está sendo processado ou foi encerrado.');
  if (!t.received || !t.reconciled) reasons.push('Este pagamento ainda não foi recebido e conciliado.');
  if (!t.contract_active) reasons.push('O contrato precisa estar ativo e válido.');
  if (!t.beneficiary_valid) reasons.push('O proprietário não corresponde ao beneficiário validado.');
  if (!t.bank_valid || !t.destination_masked) reasons.push('Dados bancários do proprietário precisam ser atualizados.');
  if (!Number.isSafeInteger(t.net_cents) || (t.net_cents ?? 0) <= 0 || t.net_cents !== t.gross_cents - t.expenses_cents - t.fee_cents) reasons.push('O valor líquido não corresponde às receitas e descontos.');
  if ((t.net_cents ?? 0) > available) reasons.push('Saldo insuficiente para realizar este repasse.');
  if (['Bloqueado','Falhou','Pendente','Em validação'].includes(t.status) && !reasons.length) reasons.push('O repasse precisa concluir a validação antes da aprovação.');
  return reasons;
}
export function financialSummary(rows: Transfer[], available: number) {
  const active = rows.filter(t => t.status !== 'Cancelado');
  const required = active.reduce((v,t) => v + (t.net_cents ?? 0), 0);
  const sent = active.filter(t => t.status === 'Concluído').reduce((v,t) => v + (t.net_cents ?? 0), 0);
  const pending = required - sent;
  const reserved = active.filter(t => t.approved_at && !['Concluído','Falhou'].includes(t.status)).reduce((v,t) => v + (t.net_cents ?? 0), 0);
  return { required, sent, pending, reserved, after: available - pending, deficit: Math.max(0, pending - available), attention: active.filter(t => ['Bloqueado','Falhou'].includes(t.status) || (!t.approved_at && validationReasons(t, available).length > 0)).length };
}
// Existing prototype rows remain read-only; never use them to authorize or move funds.
export const demoAccount: Account = { id: 'demo', name: 'Conta operacional', masked_account: '•••• 4831', available_cents: 184000000, bank_connected: false };
export const demoTransfers: Transfer[] = transferRows.map((r,i) => ({
  id: `REP-2026-00018${i+4}`, account_id:'demo', owner_name:r.owner, owner_slug:['mariana-silva','paulo-mendes','helena-duarte'][i] ?? '', property_name:r.properties, contract_id:'Não vinculado', period:'2026-10-01', due_date:'2026-10-10', gross_cents:cents(r.gross), expenses_cents:cents(r.expenses), fee_cents:cents(r.fee), net_cents:cents(r.net), destination_masked:'Não verificada', received:false, reconciled:false, contract_active:false, beneficiary_valid:false, bank_valid:false, status:'Em validação', transaction_id:null, approved_by:null, approved_at:null, created_at:'2026-10-01T12:00:00Z'
}));