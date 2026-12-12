-- [Serena] Video premiado (aprovar) · no "Gravar Decisao". $1 = {id, status, pedido_brinde, pedido_referencia, detalhe,
-- contato_id, msg}. A mensagem mandada ao cliente entra no historico da conversa, para a Serena saber que avisamos.
with p as (select $1::jsonb as j),
up as (update depoimento_video_premio d set status = p.j->>'status', pedido_brinde = coalesce(p.j->>'pedido_brinde', d.pedido_brinde),
         pedido_referencia = coalesce(p.j->>'pedido_referencia', d.pedido_referencia), detalhe = coalesce(p.j->>'detalhe', d.detalhe),
         decidido_em = case when p.j->>'status' in ('aprovado', 'recusado', 'duplicado') then now() else d.decidido_em end
       from p where (p.j->>'id') is not null and d.id = (p.j->>'id')::bigint returning d.id),
msg as (insert into serena_mensagens (contato_id, papel, texto, canal, autor)
        select (p.j->>'contato_id')::uuid, 'serena', p.j->>'msg', 'whatsapp', 'video-premiado'
          from p where coalesce(p.j->>'msg', '') <> '' and (p.j->>'contato_id') is not null returning id)
select (select count(*) from up)::int as atualizou, (select count(*) from msg)::int as mensagem
