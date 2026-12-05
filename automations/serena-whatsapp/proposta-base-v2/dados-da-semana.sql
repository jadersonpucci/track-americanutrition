with cfg as (select coalesce((select valor from serena_config where chave = 'base_proposta'), 'on') as ativo,
  coalesce((select valor from serena_config where chave = 'base_treinamento'), '') as base,
  coalesce((select valor from serena_config where chave = 'system_prompt'), '') as adendos,
  coalesce((select valor from serena_config where chave = 'base_proposta_modelo'), 'claude-opus-5-5') as modelo,
  to_char((now() at time zone 'America/Sao_Paulo')::date - 7, 'DD/MM') as ini,
  to_char((now() at time zone 'America/Sao_Paulo')::date, 'DD/MM') as fim)
select (select row_to_json(cfg) from cfg) as cfg,
  (select row_to_json(p) from (select id, token, to_char(criado_em at time zone 'America/Sao_Paulo', 'DD/MM') as dia,
      round((extract(epoch from now() - criado_em) / 86400)::numeric, 1) as idade_dias, itens
    from serena_base_propostas where status in ('pendente', 'parcial') order by id desc limit 1) p) as pendente,
  coalesce((select jsonb_agg(l) from (select id, tema, pergunta, left(coalesce(resposta_serena, ''), 400) as resposta_serena
    from serena_lacunas where status = 'aberta' order by criado_em desc limit 80) l), '[]'::jsonb) as lacunas,
  coalesce((select jsonb_agg(c) from (select id, left(coalesce(texto_serena, ''), 400) as texto_serena, correcao, autor
    from serena_correcoes where criado_em > now() - interval '7 days' order by criado_em desc limit 30) c), '[]'::jsonb) as correcoes,
  coalesce((select jsonb_agg(a) from (select a.id, a.dia, a.nota, a.problemas, a.sugestao from serena_auditorias a
    where a.dia > current_date - 8 and (a.nota <= 7 or exists (select 1 from jsonb_array_elements(coalesce(a.problemas, '[]'::jsonb)) p
      where p->>'tipo' in ('fato_errado', 'invencao', 'nao_respondeu')))
    order by a.nota asc limit 40) a), '[]'::jsonb) as auditorias
