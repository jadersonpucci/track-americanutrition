-- 18/12/2026 · ImunoPet liquido na Serena alinhado ao rotulo novo ("Give 1 drop per kg of body weight per day, for pets
-- up to 15 kg. Do not exceed 15 drops per day."). Pedido do Jaderson ("Alinhar ImunoPet").
-- Antes: 1 gota/kg, max. 15 gotas POR DOSE, fase inicial de 7 dias 3x ao dia (ate 45 gotas/dia), manutencao 1x ao dia.
-- Agora: 1 gota/kg por dia, 1 vez ao dia, max. 15 gotas por dia, sem fase inicial; frasco ~600 gotas (40 dias a 15/dia).
-- Backups: base_treinamento_bak_20261218b e system_prompt_bak_20261218b. Cada trecho e conferido antes de trocar.
do $$ declare v text; o text[]; n text[]; begin
  select valor into v from serena_config where chave = 'base_treinamento';
  insert into serena_config (chave, valor) select 'base_treinamento_bak_20261218b', v
    where not exists (select 1 from serena_config where chave = 'base_treinamento_bak_20261218b');
  o := array[
    ' - Dose: 1 gota por kg do animal, máximo de 15 gotas por dose',
    ' - Fase inicial (7 dias): 3× ao dia',
    ' - Manutenção: 1× ao dia',
    '1 gota por kg do animal, máximo 15 gotas por dose. Fase inicial (7 dias): 3× ao dia. Manutenção: 1× ao dia.',
    ' Posologia: 1 gota/kg do animal (máx. 15 gotas/dose) · Fase inicial 7 dias: 3×/dia · Manutenção: 1×/dia.'];
  n := array[
    ' - Dose: 1 gota por kg do animal por dia, para pets de até 15 kg. Nunca passar de 15 gotas por dia (rótulo novo, 18/12/2026)',
    ' - Uma vez ao dia, todos os dias, de forma contínua. No líquido não existe mais fase inicial de 3× ao dia: o rótulo limita a 15 gotas por dia',
    ' - Pet acima de 15 kg: continua no máximo de 15 gotas por dia',
    '1 gota por kg do animal por dia (pets de até 15 kg), 1 vez ao dia, máximo 15 gotas por dia.',
    ' Posologia: 1 gota/kg do animal por dia, 1 vez ao dia (pets de até 15 kg; máx. 15 gotas por dia). Se o cliente falar em fase inicial de 3× ao dia, é a orientação antiga: siga o rótulo novo. O frasco tem cerca de 600 gotas: rende 40 dias no máximo de 15 gotas e mais em pets menores (600 ÷ peso em kg = dias).'];
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in v) = 0 then raise exception 'base_treinamento: trecho % nao encontrado', i; end if;
    v := replace(v, o[i], n[i]);
  end loop;
  update serena_config set valor = v where chave = 'base_treinamento';
end $$;
do $$ declare v text; o text[]; n text[]; begin
  select valor into v from serena_config where chave = 'system_prompt';
  insert into serena_config (chave, valor) select 'system_prompt_bak_20261218b', v
    where not exists (select 1 from serena_config where chave = 'system_prompt_bak_20261218b');
  o := array['- *ImunoPet* (líquido ou cápsulas): pode ser usado de forma contínua, como o ImunoFosfo. Depois da fase inicial de 7 dias, segue na manutenção sem prazo para parar.'];
  n := array['- *ImunoPet* (líquido ou cápsulas): pode ser usado de forma contínua, como o ImunoFosfo, sem prazo para parar. No líquido (rótulo novo, 18/12/2026): 1 gota por kg por dia, 1 vez ao dia, máximo 15 gotas por dia, sem fase inicial de 3× ao dia; o frasco rende 40 dias no máximo de 15 gotas e mais em pets menores (cerca de 600 gotas ÷ peso em kg).'];
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in v) = 0 then raise exception 'system_prompt: trecho % nao encontrado', i; end if;
    v := replace(v, o[i], n[i]);
  end loop;
  update serena_config set valor = v where chave = 'system_prompt';
end $$;
