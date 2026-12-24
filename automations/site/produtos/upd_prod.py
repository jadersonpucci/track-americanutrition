import json,re,subprocess
def body(id): return json.load(open(f'produtos/p_{id}.json'))['dados']['product']['body_html'].replace('\xa0',' ')
def rep(s,pairs):
    for a,b in pairs:
        assert a in s, (a[:60])
        s=s.replace(a,b)
    return s
U={}
# ImunoFosfo: so SEO
U[7783594754220]={'seo':'ImunoFosfo: fosfoetanolamina sintética bioidêntica original, em cápsulas de alta pureza, produzida nos EUA com laudo de pureza em cada lote.'}
# Liquid
U[8006262554796]={'body':rep(body(8006262554796),[
 ('ideal para quem busca praticidade e eficácia no cuidado com a saúde e o fortalecimento do organismo','ideal para quem busca praticidade na rotina de suplementação'),
 ('credenciado pelo FDA','com certificação GMP'),
 ('Sua fórmula exclusiva foi pensada para auxiliar na manutenção da imunidade, no equilíbrio do corpo e na melhora da disposição diária. A versão líquida facilita a absorção dos nutrientes','Sua fórmula traz a fosfoetanolamina sintética bioidêntica em gotas. A versão líquida é de absorção rápida'),
 ('Suporte à imunidade e ao bem-estar geral','Fosfoetanolamina sintética bioidêntica em gotas'),
 ('Fórmula segura, sem efeitos colaterais','Laudo de pureza em cada lote')]),
 'seo':'ImunoFosfo Liquid: a fosfoetanolamina sintética bioidêntica em gotas, prática e de alta pureza, produzida nos EUA com laudo por lote.'}
# ImunoPet
b=body(8010079666348)
b=re.sub(r'<p class="p1"><strong>Suporte ao Sistema Imunológico:</strong></p>\s*<p class="p1">.*?</p>\s*','',b,flags=re.S)
b=re.sub(r'<p class="p1"><strong>Ação Antitumoral:</strong></p>\s*<p class="p1">.*?</p>\s*','',b,flags=re.S)
b=re.sub(r'<p class="p1"><strong>Ação Antioxidante:</strong></p>\s*<p class="p1">.*?</p>\s*','',b,flags=re.S)
b=re.sub(r'(<p class="p1"><strong>Melhoria da Qualidade de Vida:</strong></p>\s*<p class="p1">).*?(</p>)',r'\1Muitos tutores incluem o ImunoPet na rotina dos seus pets em busca de mais disposição e bem-estar, especialmente nos pets mais velhos.\2',b,flags=re.S)
b=rep(b,[('<strong>Melhoria da Qualidade de Vida:</strong>','<strong>Vitalidade no dia a dia:</strong>'),
 ('desenvolvido com base em pesquisas inovadoras para apoiar a saúde e o bem-estar dos seus animais de estimação.<br>Este produto surgiu da necessidade constante de encontrar novos métodos para melhorar a saúde e o bem-estar dos nossos companheiros de quatro patas.','à base de fosfoetanolamina, pensado para fazer parte da rotina de cuidados de cães e gatos.'),
 ('O ImunoPet é um composto estudado por suas potenciais propriedades de suporte celular e pode ser uma adição valiosa à rotina de cuidados com a saúde do seu pet.','Prático, em gotas, e fácil de incluir no dia a dia do seu pet.'),
 (', maximizando os benefícios potenciais do suplemento',''),
 ('Este produto não substitui tratamentos convencionais. A eficácia da fosfoetanolamina para o tratamento de condições específicas ainda está em estudo e seu uso deve ser supervisionado por um profissional de saúde animal.','Este produto é um suplemento de uso veterinário e não substitui o acompanhamento do médico-veterinário.')])
assert 'ntitumoral' not in b and 'câncer' not in b.lower() and 'cancer' not in b.lower()
U[8010079666348]={'body':b}
# Kids
U[8032438190252]={'body':'''<p class="p1">Quando é com nossos filhos, cada decisão importa.</p>
<p class="p1">A infância é uma fase de crescimento e descobertas, e é nesse período que cada cuidado da rotina faz diferença.</p>
<p class="p1">O <b>ImunoFosfo Kids</b> foi desenvolvido especialmente para o público infantil: a fosfoetanolamina sintética bioidêntica em gotas, com sabor tangerina.</p>
<h2><b>🧬 O que é o ImunoFosfo Kids</b></h2>
<p class="p1">A fosfoetanolamina é uma molécula que o próprio corpo produz e que faz parte das membranas das células. O ImunoFosfo Kids entrega essa molécula na forma bioidêntica e pura, em dose pensada para crianças.</p>
<p class="p1">✔ Fosfoetanolamina sintética bioidêntica</p>
<p class="p1">✔ Gotas com sabor tangerina</p>
<p class="p1">✔ Para crianças a partir de 3 anos</p>
<p class="p1">✔ Fácil de dar no dia a dia</p>
<h2><b>🛡 Diferenciais da America Nutrition</b></h2>
<p class="p1">🔬 Produzido nos Estados Unidos, com certificação GMP</p>
<p class="p1">🧬 Fosfoetanolamina sintética bioidêntica</p>
<p class="p1">🌎 Transparência total na fabricação</p>
<p class="p1">📋 Laudo de pureza em cada lote</p>
<p class="p1">🍊 Sabor tangerina que as crianças aceitam bem</p>
<h2><b>👶 Para famílias que:</b></h2>
<p class="p1">• Querem incluir a suplementação na rotina dos filhos</p>
<p class="p1">• Preferem gotas a cápsulas</p>
<p class="p1">• Buscam um produto puro, com laudo por lote</p>
<p class="p1">Antes de começar, converse com o pediatra da criança.</p>
<h2><b>💧 Versão líquida</b></h2>
<p class="p1">O ImunoFosfo Kids é apresentado em versão líquida, facilitando a administração e permitindo ajuste preciso de dosagem para crianças.</p>''',
 'title':'ImunoFosfo Kids | Fosfoetanolamina em gotas para crianças',
 'seo':'ImunoFosfo Kids: fosfoetanolamina sintética bioidêntica em gotas com sabor tangerina, para crianças a partir de 3 anos. Produzido nos EUA com laudo por lote.'}
# Omega
U[8072342470828]={'seo':'Ômega 3 ultra puro, com alta concentração de EPA e DHA e selo MEG-3. Auxilia na manutenção de níveis saudáveis de triglicerídeos, com alimentação equilibrada.'}
# Propolis Extract
U[8072351023276]={'seo':'Propolis Extract em cápsulas: extrato de própolis concentrado, rico em flavonoides, de alta pureza. Produzido nos EUA. Sem sabor residual.'}
# Green Propolis
U[8104946172076]={'body':rep(body(8104946172076),[
 ('Ideal para quem deseja fortalecer o sistema imunológico, promover o equilíbrio do organismo e cuidar da saúde de forma prática e segura, sem abrir mão da eficácia.','Ideal para quem quer incluir a própolis verde na rotina de forma prática, com vitaminas e minerais que auxiliam no funcionamento do sistema imune.'),
 ('oferecendo todos os benefícios da própolis verde','oferecendo a própolis verde'),
 ('Enriquecido com Vitaminas C, E e B12 – essenciais para imunidade, energia e proteção antioxidante','Enriquecido com vitaminas C, E e B12'),
 ('Suporte ao equilíbrio do organismo e bem-estar geral','Para a sua rotina de bem-estar'),
 ('Alternativa natural, segura e livre de efeitos colaterais','Ingrediente natural, selecionado com rigor')])}
# Creatina
U[8198421414060]={'body':'''<p><strong>Creatina Ultra Micronizada America Nutrition</strong></p>
<p>Creatina em pó ultra micronizada, de alta pureza, para quem treina e quer mais desempenho em qualquer idade.</p>
<p><strong>Por que escolher a Creatina Ultra Micronizada America Nutrition?</strong></p>
<ul>
<li><p><strong>Desempenho nos treinos:</strong> a creatina auxilia no aumento do desempenho físico durante exercícios repetidos de alta intensidade e curta duração.</p></li>
<li><p><strong>Ultra micronizada:</strong> dissolve com facilidade, sem grumos, em água, suco ou shake.</p></li>
<li><p><strong>Pureza e qualidade:</strong> produzida com rigorosos padrões de qualidade.</p></li>
<li><p><strong>Para todas as idades:</strong> uma aliada da rotina de exercícios de adultos e pessoas maduras.</p></li>
</ul>
<p>A creatina é um suplemento alimentar e não substitui uma alimentação equilibrada. Seu consumo deve estar associado à prática de exercícios físicos.</p>''',
 'seo':'Creatina ultra micronizada pura e de alta qualidade, para força e desempenho nos treinos em qualquer idade. Produzida nos EUA.'}
# Life Gummy
U[8206046658732]={'title':'Life Gummy - Creatina em Gomas | Prática e Saborosa','seo':'A creatina em gomas da America Nutrition: prática, saborosa e fácil de levar, para a sua rotina de treinos.'}
# V&M
U[8317494558892]={'body':rep(body(8317494558892),[
 ('moderna e realmente eficaz','moderna e de alta qualidade'),
 (', com resultados perceptíveis',''),
 ('O uso consistente tende a proporcionar melhorias notáveis na energia, disposição e bem-estar geral. Cada organismo responde em seu próprio ritmo, mas a regularidade no consumo é fundamental para melhor aproveitamento.','Cada organismo responde em seu próprio ritmo. A regularidade no consumo diário é o que faz a diferença.'),
 ('A fórmula foi pensada para corrigir as necessidades mais comuns da população','A fórmula foi pensada para completar a ingestão de nutrientes')]),
 'seo':'Multivitamínico com vitaminas e minerais essenciais para energia, equilíbrio da imunidade e nutrição completa, em uma fórmula diária.'}
# Life Hair
U[8359840153772]={'body':'<p>Nossa fórmula reúne biotina, vitaminas e minerais que participam da nutrição de cabelos, unhas e pele. Com nano tecnologia, o Life Hair completa a sua rotina de beleza, de dentro para fora.</p>',
 'seo':'Life Hair: biotina, vitaminas e minerais em nano tecnologia para a nutrição de cabelos, unhas e pele. Suplemento diário da America Nutrition.'}
for id,u in U.items():
    p={'id':id}
    if 'body' in u: p['body_html']=u['body']
    if 'seo' in u: p['metafields_global_description_tag']=u['seo']
    if 'title' in u: p['metafields_global_title_tag']=u['title']
    pay={'acao':'atualizar_pedido','endpoint':f'products/{id}.json','metodo':'PUT','payload':{'product':p}}
    r=subprocess.run(['curl','-s','-X','POST','https://n8n.americanutrition.com/webhook/shopify-admin','-H','content-type: application/json','--data-binary',json.dumps(pay,ensure_ascii=False)],capture_output=True,text=True)
    try:
        d=json.loads(r.stdout); pr=(d.get('dados') or {}).get('product') or {}
        print(id, pr.get('title'), pr.get('updated_at') or str(d)[:200])
    except Exception as e: print(id,'ERRO',r.stdout[:200])
