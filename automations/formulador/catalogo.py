import json
shop={x['handle']:x for x in json.load(open('produtos-shopify.json'))}
def price(title_part, var=None):
    for x in shop.values():
        if title_part.lower() in x['title'].lower():
            vs=x['variants']['nodes']
            if var:
                vs=[v for v in vs if var.lower() in v['title'].lower()]
            return float(vs[0]['price'])
    raise Exception(title_part)
FOSFO_IMF="celulose microcristalina (INS 460i), dióxido de silício (<1%); cápsula de gelatina farmacêutica, água purificada e corante. Versão vegana: cápsula de HPMC, sem gelatina, sem corante e sem dióxido de titânio."
LIQ=[("fosfo",500),("b3",12),("b12",3.6),("zn",14)]
P=[
 dict(id="imunofosfo",nome="ImunoFosfo",linha="ImunoFosfo",publico="adulto",un="cápsula",porcao=1,
  frascos=[("42 cápsulas",42,price("ImunoFosfo","42")),("60 cápsulas",60,price("ImunoFosfo","60 Caps")),("90 cápsulas",90,price("ImunoFosfo","Tradicionais / 90")),("Plus 180 cápsulas",180,price("ImunoFosfo","180")),("Vegano 90 cápsulas",90,price("ImunoFosfo","Veganas"))],
  frasco=2,nut=[("fosfo",650)],ing="Fosfoetanolamina sintética bioidêntica ultra-micronizada. Outros: "+FOSFO_IMF,
  uso="Choque (7 dias): 6 cápsulas/dia · Manutenção: 3/dia · Preventiva: 2/dia. Intervalo mínimo de 3 h entre cápsulas.",notas=[]),
 dict(id="imunofosfo-liquid",nome="ImunoFosfo Liquid",linha="ImunoFosfo",publico="adulto",un="gota",porcao=20,
  frascos=[("Frasco 30 ml (600 gotas)",600,price("ImunoFosfo Liquid"))],frasco=0,nut=LIQ,
  ing="Blend de fosfoetanolamina sintética bioidêntica, vitamina B3, vitamina B12 e zinco. Porção 1 ml = 20 gotas. Zero calorias, gordura e sódio.",
  uso="Preventivo: 40 gotas/dia em 2 tomadas · Manutenção: 20 gotas 3x ao dia, após refeições.",notas=[]),
 dict(id="imunofosfo-kids",nome="ImunoFosfo Kids",linha="ImunoFosfo",publico="infantil",un="gota",porcao=20,
  frascos=[("Frasco 30 ml (600 gotas)",600,price("ImunoFosfo Kids"))],frasco=0,nut=LIQ,
  ing="Blend com fosfoetanolamina, vitamina B3, vitamina B12 e zinco. Sabor tangerina. Porção 1 ml = 20 gotas.",
  uso="A partir de 3 anos: 10 gotas de manhã + 10 gotas à noite. Sem fase de choque.",notas=[]),
 dict(id="imunofosfo-diabetes",nome="ImunoFosfo Diabetes",linha="ImunoFosfo",publico="adulto",un="cápsula",porcao=2,
  frascos=[("60 cápsulas",60,price("ImunoFosfo Diabetes"))],frasco=0,nut=[("fosfo",350),("si",50),("moringa",100),("cr",35)],
  ing="Fosfoetanolamina sintética bioidêntica, silício, moringa e crômio. Blend de 500 mg por cápsula.",
  uso="2 cápsulas/dia (manhã e noite), intervalo mínimo de 3 h, após as refeições.",notas=[]),
 dict(id="imunopet-liquido",nome="ImunoPet Líquido",linha="Pet",publico="pet",un="gota",porcao=20,
  frascos=[("Frasco 30 ml (600 gotas)",600,price("ImunoPet","Líquida"))],frasco=0,nut=LIQ,
  ing="Blend de fosfoetanolamina, vitamina B3, vitamina B12 e zinco. Porção 1 ml = 20 gotas.",
  uso="1 gota por kg (máx. 15 gotas por tomada). Fase inicial 7 dias: 3x ao dia · Manutenção: 1x ao dia.",
  notas=["A página da loja diz máximo de 12 gotas (acima de 13 kg); a base da Serena diz 15. Vale unificar."]),
 dict(id="imunopet-capsulas",nome="ImunoPet Cápsulas",linha="Pet",publico="pet",un="cápsula",porcao=2,
  frascos=[("60 cápsulas",60,price("ImunoPet","60"))],frasco=0,nut=[("fosfo",915),("b3",15),("b12",150),("zn",20)],
  ing="Fosfoetanolamina, vitamina B3 (niacinamida), vitamina B12, zinco (sulfato de zinco). Dosagens próprias, diferentes da versão líquida.",
  uso="Conforme peso do animal e orientação veterinária.",notas=[]),
 dict(id="imunofosfo-healing",nome="ImunoFosfo Healing (spray)",linha="ImunoFosfo",publico="adulto",un="aplicação",porcao=1,topico=True,
  frascos=[("1 spray",1,price("ImunoFosfo Healing"))],frasco=0,nut=[],
  ing="Uso tópico. Composição quantitativa não cadastrada na base.",
  uso="Aplicar 2 a 3x ao dia sobre a área limpa (feridas abertas, fechadas, cicatrizes, hematomas).",notas=["Produto tópico: não entra na soma de nutrientes."]),
 dict(id="vitaminas-minerais",nome="Vitamins & Minerals Premium",linha="Vitaminas",publico="adulto",un="cápsula",porcao=3,
  frascos=[("90 cápsulas",90,price("Vitamins & Minerals"))],frasco=0,
  nut=[("vitA",155),("vitC",40),("vitD",3.3),("vitE",6.7),("b1",0.93),("b2",1.1),("b3",12),("b6",1.3),("b12",2.0),("b9",132),("b7",30),("b5",4.0),("ca",564),("fe",9.2),("i",100),("mg",200),("zn",7),("se",34),("cu",900),("mn",2.2),("cr",35),("mo",45)],
  ing="Complexo com 12 vitaminas e 10 minerais por porção de 3 cápsulas.",uso="3 cápsulas/dia. Produto principal para anemia e carências gerais.",
  notas=["Rótulo em inglês traz vitamina A, D e B12 em \"mg\"; pelo %VD são microgramas (mcg), como está aqui."]),
 dict(id="omega-3",nome="Ômega 3 Ultra Pure + Vit. E",linha="Vitaminas",publico="adulto",un="cápsula",porcao=2,
  frascos=[("60 cápsulas softgel",60,price("Omega 3"))],frasco=0,nut=[("oleo",2000),("epa",540),("dha",360),("vitE",10)],
  ing="Óleo de peixe ultra puro (1000 mg por cápsula), selo MEG-3, com vitamina E. Contém peixe.",uso="2 cápsulas/dia com as refeições. Sinergia com o ImunoFosfo.",
  notas=["Rótulo traz vitamina E \"10 g\"; pelo %VD (67%) são 10 mg."]),
 dict(id="green-propolis",nome="Green Propolis Premium",linha="Própolis",publico="adulto",un="cápsula",porcao=2,
  frascos=[("60 cápsulas",60,price("Green Propolis"))],frasco=0,nut=[("propolis",450),("fenolicos",10),("vitC",200),("vitE",10),("b2",1.5),("se",34),("zn",7)],
  ing="Extrato seco de própolis verde (rico em artepilina C), vitamina C (ácido ascórbico), vitamina E, bisglicinato de zinco, riboflavina (B2), selenito de sódio; cápsula de gelatina e glicerina.",
  uso="2 cápsulas/dia.",notas=["Rótulo traz vitamina E \"10 g\" e selênio \"34 mg\"; pelo %VD são 10 mg e 34 mcg."]),
 dict(id="propolis-extract",nome="Propolis Extract",linha="Própolis",publico="adulto",un="cápsula",porcao=2,
  frascos=[("60 cápsulas",60,price("Propolis Extract"))],frasco=0,
  nut=[("propolis",650),("fenolicos",100),("vitA",600),("vitC",90),("vitD",50),("vitE",5),("b1",1.2),("b2",1.3),("b3",8),("b5",2.5),("b6",1.3),("b7",30),("b9",240),("b12",2.4),("zn",7),("se",34)],
  ing="Extrato de própolis (isoflavonoides) com complexo B, vitaminas A, C, D, E, zinco e selênio.",uso="2 cápsulas/dia.",
  notas=["Rótulo traz vitamina D \"50 mg\" e selênio \"34 mg\"; pelo %VD são 50 mcg (2.000 UI) e 34 mcg."]),
 dict(id="life-hair",nome="Life Hair (Biotina e Vitaminas)",linha="Vitaminas",publico="adulto",un="cápsula",porcao=2,
  frascos=[("60 cápsulas",60,price("Life Hair"))],frasco=0,
  nut=[("vitA",600),("vitC",45),("b1",1.2),("b2",1.3),("b3",16),("b5",5),("b6",1.3),("b7",30),("b9",240),("b12",2.4),("vitE",10),("fe",7),("si",1),("se",34),("zn",7)],
  ing="Biotina, complexo B completo, vitaminas A, C e E, ferro, silício, selênio e zinco.",uso="2 cápsulas/dia. Cabelo, pele e unhas; pós-quimioterapia.",notas=[]),
 dict(id="d3-50000",nome="D3 + K2, A e E 50.000 UI",linha="Vitaminas",publico="adulto",un="cápsula",porcao=1,
  frascos=[("12 cápsulas",12,price("50.000"))],frasco=0,nut=[("vitA",3000),("vitD",1250),("vitE",536),("vitK",200)],
  ing="Vitamina A (palmitato de retinila) 10.000 UI, D3 (colecalciferol) 50.000 UI, E (d-alfa tocoferol) 800 UI, K2 (MK-7). Outros: celulose microcristalina e dióxido de silício.",
  uso="1 cápsula por semana. Exame abaixo de 90 ng/mL: 1 por dia até o próximo exame, com acompanhamento médico.",notas=[]),
 dict(id="d3-k2-a",nome="D3 + K2 e A (diária)",linha="Vitaminas",publico="adulto",un="cápsula",porcao=2,
  frascos=[("60 cápsulas",60,price("D3 Vitamin with K2 and A"))],frasco=0,nut=[("vitK",65),("vitA",600),("vitD",50)],
  ing="Vitamina K2 (menaquinona), A (retinol), D3 (colecalciferol). Celulose microcristalina, dióxido de silício; cápsula de gelatina, dióxido de titânio e corante.",
  uso="2 cápsulas/dia (base da Serena).",notas=["A página da loja sugere 1 cápsula/dia; a base da Serena, 2. Vale unificar."]),
 dict(id="creatina",nome="Creatina Ultra Micronizada",linha="Esporte",publico="adulto",un="g",porcao=3,
  frascos=[("Pote 300 g",300,price("Creatina Ultra"))],frasco=0,nut=[("creatina",3000)],
  ing="Creatina monohidratada pura micronizada. Sem glúten, sem calorias.",uso="3 g/dia (2 scoops), antes ou depois do treino.",notas=[]),
 dict(id="life-gummy",nome="Life Gummy (creatina em gomas)",linha="Esporte",publico="adulto",un="goma",porcao=2,
  frascos=[("60 gomas",60,price("Life Gummy"))],frasco=0,nut=[("creatina",3000),("kcal",13)],
  ing="Creatina monohidratada ultra pura, 1,5 g por goma. Porção 10 g: 13 kcal, 3,8 g carboidratos, 1 g açúcares, 0,7 g lactose, 0,7 g proteína.",uso="2 gomas/dia.",notas=[]),
 dict(id="life-protein",nome="Life Protein (proteína vegetal)",linha="Esporte",publico="adulto",un="g",porcao=30,
  frascos=[("Pote 450 g",450,price("Life Protein"))],frasco=0,
  nut=[("proteina",22),("kcal",112),("bcaa",3973),("vitC",45),("b3",16),("b6",1.3),("b12",2.4),("vitD",5),("vitE",10),("zn",7),("sodio",203)],
  ing="Proteína de ervilha e de arroz, vitaminas C, E, B3, B6, D2 e B12, óxido de zinco, goma xantana, sucralose, aroma baunilha. Sem glúten e sem lactose. Leucina 1781 mg por porção.",
  uso="1 a 2 doses de 30 g/dia em 200 a 300 ml de líquido.",notas=[]),
 dict(id="carvao",nome="Carvão Vegetal Ativado",linha="Outros",publico="adulto",un="cápsula",porcao=2,rascunho=True,
  frascos=[("Frasco",60,price("Carvão"))],frasco=0,nut=[],
  ing="Carvão vegetal ativado em pó; cápsula vegetal (HPMC). Quantidade por cápsula não informada.",uso="2 cápsulas/dia antes das refeições. Afastar de outros suplementos e medicamentos.",
  notas=["Produto em rascunho na loja (não está à venda)."]),
]
out=[]
for p in P:
    p['frascos']=[dict(nome=a,un=b,preco=c) for a,b,c in p['frascos']]
    p['nut']=[dict(k=k,q=q) for k,q in p['nut']]
    out.append(p)
s=json.dumps(out,ensure_ascii=False,separators=(',',':'))
open('catalogo.json','w').write(s)
print(len(out), len(s))
for p in out: print(p['nome'], [ (f['nome'],f['preco']) for f in p['frascos']])
