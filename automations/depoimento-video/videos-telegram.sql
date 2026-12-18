-- [Serena] Video premiado · no "Videos para o Telegram": videos pendentes cujo arquivo ainda nao foi para o Telegram.
-- jid: o @lid do wa_identidades quando conhecido (chats novos do WhatsApp), senao telefone@s.whatsapp.net.
select d.id, d.token, coalesce(d.nome, '') as nome, d.telefone, extract(epoch from m.criado_em)::bigint as ts,
       coalesce((select w.lid || '@lid' from wa_identidades w where w.telefone = d.telefone and nullif(w.lid, '') is not null
                  order by w.atualizado_em desc limit 1), d.telefone || '@s.whatsapp.net') as jid
  from depoimento_video_premio d join serena_mensagens m on m.id = d.msg_id
 where d.status = 'pendente' and d.video_tg is null and d.criado_em > now() - interval '2 days'
 order by d.id
 limit 3
