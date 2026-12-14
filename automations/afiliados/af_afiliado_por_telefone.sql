-- Funcao af_afiliado_por_telefone (14/12/2026).
-- Caso AN-17284: a cliente abriu o site pelo link da Vivian (?d=PROMO5), tocou no botao do WhatsApp (clique NFCMUN em
-- wpp_cliques) e fechou com a Serena. O link de checkout da Serena abriu no navegador do WhatsApp, sem o cookie do
-- afiliado, e a venda ficou sem representante.
--
-- Dado um telefone (e a hora da compra), devolve o afiliado ativo do ultimo clique de afiliado que levou essa pessoa ao
-- WhatsApp dentro da janela de atribuicao (afiliado_config.janela_atribuicao_dias, hoje 30 dias). O elo e o codigo
-- [AN-XXXXXX] que o botao do site poe na primeira mensagem e o wpp_cliques.codigo daquele clique.
-- Devolve null quando nao ha clique de afiliado (refs internos como GRUPOS/AN nao casam com afiliado e sao ignorados).
-- com_desconto = o link de origem trazia o cupom (d= ou discount=), entao o link da Serena tambem leva o cupom.
-- Usado por: [Serena Tool] Gerar Checkout (no "Afiliado do cliente") e [Afiliados] Venda da Serena com afiliado do WhatsApp.

create or replace function public.af_afiliado_por_telefone(p_tel text, p_ate timestamptz default now())
returns jsonb
language sql stable
as $$
with cfg as (
  select coalesce((select janela_atribuicao_dias from afiliado_config where id = true), 30) as dias
), t as (
  select regexp_replace(coalesce(p_tel, ''), '\D', '', 'g') as d
), tels as (
  select d as tel from t where length(d) >= 10
  union select '55' || d from t where length(d) in (10, 11)
  union select left(d, 4) || substr(d, 6) from t where length(d) = 13
  union select left(d, 4) || '9' || substr(d, 5) from t where length(d) = 12
), ct as (
  select c.id from serena_contatos c
  where regexp_replace(coalesce(c.telefone, ''), '\D', '', 'g') in (select tel from tels)
), cods as (
  select distinct substring(m.texto from '\[AN-([A-Z0-9]{6})\]') as cod
  from serena_mensagens m, cfg
  where m.contato_id in (select id from ct) and m.papel = 'cliente'
    and m.criado_em <= p_ate + interval '5 minutes'
    and m.criado_em > p_ate - make_interval(days => cfg.dias)
    and m.texto like '%[AN-%'
), cl as (
  select w.codigo, w.criado_em, w.page_url,
         upper(coalesce(substring(w.page_url from '[?&]ref=([^&#]+)'), substring(w.page_url from '[?&]d=([^&#]+)'),
                        substring(w.page_url from '[?&]discount=([^&#]+)'))) as refc,
         substring(w.page_url from '[?&]bg_ref=([^&#]+)') as bgref,
         (w.page_url ~* '[?&](d|discount)=') as com_desconto
  from wpp_cliques w, cfg
  where (w.codigo in (select cod from cods where cod is not null)
         or regexp_replace(coalesce(w.telefone, ''), '\D', '', 'g') in (select tel from tels))
    and w.criado_em <= p_ate and w.criado_em > p_ate - make_interval(days => cfg.dias)
    and w.page_url ~* '[?&](ref|d|discount|bg_ref)='
)
select to_jsonb(x) from (
  select a.id as afiliado_id, a.nome, a.ref_code, a.cupom_code, cl.com_desconto, cl.codigo, cl.criado_em as clique_em, cl.page_url
  from cl
  join lateral (
    select * from afiliados a
    where a.status = 'active' and upper(coalesce(a.ref_code, '')) <> 'SERENA'
      and (upper(a.ref_code) = cl.refc or upper(a.cupom_code) = cl.refc or (cl.bgref is not null and a.bixgrow_ref = cl.bgref))
    limit 1
  ) a on true
  order by cl.criado_em desc
  limit 1
) x
$$;
