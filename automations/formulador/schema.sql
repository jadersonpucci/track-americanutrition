
create table if not exists formulador_config (chave text primary key, valor text not null, atualizado_em timestamptz not null default now());
create table if not exists formulador_formulas (id text primary key, dados jsonb not null, criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now(), excluido boolean not null default false);
create table if not exists formulador_composicoes (produto text primary key, dados jsonb not null, atualizado_em timestamptz not null default now());
alter table formulador_config enable row level security;
alter table formulador_formulas enable row level security;
alter table formulador_composicoes enable row level security;
-- senha: formulador_config chaves senha_salt e senha_hash = sha256(salt || senha), gravadas fora do repositorio.
create or replace function formulador_api(p jsonb) returns jsonb language plpgsql as $f$
declare
  ok boolean; acao text := coalesce(p->>'acao', ''); fid text; r jsonb;
begin
  select encode(extensions.digest((select valor from formulador_config where chave = 'senha_salt') || coalesce(p->>'senha', ''), 'sha256'), 'hex')
         = (select valor from formulador_config where chave = 'senha_hash') into ok;
  if not coalesce(ok, false) then return jsonb_build_object('ok', false, 'erro', 'senha'); end if;
  if acao = 'entrar' then return jsonb_build_object('ok', true); end if;
  if acao = 'listar' then
    return jsonb_build_object('ok', true,
      'formulas', coalesce((select jsonb_agg(f.dados || jsonb_build_object('id', f.id, 'atualizado_em', f.atualizado_em, 'criado_em', f.criado_em) order by f.atualizado_em desc) from formulador_formulas f where not f.excluido), '[]'::jsonb),
      'composicoes', coalesce((select jsonb_object_agg(c.produto, c.dados || jsonb_build_object('editado_em', c.atualizado_em)) from formulador_composicoes c), '{}'::jsonb));
  end if;
  if acao = 'salvar' then
    if jsonb_typeof(p->'formula') <> 'object' or length((p->'formula')::text) > 200000 then return jsonb_build_object('ok', false, 'erro', 'formula invalida'); end if;
    fid := coalesce(nullif(p->'formula'->>'id', ''), 'f' || replace(extensions.uuid_generate_v4()::text, '-', ''));
    if fid !~ '^[A-Za-z0-9_-]{1,64}$' then return jsonb_build_object('ok', false, 'erro', 'id invalido'); end if;
    insert into formulador_formulas (id, dados) values (fid, (p->'formula') - 'id' - 'atualizado_em' - 'criado_em')
      on conflict (id) do update set dados = excluded.dados, atualizado_em = now(), excluido = false;
    select jsonb_build_object('ok', true, 'id', id, 'atualizado_em', atualizado_em, 'criado_em', criado_em) into r from formulador_formulas where id = fid;
    return r;
  end if;
  if acao = 'excluir' then
    update formulador_formulas set excluido = true, atualizado_em = now() where id = p->>'id';
    return jsonb_build_object('ok', true);
  end if;
  if acao = 'comp_salvar' then
    if coalesce(p->>'produto', '') !~ '^[a-z0-9-]{1,64}$' or jsonb_typeof(p->'dados') <> 'object' or length((p->'dados')::text) > 50000 then return jsonb_build_object('ok', false, 'erro', 'dados invalidos'); end if;
    insert into formulador_composicoes (produto, dados) values (p->>'produto', p->'dados')
      on conflict (produto) do update set dados = excluded.dados, atualizado_em = now();
    return jsonb_build_object('ok', true);
  end if;
  if acao = 'comp_reset' then
    delete from formulador_composicoes where produto = p->>'produto';
    return jsonb_build_object('ok', true);
  end if;
  return jsonb_build_object('ok', false, 'erro', 'acao desconhecida');
end $f$;
