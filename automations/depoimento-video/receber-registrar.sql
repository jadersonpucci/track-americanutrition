-- [Serena] Video premiado (pagina) · no "Registrar". $1 = dados conferidos no site. Repetido (video_id) nao entra de novo.
with p as (select $1::jsonb j),
ct as (select c.id, regexp_replace(c.telefone, '\D', '', 'g') tel from serena_contatos c, p
        where right(regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g'), 8) = right(p.j->>'whatsapp', 8)
          and left(regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g'), 4) = left(p.j->>'whatsapp', 4) limit 1),
ins as (insert into depoimento_video_premio (telefone, contato_id, nome, email, status, origem, video_id, video_url, autorizacao)
  select coalesce((select tel from ct), p.j->>'whatsapp'), (select id from ct), p.j->>'nome', p.j->>'email', 'pendente', 'pagina', p.j->>'id', p.j->>'video_url',
         (p.j->'aceite') || jsonb_build_object('tempo_uso', p.j->>'tempo_uso', 'credito', p.j->>'credito', 'duracao', p.j->'duracao', 'origem', p.j->>'origem')
    from p on conflict (video_id) do nothing returning *)
select coalesce((select jsonb_build_object('id', i.id, 'token', i.token, 'nome', i.nome, 'telefone', i.telefone, 'email', i.email,
   'pedidos', (select ps.pedidos from serena_pedidos_status ps where ps.contato_id = i.contato_id),
   'ja_premiado', exists (select 1 from depoimento_video_premio d2 where d2.status = 'aprovado' and d2.id <> i.id and (d2.telefone = i.telefone or d2.email = i.email)))
  from ins i), '{}'::jsonb) r
