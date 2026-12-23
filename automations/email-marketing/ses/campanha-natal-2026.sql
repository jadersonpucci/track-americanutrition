-- Natal 2026 (pedido do Jaderson em 23/12): 25/12 = ImunoFosfo a partir de 90 capsulas leva 1 Propolis Extract; 29 a 31/12 = 10% acima de R$ 400 (cupom 2027).
-- Modelos 7.6, 7.7 e 7.8 vem de templates/ (padrao.py). Estas funcoes so agendam quando chamadas (com o ok dos textos):
--   select email_campanha_natal();          -- 25/12 8h as 9h39, base inteira
--   select email_campanha_2027();           -- 29/12 10h as 10h59, quem comprou no ultimo ano
--   select email_campanha_2027_lembrete();  -- rodar em 31/12 antes das 10h: so quem abriu/clicou e ainda nao comprou
-- Cancelar: update email_fila set status = 'pulado', motivo = 'campanha cancelada' where ref in ('natal-2026','comece-2027','comece-2027-lembrete') and status = 'pendente';
create or replace function email_natal_base() returns table (email text, ult timestamptz)
language sql stable security definer set search_path = public, extensions as $$
  select e.email, coalesce(e.ultimo_pedido_em, '1900-01-01'::timestamptz)
    from email_contatos e
   where e.status = 'inscrito' and (e.shopify_consentimento = 'SUBSCRIBED' or e.origem = 'checkout')
     and email_corrigir(e.email) ~ '^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)*\.[a-z]{2,}$'
     and e.email !~ '^cliente[0-9]{8,}@'
     and split_part(email_corrigir(e.email), '@', 2) not in ('example.com', 'example.org', 'example.net', 'teste.com', 'test.com',
          'teste-an.com', 'dasda.com', 'asdas.com', 'americanutrition.com', 'marketplace.americanutrition.com', 'clientes.americanutrition.com')
$$;

create or replace function email_campanha_natal() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  with r as (select email, row_number() over (order by ult desc, email) rn from email_natal_base()),
  ins as (insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select email, '7.6-natal-propolis', 'campanha', 'natal-2026', email_dia(date '2026-12-25', 8) + (rn % 100) * interval '1 minute', 2 from r
    on conflict do nothing returning 1)
  select count(*) into n from ins;
  update email_config set valor = (valor::jsonb || '{"2026-12-25": 11000}'::jsonb)::text where chave = 'envio_rampa';
  -- o rotativo de sex 25/12 e ter 29/12 da lugar as campanhas; volta na sex 01/01
  update email_config set valor = '2026-12-31' where chave = 'rotativo_inicio';
  return jsonb_build_object('natal', n);
end $$;

create or replace function email_campanha_2027() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  with r as (select email, row_number() over (order by ult desc, email) rn from email_natal_base() where ult >= now() - interval '365 days'),
  ins as (insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select email, '7.7-comece-2027', 'campanha', 'comece-2027', email_dia(date '2026-12-29', 10) + (rn % 60) * interval '1 minute', 2 from r
    on conflict do nothing returning 1)
  select count(*) into n from ins;
  update email_config set valor = (valor::jsonb || '{"2026-12-29": 4500}'::jsonb)::text where chave = 'envio_rampa';
  return jsonb_build_object('comece_2027', n);
end $$;

create or replace function email_campanha_2027_lembrete() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int;
begin
  if (now() at time zone 'America/Sao_Paulo')::date <> date '2026-12-31' then
    return jsonb_build_object('ok', false, 'motivo', 'so roda em 31/12');
  end if;
  with r as (select b.email, row_number() over (order by b.ult desc, b.email) rn from email_natal_base() b
     where b.ult < email_dia(date '2026-12-29', 0)
       and exists (select 1 from email_fila f join email_eventos v on v.detalhe->>'messageId' = f.ses_message_id
                    where f.email = b.email and f.ref = 'comece-2027' and v.tipo in ('open', 'click'))),
  ins as (insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select email, '7.8-comece-2027-lembrete', 'campanha', 'comece-2027-lembrete', email_dia(date '2026-12-31', 10) + (rn % 30) * interval '1 minute', 2 from r
    on conflict do nothing returning 1)
  select count(*) into n from ins;
  update email_config set valor = (valor::jsonb || jsonb_build_object('2026-12-31', n + 600))::text where chave = 'envio_rampa';
  return jsonb_build_object('ok', true, 'lembrete', n);
end $$;
revoke all on function email_natal_base() from public, anon, authenticated;
revoke all on function email_campanha_natal() from public, anon, authenticated;
revoke all on function email_campanha_2027() from public, anon, authenticated;
revoke all on function email_campanha_2027_lembrete() from public, anon, authenticated;
