import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

export const getTransfers = createServerFn({method:'POST'})
  .middleware([requireSupabaseAuth])
  .handler(async ({context}) => {
    const [accounts, transfers, roles, audit] = await Promise.all([
      context.supabase.from('transfer_accounts').select('*'),
      context.supabase.from('owner_transfers').select('*').order('due_date'),
      context.supabase.from('user_roles').select('account_id,role').eq('user_id',context.userId),
      context.supabase.from('transfer_audit').select('*').order('created_at',{ascending:false}),
    ]);
    if (accounts.error || transfers.error || roles.error || audit.error) throw new Error('Não foi possível carregar os repasses. Tente novamente.');
    return {accounts:accounts.data ?? [], transfers:transfers.data ?? [], roles:roles.data ?? [], audit:audit.data ?? []};
  });

export const approveTransfers = createServerFn({method:'POST'})
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({accountId:z.string().uuid(),ids:z.array(z.string().min(1)).min(1).max(100),key:z.string().uuid()}).parse)
  .handler(async ({data,context}) => {
    const {data:result,error} = await context.supabase.rpc('approve_owner_transfers',{p_account:data.accountId,p_ids:data.ids,p_key:data.key});
    if (error) {
      const known = ['Sem autorização','Repasse já aprovado','Pagamento não recebido','Contrato inativo','Beneficiário ou dados bancários','Valor líquido inválido','Saldo insuficiente','Seleção de repasses inválida','Repasse não encontrado','Chave de operação incompatível'];
      throw new Error(known.some(s => error.message.startsWith(s)) ? error.message : 'Não foi possível aprovar. Atualize a tela antes de tentar novamente.');
    }
    return result;
  });