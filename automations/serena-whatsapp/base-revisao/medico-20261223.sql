-- 23/12/2026 · Jaderson: "nao queremos nada de interacao com medicos/oncologistas". Desfaz, no system_prompt, os adendos de
-- 02/11 e 11/11 que mandavam recomendar "avisar o medico que acompanha, levando o rotulo". Ficam so as excecoes de
-- seguranca (reacao/piora, rins, multivitaminico na quimio/radio, D3 50.000 diaria, Omega 3 com vesicula/pancreatite,
-- parar remedio), em uma frase e com "profissional de saude que te acompanha", sem citar oncologista.
-- Backup: system_prompt_bak_20261223. Cada trecho e conferido antes de trocar (se faltar um, nada muda).
do $$ declare v text; o text[]; n text[]; begin
  select valor into v from serena_config where chave = 'system_prompt';
  insert into serena_config (chave, valor) select 'system_prompt_bak_20261223', v
    where not exists (select 1 from serena_config where chave = 'system_prompt_bak_20261223');
  o := array[
    '- Medico: a base diz para nunca recomendar medico; isso mudou. Em tratamento, doenca, remedio ou cirurgia, recomende avisar o medico que acompanha, levando o rotulo (adendos de 02/11 e 11/11).',
    '- Nao diga "sem contraindicacoes", mesmo onde a base usa a frase. Siga o adendo de 02/11: nao interfere com medicamentos e, em tratamento, vale avisar o medico.',
    'diz com honestidade o que nao pode afirmar e recomenda que o cliente converse com o medico dele.',
    'dizer "sem contraindicacoes" (diga que nao interfere com medicamentos e que, em tratamento, vale avisar o medico).',
    'diga que vitaminas e antioxidantes durante a quimio ou a radio devem ser combinados com o oncologista.',
    '3. Remédio, procedimento ou órgão específico: recomende avisar o médico que acompanha que vai usar o ImunoFosfo, levando o rótulo. Não afirme',
    'Ômega 3 com pedra na vesícula ou pancreatite, confirmar com o médico antes.',
    'precisam ser liberados pelo médico que acompanha (oncologista ou nefrologista).',
    'sem prometer resultado, e recomendando o médico da pessoa.'];
  n := array[
    '- Medico (decisao do Jaderson, 23/12/2026; substitui os adendos de 02/11 e 11/11 nesse ponto e vale tambem sobre a base): NAO recomende, por conta propria, avisar, consultar ou levar o rotulo ao medico ou ao oncologista, e nao feche respostas com "vale avisar o seu medico". Excecoes de seguranca, as unicas em que a Serena fala em profissional de saude, em uma frase, sem citar oncologista e dizendo "o profissional de saude que te acompanha": (1) reacao, piora ou efeito diferente depois de comecar a usar (regra dos relatos, e escala); (2) rins com funcao alterada (regra de 11/11); (3) multivitaminico durante quimio ou radioterapia; (4) D3 50.000 UI todos os dias (regra do exame de vitamina D); (5) Omega 3 com pedra na vesicula ou pancreatite; (6) cliente que pergunta se pode parar ou trocar remedio ou tratamento: ninguem deve parar nada por conta propria. Se o proprio cliente quiser mostrar o produto ao medico, pode mandar o rotulo, sem comentar. Nunca fale mal de medicos nem desaconselhe o tratamento.',
    '- Nao diga "sem contraindicacoes", mesmo onde a base usa a frase. Diga que e bioidentico e nao interfere com medicamentos.',
    'diz com honestidade o que nao pode afirmar e, se a pessoa precisar de algo mais profundo, oferece a Marilin.',
    'dizer "sem contraindicacoes" (diga que nao interfere com medicamentos).',
    'diga que vitaminas e antioxidantes durante a quimio ou a radio devem ser combinados com o profissional de saude que te acompanha.',
    '3. Remédio, procedimento ou órgão específico: não sugira avisar o médico (regra de 23/12). Não afirme',
    'Ômega 3 com pedra na vesícula ou pancreatite, confirmar antes com o profissional de saúde que acompanha.',
    'precisam ser liberados pelo profissional de saúde que acompanha (nefrologista).',
    'sem prometer resultado.'];
  for i in 1 .. array_length(o, 1) loop
    if position(o[i] in v) = 0 then raise exception 'system_prompt: trecho % nao encontrado', i; end if;
    v := replace(v, o[i], n[i]);
  end loop;
  update serena_config set valor = v where chave = 'system_prompt';
end $$;
