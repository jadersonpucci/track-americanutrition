-- 18/12/2026 · Doses e composicao da Serena alinhadas aos rotulos novos (design/rotulos-v7/oficiais/AUDITORIA_2026-12-18.md).
-- Decisoes do Jaderson: Liquid 20 gotas 2x ao dia (niacina 33,6 mg/dia, abaixo do limite de 35 mg); a Preventiva do Liquid
-- deixa de ser fase a parte; o reforco do Liquid fica como estava; Kids a partir de 4 anos; abaixo de 4 anos so a capsula
-- aberta, com o pediatra. Composicao do Liquid, Kids e ImunoPet liquido pelas tabelas novas (zinco so do complexo).
-- Cada chave ganha backup <chave>_bak_20261218 e cada trecho e conferido antes de trocar (se faltar um, nada muda).
do $$ declare v text; o text[]; n text[]; begin
  select valor into v from serena_config where chave = 'base_treinamento';
  insert into serena_config (chave, valor) select 'base_treinamento_bak_20261218', v
    where not exists (select 1 from serena_config where chave = 'base_treinamento_bak_20261218');
  o := array[
    ' - ImunoFosfo Liquid: fosfoetanolamina 500mg por porção (1ml / 20 gotas), com B3, B12 e zinco. Zero calorias, gordura e sódio',
    ' - ImunoFosfo Kids: fosfoetanolamina com B3, B12 e zinco, formato líquido (1ml / 20 gotas)',
    'Líquida (fosfoetanolamina 500mg, B3, B12, zinco)',
    '(3+ anos com versão Kids)',
    ' Após tratamento inicial · 20 gotas, 3× ao dia, após cada refeição principal' || chr(10) || ' Fase Preventiva' || chr(10) || ' 40 gotas/dia, divididas em 2 doses de 20 gotas cada',
    'Duração do frasco: ~10 dias na posologia padrão (20 gotas 3× ao dia).',
    ' - 1 a 5 anos: 1 cápsula ao dia (pode ser aberta e dissolvida em líquido)',
    ' - 1 a 5 anos: 10 gotas ao dia',
    ' - A partir de 3 anos',
    'Imunidade baixa em crianças (3+ anos)',
    'Duração: ~10 dias na posologia padrão (20 gotas 3×/dia).',
    '*Protocolo Preventivo:* 40 gotas/dia divididas em 2 doses' || chr(10) || '*Manutenção:* 20 gotas 3x ao dia (após refeições)',
    '_o frasco rende ~10 dias na manutenção_',
    'blend de fosfoetanolamina 500mg, rende 30 porções. Zero calorias, zero gordura, zero sódio. Vitamina B3 12mg (75% VD), Vitamina B12 3,6mcg (100% VD), Zinco 14mg (200% VD). Selo FDA, GMP, feito nos EUA.',
    'Versão líquida tangerina para crianças a partir de 3 anos.',
    'blend exclusivo com fosfoetanolamina 500mg, Vitamina B3 e Vitamina B12. Porção de 1ml (20 gotas), rende 30 porções. Zero calorias, zero gordura, zero sódio. Vitamina B3 12mg (75% VD), Vitamina B12 3,6mcg (100% VD), Zinco 14mg (200% VD).',
    'blend de fosfoetanolamina 500mg, porção de 1ml (20 gotas), rende 30 porções. Zero calorias, zero gordura, zero sódio. Vitamina B3 12mg (75% VD), Vitamina B12 3,6mcg (100% VD), Zinco 14mg (200% VD).'];
  n := array[
    ' - ImunoFosfo Liquid: complexo de fosfoetanolamina 700mg por porção (1ml / 20 gotas), com B3 (niacinamida), B12 (metilcobalamina) e cálcio, fósforo e zinco do próprio complexo. Zero calorias, gordura e sódio',
    ' - ImunoFosfo Kids: complexo de fosfoetanolamina 500mg com B3 (niacinamida), B12 (metilcobalamina) e cálcio, fósforo e zinco do próprio complexo, formato líquido (1ml / 20 gotas), a partir de 4 anos',
    'Líquida (complexo de fosfoetanolamina 500mg, B3, B12 e cálcio, fósforo e zinco do complexo)',
    '(a partir de 4 anos com a versão Kids)',
    ' Após tratamento inicial · 20 gotas, 2× ao dia, após as principais refeições (dose do rótulo novo, 18/12/2026)' || chr(10) || ' No Liquid não existe mais fase Preventiva à parte: as antigas 40 gotas/dia em 2 doses são a própria manutenção.',
    'Duração do frasco: ~15 dias na posologia padrão (20 gotas 2× ao dia). Se o cliente disser que o frasco dele diz 3 vezes ao dia (rótulo antigo), oriente 2 vezes ao dia, que é a recomendação atual.',
    ' - 1 a 5 anos: 1 cápsula ao dia (pode ser aberta e dissolvida em líquido). Abaixo de 4 anos, só a cápsula aberta e com orientação do pediatra: o Kids e o Liquid são a partir de 4 anos.',
    ' - Menores de 4 anos: não usar o Liquid (usar a cápsula aberta, com orientação do pediatra)' || chr(10) || '' || chr(10) || ' - 4 a 5 anos: 10 gotas ao dia',
    ' - A partir de 4 anos (rótulo novo; se o frasco do cliente disser 3 anos, é o rótulo antigo)',
    'Imunidade baixa em crianças (4+ anos)',
    'Duração: ~15 dias na posologia padrão (20 gotas 2×/dia).',
    '*Uso diário:* 20 gotas 2x ao dia (após as principais refeições)',
    '_o frasco rende ~15 dias no uso diário_',
    'complexo de fosfoetanolamina 700mg (no rótulo em inglês: 2-Aminoethyl Phosphate Complex), rende 30 porções. Zero calorias, zero gordura, zero sódio. Vitamina B3 (niacinamida) 16,8mg (105% VD), Vitamina B12 (metilcobalamina) 5mcg (208% VD), Cálcio 101mg (8% VD), Fósforo 97mg (8% VD), Zinco 1mg (9% VD); cálcio, fósforo e zinco vêm do próprio complexo. Fabricado nos EUA, com certificação GMP.',
    'Versão líquida tangerina para crianças a partir de 4 anos.',
    'complexo de fosfoetanolamina 500mg (no rótulo: 2-Aminoethyl Phosphate Complex), Vitamina B3 e Vitamina B12. Porção de 1ml (20 gotas), rende 30 porções. Zero calorias, zero gordura, zero sódio. Vitamina B3 (niacinamida) 12mg (75% VD), Vitamina B12 (metilcobalamina) 3,6mcg (150% VD), Cálcio 72mg (6% VD), Fósforo 69mg (6% VD), Zinco 0,7mg (6% VD); cálcio, fósforo e zinco vêm do próprio complexo.',
    'complexo de fosfoetanolamina 500mg, porção de 1ml (20 gotas), rende 30 porções. Zero calorias, zero gordura, zero sódio. Vitamina B3 (niacinamida) 12mg, Vitamina B12 (metilcobalamina) 3,6mcg, Cálcio 72mg, Fósforo 69mg e Zinco 0,7mg do próprio complexo. Por ser de uso animal, o rótulo não traz % de valor diário.'];
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in v) = 0 then raise exception 'base_treinamento: trecho % nao encontrado', i; end if;
    v := replace(v, o[i], n[i]);
  end loop;
  update serena_config set valor = v where chave = 'base_treinamento';
end $$;
do $$ declare v text; o text[]; n text[]; begin
  select valor into v from serena_config where chave = 'system_prompt';
  insert into serena_config (chave, valor) select 'system_prompt_bak_20261218', v
    where not exists (select 1 from serena_config where chave = 'system_prompt_bak_20261218');
  o := array[
    '- ImunoFosfo Liquid: 30 porcoes de 1ml; na manutencao (20 gotas 3x ao dia) rende cerca de 10 dias.',
    '- ImunoFosfo Kids: 30 porcoes de 1ml; 10 gotas de manha + 10 a noite = 1ml/dia = 30 dias.',
    'Posologia do Liquid: Manutenção 20 gotas, 3 vezes ao dia, após as refeições principais; Preventiva 40 gotas por dia em 2 doses. Não afirme que é sublingual nem que precisa diluir. Contas prontas: o frasco dura cerca de 10 dias na Manutenção, então 3 meses são 9 frascos (Kit 9, R$ 864,00).'];
  n := array[
    '- ImunoFosfo Liquid: 30 porcoes de 1ml; na manutencao (20 gotas 2x ao dia) rende cerca de 15 dias, entao sao 2 frascos por mes.',
    '- ImunoFosfo Kids: 30 porcoes de 1ml; 10 gotas de manha + 10 a noite = 1ml/dia = 30 dias. A partir de 4 anos; abaixo de 4 anos, so a capsula do ImunoFosfo aberta, com orientacao do pediatra.',
    'Posologia do Liquid (rótulo novo, 18/12/2026): Manutenção 20 gotas, 2 vezes ao dia, após as refeições principais. É a dose do dia a dia; a antiga Preventiva (40 gotas por dia em 2 doses) é a mesma coisa e deixou de ser uma fase à parte. O reforço continua igual (20 gotas a cada 3h por 7 dias, depois manutenção). Se o cliente disser que o frasco dele diz 3 vezes ao dia, é o rótulo antigo: oriente 2 vezes ao dia, a recomendação atual. Não afirme que é sublingual nem que precisa diluir. Contas prontas: o frasco dura cerca de 15 dias na Manutenção, então 3 meses são 6 frascos (Kit 6, R$ 617,00).'];
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in v) = 0 then raise exception 'system_prompt: trecho % nao encontrado', i; end if;
    v := replace(v, o[i], n[i]);
  end loop;
  update serena_config set valor = v where chave = 'system_prompt';
end $$;
do $$ declare v text; o text[]; n text[]; begin
  select valor into v from serena_config where chave = 'documentos';
  insert into serena_config (chave, valor) select 'documentos_bak_20261218', v
    where not exists (select 1 from serena_config where chave = 'documentos_bak_20261218');
  o := array[
    'ImunoFosfo Kids · em gotas, a partir de 3 anos'];
  n := array[
    'ImunoFosfo Kids · em gotas, a partir de 4 anos'];
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in v) = 0 then raise exception 'documentos: trecho % nao encontrado', i; end if;
    v := replace(v, o[i], n[i]);
  end loop;
  update serena_config set valor = v where chave = 'documentos';
end $$;
