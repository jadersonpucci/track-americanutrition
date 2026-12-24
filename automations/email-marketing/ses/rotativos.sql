-- Campanha rotativa 8.x (aprovada pelo Jaderson em 06/12/2026): 2 por semana, ter e sex 10h, modelo sorteado.
-- Modelos: rotativos-modelos.sql (gerado por padrao.py). Chamado pelo workflow "[Email] Rotativos (ter e sex)"
-- (rotativos.workflow.js) as 9h30; a funcao confere o dia e roda uma vez por dia (ref = 'rotativo-AAAA-MM-DD').
--
-- Regras:
--  - so inscritos com email valido (mesmo filtro das campanhas) e quem ainda tem modelo 8.x que nao recebeu;
--  - aquecimento: lote por rodada em email_config.rotativo_lote (comeca em 1.500), engajados primeiro
--    (comprou nos ultimos 180 dias ou abriu/clicou nos ultimos 90), depois quem recebeu menos rotativos;
--  - se a rodada anterior teve bounce permanente acima de 3%, segura (nao agenda) e avisa no retorno;
--    se ficou abaixo de 2%, o lote sobe rotativo_passo (1.000) ate 9.000;
--  - a rampa do dia (envio_rampa) sobe para caber o lote + 600 dos fluxos automaticos;
--  - sai das 10h as 11h59 (rn % 120 minutos), prioridade 2 (marketing: intervalo de 44h, so 8h-20h).
-- Pausar: update email_config set valor = 'off' where chave = 'rotativo_modo';
-- Cancelar o que falta de uma rodada: update email_fila set status = 'pulado', motivo = 'rotativo cancelado'
--   where ref like 'rotativo-%' and status = 'pendente';

insert into email_config (chave, valor) values ('rotativo_modo', 'ativo'), ('rotativo_lote', '1500'), ('rotativo_passo', '1000'),
  ('rotativo_inicio', '2026-12-11')  -- comeca na sex 11/12: a campanha do ImunoPet sai na qua 09/12 e a regra de 44h a adiaria
on conflict (chave) do nothing;

create or replace function email_rotativo_agendar(p_forcar boolean default false) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  agora timestamp := now() at time zone 'America/Sao_Paulo';
  d date := agora::date;
  r text := 'rotativo-' || to_char(agora, 'YYYY-MM-DD');
  slugs text[] := array['8.1-como-tomar', '8.2-constancia', '8.3-duvidas', '8.4-quem-somos', '8.5-depoimentos', '8.6-omega',
                        '8.7-propolis', '8.8-d3', '8.9-life-hair', '8.10-serena', '8.11-orientacao', '8.12-video'];
  lote int := coalesce((select valor::int from email_config where chave = 'rotativo_lote'), 1500);
  passo int := coalesce((select valor::int from email_config where chave = 'rotativo_passo'), 1000);
  ult text; env int; bou int; taxa numeric; n int;
begin
  if coalesce((select valor from email_config where chave = 'rotativo_modo'), 'ativo') <> 'ativo' then
    return jsonb_build_object('ok', false, 'motivo', 'rotativo_modo off');
  end if;
  if not p_forcar and extract(isodow from agora) not in (2, 5) then
    return jsonb_build_object('ok', false, 'motivo', 'hoje nao e ter/sex');
  end if;
  if not p_forcar and d < coalesce((select valor::date from email_config where chave = 'rotativo_inicio'), d) then
    return jsonb_build_object('ok', false, 'motivo', 'antes do inicio');
  end if;
  if exists (select 1 from email_fila where ref = r) then
    return jsonb_build_object('ok', false, 'motivo', 'ja agendado hoje', 'ref', r);
  end if;

  -- bounce da rodada anterior
  select max(ref) into ult from email_fila where ref like 'rotativo-%';
  if ult is not null then
    select count(*) into env from email_fila where ref = ult and status = 'enviado';
    select count(*) into bou from email_fila x join email_eventos ev on ev.detalhe->>'messageId' = x.ses_message_id
     where x.ref = ult and x.status = 'enviado' and ev.tipo = 'bounce' and coalesce(ev.detalhe->>'bounceType', '') = 'Permanent';
    taxa := case when env > 0 then bou::numeric / env else 0 end;
    if env >= 100 and taxa > 0.03 then
      return jsonb_build_object('ok', false, 'motivo', 'segurado: bounce alto na rodada anterior', 'rodada', ult,
                                'enviados', env, 'bounces', bou, 'taxa', round(taxa * 100, 2));
    end if;
    if env >= 100 and taxa < 0.02 then
      lote := least(lote + passo, 9000);
      update email_config set valor = lote::text where chave = 'rotativo_lote';
    end if;
  end if;

  with base as (
    select e.email, coalesce(e.ultimo_pedido_em, '1900-01-01'::timestamptz) ult_ped
      from email_contatos e
     where e.status = 'inscrito' and (e.shopify_consentimento = 'SUBSCRIBED' or e.origem = 'checkout')
       and email_corrigir(e.email) ~ '^[a-z0-9._%+\-]+@[a-z0-9\-]+(\.[a-z0-9\-]+)*\.[a-z]{2,}$'
       and e.email !~ '^cliente[0-9]{8,}@'
       and split_part(email_corrigir(e.email), '@', 2) not in ('example.com', 'example.org', 'example.net', 'teste.com', 'test.com',
            'teste-an.com', 'dasda.com', 'asdas.com', 'americanutrition.com', 'marketplace.americanutrition.com', 'clientes.americanutrition.com')
       and not exists (select 1 from email_fila p where p.email = e.email and p.ref like 'rotativo-%' and p.status = 'pendente')
  ), escolha as (
    select b.email, b.ult_ped,
           (select s from unnest(slugs) s
             where not exists (select 1 from email_fila x where x.email = b.email and x.slug = s and x.status in ('enviado', 'pendente'))
             order by random() limit 1) slug,
           (select count(*) from email_fila x where x.email = b.email and x.ref like 'rotativo-%' and x.status = 'enviado') recebidos,
           (b.ult_ped >= now() - interval '180 days'
            or exists (select 1 from email_eventos v where v.email = b.email and v.tipo in ('open', 'click') and v.criado_em >= now() - interval '90 days')) engajado
      from base b
  ), r1 as (
    select email, slug, row_number() over (order by engajado desc, recebidos, random()) rn
      from escolha where slug is not null
  ), ins as (
    insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select email, slug, 'campanha', r, email_dia(d, 10) + (rn % 120) * interval '1 minute', 2
      from r1 where rn <= lote
    on conflict do nothing returning 1)
  select count(*) into n from ins;

  update email_config set valor = (valor::jsonb || jsonb_build_object(d::text,
           greatest(coalesce((valor::jsonb ->> d::text)::int, 0), n + 600)))::text
   where chave = 'envio_rampa';

  return jsonb_build_object('ok', true, 'ref', r, 'agendados', n, 'lote', lote, 'rodada_anterior', ult,
                            'taxa_bounce_anterior', round(coalesce(taxa, 0) * 100, 2));
end $$;
revoke all on function email_rotativo_agendar(boolean) from public, anon, authenticated;

-- Painel: os 12 modelos aparecem na aba de modelos
do $do$ declare f text; begin
  f := pg_get_functiondef('email_modelos(text)'::regprocedure);
  if position('8.1-como-tomar' in f) = 0 then
    f := replace(f, '(''7.4-cyber-monday'', ''campanha'', 74, ''Cyber Monday: seg 30/11 8h às 9h40 (base inteira)''))',
      '(''7.4-cyber-monday'', ''campanha'', 74, ''Cyber Monday: seg 30/11 8h às 9h40 (base inteira)''),
      (''8.1-como-tomar'', ''rotativo'', 81, ''Rotativo: ter e sex 10h, sorteado''), (''8.2-constancia'', ''rotativo'', 82, ''Rotativo: ter e sex 10h, sorteado''),
      (''8.3-duvidas'', ''rotativo'', 83, ''Rotativo: ter e sex 10h, sorteado''), (''8.4-quem-somos'', ''rotativo'', 84, ''Rotativo: ter e sex 10h, sorteado''),
      (''8.5-depoimentos'', ''rotativo'', 85, ''Rotativo: ter e sex 10h, sorteado''), (''8.6-omega'', ''rotativo'', 86, ''Rotativo: ter e sex 10h, sorteado''),
      (''8.7-propolis'', ''rotativo'', 87, ''Rotativo: ter e sex 10h, sorteado''), (''8.8-d3'', ''rotativo'', 88, ''Rotativo: ter e sex 10h, sorteado''),
      (''8.9-life-hair'', ''rotativo'', 89, ''Rotativo: ter e sex 10h, sorteado''), (''8.10-serena'', ''rotativo'', 90, ''Rotativo: ter e sex 10h, sorteado''),
      (''8.11-orientacao'', ''rotativo'', 91, ''Rotativo: ter e sex 10h, sorteado''), (''8.12-video'', ''rotativo'', 92, ''Rotativo: ter e sex 10h, sorteado''))');
    if position('8.1-como-tomar' in f) = 0 then raise exception 'ancora do email_modelos nao encontrada'; end if;
    execute f;
  end if;
end $do$;

-- Os 1.181 compradores movidos para inscrito em 06/12 (origem 'checkout', marcaram o opt-in no checkout) ficavam presos no
-- bloqueio de marketing porque o Shopify ainda diz NOT_SUBSCRIBED. O despacho passa a aceitar origem 'checkout'.
do $do$ declare f text; velho text := 'else (e.email is null or e.status <> ''inscrito'' or coalesce(e.shopify_consentimento, '''') <> ''SUBSCRIBED'') end as bloqueia';
begin
  f := pg_get_functiondef('email_proximos(integer)'::regprocedure);
  if position('origem, '''') <> ''checkout''' in f) = 0 then
    if position(velho in f) = 0 then raise exception 'ancora do email_proximos nao encontrada'; end if;
    f := replace(f, velho, 'else (e.email is null or e.status <> ''inscrito'' or (coalesce(e.shopify_consentimento, '''') <> ''SUBSCRIBED'' and coalesce(e.origem, '''') <> ''checkout'')) end as bloqueia');
    execute f;
  end if;
end $do$;

select jsonb_build_object('modelos', (select count(*) from email_templates where slug like '8.%'),
  'proximos_checkout', position('checkout' in pg_get_functiondef('email_proximos(integer)'::regprocedure)) > 0,
  'painel_8x', position('8.12-video' in pg_get_functiondef('email_modelos(text)'::regprocedure)) > 0) r;
