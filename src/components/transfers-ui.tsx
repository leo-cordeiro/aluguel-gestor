import { useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, Check, Download, Loader2, Search, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell, Info, Kpi, Line, PageHeader, SectionTitle, StatusBadge, Timeline } from '@/components/rental-ui';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { approveTransfers, getTransfers } from '@/lib/transfers.functions';
import { demoAccount, demoTransfers, financialSummary, money, transferStatuses, validationReasons, type Transfer, type Account } from '@/lib/transfers';
import { useTransferSession } from '@/components/transfer-session';
import { supabase } from '@/integrations/supabase/client';
import { lovable } from '@/integrations/lovable';

const date = (v:string) => new Date(`${v.slice(0,10)}T12:00:00`).toLocaleDateString('pt-BR');
const periodName = (v:string) => new Date(`${v.slice(0,7)}-01T12:00:00`).toLocaleDateString('pt-BR',{month:'long',year:'numeric'});

function useTransfersData() {
 const session=useTransferSession();
 const fetchTransfers=useServerFn(getTransfers);
 const query=useQuery({queryKey:['owner-transfers',session.userId],queryFn:()=>fetchTransfers(),enabled:!!session.userId,refetchInterval:15000});
 return {session,query,demo:!session.userId};
}

function TransferLogin({open,onOpenChange}:{open:boolean;onOpenChange:(value:boolean)=>void}) {
 const [email,setEmail]=useState(''); const [password,setPassword]=useState(''); const [busy,setBusy]=useState(false); const [error,setError]=useState('');
 return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>Entrar no financeiro</DialogTitle><DialogDescription>Acesse os repasses autorizados da sua imobiliária.</DialogDescription></DialogHeader>
 <form className="grid gap-4" onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const {error:err}=await supabase.auth.signInWithPassword({email,password});if(err){setError('Não foi possível entrar. Confira seu e-mail e senha.');return;}onOpenChange(false);}catch{setError('Conexão indisponível. Tente novamente.');}finally{setBusy(false);}}}>
 <label className="field"><span>E-mail</span><Input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
 <label className="field"><span>Senha</span><Input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
 {error&&<p role="alert" className="text-danger text-sm">{error}</p>}<Button disabled={busy} type="submit">{busy&&<Loader2 className="animate-spin"/>}Entrar</Button>
 <Button type="button" variant="outline" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{const result=await lovable.auth.signInWithOAuth('google',{redirect_uri:window.location.origin+'/transfers'});if(result.error)setError('Não foi possível entrar com Google. Tente novamente.');else if(!result.redirected)onOpenChange(false);}catch{setError('Não foi possível entrar com Google.');}finally{setBusy(false);}}}>Entrar com Google</Button>
 </form></DialogContent></Dialog>;
}

function FinancialSummary({rows,account,demo}:{rows:Transfer[];account:Account;demo:boolean}) {
 const summary=financialSummary(rows,account.available_cents);
 return <><section className="kpi-grid transfer-kpis">
  <Kpi label="Saldo disponível" value={money(account.available_cents)} detail={demo?'Saldo demonstrativo':`${account.name} · ${account.masked_account}`} />
  <Kpi label="Necessário para este mês" value={money(summary.required)} detail="Total líquido do período" />
  <Kpi label="Já repassado" value={money(summary.sent)} detail="Somente envios confirmados" tone="success" />
  <Kpi label="Pendente" value={money(summary.pending)} detail={`${money(summary.reserved)} reservado em aprovações`} />
  <Kpi label="Atenção" value={String(summary.attention)} detail="Repasses com inconsistências" {...(summary.attention?{tone:'danger' as const}:{})} />
 </section><div className={summary.deficit?'alert-box transfer-balance':'verified transfer-balance'} role="status">
 {summary.deficit?<AlertCircle/>:<ShieldCheck/>}<div><b>{summary.deficit?'Saldo insuficiente para realizar todos os repasses.':'Saldo suficiente para realizar todos os repasses.'}</b><p>{summary.deficit?`Déficit: ${money(summary.deficit)}`:`Saldo após repasses: ${money(summary.after)}`}</p></div>
 </div></>;
}

function ApprovalDialog({rows,account,open,onOpenChange,onApproved}:{rows:Transfer[];account:Account;open:boolean;onOpenChange:(v:boolean)=>void;onApproved:()=>Promise<unknown>}) {
 const approve=useServerFn(approveTransfers);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [done,setDone]=useState(false);const inFlight=useRef(false);const requestKey=useRef<string|null>(null);
 const total=rows.reduce((v,t)=>v+(t.net_cents??0),0);
 const blockers=rows.flatMap(t=>validationReasons(t,account.available_cents));
 if(total>account.available_cents)blockers.push('Saldo insuficiente para realizar estes repasses.');
 return <Dialog open={open} onOpenChange={v=>{if(inFlight.current)return;onOpenChange(v);if(!v){setError('');setDone(false);requestKey.current=null;}}}><DialogContent><DialogHeader><DialogTitle>{done?'Repasses aprovados':'Confirmar aprovação dos repasses'}</DialogTitle><DialogDescription>{done?'A aprovação foi registrada. Nenhum dinheiro foi enviado.':`Aprovar ${money(total)} para ${new Set(rows.map(t=>t.owner_slug)).size} proprietários.`}</DialogDescription></DialogHeader>
 <div className="info-grid"><Info label="Quantidade de repasses" value={String(rows.length)}/><Info label="Valor total" value={money(total)}/><Info label="Conta de origem" value={`${account.name} · ${account.masked_account}`}/><Info label="Beneficiários" value={String(new Set(rows.map(t=>t.owner_slug)).size)}/><Info label="Saldo disponível" value={money(account.available_cents)}/><Info label="Saldo após a operação" value={money(account.available_cents-total)}/></div>
 <div className="alert-box"><AlertCircle/><span>Aprovação não é envio. A execução permanece bloqueada até a conexão bancária e a confirmação do provedor.</span></div>
 {blockers.length>0&&<ul className="text-danger text-sm" role="alert">{[...new Set(blockers)].map(r=><li key={r}>{r}</li>)}</ul>}
 {error&&<p role="alert" className="text-danger text-sm">{error}</p>}
 {busy&&<p role="status" className="flex items-center gap-2 text-sm"><Loader2 className="animate-spin" size={16}/>Registrando aprovação de {rows.length} repasses…</p>}
 <DialogFooter><Button variant="outline" disabled={busy} onClick={()=>{onOpenChange(false);setDone(false);setError('');requestKey.current=null;}}>{done?'Fechar':'Cancelar'}</Button>{!done&&<Button disabled={busy||blockers.length>0||rows.length===0} onClick={async()=>{
  if(inFlight.current)return;inFlight.current=true;setBusy(true);setError('');requestKey.current??=crypto.randomUUID();
  try{await approve({data:{accountId:account.id,ids:rows.map(t=>t.id).sort(),key:requestKey.current}});setDone(true);await onApproved();}catch(e){setError(e instanceof Error?e.message:'Não foi possível confirmar a aprovação. Atualize a tela antes de tentar novamente.');}finally{inFlight.current=false;setBusy(false);}
 }}>Confirmar aprovação</Button>}</DialogFooter></DialogContent></Dialog>;
}

function exportStatement(rows:Transfer[]) {
 const content=['Identificador;Proprietário;Imóvel;Período;Bruto;Despesas;Taxa;Líquido;Status;Destino',...rows.map(t=>[t.id,t.owner_name,t.property_name,periodName(t.period),money(t.gross_cents),money(t.expenses_cents),money(t.fee_cents),money(t.net_cents??0),t.status,t.destination_masked].map(v=>`"${String(v).replaceAll('"','""')}"`).join(';'))].join('\n');
 const url=URL.createObjectURL(new Blob(['\uFEFF'+content],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='demonstrativo-repasses.csv';a.click();URL.revokeObjectURL(url);
}

export function TransfersPage() {
 const {session,query,demo}=useTransfersData();const [login,setLogin]=useState(false);const [search,setSearch]=useState('');const [status,setStatus]=useState('all');const [period,setPeriod]=useState('2026-10');const [accountId,setAccountId]=useState('');const [selected,setSelected]=useState<string[]>([]);const [approval,setApproval]=useState(false);
 const accounts=demo?[demoAccount]:query.data?.accounts??[];const account=accounts.find(a=>a.id===accountId)??accounts[0];
 const rows=(demo?demoTransfers:query.data?.transfers??[]).filter(t=>t.account_id===account?.id && t.period.startsWith(period));
  const summary=account?financialSummary((demo?demoTransfers:query.data?.transfers??[]).filter(t=>t.account_id===account.id),account.available_cents):null;
 const canApprove=!demo&&query.data?.roles.some(r=>r.account_id===account?.id&&['administrador','financeiro'].includes(r.role));
 const free=account?account.available_cents-(summary?.reserved??0):0;
 const eligible=(t:Transfer)=>!!canApprove&&validationReasons(t,free).length===0;
 const filtered=rows.filter(t=>(status==='all'||t.status===status)&&`${t.owner_name} ${t.property_name} ${t.id}`.toLowerCase().includes(search.toLowerCase()));
 const selectedRows=rows.filter(t=>selected.includes(t.id));
 const toggle=(t:Transfer)=>setSelected(v=>v.includes(t.id)?v.filter(id=>id!==t.id):[...v,t.id]);
 return <AppShell><PageHeader title="Repasses aos proprietários" subtitle="Acompanhe quanto cada proprietário deve receber.">
 <Button variant="outline" disabled={!rows.length} onClick={()=>exportStatement(filtered)}><Download/>Exportar demonstrativo</Button>
 {demo?<Button onClick={()=>setLogin(true)}><ShieldCheck/>Entrar no financeiro</Button>:canApprove?<Button disabled={!selectedRows.length} onClick={()=>setApproval(true)}><Check/>Aprovar selecionados{selectedRows.length?` (${selectedRows.length})`:''}</Button>:null}
 </PageHeader>
 {session.loading||(!demo&&query.isPending)?<div aria-busy="true" aria-label="Carregando repasses" className="grid gap-4"><Skeleton className="h-28 w-full"/><Skeleton className="h-72 w-full"/></div>:query.isError&&!demo?<div className="search-empty" role="alert"><AlertCircle/><b>Não foi possível carregar os repasses.</b><Button variant="outline" onClick={()=>query.refetch()}>Tentar novamente</Button></div>:<>
 {demo&&<div className="alert-box transfer-notice"><AlertCircle/><span>Dados demonstrativos · recebimentos, contratos e contas bancárias ainda não verificados. Nenhum envio financeiro habilitado.</span></div>}
 {!demo&&!accounts.length?<div className="search-empty"><ShieldCheck/><b>Nenhuma conta financeira autorizada</b><p>Solicite ao administrador o acesso à conta da imobiliária.</p></div>:account&&<>
 <FinancialSummary rows={rows} account={account} demo={demo}/>
 {!account.bank_connected&&<div className="alert-box transfer-notice"><AlertCircle/><span>Execução bancária bloqueada · a conta de origem ainda não está conectada para envio e confirmação de transferências.</span></div>}
 {!demo&&!canApprove&&<p className="text-muted-foreground text-sm mb-4">Acesso de consulta · você não tem autorização para aprovar ou executar repasses.</p>}
  <div className="toolbar transfer-toolbar"><div className="transfer-search-status"><div className="relative min-w-0"><Search className="pointer-events-none absolute left-3 top-1/2 size-4 shrink-0 -translate-y-1/2 text-muted-foreground"/><Input className="min-w-0 pl-9" aria-label="Buscar repasses" placeholder="Buscar proprietário, imóvel ou código" value={search} onChange={e=>setSearch(e.target.value)}/></div>
  <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-full min-w-0" aria-label="Filtrar por status"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="all">Todos os status</SelectItem>{transferStatuses.map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
 <Input className="min-w-0" aria-label="Período dos repasses" type="month" value={period} onChange={e=>{setPeriod(e.target.value);setSelected([]);}}/></div>
 {accounts.length>1&&<Select value={account.id} onValueChange={v=>{setAccountId(v);setSelected([]);}}><SelectTrigger aria-label="Conta de origem"><SelectValue/></SelectTrigger><SelectContent>{accounts.map(a=><SelectItem value={a.id} key={a.id}>{a.name}</SelectItem>)}</SelectContent></Select>}
 </div>
 <div className="data-panel"><div className="desktop-table transfer-table"><table><thead><tr><th><Checkbox aria-label="Selecionar repasses elegíveis" disabled={!canApprove||!filtered.some(eligible)} checked={filtered.some(eligible)&&filtered.filter(eligible).every(t=>selected.includes(t.id))} onCheckedChange={v=>setSelected(v?filtered.filter(eligible).map(t=>t.id):[])}/></th>{['Proprietário / imóvel','Período / previsão','Aluguel bruto','Despesas','Taxa','Repasse líquido','Conta de destino','Status','Ações'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{filtered.map(t=><tr key={t.id}><td><Checkbox aria-label={`Selecionar ${t.owner_name}`} checked={selected.includes(t.id)} disabled={!eligible(t)} onCheckedChange={()=>toggle(t)}/></td><td><Link className="text-primary" to="/transfers/$ownerId" params={{ownerId:t.owner_slug}}><b>{t.owner_name}</b></Link><small>{t.property_name} · {t.id}</small></td><td>{periodName(t.period)}<small>{date(t.due_date)}</small></td><td>{money(t.gross_cents)}</td><td>−{money(t.expenses_cents)}</td><td>−{money(t.fee_cents)}</td><td><b>{money(t.net_cents??0)}</b></td><td>{t.destination_masked}</td><td><StatusBadge>{t.status}</StatusBadge>{validationReasons(t,free).length>0&&!t.approved_at&&<small className="text-danger blocked-note"><AlertCircle aria-hidden/>Repasse bloqueado</small>}</td><td><Button asChild size="sm" variant="ghost"><Link to="/transfers/$ownerId" params={{ownerId:t.owner_slug}}>Ver detalhes</Link></Button></td></tr>)}</tbody></table></div>
 <div className="mobile-cards">{filtered.map(t=><div className="record-card" key={t.id}><div><b>{t.owner_name}</b><StatusBadge>{t.status}</StatusBadge></div><p>{t.property_name} · {periodName(t.period)}</p><div><span>Repasse líquido</span><b>{money(t.net_cents??0)}</b></div><p>Previsão: {date(t.due_date)} · {t.destination_masked}</p><div><Checkbox aria-label={`Selecionar ${t.owner_name}`} checked={selected.includes(t.id)} disabled={!eligible(t)} onCheckedChange={()=>toggle(t)}/><Button asChild size="sm" variant="outline"><Link to="/transfers/$ownerId" params={{ownerId:t.owner_slug}}>Ver detalhes</Link></Button></div></div>)}</div>
 {!filtered.length&&<div className="search-empty"><Search/><b>Nenhum repasse encontrado</b><p>Não há repasses para os filtros deste período.</p><Button variant="outline" onClick={()=>{setSearch('');setStatus('all');}}>Limpar busca e status</Button></div>}
 <div className="table-footer"><span>{filtered.length} repasses · {selectedRows.length} selecionados · {money(selectedRows.reduce((v,t)=>v+(t.net_cents??0),0))}</span><span>{periodName(period+'-01')}</span></div></div>
 {approval&&<ApprovalDialog rows={selectedRows} account={{...account,available_cents:free}} open={approval} onOpenChange={setApproval} onApproved={async()=>{await query.refetch();setSelected([]);}}/>}
 </>}
 </>}<TransferLogin open={login} onOpenChange={setLogin}/></AppShell>;
}

export function TransferDetailPage({ownerId}:{ownerId:string}) {
 const {session,query,demo}=useTransfersData();const [login,setLogin]=useState(false);const [approval,setApproval]=useState(false);const [transferId,setTransferId]=useState('');
 const rows=(demo?demoTransfers:query.data?.transfers??[]).filter(t=>t.owner_slug===ownerId);const transfer=rows.find(t=>t.id===transferId)??rows[0];const account=demo?demoAccount:query.data?.accounts.find(a=>a.id===transfer?.account_id);
 const canApprove=!demo&&query.data?.roles.some(r=>r.account_id===account?.id&&['administrador','financeiro'].includes(r.role));
 const free=account?account.available_cents-financialSummary((query.data?.transfers??[]).filter(t=>t.account_id===account.id),account.available_cents).reserved:0;
 const reasons=transfer?validationReasons(transfer,demo?demoAccount.available_cents:free):[];
 const audit=query.data?.audit.filter(e=>e.transfer_id===transfer?.id)??[];
 return <AppShell><div className="breadcrumb"><Link to="/transfers"><ArrowLeft/>Repasses</Link><span>/</span>{transfer?.owner_name??'Detalhes'}</div>
 {session.loading||(!demo&&query.isPending)?<Skeleton className="h-72 w-full"/>:query.isError&&!demo?<div role="alert" className="search-empty"><b>Não foi possível carregar o demonstrativo.</b><Button variant="outline" onClick={()=>query.refetch()}>Tentar novamente</Button></div>:!transfer||!account?<div className="search-empty"><b>Repasse não encontrado ou sem autorização</b><Button asChild variant="outline"><Link to="/transfers">Voltar para Repasses</Link></Button></div>:<>
 <PageHeader title={`Repasse — ${transfer.owner_name}`} subtitle={`Competência: ${periodName(transfer.period)}`}><Button variant="outline" onClick={()=>exportStatement(rows)}><Download/>Baixar demonstrativo</Button>{demo?<Button onClick={()=>setLogin(true)}>Entrar no financeiro</Button>:canApprove?<Button disabled={reasons.length>0} onClick={()=>setApproval(true)}>Aprovar repasse</Button>:null}</PageHeader>
 <div className="title-status"><StatusBadge>{transfer.status}</StatusBadge><span>{transfer.id}</span></div>
 {rows.length>1&&<div className="toolbar"><Select value={transfer.id} onValueChange={setTransferId}><SelectTrigger aria-label="Selecionar demonstrativo"><SelectValue/></SelectTrigger><SelectContent>{rows.map(t=><SelectItem key={t.id} value={t.id}>{t.id} · {t.property_name} · {periodName(t.period)}</SelectItem>)}</SelectContent></Select></div>}
 {(reasons.length>0||!account.bank_connected)&&<div className="alert-box transfer-notice"><AlertCircle/><div><b>Repasse bloqueado{transfer.approved_at?' para execução':''}</b><ul>{reasons.map(r=><li key={r}>{r}</li>)}{!account.bank_connected&&<li>Conta de origem não conectada. Nenhum dinheiro será enviado.</li>}</ul></div></div>}
 <div className="detail-grid"><div><section className="panel statement"><SectionTitle title="Demonstrativo financeiro" subtitle={transfer.property_name}/><div className="info-grid"><Info label="Proprietário" value={transfer.owner_name}/><Info label="Imóvel" value={transfer.property_name}/><Info label="Contrato" value={transfer.contract_id}/><Info label="Data prevista" value={date(transfer.due_date)}/></div><h3>Receitas</h3><Line label="Aluguel bruto" value={money(transfer.gross_cents)}/><h3>Despesas e deduções</h3><Line label="Despesas" value={'−'+money(transfer.expenses_cents)}/><Line label="Taxa de administração" value={'−'+money(transfer.fee_cents)}/><div className="statement-total"><span>Repasse líquido</span><b>{money(transfer.net_cents??0)}</b></div></section>
 <Timeline title="Histórico da operação" items={demo?[[date(transfer.created_at),'Registro demonstrativo · sem operações financeiras']]:audit.length?audit.map(e=>[new Date(e.created_at).toLocaleString('pt-BR'),`${e.event} · Responsável: ${e.actor_id??'Sistema'}${e.transaction_id?' · Transação: '+e.transaction_id:''}`]):[[date(transfer.created_at),'Nenhuma operação financeira registrada']]}/></div>
 <aside><section className="panel"><SectionTitle title="Dados bancários"/><Info label="Conta de origem" value={`${account.name} · ${account.masked_account}`}/><Info label="Beneficiário" value={transfer.owner_name}/><Info label="Conta de destino" value={transfer.destination_masked}/><Info label="Transação bancária" value={transfer.transaction_id??'Nenhuma transação executada'}/><div className={transfer.bank_valid&&transfer.beneficiary_valid?'verified':'alert-box'}>{transfer.bank_valid&&transfer.beneficiary_valid?<ShieldCheck/>:<AlertCircle/>}{transfer.bank_valid&&transfer.beneficiary_valid?'Dados verificados':'Dados não verificados'}</div></section>
 <section className="panel"><SectionTitle title="Validações"/>{[['Recebimento',transfer.received],['Conciliação',transfer.reconciled],['Contrato ativo',transfer.contract_active],['Beneficiário',transfer.beneficiary_valid],['Conta de destino',transfer.bank_valid],['Valor líquido',transfer.net_cents===transfer.gross_cents-transfer.expenses_cents-transfer.fee_cents],['Saldo suficiente',(transfer.net_cents??0)<=(demo?demoAccount.available_cents:free)]].map(([label,valid])=><div className="statement-line" key={String(label)}><span>{String(label)}</span><span className={valid?'text-success':'text-danger'}>{valid?'Validado':'Pendente'}</span></div>)}<Button variant="outline" className="full" onClick={()=>toast.info(demo?'Dados demonstrativos não podem ser corrigidos. Entre para acessar seus repasses.':'Solicite ao responsável financeiro a correção na origem: recebimento, contrato ou conta bancária. Nenhuma validação será liberada manualmente.')}>Como resolver</Button></section></aside></div>
 {approval&&<ApprovalDialog rows={[transfer]} account={{...account,available_cents:free}} open={approval} onOpenChange={setApproval} onApproved={()=>query.refetch()}/>}</>}
 <TransferLogin open={login} onOpenChange={setLogin}/></AppShell>;
}