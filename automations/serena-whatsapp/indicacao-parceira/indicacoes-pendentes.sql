-- Links da Marilin (seguro.americanutrition.com/DrMarilin) mandados pela Serena ou pela equipe ha 15+ min, depois da
-- data de inicio, para contatos que ainda nao geraram aviso nos ultimos 60 dias. Traz a conversa para o motivo.
with cfg as (select coalesce((select valor from serena_config where chave = 'indicacao_marilin_aviso'), 'on') as ativo,
  coalesce((select valor from serena_config where chave = 'indicacao_marilin_desde'), '2099-01-01')::timestamptz as desde),
links as (select m.contato_id, min(m.criado_em) as link_em from serena_mensagens m, cfg
  where cfg.ativo = 'on' and m.papel in ('serena', 'humano') and m.texto ilike '%americanutrition.com/DrMarilin%'
    and m.criado_em >= cfg.desde and m.criado_em < now() - interval '15 minutes' and m.criado_em > now() - interval '3 days'
  group by m.contato_id)
select l.contato_id, l.link_em, c.nome as nome_contato, regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g') as telefone,
  (select regexp_replace(pc.cliente_nome, '\s+(de|da|do|dos|das|e)$', '', 'i') from serena_pedidos_cache pc where pc.telefone = regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g')) as nome_cadastro,
  (select fi.ficha from serena_fichas fi where fi.contato_id = l.contato_id) as ficha,
  coalesce((select jsonb_agg(jsonb_build_object('p', x.papel, 't', left(x.texto, 500), 'q', to_char(x.criado_em at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI')) order by x.criado_em)
    from (select papel, texto, criado_em from serena_mensagens m where m.contato_id = l.contato_id and m.texto is not null
      and m.papel in ('cliente', 'serena', 'humano') and coalesce(m.autor, '') <> 'ack' order by m.criado_em desc limit 24) x), '[]'::jsonb) as msgs,
  (select valor from serena_config where chave = 'indicacao_marilin_tel') as tel_parceira
from links l join serena_contatos c on c.id = l.contato_id
where length(regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g')) >= 10
  and regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g') <> coalesce((select valor from serena_config where chave = 'indicacao_marilin_tel'), '')
  and not exists (select 1 from serena_indicacoes_parceira ip where ip.parceira = 'marilin' and ip.contato_id = l.contato_id and ip.status in ('enviado', 'recusou')
    and ip.criado_em > now() - interval '60 days')
limit 10
