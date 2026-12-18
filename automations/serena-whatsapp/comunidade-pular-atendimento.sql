-- Convite da comunidade nao sai para quem foi passado para a equipe (06/12/2026, aprovado pelo Jaderson).
-- Caso real: cliente encaminhado para a Cris as 14h27 recebeu o convite da comunidade as 15h, no meio de uma reclamacao.
-- O robo ([Serena] Comunidade: Convites, KIk22P8OgZSn6DpS, nodes/comunidade-convite.js) ja pula por 14 dias quem tem
-- uma linha 'recusado_ia' recente em serena_comunidade_convites. Em vez de mexer no codigo do no (que tem chaves
-- embutidas), estes gatilhos gravam essa linha sempre que a conversa vira protocolo (serena_protocolos: escalonamento,
-- troca) ou atribuicao aberta para a equipe (serena_atribuicoes). Motivo comeca com 'pulado:' para separar da IA.
-- Desfazer: drop trigger trg_comunidade_pular_prot on serena_protocolos;
--           drop trigger trg_comunidade_pular_atrib on serena_atribuicoes;

create or replace function comunidade_pular_atendimento() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cid uuid := new.contato_id;
  motivo text;
begin
  if cid is null then return new; end if;
  if tg_table_name = 'serena_atribuicoes' then
    if new.status <> 'aberto' then return new; end if;
    if tg_op = 'UPDATE' and old.status = 'aberto' and old.atribuido_em = new.atribuido_em then return new; end if;
    motivo := 'pulado: atendimento com a equipe (' || coalesce(new.agente, 'fila') || ')';
  else
    motivo := 'pulado: protocolo ' || coalesce(new.tipo, '') || ' ' || coalesce(new.protocolo, '');
  end if;
  if exists (select 1 from serena_comunidade_convites x where x.contato_id = cid and x.status = 'recusado_ia'
              and x.criado_em > now() - interval '1 day') then
    return new;
  end if;
  insert into serena_comunidade_convites (contato_id, telefone, nome, status, motivo)
  select c.id, regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g'), c.nome, 'recusado_ia', left(motivo, 200)
    from serena_contatos c where c.id = cid;
  return new;
exception when others then
  return new;   -- nunca atrapalhar o encaminhamento
end $$;
revoke all on function comunidade_pular_atendimento() from public, anon, authenticated;

drop trigger if exists trg_comunidade_pular_prot on serena_protocolos;
create trigger trg_comunidade_pular_prot after insert on serena_protocolos
  for each row execute function comunidade_pular_atendimento();
drop trigger if exists trg_comunidade_pular_atrib on serena_atribuicoes;
create trigger trg_comunidade_pular_atrib after insert or update on serena_atribuicoes
  for each row execute function comunidade_pular_atendimento();

-- quem foi passado para a equipe nos ultimos 7 dias entra ja na lista de pulo
insert into serena_comunidade_convites (contato_id, telefone, nome, status, motivo)
select c.id, regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g'), c.nome, 'recusado_ia', 'pulado: atendimento com a equipe nos ultimos 7 dias'
  from serena_contatos c
 where (exists (select 1 from serena_protocolos p where p.contato_id = c.id and p.criado_em > now() - interval '7 days')
     or exists (select 1 from serena_atribuicoes a where a.contato_id = c.id and a.atribuido_em > now() - interval '7 days'))
   and not exists (select 1 from serena_comunidade_convites x where x.contato_id = c.id and x.status = 'recusado_ia'
                    and x.criado_em > now() - interval '1 day');

select (select count(*) from serena_comunidade_convites where motivo like 'pulado:%') as pulados,
       (select count(*) from pg_trigger where tgname in ('trg_comunidade_pular_prot', 'trg_comunidade_pular_atrib')) as gatilhos;
