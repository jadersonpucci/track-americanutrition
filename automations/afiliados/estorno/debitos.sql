-- 23/12/2026 · Comissão já paga e depois estornada é abatida das próximas comissões (termo, cláusula 4.3).
-- afiliado_debitos guarda o que o representante deve; af_aplicar_debitos() lança como desconto
-- (afiliado_conversoes.desconto / desconto_motivo) nas comissões ainda não pagas, da mais antiga para a mais nova,
-- sem passar do valor de cada comissão. O que não couber fica no saldo do débito e entra nas próximas vendas.
-- registrar_pagamento_mensal, recalc_saldos, fin_comissao_a_pagar e o modal de PIX do painel já descontam esse campo.
-- Chamada: workflow "Afiliados - Clawback Estorno" (no estorno e de hora em hora).
create table if not exists public.afiliado_debitos (
  id bigserial primary key,
  afiliado_id uuid not null references public.afiliados(id),
  order_id text, order_number text, conversao_id bigint,
  valor numeric not null, saldo numeric not null, motivo text,
  created_at timestamptz not null default now(), quitado_at timestamptz
);

create or replace function public.af_aplicar_debitos(p_afiliado_id uuid default null)
returns integer language plpgsql as $$
declare d record; c record; v_saldo numeric; x numeric; n int := 0; afs uuid[] := '{}';
begin
  for d in select * from afiliado_debitos where saldo > 0 and (p_afiliado_id is null or afiliado_id = p_afiliado_id)
           order by created_at, id for update loop
    v_saldo := d.saldo;
    for c in select id, comissao_valor, coalesce(desconto, 0) as dsc, desconto_motivo from afiliado_conversoes
             where afiliado_id = d.afiliado_id and status in ('pending', 'approved') and comissao_valor - coalesce(desconto, 0) > 0
             order by created_at, id for update loop
      exit when v_saldo <= 0;
      x := least(v_saldo, c.comissao_valor - c.dsc);
      update afiliado_conversoes set desconto = round(c.dsc + x, 2),
             desconto_motivo = concat_ws('; ', nullif(c.desconto_motivo, ''), d.motivo)
       where id = c.id;
      v_saldo := round(v_saldo - x, 2); n := n + 1;
    end loop;
    update afiliado_debitos set saldo = greatest(v_saldo, 0), quitado_at = case when v_saldo <= 0 then now() end where id = d.id;
    if not (d.afiliado_id = any(afs)) then afs := afs || d.afiliado_id; end if;
  end loop;
  for i in 1 .. coalesce(array_length(afs, 1), 0) loop perform recalc_saldos(afs[i]); end loop;
  return n;
end $$;

notify pgrst, 'reload schema';
