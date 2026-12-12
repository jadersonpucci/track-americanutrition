-- No "Amostra de Ontem" do [Serena] Auditoria Diaria + Lacunas (1oB1bJlRNnuIR97Z).
-- 05/12/2026: auditava 15 por dia no papel, mas so 1 a 5 gravavam (max_tokens 600 cortava o JSON). Agora a escolha
-- prioriza conversa com handoff no dia, assunto sensivel (reembolso, cancelamento, Procon...) e resposta marcada pela
-- regra "revisar:sem_consulta"; o resto e sorteado ate auditoria_pct % das conversas do dia (minimo auditoria_amostra,
-- maximo auditoria_max).
-- 12/12/2026: cfg.regras traz o system_prompt da Serena (com os adendos) para o auditor julgar pelas regras vigentes,
-- nao so pela base_treinamento (que nao tem os adendos e gerava falso positivo).
with cfg as (select coalesce((select valor from serena_config where chave = 'auditoria_ativa'), 'on') as ativa,
  coalesce((select valor from serena_config where chave = 'auditoria_amostra'), '15')::int as amostra,
  coalesce((select valor from serena_config where chave = 'auditoria_pct'), '10')::int as pct,
  coalesce((select valor from serena_config where chave = 'auditoria_max'), '40')::int as maximo,
  coalesce((select valor from serena_config where chave = 'auditoria_nota_alerta'), '6')::int as nota_alerta,
  coalesce((select valor from serena_config where chave = 'base_treinamento'), '') as base,
  coalesce((select valor from serena_config where chave = 'system_prompt'), '') as regras,
  coalesce((select valor from serena_config where chave = 'modelo'), 'claude-sonnet-5') as modelo),
dia as (select (now() at time zone 'America/Sao_Paulo')::date - 1 as d, ((now() at time zone 'America/Sao_Paulo')::date - 1)::timestamp at time zone 'America/Sao_Paulo' as ini, ((now() at time zone 'America/Sao_Paulo')::date)::timestamp at time zone 'America/Sao_Paulo' as fim),
cand as (select m.contato_id,
    count(*) filter (where m.papel = 'cliente') as n_cli,
    count(*) filter (where m.papel = 'serena' and coalesce(m.autor, '') not like 'transacional:%' and coalesce(m.autor, '') <> 'ack') as n_ser,
    bool_or(m.papel = 'serena' and coalesce(m.autor, '') like 'revisar:%') as revisar,
    bool_or(m.papel = 'cliente' and lower(coalesce(m.texto, '')) ~ '(reembols|estorn|cancel|devolu|procon|reclame|advogad|justi[cç]a|n[aã]o (recebi|chegou)|atras)') as sensivel
  from serena_mensagens m, dia where m.criado_em >= dia.ini and m.criado_em < dia.fim group by m.contato_id
  having count(*) filter (where m.papel = 'cliente') > 0 and count(*) filter (where m.papel = 'serena' and coalesce(m.autor, '') not like 'transacional:%' and coalesce(m.autor, '') <> 'ack') > 0),
sel as (select c.contato_id, ct.nome, ct.telefone from cand c join serena_contatos ct on ct.id = c.contato_id, cfg, dia
  where not exists (select 1 from serena_auditorias a where a.contato_id = c.contato_id and a.dia = dia.d)
    and not exists (select 1 from serena_wpp_bloqueados b where b.telefone = regexp_replace(coalesce(ct.telefone, ''), '\D', '', 'g'))
  order by (c.revisar or c.sensivel or exists (select 1 from serena_atribuicoes a where a.contato_id = c.contato_id and a.atribuido_em >= dia.ini and a.atribuido_em < dia.fim)) desc, random()
  limit (select least(cfg.maximo, greatest(cfg.amostra, ceil(cfg.pct / 100.0 * (select count(*) from cand))::int)) from cfg)),
conv as (select s.contato_id, s.nome, s.telefone, (select jsonb_agg(jsonb_build_object('p', x.papel, 't', left(x.texto, 700), 'a', x.autor, 'q', to_char(x.criado_em at time zone 'America/Sao_Paulo', 'HH24:MI')) order by x.criado_em) from (select * from serena_mensagens m, dia where m.contato_id = s.contato_id and m.criado_em >= dia.ini - interval '12 hours' and m.criado_em < dia.fim and m.texto is not null order by m.criado_em desc limit 40) x) as msgs from sel s)
select (select row_to_json(cfg) from cfg) as cfg, (select d from dia) as dia, coalesce((select jsonb_agg(row_to_json(conv)) from conv), '[]'::jsonb) as conversas, (select count(*) from cand)::int as total_conversas, coalesce((select jsonb_agg(jsonb_build_object('pergunta', l.pergunta, 'tema', l.tema, 'contato_id', l.contato_id, 'nome', (select nome from serena_contatos where id = l.contato_id)) order by l.criado_em desc) from (select * from serena_lacunas l, dia where l.criado_em >= dia.ini and l.criado_em < dia.fim order by l.criado_em desc limit 12) l), '[]'::jsonb) as lacunas, (select count(*) from serena_lacunas l, dia where l.criado_em >= dia.ini and l.criado_em < dia.fim)::int as lacunas_dia, (select count(*) from serena_lacunas where status = 'aberta')::int as lacunas_abertas, (select count(*) from serena_atribuicoes a, dia where a.atribuido_em >= dia.ini and a.atribuido_em < dia.fim and a.motivo in ('handoff', 'irritado'))::int as handoffs, (select count(*) from serena_trocas t, dia where t.criado_em >= dia.ini and t.criado_em < dia.fim)::int as trocas
