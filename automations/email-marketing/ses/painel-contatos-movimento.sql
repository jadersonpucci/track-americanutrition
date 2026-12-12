-- Painel do email: movimento da base de contatos (06/12/2026, pedido do Jaderson: "quantos contatos temos, quantos
-- sairam, quantos entraram"). Acrescenta ao objeto 'contatos' de email_painel(token, dias):
--   movimento        entraram (inscritos com consentimento no periodo) e sairam (descadastro, bounce, spam), saldo
--   contatos_por_dia serie diaria de entradas e saidas
--   por_origem       inscritos por origem (shopify, checkout, popup, ...)
--   compradores      compradores do periodo e quantos deles estao inscritos
-- A versao no banco difere de painel.sql; por isso o bloco e injetado na definicao viva (pg_get_functiondef), antes
-- de 'sincronizacao', e a funcao e recriada. Idempotente: se 'contatos_por_dia' ja existe, nao faz nada.
do $do$
declare src text; ancora text := '''sincronizacao'', (select jsonb_object_agg(chave, valor) from email_config where chave like ''sync_%'')';
        bloco text := $b$'movimento', (select jsonb_build_object(
          'entraram', (select count(*) from email_contatos where status = 'inscrito' and consentimento_em >= ini),
          'descadastros', (select count(distinct email) from email_eventos where tipo = 'descadastro' and criado_em >= ini),
          'bounces', (select count(distinct email) from email_eventos where tipo = 'bounce' and criado_em >= ini),
          'spam', (select count(distinct email) from email_eventos where tipo = 'complaint' and criado_em >= ini))),
        'contatos_por_dia', (select coalesce(jsonb_agg(jsonb_build_object('dia', dd.dia,
          'entraram', (select count(*) from email_contatos c where c.status = 'inscrito' and (c.consentimento_em at time zone 'America/Sao_Paulo')::date = dd.dia),
          'sairam', (select count(distinct e.email) from email_eventos e where e.tipo in ('descadastro', 'bounce', 'complaint') and (e.criado_em at time zone 'America/Sao_Paulo')::date = dd.dia)
          ) order by dd.dia), '[]'::jsonb) from dia dd),
        'por_origem', (select coalesce(jsonb_object_agg(coalesce(origem, '-'), n), '{}'::jsonb) from (select origem, count(*) n from email_contatos where status = 'inscrito' group by 1) o),
        'compradores', (select jsonb_build_object('total', count(distinct lower(p.email)), 'inscritos', count(distinct lower(p.email)) filter (where c.status = 'inscrito'))
          from email_pedidos p left join email_contatos c on lower(c.email) = lower(p.email) where p.criado_em >= ini and not p.cancelado),
        $b$;
begin
  select pg_get_functiondef('email_painel(text,int)'::regprocedure) into src;
  if position('contatos_por_dia' in src) > 0 then raise notice 'ja aplicado'; return; end if;
  if (length(src) - length(replace(src, ancora, ''))) / length(ancora) <> 1 then raise exception 'ancora nao encontrada uma unica vez'; end if;
  execute replace(src, ancora, bloco || ancora);
end $do$;
