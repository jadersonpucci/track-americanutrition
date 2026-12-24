-- 17/12/2026: grupos_membros.tel_norm preenchido sempre (gatilho), mais backfill.
--
-- Problema: tel_norm (DDD + 8 ultimos digitos) era uma coluna comum, preenchida uma vez so. As linhas que a coleta diaria
-- (n8n 3s7HoaAvl6vLhXfg) gravou depois disso ficaram com tel_norm = null. O robo de convites da comunidade
-- (KIk22P8OgZSn6DpS, nodes/comunidade-convite.js) procura por tel_norm em dois pontos:
--   1. para marcar entrou_em no convite: nenhum convite foi marcado (0 de 491 desde 02/11);
--   2. para nao convidar quem ja esta em grupo: quem entrou depois do backfill nao era reconhecido.
-- A regra abaixo e a mesma do backfill antigo (conferida contra as 4.539 linhas que tinham tel_norm):
--   13 digitos com 55 (55 + DDD + 9 + 8) -> DDD + 8 ultimos; outros com 10+ digitos -> 10 ultimos.

create or replace function grupos_membros_tel_norm() returns trigger language plpgsql as $$
declare d text := regexp_replace(coalesce(new.telefone, ''), '\D', '', 'g');
begin
  new.tel_norm := case
    when length(d) = 13 and d like '55%' then substr(d, 3, 2) || right(d, 8)
    when length(d) >= 10 then right(d, 10)
    else null end;
  return new;
end $$;

drop trigger if exists trg_grupos_membros_tel_norm on grupos_membros;
create trigger trg_grupos_membros_tel_norm before insert or update of telefone on grupos_membros
  for each row execute function grupos_membros_tel_norm();

-- backfill das linhas sem tel_norm (o gatilho recalcula)
update grupos_membros set telefone = telefone where tel_norm is null and telefone is not null;

-- convites que ja viraram entrada: a pessoa apareceu num grupo depois do convite. entrou_em = o dia em que a coleta viu
-- a pessoa pela primeira vez (meia-noite BRT), nao a hora exata. O #2 ficou fora da coleta de 24/11 a 16/12, entao quem
-- entrou nele nesse periodo aparece com 17/12.
update serena_comunidade_convites x
   set entrou_em = s.pv
  from (select c.id, min(g.primeiro_visto)::timestamp at time zone 'America/Sao_Paulo' as pv
          from serena_comunidade_convites c
          join grupos_membros g on g.tel_norm = left(right(c.telefone, 11), 2) || right(c.telefone, 8)
         where c.status = 'enviado' and c.entrou_em is null
           -- coleta do dia seguinte ao convite ou depois (a coleta roda as 3h; no proprio dia a pessoa ja estava la)
           and g.primeiro_visto > (c.enviado_em at time zone 'America/Sao_Paulo')::date
         group by c.id) s
 where x.id = s.id;
