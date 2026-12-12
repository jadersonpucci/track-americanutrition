-- [Serena] Video premiado · no "Registrar Videos Novos". Pega ate 5 videos de cliente que chegaram dentro da campanha e
-- ainda nao estao na tabela, registra (status 'avaliando', com token para os links de aprovar/recusar) e devolve o
-- contexto que o "Avaliar e Avisar" precisa: conversa antes do video, historico de pedidos e se ja ganhou antes.
with cfg as (
  select coalesce((select valor from serena_config where chave = 'video_premio'), 'off') as ativo,
         coalesce((select valor from serena_config where chave = 'video_premio_desde'), '2099-01-01')::timestamptz as desde,
         coalesce((select valor from serena_config where chave = 'video_premio_fim'), '2000-01-01')::timestamptz as fim),
novos as (
  select m.id as msg_id, m.contato_id, m.texto, m.criado_em
    from serena_mensagens m, cfg
   where cfg.ativo = 'on' and m.papel = 'cliente' and m.texto like '[Video do cliente%'
     and m.criado_em >= cfg.desde and m.criado_em <= cfg.fim
     and not exists (select 1 from depoimento_video_premio d where d.msg_id = m.id)
   order by m.criado_em
   limit 5),
ins as (
  insert into depoimento_video_premio (msg_id, contato_id, telefone, nome, email, transcricao)
  select n.msg_id, n.contato_id, regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g'), nullif(trim(coalesce(c.nome, '') || ' ' || coalesce(c.sobrenome, '')), ''),
         nullif(lower(trim(c.email)), ''), n.texto
    from novos n left join serena_contatos c on c.id = n.contato_id
  on conflict (msg_id) do nothing
  returning *)
select coalesce(jsonb_agg(jsonb_build_object(
  'id', i.id, 'token', i.token, 'contato_id', i.contato_id, 'telefone', i.telefone, 'email', i.email, 'transcricao', i.transcricao,
  'nome', coalesce((select regexp_replace(pc.cliente_nome, '\s+(de|da|do|dos|das|e)$', '', 'i') from serena_pedidos_cache pc where pc.telefone = i.telefone limit 1), i.nome),
  'pedidos', (select ps.pedidos from serena_pedidos_status ps where ps.contato_id = i.contato_id),
  'ja_premiado', exists (select 1 from depoimento_video_premio d2 where d2.status = 'aprovado' and d2.id <> i.id
                           and (d2.telefone = i.telefone or (i.email is not null and d2.email = i.email))),
  'msgs', coalesce((select jsonb_agg(jsonb_build_object('p', x.papel, 't', left(x.texto, 400)) order by x.criado_em)
                      from (select papel, texto, criado_em from serena_mensagens m2
                             where m2.contato_id = i.contato_id and m2.texto is not null and m2.papel in ('cliente', 'serena', 'humano')
                               and coalesce(m2.autor, '') <> 'ack' and m2.id < i.msg_id
                             order by m2.criado_em desc limit 8) x), '[]'::jsonb)
)), '[]'::jsonb) as lista
from ins i
