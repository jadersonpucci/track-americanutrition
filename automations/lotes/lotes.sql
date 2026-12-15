-- Consulta de lote (QR Code do rótulo) — 15/12/2026
-- Cada lote impresso tem um QR que abre americanutrition.com/pages/lote?l=<codigo>.
-- A página chama o webhook n8n /webhook/lote, que roda lote_consulta().

create table if not exists lotes (
  codigo        text primary key,                 -- ex.: 9821US (o mesmo impresso no rótulo)
  produto       text not null,                    -- ex.: ImunoFosfo 90 cápsulas
  sku           text,
  fabricado_em  date,
  validade      date,
  quantidade    int,                              -- frascos produzidos (uso interno, não aparece na página)
  laudo_url     text,                             -- PDF do laudo de pureza (CDN)
  analises      jsonb not null default '[]'::jsonb, -- [{"ensaio":"Pureza (HPLC)","especificacao":"≥ 98%","resultado":"99,2%","ok":true}]
  status        text not null default 'liberado' check (status in ('liberado','em_analise','recolhido','bloqueado')),
  observacao    text,                             -- aparece na página quando preenchida
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create table if not exists lote_consultas (
  id         bigserial primary key,
  codigo     text,
  encontrado boolean not null,
  origem     text,          -- qr | digitado
  ua         text,
  criado_em  timestamptz not null default now()
);
create index if not exists lote_consultas_codigo_idx on lote_consultas (codigo, criado_em desc);

-- Sem acesso pela API pública: só o n8n (conexão Postgres direta) lê e grava.
alter table lotes enable row level security;
alter table lote_consultas enable row level security;

create or replace function lote_consulta(p_codigo text, p_origem text default 'qr', p_ua text default null)
returns jsonb language plpgsql security definer as $$
declare
  c text := upper(regexp_replace(coalesce(p_codigo, ''), '[^A-Za-z0-9-]', '', 'g'));
  l lotes%rowtype;
  n int;
begin
  if c = '' or length(c) > 30 then
    return jsonb_build_object('ok', false, 'motivo', 'codigo_invalido');
  end if;
  select * into l from lotes where codigo = c;
  insert into lote_consultas (codigo, encontrado, origem, ua) values (c, found, left(p_origem, 20), left(p_ua, 300));
  if l.codigo is null then
    return jsonb_build_object('ok', false, 'motivo', 'nao_encontrado', 'codigo', c);
  end if;
  select count(*) into n from lote_consultas where codigo = c and encontrado;
  return jsonb_build_object(
    'ok', true, 'codigo', l.codigo, 'produto', l.produto,
    'fabricado_em', l.fabricado_em, 'validade', l.validade,
    'vencido', (l.validade is not null and l.validade < current_date),
    'status', l.status, 'laudo_url', l.laudo_url, 'analises', l.analises,
    'observacao', l.observacao, 'consultas', n);
end $$;

-- Lote atual do ImunoFosfo 90 caps (dados do rótulo: EXP 11/2028, LOT 9821US)
insert into lotes (codigo, produto, sku, validade, status)
values ('9821US', 'ImunoFosfo 90 cápsulas', null, '2028-11-30', 'liberado')
on conflict (codigo) do nothing;

-- 15/12/2026: ficha completa do produto no portal (página /pages/batch)
create table if not exists produtos_portal (slug text primary key, dados jsonb not null, atualizado_em timestamptz not null default now());
alter table produtos_portal enable row level security;
alter table lotes add column if not exists produto_slug text;
-- lote_consulta() passou a devolver também 'ficha' = produtos_portal.dados do produto do lote.
-- Fichas em automations/lotes/fichas/<slug>.json (português, mesmo conteúdo do rótulo).
