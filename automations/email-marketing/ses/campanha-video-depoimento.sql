-- Video-depoimento (Jaderson, 24/12/2026: "nos grupos pode mandar hoje, e o email tambem, reforcando em alguns dias").
-- 7.9: qui 24/12 9h as 10h29; 7.10: dom 03/01 10h; 7.11: qui 28/01 10h. Chamar uma vez: select email_campanha_video();
-- Publico: inscrito que ja comprou, ultimo pedido ha 30 dias ou mais, sem quem recebeu o 8.12 antigo (oferta de 90).
-- Quem ja mandou o video e pulado na hora do envio (email_proximos). O email de Natal passa com 12 h de intervalo (nao 44 h).
-- Cancelar: update email_fila set status = 'pulado', motivo = 'campanha cancelada' where ref like 'video-depoimento%' and status = 'pendente';
create or replace function email_campanha_video() returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare n int; m int;
begin
  with r as (select b.email, row_number() over (order by b.ult desc, b.email) rn from email_natal_base() b
     where b.ult > '1900-01-02' and b.ult < now() - interval '30 days'
       and not exists (select 1 from email_fila f where f.email = b.email and f.slug = '8.12-video' and f.status = 'enviado')),
  ins as (insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select email, '7.9-video-depoimento', 'campanha', 'video-depoimento', email_dia(date '2026-12-24', 9) + (rn % 90) * interval '1 minute', 2 from r
    on conflict do nothing returning 1)
  select count(*) into n from ins;
  with x as (select email, row_number() over (order by email) rn from email_fila where ref = 'video-depoimento'),
  ins as (insert into email_fila (email, slug, fluxo, ref, enviar_em, prioridade)
    select x.email, d.slug, 'campanha', d.ref, email_dia(d.dia, 10) + (x.rn % 90) * interval '1 minute', 2 from x
      cross join (values ('7.10-video-reforco', 'video-depoimento-reforco', date '2027-01-03'), ('7.11-video-ultimos-dias', 'video-depoimento-ultimos', date '2027-01-28')) d(slug, ref, dia)
    on conflict do nothing returning 1)
  select count(*) into m from ins;
  update email_config set valor = (valor::jsonb || jsonb_build_object('2026-12-24', n + 800, '2027-01-03', n + 800, '2027-01-28', n + 800))::text where chave = 'envio_rampa';
  return jsonb_build_object('hoje', n, 'reforcos', m);
end $$;
revoke all on function email_campanha_video() from public, anon, authenticated;
