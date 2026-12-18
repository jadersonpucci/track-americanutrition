with p as (select $1::jsonb as j),
ins as (insert into serena_base_propostas (periodo_ini, periodo_fim, resumo, itens, status, token)
  select (now() at time zone 'America/Sao_Paulo')::date - 7, (now() at time zone 'America/Sao_Paulo')::date, p.j->>'resumo', p.j->'itens', 'pendente', p.j->>'token'
  from p where p.j->>'acao' = 'nova' returning id, token),
sub as (update serena_base_propostas set status = 'substituida'
  where (select j->>'acao' from p) = 'nova' and id = nullif((select j->>'substituir' from p), '')::int and status in ('pendente', 'parcial') returning id),
fecha as (update serena_lacunas set status = 'resolvida', resolvido_por = 'proposta:sem_item', atualizado_em = now()
  where status = 'aberta' and (select j->>'acao' from p) in ('nova', 'nada')
    and id in (select x::int from jsonb_array_elements_text(coalesce((select j->'sem_item' from p), '[]'::jsonb)) x) returning id)
select (select j->>'acao' from p) as acao,
  coalesce((select id from ins), nullif((select j->>'id' from p), '')::int) as id,
  coalesce((select token from ins), (select j->>'token' from p)) as token,
  (select j->>'dia' from p) as dia, (select j->>'motivo' from p) as motivo, (select j->>'resumo' from p) as resumo,
  (select j->'itens' from p) as itens, (select j->'contagem' from p) as contagem,
  (select count(*) from sub)::int as substituidas, (select count(*) from fecha)::int as lacunas_fechadas
