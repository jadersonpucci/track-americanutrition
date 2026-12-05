-- Historico de pedidos por contato que a Serena le antes de responder (workflow [Serena] Historico de Pedidos).
create table if not exists serena_pedidos_status (
  contato_id uuid primary key references serena_contatos(id) on delete cascade,
  telefone text,
  texto text,
  pedidos jsonb not null default '[]'::jsonb,
  total int not null default 0,
  ultimo_pedido_em timestamptz,
  atualizado_em timestamptz not null default now()
);
