import json,re,os,html,sys
CAN=re.compile(r'c[aâ]ncer|tumor|met[aá]stase|quimio|oncol|radioterap',re.I)
PROD=re.compile(r'imunofosfo|fosfoetanolamina|imunopet|america nutrition|suplement|própolis|propolis|ômega|omega|phase one|vitamin',re.I)
BAD=re.compile(r'(?i)antitumor|apoptose|c[eé]lulas? (cancer|doentes|defeituosas|disfuncionais|ruins)|sem efeitos? colatera|sem contraindica|imunomodul|imunidade blindada|ativa[r]? (o|seu) sistema imunol|certificad[oa] pelo FDA|(?<!não )(?<!nem )(?<!, )\bcur(a|ar)\b|\bmilagros|desintoxic|única marca|\baliad[oa]s?\b')
res={}
for f in sorted(os.listdir('out')):
    o=json.load(open('out/'+f)); i=json.load(open('in/'+f))
    probs=[]
    for k in ('id','title','summary_html','seo_title','seo_description','body_html','notas'):
        if k not in o: probs.append('falta '+k)
    paras=[re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',p))) for p in re.split(r'</p>|</li>|</h\d>|<br\s*/?>',o.get('body_html',''))]
    for p in paras+[o.get('title',''),o.get('seo_title',''),re.sub(r'<[^>]+>','',o.get('summary_html','')),o.get('seo_description','')]:
        if CAN.search(p) and PROD.search(p) and not re.search(r'(?i)não (é|são|se destina|trata|substitui)|nenhum suplemento|desconfie|médic',p): probs.append('PROD+CANCER: '+p.strip()[:200])
        for m in BAD.finditer(p):
            ctx=p[max(0,m.start()-60):m.end()]
            if re.search(r'(?i)não|nem|desconfie|promessa|sem prometer|evite|alegaç',ctx): continue
            probs.append('TERMO '+m.group(0)+': '+p.strip()[:160])
    ni,no=len(re.findall(r'<img',i['body_html'])),len(re.findall(r'<img',o.get('body_html','')))
    if no<ni: probs.append(f'imagens {ni}->{no}')
    if '```' in o.get('body_html','') or re.search(r'^\s*#',o.get('body_html',''),re.M): probs.append('markdown?')
    if len(o.get('seo_description',''))>170: probs.append('seo_description longa')
    r=len(o.get('body_html',''))/max(1,len(i['body_html']))
    res[f[:-5]]=dict(probs=probs,ratio=round(r,2),title=o.get('title'))
bad={k:v for k,v in res.items() if v['probs']}
print('prontos',len(res),'com alerta',len(bad))
for k,v in bad.items(): print(k,v['title'][:70],v['ratio']); [print('   ',p) for p in v['probs'][:6]]
if '-v' in sys.argv:
    for k,v in res.items(): print(k,v['ratio'],v['title'])
