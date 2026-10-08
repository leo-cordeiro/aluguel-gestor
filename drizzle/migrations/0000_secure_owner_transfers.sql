CREATE TABLE public.transfer_accounts (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, masked_account text NOT NULL, available_cents bigint NOT NULL DEFAULT 0 CHECK (available_cents >= 0), bank_connected boolean NOT NULL DEFAULT false
);
GRANT SELECT ON public.transfer_accounts TO authenticated;
GRANT ALL ON public.transfer_accounts TO service_role;
ALTER TABLE public.transfer_accounts ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.user_roles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE, account_id uuid NOT NULL REFERENCES public.transfer_accounts(id), role text NOT NULL CHECK (role IN ('administrador','financeiro','operador','auditor')), UNIQUE(user_id,account_id,role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_roles ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE FUNCTION public.transfer_access(p_account uuid, p_execute boolean DEFAULT false) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id=auth.uid() AND account_id=p_account AND (NOT p_execute OR role IN ('administrador','financeiro'))) $$;
REVOKE ALL ON FUNCTION public.transfer_access(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.transfer_access(uuid,boolean) TO authenticated;
CREATE POLICY member_accounts ON public.transfer_accounts FOR SELECT TO authenticated USING (public.transfer_access(id));
CREATE TABLE public.owner_transfers (
 id text PRIMARY KEY, account_id uuid NOT NULL REFERENCES public.transfer_accounts(id), owner_name text NOT NULL, owner_slug text NOT NULL, property_name text NOT NULL, contract_id text NOT NULL, period date NOT NULL, due_date date NOT NULL, gross_cents bigint NOT NULL CHECK(gross_cents>0), expenses_cents bigint NOT NULL DEFAULT 0 CHECK(expenses_cents>=0), fee_cents bigint NOT NULL DEFAULT 0 CHECK(fee_cents>=0), net_cents bigint GENERATED ALWAYS AS (gross_cents-expenses_cents-fee_cents) STORED, destination_masked text NOT NULL, received boolean NOT NULL DEFAULT false, reconciled boolean NOT NULL DEFAULT false, contract_active boolean NOT NULL DEFAULT false, beneficiary_valid boolean NOT NULL DEFAULT false, bank_valid boolean NOT NULL DEFAULT false, status text NOT NULL DEFAULT 'Em validação' CHECK(status IN ('Pendente','Em validação','Pronto para repasse','Aguardando aprovação','Agendado','Processando','Concluído','Falhou','Bloqueado','Cancelado')), transaction_id text UNIQUE, approved_by uuid, approved_at timestamptz, created_at timestamptz NOT NULL DEFAULT now(), CHECK(gross_cents>expenses_cents+fee_cents), UNIQUE(account_id,contract_id,period)
);
GRANT SELECT ON public.owner_transfers TO authenticated;
GRANT ALL ON public.owner_transfers TO service_role;
ALTER TABLE public.owner_transfers ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_transfers ON public.owner_transfers FOR SELECT TO authenticated USING(public.transfer_access(account_id));
CREATE TABLE public.transfer_audit (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), transfer_id text NOT NULL REFERENCES public.owner_transfers(id), actor_id uuid, event text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), transaction_id text
);
GRANT SELECT ON public.transfer_audit TO authenticated;
GRANT ALL ON public.transfer_audit TO service_role;
ALTER TABLE public.transfer_audit ENABLE ROW LEVEL SECURITY;
CREATE POLICY member_audit ON public.transfer_audit FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.owner_transfers t WHERE t.id=transfer_id AND public.transfer_access(t.account_id)));
CREATE TABLE public.transfer_requests (
 id uuid PRIMARY KEY, account_id uuid NOT NULL REFERENCES public.transfer_accounts(id), actor_id uuid NOT NULL, ids text[] NOT NULL, result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.transfer_requests TO authenticated;
GRANT ALL ON public.transfer_requests TO service_role;
ALTER TABLE public.transfer_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_requests ON public.transfer_requests FOR SELECT TO authenticated USING(actor_id=auth.uid() AND public.transfer_access(account_id));
CREATE FUNCTION public.approve_owner_transfers(p_account uuid,p_ids text[],p_key uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.transfer_accounts; t public.owner_transfers; prior public.transfer_requests; total bigint; cnt integer; result jsonb;
BEGIN
 IF NOT public.transfer_access(p_account,true) THEN RAISE EXCEPTION 'Sem autorização para aprovar repasses.'; END IF;
 SELECT * INTO a FROM public.transfer_accounts WHERE id=p_account FOR UPDATE;
 SELECT * INTO prior FROM public.transfer_requests WHERE id=p_key;
 IF FOUND THEN
  IF prior.actor_id<>auth.uid() OR prior.account_id<>p_account OR prior.ids<>p_ids THEN RAISE EXCEPTION 'Chave de operação incompatível.'; END IF;
  RETURN prior.result;
 END IF;
 IF cardinality(p_ids)<1 OR cardinality(p_ids)>100 OR cardinality(p_ids)<>(SELECT count(DISTINCT v) FROM unnest(p_ids) v) THEN RAISE EXCEPTION 'Seleção de repasses inválida.'; END IF;
 SELECT count(*),sum(net_cents) INTO cnt,total FROM public.owner_transfers WHERE account_id=p_account AND id=ANY(p_ids);
 IF cnt<>cardinality(p_ids) THEN RAISE EXCEPTION 'Repasse não encontrado.'; END IF;
 FOR t IN SELECT * FROM public.owner_transfers WHERE account_id=p_account AND id=ANY(p_ids) ORDER BY id FOR UPDATE LOOP
  IF t.status NOT IN ('Pronto para repasse','Aguardando aprovação') OR t.approved_at IS NOT NULL OR t.transaction_id IS NOT NULL THEN RAISE EXCEPTION 'Repasse já aprovado, processado ou bloqueado.'; END IF;
  IF NOT t.received OR NOT t.reconciled THEN RAISE EXCEPTION 'Pagamento não recebido e conciliado.'; END IF;
  IF NOT t.contract_active THEN RAISE EXCEPTION 'Contrato inativo.'; END IF;
  IF NOT t.beneficiary_valid OR NOT t.bank_valid OR length(t.destination_masked)=0 THEN RAISE EXCEPTION 'Beneficiário ou dados bancários inválidos.'; END IF;
  IF t.net_cents<=0 OR t.net_cents<>t.gross_cents-t.expenses_cents-t.fee_cents THEN RAISE EXCEPTION 'Valor líquido inválido.'; END IF;
 END LOOP;
 IF total + COALESCE((SELECT sum(net_cents) FROM public.owner_transfers WHERE account_id=p_account AND approved_at IS NOT NULL AND status NOT IN ('Concluído','Cancelado','Falhou')),0)>a.available_cents THEN RAISE EXCEPTION 'Saldo insuficiente para aprovar estes repasses.'; END IF;
 UPDATE public.owner_transfers SET status='Agendado', approved_at=now(), approved_by=auth.uid() WHERE account_id=p_account AND id=ANY(p_ids);
 INSERT INTO public.transfer_audit(transfer_id,actor_id,event) SELECT unnest(p_ids),auth.uid(),'Aprovado; execução bancária ainda não realizada';
 result=jsonb_build_object('approved',cnt,'total_cents',total,'status','Agendado');
 INSERT INTO public.transfer_requests(id,account_id,actor_id,ids,result) VALUES(p_key,p_account,auth.uid(),p_ids,result);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.approve_owner_transfers(uuid,text[],uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.approve_owner_transfers(uuid,text[],uuid) TO authenticated;
CREATE FUNCTION public.audit_transfer_created() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN INSERT INTO public.transfer_audit(transfer_id,actor_id,event) VALUES(NEW.id,auth.uid(),'Repasse criado'); RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.audit_transfer_created() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER transfer_created AFTER INSERT ON public.owner_transfers FOR EACH ROW EXECUTE FUNCTION public.audit_transfer_created();