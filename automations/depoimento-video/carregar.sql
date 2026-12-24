-- [Serena] Video premiado (aprovar) · no "Carregar e Travar". $1 = id, $2 = token, $3 = acao.
-- Para 'aprovar', trava a linha (pendente -> processando) na mesma consulta: dois cliques no link nao criam dois brindes.
with alvo as (select * from depoimento_video_premio where id = $1::bigint and token = $2),
trava as (update depoimento_video_premio d set status = 'processando'
            from alvo where d.id = alvo.id and alvo.status = 'pendente' and $3 = 'aprovar' returning d.id)
select coalesce((select jsonb_build_object(
  'row', to_jsonb(a) - 'token',
  'travou', exists (select 1 from trava),
  'pedidos', (select ps.pedidos from serena_pedidos_status ps where ps.contato_id = a.contato_id),
  -- oferta antiga (90 capsulas): video do WhatsApp antes da troca, ou quem recebeu o e-mail 8.12 antes dela
  'oferta_90', (select (a.origem <> 'pagina' and (c.desde is null or a.criado_em < c.desde))
                    or exists (select 1 from email_fila f where f.slug = '8.12-video' and f.status = 'enviado' and f.enviado_em < coalesce(c.desde, now())
                                and lower(f.email) in (lower(a.email), (select lower(k.email) from serena_contatos k where k.id = a.contato_id)))
                  from (select (select valor::timestamptz from serena_config where chave = 'video_premio_60_desde') desde) c),
  'ja_premiado', exists (select 1 from depoimento_video_premio d2 where d2.status = 'aprovado' and d2.id <> a.id
                           and (d2.telefone = a.telefone or (a.email is not null and d2.email = a.email))))
  from alvo a), '{}'::jsonb) as r
