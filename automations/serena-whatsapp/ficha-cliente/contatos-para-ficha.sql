with cfg as (select coalesce((select valor from serena_config where chave = 'ficha_ativa'), 'on') as ativa,
  coalesce((select valor from serena_config where chave = 'ficha_lote'), '40')::int as lote),
ult as (select contato_id, max(criado_em) as ultima, count(*) filter (where papel = 'cliente') as n_cli
  from serena_mensagens where criado_em > now() - interval '90 days' and texto is not null group by contato_id),
cand as (select u.contato_id, u.ultima from ult u left join serena_fichas fi on fi.contato_id = u.contato_id, cfg
  where cfg.ativa = 'on' and u.n_cli > 0 and u.ultima < now() - interval '30 minutes'
    and (fi.contato_id is null or u.ultima > fi.fonte_ate)
  order by u.ultima desc limit (select lote from cfg))
select c.contato_id, c.ultima, ct.nome,
  (select ficha from serena_fichas where contato_id = c.contato_id) as ficha_anterior,
  coalesce((select jsonb_agg(jsonb_build_object('k', f.chave, 'v', left(f.valor, 300), 'o', f.origem,
      'em', to_char(f.atualizado_em at time zone 'America/Sao_Paulo', 'DD/MM/YY')) order by f.atualizado_em)
    from serena_fatos f where f.contato_id = c.contato_id and f.chave not ilike 'esquenta%' and f.chave not ilike 'nota fiscal%'), '[]'::jsonb) as fatos,
  (select jsonb_build_object('total', pc.total, 'pedidos', pc.pedidos) from serena_pedidos_cache pc
    where pc.telefone = regexp_replace(coalesce(ct.telefone, ''), '\D', '', 'g') limit 1) as pedidos,
  coalesce((select jsonb_agg(jsonb_build_object('p', x.papel, 't', left(x.texto, 350),
      'q', to_char(x.criado_em at time zone 'America/Sao_Paulo', 'DD/MM/YY HH24:MI')) order by x.criado_em)
    from (select papel, texto, criado_em from serena_mensagens m where m.contato_id = c.contato_id and m.texto is not null
      and m.papel in ('cliente', 'serena', 'humano') and coalesce(m.autor, '') not like 'transacional:%' and coalesce(m.autor, '') <> 'ack'
      order by m.criado_em desc limit 40) x), '[]'::jsonb) as msgs,
  to_char((now() at time zone 'America/Sao_Paulo')::date, 'DD/MM/YYYY') as hoje
from cand c join serena_contatos ct on ct.id = c.contato_id
