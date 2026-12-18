import json,base64,sys
tpl=sys.argv[1] if len(sys.argv)>1 else 'template.html'
t=open(tpl).read()
RES={"vitaminas-minerais":"Multivitamínico completo: 12 vitaminas e 10 minerais","omega-3":"Óleo de peixe com EPA, DHA e vitamina E","green-propolis":"Própolis verde com vitaminas C, E, B2, zinco e selênio","propolis-extract":"Própolis com complexo B e vitaminas A, C, D e E","life-hair":"Biotina e vitaminas para cabelo, pele e unhas","d3-50000":"D3 50.000 UI com K2, A e E. Dose semanal","d3-k2-a":"D3 2.000 UI com K2 e A. Dose diária","creatina":"Creatina monohidratada pura, em pó","life-gummy":"Creatina em gomas mastigáveis","life-protein":"Proteína vegetal de ervilha e arroz","carvao":"Carvão vegetal ativado (fora de venda)"}
cat=[p for p in json.load(open('catalogo.json')) if p['linha'] not in ('ImunoFosfo','Pet') and p['id']!='carvao']
for p in cat:
    p['resumo']=RES.get(p['id'],''); p['notas']=[]
s=json.dumps(cat,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
logo='data:image/png;base64,'+base64.b64encode(open('logo-cor.png','rb').read()).decode()
t=t.replace('/*CATALOGO*/[]',s).replace('__LOGO__',logo)
open('index.html','w').write(t)
print(len(cat), len(t))
