import json,base64
t=open('template.html').read()
cat=[p for p in json.load(open('catalogo.json')) if p['linha'] not in ('ImunoFosfo','Pet')]
s=json.dumps(cat,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
logo='data:image/png;base64,'+base64.b64encode(open('logo-cor.png','rb').read()).decode()
t=t.replace('/*CATALOGO*/[]',s).replace('__LOGO__',logo)
open('index.html','w').write(t)
print(len(cat), [p['nome'] for p in cat], len(t))
