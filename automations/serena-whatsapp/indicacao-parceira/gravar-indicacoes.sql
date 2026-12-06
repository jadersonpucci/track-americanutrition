with p as (select $1::jsonb as j),
ins as (insert into serena_indicacoes_parceira (parceira, contato_id, telefone, nome, motivo, status, detalhe, link_em)
  select 'marilin', (x->>'contato_id')::uuid, x->>'telefone', x->>'nome', x->>'motivo', x->>'status', x->>'detalhe', (x->>'link_em')::timestamptz
  from p, jsonb_array_elements(p.j) x returning status)
select count(*) filter (where status = 'enviado')::int as enviados, count(*) filter (where status = 'recusou')::int as recusou,
  count(*) filter (where status = 'erro')::int as erros from ins
