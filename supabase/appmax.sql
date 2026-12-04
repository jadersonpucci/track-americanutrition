-- AppMax (04/12/2026): pedidos e eventos do provedor AppMax. Ver automations/appmax/README.md.
create table if not exists appmax_pedidos (
  id text primary key,                 -- amx_<order_id AppMax>
  appmax_order_id bigint,
  appmax_customer_id bigint,
  ambiente text not null default 'sandbox',
  metodo text not null,                -- credit_card | pix | boleto
  status text not null default 'pending', -- pending | authorized | paid | failed | expired | refunded | chargeback
  status_appmax text,
  valor_centavos int not null,
  juros_centavos int not null default 0,
  parcelas int not null default 1,
  order_ref text,
  email text,
  documento text,
  pix_emv text, pix_expira_em timestamptz,
  boleto_linha text, boleto_pdf text, boleto_vencimento date,
  cartao_bandeira text, cartao_final text,
  checkout jsonb not null default '{}'::jsonb,  -- corpo do checkout (sem dados de cartao)
  resposta jsonb,
  motivo_recusa text,
  pago_em timestamptz,
  shopify_order_id text, shopify_order_name text,
  confirmado_shopify_em timestamptz,   -- trava: so um processo cria o pedido na Shopify
  rastreio_codigo text, rastreio_enviado_em timestamptz,
  liquido_centavos int, taxa_centavos int,
  consultado_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists appmax_pedidos_status on appmax_pedidos (status, criado_em);
create index if not exists appmax_pedidos_ref on appmax_pedidos (order_ref);
create index if not exists appmax_pedidos_rastreio on appmax_pedidos (status) where rastreio_enviado_em is null;

create table if not exists appmax_eventos (
  id bigserial primary key,
  evento text not null,
  appmax_order_id bigint,
  chave text unique,                   -- evento + id + status: deduplica reenvios
  assinatura_ok boolean,
  payload jsonb not null,
  processado_em timestamptz,
  resultado text,
  recebido_em timestamptz not null default now()
);
create index if not exists appmax_eventos_order on appmax_eventos (appmax_order_id);

-- checkout_config (chave/valor). Tudo nasce desligado: cartao no Pagar.me, Pix e boleto no Inter.
insert into checkout_config (chave, valor, atualizado_em) values
  ('card_provider', 'pagarme', now()),
  ('appmax_env', 'sandbox', now()),
  ('appmax_external_id_sandbox', '', now()),
  ('appmax_external_id_producao', '', now()),
  ('appmax_webhook_secret', '', now()),
  ('appmax_pix_validade_min', '1440', now()),
  ('appmax_taxa_cartao_pct', '', now()), ('appmax_taxa_cartao_fixa', '', now()),
  ('appmax_taxa_pix_pct', '', now()), ('appmax_taxa_boleto_fixa', '', now())
on conflict (chave) do nothing;
-- appmax_interno_token (aleatorio), appmax_fin_conta / appmax_fin_cliente / appmax_fin_fornecedor (ids do financeiro)
-- foram gravados direto no banco; appmax_teste_ok_<env> e gravado pelo painel ao testar a conexao.
