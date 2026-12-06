-- Campanha "Mande seu video" (06/12/2026 a 31/01/2027): depoimento em video sobre o ImunoFosfo vale 1 ImunoFosfo 90.
-- Uma linha por video de cliente que chegou na Serena depois do inicio da campanha.
create table if not exists depoimento_video_premio (
  id bigserial primary key,
  msg_id bigint unique,                 -- serena_mensagens.id do video
  contato_id uuid,
  telefone text,
  nome text,
  email text,
  transcricao text,
  resumo text,                          -- o que a pessoa contou, em uma frase (Haiku)
  alertas text,                         -- promessa de cura, parar tratamento, outra marca, nao fala do ImunoFosfo
  elegivel text,                        -- 'sim' (ja recebeu pedido) | 'nao' | 'conferir'
  status text not null default 'avaliando', -- avaliando | pendente | descartado | aprovado | recusado | duplicado | erro
  token text not null default encode(extensions.gen_random_bytes(12), 'hex'),
  pedido_referencia text,               -- pedido de onde veio o endereco
  pedido_brinde text,                   -- pedido de bonificacao criado
  detalhe text,
  criado_em timestamptz not null default now(),
  decidido_em timestamptz
);
create index if not exists depoimento_video_premio_tel on depoimento_video_premio (telefone, status);
insert into serena_config (chave, valor, atualizado_em) values
  ('video_premio', 'on', now()),
  ('video_premio_desde', '2026-12-06T00:00:00-03:00', now()),
  ('video_premio_fim', '2027-01-31T23:59:59-03:00', now())
on conflict (chave) do nothing;
