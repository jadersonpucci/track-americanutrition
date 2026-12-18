-- [Serena] Video premiado · no "Gravar Avaliacao": grava o que o "Avaliar e Avisar" decidiu para cada video.
with p as (select $1::jsonb as j),
up as (update depoimento_video_premio d set status = x->>'status', resumo = x->>'resumo', alertas = x->>'alertas',
         elegivel = x->>'elegivel', detalhe = x->>'detalhe'
       from p, jsonb_array_elements(p.j) x where d.id = (x->>'id')::bigint returning d.status)
select count(*) filter (where status = 'pendente')::int as para_avaliar, count(*) filter (where status = 'descartado')::int as descartados,
       count(*)::int as total from up
