-- Avisos de indicacao enviados a profissionais parceiras (workflow [Serena] Aviso de Indicacao a Parceira).
create table if not exists serena_indicacoes_parceira (
  id bigserial primary key,
  parceira text not null,
  contato_id uuid references serena_contatos(id) on delete set null,
  telefone text,
  nome text,
  motivo text,
  status text not null,            -- enviado | recusou | erro
  detalhe text,
  link_em timestamptz,             -- quando a Serena mandou o link
  criado_em timestamptz not null default now()
);
create index if not exists serena_indicacoes_parceira_contato on serena_indicacoes_parceira (parceira, contato_id, criado_em desc);
insert into serena_config (chave, valor, atualizado_em) values
  ('indicacao_marilin_aviso', 'on', now()),
  ('indicacao_marilin_tel', '5541997652399', now()),
  ('indicacao_marilin_desde', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SSOF'), now())
on conflict (chave) do nothing;
insert into serena_wpp_bloqueados (telefone, motivo, detalhe, criado_por)
select '5541997652399', 'parceira', 'Marilin Leal, naturopata parceira: recebe avisos de indicacao; Serena nao responde automaticamente', 'claude'
where not exists (select 1 from serena_wpp_bloqueados where telefone = '5541997652399');
