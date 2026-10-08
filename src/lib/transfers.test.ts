import { describe, it, expect } from 'vitest';
import { demoTransfers, financialSummary, validationReasons, type Transfer } from './transfers';
const ready: Transfer = {...demoTransfers[0], id:'test', account_id:'test', owner_name:'Mariana', owner_slug:'mariana',property_name:'Apartamento',contract_id:'48291',period:'2026-10-01',due_date:'2026-10-10',gross_cents:400000,expenses_cents:18000,fee_cents:40000,net_cents:342000,destination_masked:'••••4',received:true,reconciled:true,contract_active:true,beneficiary_valid:true,bank_valid:true,status:'Pronto para repasse',transaction_id:null,approved_at:null,approved_by:null,created_at:'2026-10-01'};
describe('segurança financeira dos repasses', () => {
 it('calcula 4.000 menos 400 e 180 como 3.420',()=>expect(validationReasons(ready,342000)).toEqual([]));
 it('bloqueia saldo insuficiente',()=>expect(validationReasons(ready,341999)).toContain('Saldo insuficiente para realizar este repasse.'));
 it('bloqueia pagamento não conciliado',()=>expect(validationReasons({...ready,reconciled:false},342000)).toContain('Este pagamento ainda não foi recebido e conciliado.'));
 it('bloqueia recebimento não confirmado',()=>expect(validationReasons({...ready,received:false},342000)).toContain('Este pagamento ainda não foi recebido e conciliado.'));
 it('bloqueia contrato inativo',()=>expect(validationReasons({...ready,contract_active:false},342000)).toContain('O contrato precisa estar ativo e válido.'));
 it('bloqueia beneficiário incorreto',()=>expect(validationReasons({...ready,beneficiary_valid:false},342000)).toContain('O proprietário não corresponde ao beneficiário validado.'));
 it('bloqueia conta inválida',()=>expect(validationReasons({...ready,bank_valid:false},342000)).toContain('Dados bancários do proprietário precisam ser atualizados.'));
 it('bloqueia cálculo incorreto',()=>expect(validationReasons({...ready,net_cents:342001},400000)).toContain('O valor líquido não corresponde às receitas e descontos.'));
 it('bloqueia duplicidade após aprovação',()=>expect(validationReasons({...ready,approved_at:'2026-10-08'},400000)).toContain('Este repasse já foi aprovado, está sendo processado ou foi encerrado.'));
 it('bloqueia repasse processando',()=>expect(validationReasons({...ready,status:'Processando'},400000)).toContain('Este repasse já foi aprovado, está sendo processado ou foi encerrado.'));
 it('não contabiliza aprovação como dinheiro enviado',()=>expect(financialSummary([{...ready,status:'Agendado',approved_at:'2026-10-08'}],400000).sent).toBe(0));
 it('mostra déficit explicitamente',()=>expect(financialSummary([ready],300000).deficit).toBe(42000));
 it('desconta apenas concluídos do pendente',()=>expect(financialSummary([{...ready,status:'Concluído',transaction_id:'bank-id'}],400000).pending).toBe(0));
});