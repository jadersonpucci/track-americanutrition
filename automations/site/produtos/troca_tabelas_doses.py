"""16/12/2026 - troca as tabelas (secao id="facts") pelos rotulos oficiais V7
e alinha as doses do site ao que esta no rotulo.
Uso: python3 troca_tabelas_doses.py <dir_snippets_entrada> <dir_saida>
Cada par (antigo, novo) precisa existir (assert), senao o script para."""
import re,sys,os
IMG={'lp-imunofosfo':('tabela-imunofosfo-90.webp','Tabela nutricional do ImunoFosfo 90 cápsulas'),
 'lp-imunofosfo-kids':('tabela-imunofosfo-kids.webp','Tabela nutricional do ImunoFosfo Kids'),
 'lp-imunofosfo-liquid':('tabela-imunofosfo-liquid.webp','Tabela nutricional do ImunoFosfo Liquid'),
 'imunopet-lp':('tabela-imunopet-liquido.webp','Tabela do ImunoPet líquido'),
 'vitamins-minerals-lp':('tabela-vitamins-minerals.webp','Tabela nutricional Vitamins & Minerals Premium'),
 'propolis-extract-lp':('tabela-propolis-extract.webp','Tabela nutricional Propolis Extract'),
 'd3-k2a-lp':('tabela-d3-k2-a.webp','Tabela nutricional Vitamina D3 com K2 e A'),
 'life-hair-lp':('tabela-life-hair.webp','Tabela nutricional Life Hair Premium'),
 'lp-omega3':('tabela-omega3.webp','Tabela nutricional Omega 3'),
 'green-propolis-lp':('tabela-green-propolis.webp','Tabela nutricional Green Propolis Premium')}
TXT={
# Protocolo igual ao da Serena (base, 13/10): Reforco 7 dias QUANDO PRECISAR (nao e o inicio padrao),
# Manutencao = dose do dia a dia, Leve (= Preventiva da Serena). Jaderson, 16/12.
'lp-imunofosfo':[
 ('<h2 class="reveal">Um ritmo simples, em três fases.</h2>\n<p class="lead on-dark reveal d1">Um frasco leva você do início à rotina. Mantenha sempre ao menos três horas entre as doses.</p>',
  '<h2 class="reveal">Um ritmo para cada momento.</h2>\n<p class="lead on-dark reveal d1">A manutenção é a dose do dia a dia. O reforço entra por 7 dias, quando você precisa, e a fase leve acompanha a rotina. Mantenha sempre ao menos três horas entre as doses.</p>'),
 ('<span class="ph-lab">Fase 01</span><h3>Inicial</h3><p class="when">Primeiros 7 dias</p>','<span class="ph-lab">Quando precisar</span><h3>Reforço</h3><p class="when">7 dias, depois manutenção</p>'),
 ('<p class="note">Uma primeira semana para criar o hábito.</p>','<p class="note">Uma semana mais intensa, quando você precisa de um reforço. Depois, siga na manutenção.</p>'),
 ('<span class="ph-lab">Fase 02</span><h3>Manutenção</h3>','<span class="ph-lab">Dia a dia</span><h3>Manutenção</h3>'),
 ('<span class="ph-lab">Fase 03</span><h3>Leve</h3>','<span class="ph-lab">Rotina leve</span><h3>Leve</h3>')],
'lp-imunofosfo-liquid':[
 ('<h2 class="reveal">Um ritmo simples, em três fases.</h2>\n<p class="lead on-dark reveal d1">Um frasco leva você do início à rotina. Mantenha sempre ao menos três horas entre as doses.</p>',
  '<h2 class="reveal">Um ritmo para cada momento.</h2>\n<p class="lead on-dark reveal d1">A manutenção é a dose do dia a dia. O reforço entra por 7 dias, quando você precisa, e a fase leve acompanha a rotina. Mantenha sempre ao menos três horas entre as doses.</p>'),
 ('<span class="ph-lab">Fase 01</span><h3>Choque</h3><p class="when">Primeiros 7 dias</p>','<span class="ph-lab">Quando precisar</span><h3>Reforço</h3><p class="when">7 dias, depois manutenção</p>'),
 ('<p class="note">Uma primeira semana para criar o hábito.</p>','<p class="note">Uma semana mais intensa, quando você precisa de um reforço. Depois, siga na manutenção.</p>'),
 ('<span class="ph-lab">Fase 02</span><h3>Manutenção</h3><p class="when">Contínuo</p><div class="dose"><i></i><i></i><i></i></div><div class="cap">20 <small>gotas após refeições</small></div><p class="note">A dose do dia a dia, constante e simples.</p>',
  '<span class="ph-lab">Dia a dia</span><h3>Manutenção</h3><p class="when">Contínuo</p><div class="dose"><i></i><i></i><i></i></div><div class="cap">20 <small>gotas 3x ao dia</small></div><p class="note">A dose do dia a dia, após as principais refeições.</p>'),
 ('<span class="ph-lab">Fase 03</span><h3>Leve</h3>','<span class="ph-lab">Rotina leve</span><h3>Leve</h3>'),
 ('A recomendação padrão é de 20 gotas após as principais refeições, mantendo ao menos 3 horas entre as doses. Na primeira semana, pode-se usar 20 gotas a cada 3 horas. Cada frasco rende cerca de 10 dias.',
  'No dia a dia, a recomendação é de 20 gotas 3 vezes ao dia, após as principais refeições, mantendo ao menos 3 horas entre as doses. Quando precisar de reforço, use 20 gotas a cada 3 horas por 7 dias e depois volte à manutenção. Na manutenção, cada frasco rende cerca de 10 dias.')],
'vitamins-minerals-lp':[
 ('<h2 class="reveal">2 cápsulas. <span class="hl">Todo dia.</span></h2>','<h2 class="reveal">3 cápsulas. <span class="hl">Todo dia.</span></h2>'),
 ('Um frasco com 90 cápsulas acompanha você por cerca de 45 dias de suporte nutricional completo.','Um frasco com 90 cápsulas acompanha você por 30 dias de suporte nutricional completo.'),
 ('<span class="ph-lab">&#127869;&#65039; Almoço</span><h3>Na refeição principal</h3><p class="when">Junto da comida</p><div class="dose"><i></i></div><div class="cap">1 <small>cápsula</small></div>',
  '<span class="ph-lab">&#127869;&#65039; Refeições</span><h3>Almoço e jantar</h3><p class="when">Junto da comida</p><div class="dose"><i></i><i></i></div><div class="cap">2 <small>cápsulas</small></div>'),
 ('<div class="cap">45 <small>dias / frasco</small></div>','<div class="cap">30 <small>dias / frasco</small></div>'),
 ('A recomendação é de 2 cápsulas ao dia','A recomendação é de 3 cápsulas ao dia'),
 ('Cada frasco tem 90 cápsulas, cerca de 45 dias de uso.','Cada frasco tem 90 cápsulas, para 30 dias de uso.')],
'propolis-extract-lp':[
 ('<h2 class="reveal">1 a 2 capsulas. <span class="hl">','<h2 class="reveal">2 cápsulas. <span class="hl">'),
 ('Sem complicacao: 1 a 2 capsulas ao dia, de preferencia com as refeicoes.','Sem complicação: 2 cápsulas ao dia, de preferência com as refeições.'),
 ('<div class="dose"><i></i></div><div class="cap">1-2 <small>capsulas</small></div>','<div class="dose"><i></i><i></i></div><div class="cap">2 <small>cápsulas</small></div>'),
 ('1 a 2 cápsulas ao dia','2 cápsulas ao dia'),
 ('Uma a duas cápsulas por dia, com as refeições.','Duas cápsulas por dia, com as refeições.'),
 ('A sugestao de uso e de 1 a 2 capsulas ao dia, de preferencia com as refeicoes e com agua.','A sugestão de uso é de 2 cápsulas ao dia, de preferência com as refeições e com água.'),
 ('Extrato natural de própolis concentrado em cápsula. Veja o Propolis Extract de perto.','Extrato de própolis concentrado (650 mg por porção), com vitaminas A, C, D3, E, complexo B, zinco e selênio. Veja o que há em cada porção.'),
 ('<b><span data-count="100">0</span>%</b><span>Extrato de própolis</span>','<b><span data-count="650">0</span> mg</b><span>Extrato de própolis por porção</span>'),
 ('E um suplemento em capsulas com extrato natural de propolis concentrado.','É um suplemento em cápsulas com extrato de própolis concentrado, vitaminas e minerais.')],
'imunopet-lp':[
 ('No líquido: 1 gota por kg até 12kg; acima de 13kg, 12 gotas por dia.','No líquido: 1 gota por kg ao dia, para pets de até 15 kg. Não ultrapasse 15 gotas por dia.'),
 ('Para pets de pequeno a medio porte, 1 gota por kg ao dia, ate 12 kg. Para pets acima de 13 kg, 12 gotas por dia.','Dê 1 gota por kg de peso ao dia, para pets de até 15 kg. Não ultrapasse 15 gotas por dia.')],
}
# os snippets das LPs nao interpretam Liquid nesse trecho: usar URL absoluta do CDN
URL={
 "tabela-d3-k2-a.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-d3-k2-a.webp?v=1797443747",
 "tabela-green-propolis.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-green-propolis.webp?v=1797443750",
 "tabela-imunofosfo-90.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-imunofosfo-90.webp?v=1797443752",
 "tabela-imunofosfo-kids.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-imunofosfo-kids.webp?v=1797443755",
 "tabela-imunofosfo-liquid.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-imunofosfo-liquid.webp?v=1797443758",
 "tabela-imunofosfo-vegan.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-imunofosfo-vegan.webp?v=1797443761",
 "tabela-imunopet-liquido.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-imunopet-liquido.webp?v=1797443764",
 "tabela-life-hair.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-life-hair.webp?v=1797443767",
 "tabela-omega3.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-omega3.webp?v=1797443770",
 "tabela-propolis-extract.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-propolis-extract.webp?v=1797443773",
 "tabela-vitamins-minerals.webp": "https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/tabela-vitamins-minerals.webp?v=1797443775"
}
FACTS_IMG=re.compile(r'(id="facts".*?<img\b[^>]*?\balt=")[^"]*("[^>]*?\bsrc=")[^"]*(")',re.S)
def aplica(nome,s):
    arq,alt=IMG[nome]
    s,k=FACTS_IMG.subn(lambda m:m.group(1)+alt+m.group(2)+URL[arq]+m.group(3),s,count=1)
    assert k==1,(nome,'img')
    for a,b in TXT.get(nome,[]):
        assert a in s,(nome,a[:70]); s=s.replace(a,b)
    return s
if __name__=='__main__':
    ent,sai=sys.argv[1],sys.argv[2]; os.makedirs(sai,exist_ok=True)
    for n in IMG:
        s=open(f'{ent}/{n}.liquid').read(); t=aplica(n,s)
        open(f'{sai}/{n}.liquid','w').write(t); print(n,len(s),'->',len(t))
