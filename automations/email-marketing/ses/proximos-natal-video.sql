-- Mudancas em email_proximos feitas em 24/12/2026 (aplicadas por replace na funcao do banco):
-- 1) intervalo: ref natal-2026 aceita 12 h desde o ultimo e-mail (marketing normal: 44 h), por causa do convite de video de 24/12;
-- 2) natal-2026 expira as 21h de 25/12 (o presente vale so nesse dia);
-- 3) convite e reforcos de video (ref video-depoimento%) e o 8.12 sao pulados para quem ja mandou video; quem recebeu o 7.9 nao recebe o 8.12;
-- 4) regra "5 e-mails sem abrir": o convite de video nao conta para o natal-2026 (sem isso, 2.328 clientes perderiam o de Natal).
-- Ensaio: natal 7.090 prontos e 2.261 pulados pela regra antiga (nao abriram nenhum dos ultimos 5 ou mais).
-- Os itens 1, 2 e 4 podem sair depois de 26/12.
select position('nao tira ninguem do Natal' in pg_get_functiondef('email_proximos(integer)'::regprocedure)) > 0 as aplicado;
