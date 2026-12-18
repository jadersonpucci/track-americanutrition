"""18/12/2026 - doses do site alinhadas aos rotulos novos (Liquid 2x ao dia, Kids a partir de 4 anos).
Decisoes do Jaderson: no Liquid a manutencao vira 20 gotas 2x ao dia e a fase Leve sai (era igual);
o reforco fica como estava; frasco rende ~15 dias. Kids a partir de 4 anos.
Uso: python3 doses_rotulo_novo_20261218.py <dir_snippets_entrada> <dir_saida>
Cada par (antigo, novo) precisa existir (assert), senao o script para."""
import sys, os
TXT = {
'lp-imunofosfo-liquid': [
 ('A manutenção é a dose do dia a dia. O reforço entra por 7 dias, quando você precisa, e a fase leve acompanha a rotina. Mantenha sempre ao menos três horas entre as doses.',
  'A manutenção é a dose do dia a dia. O reforço entra por 7 dias, quando você precisa. Mantenha sempre ao menos três horas entre as doses.'),
 ('<div class="phases">\n<div class="phase shock reveal"><span class="ph-lab">Quando precisar</span>',
  '<div class="phases duas">\n<div class="phase shock reveal"><span class="ph-lab">Quando precisar</span>'),
 ('<div class="dose"><i></i><i></i><i></i></div><div class="cap">20 <small>gotas 3x ao dia</small></div>',
  '<div class="dose"><i></i><i></i></div><div class="cap">20 <small>gotas 2x ao dia</small></div>'),
 ('\n<div class="phase reveal d2"><span class="ph-lab">Rotina leve</span><h3>Leve</h3><p class="when">Bem-estar diário</p><div class="dose"><i></i><i></i></div><div class="cap">20 <small>gotas 2x ao dia</small></div><p class="note">Um ritual diário simples para manter seu equilíbrio.</p></div>', ''),
 ('#anlp .phases{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}',
  '#anlp .phases{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}\n#anlp .phases.duas{grid-template-columns:repeat(2,1fr)}'),
 ('  #anlp .phases,#anlp .feats,#anlp .rev-grid{grid-template-columns:1fr}',
  '  #anlp .phases,#anlp .feats,#anlp .rev-grid{grid-template-columns:1fr}\n  #anlp .phases.duas{grid-template-columns:1fr}'),
 ('Cada frasco rende cerca de 10 dias de uso.', 'Cada frasco rende cerca de 15 dias de uso.'),
 ('~10 dias por frasco', '~15 dias por frasco'),
 ('No dia a dia, a recomendação é de 20 gotas 3 vezes ao dia', 'No dia a dia, a recomendação é de 20 gotas 2 vezes ao dia'),
 ('Na manutenção, cada frasco rende cerca de 10 dias.', 'Na manutenção, cada frasco rende cerca de 15 dias.'),
 ('dur:"Avulso · rende ~10 dias"', 'dur:"Avulso · rende ~15 dias"'),
 ('dur:"Kit Mensal · rende ~30 dias"', 'dur:"Kit 3 frascos · rende ~45 dias"'),
 ('dur:"Kit Trimestral · rende ~90 dias"', 'dur:"Kit 9 frascos · rende ~135 dias"'),   # antes do kit de 6, que passa a usar este texto
 ('dur:"Kit Bimestral · rende ~60 dias"', 'dur:"Kit Trimestral · rende ~90 dias"'),
 ("Cada frasco rende aproximadamente <b style='color:#07388E;font-weight:700'>10 dias</b> de uso.",
  "Cada frasco rende aproximadamente <b style='color:#07388E;font-weight:700'>15 dias</b> de uso."),
],
'lp-imunofosfo-kids': [
 ('a partir de 3 anos', 'a partir de 4 anos'),
 ('A partir de 3 anos', 'A partir de 4 anos'),
],
}
ent, sai = sys.argv[1], sys.argv[2]; os.makedirs(sai, exist_ok=True)
for nome, pares in TXT.items():
    s = open(os.path.join(ent, nome + '.liquid')).read()
    for a, b in pares:
        assert a in s, (nome, a[:70])
        # os kits trocam so a primeira ocorrencia, na ordem da lista (o kit de 6 passa a usar o texto antigo do de 9);
        # o resto troca tudo, inclusive o mapa de traducao no fim do snippet
        s = s.replace(a, b, 1) if a.startswith('dur:') else s.replace(a, b)
    for velho in ['3x ao dia', '3 vezes ao dia', '10 dias', 'Rotina leve', 'a partir de 3 anos', 'A partir de 3 anos']:
        if velho in s: print(nome, 'AINDA TEM:', velho, s.count(velho))
    open(os.path.join(sai, nome + '.liquid'), 'w').write(s)
    print(nome, 'ok', len(s))
