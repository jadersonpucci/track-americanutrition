import re,json,os,html,collections
STRONG=r'c[aâ]ncer|tumor|met[aá]stase|quimio|oncol|leucemia|linfoma|doen[cç]a|enfermidade|\btrat(a|ar|am|amento|amentos)\b|\bcur(a|ar|ou|am|ativo)\b|combat(e|er|em)|previn(e|ir|em)|preven[cç][aã]o|anti-?inflamat|antitumora|antivira|antibacteri|antimicrob|antif[uú]ng|apoptose|c[eé]lulas? (doentes|defeituosas|disfuncionais|cancer)|rem[eé]dio|medicament|sem efeitos? colatera|sem contraindica|efeitos colaterais|regener|cicatriza|desintoxic|colesterol|triglic|press[aã]o (alta|arterial)|hipertens|glicose|glic[eê]mi|insulina|artrite|artrose|alzheimer|parkinson|depress[aã]o|ansiedade|infec[cç]|gripe|resfriad|\bv[ií]rus|bact[eé]ria|inflama[cç]|\bdor(es)?\b|fortalece (o sistema|a imunidade)|aumenta a imunidade|sistema imunol[oó]gico|imunomodul|milagr|comprovad|cientificamente|terap[eê]utic|\bpaciente|diagn[oó]stic|osteopor|fratura|catarata|degenera|hep[aá]tit|HIV|lupus|l[uú]pus|autoimun|psor[ií]ase|tireoide'
R=re.compile(STRONG,re.I)
def clean(s):
    s=re.sub(r'<style.*?</style>|<script.*?</script>|\{%-?\s*(schema|style|javascript).*?end(schema|style|javascript)\s*-?%\}','',s,flags=re.S|re.I)
    s=re.sub(r'<[^>]+>',' \n',s); s=html.unescape(s)
    return s
def sents(t):
    for line in re.split(r'[\n]|(?<=[.!?])\s+',t):
        line=re.sub(r'\s+',' ',line).strip()
        if 8<len(line)<600 and R.search(line): yield line
src={}
for f in os.listdir('theme'):
    src['theme:'+f]=clean(open('theme/'+f).read())
for p in json.load(open('products.json'))['products']:
    src[f"produto:{p['status']}:{p['handle']}"]=clean(p['body_html'] or '')
for p in json.load(open('pages.json'))['pages']:
    src[f"pagina:{'pub' if p.get('published_at') else 'oculta'}:{p['handle']}"]=clean(p['body_html'] or '')
for a in json.load(open('articles.json')):
    src[f"blog:{'pub' if a.get('published_at') else 'oculto'}:{a['handle']}"]=clean((a.get('body_html') or '')+' '+(a.get('summary_html') or '')+' '+a['title'])
out={}
for k,t in src.items():
    ss=list(dict.fromkeys(sents(t)))
    if ss: out[k]=ss
json.dump(out,open('achados.json','w'),ensure_ascii=False,indent=0)
c=collections.Counter(k.split(':')[0] for k in out); print(c)
for k in sorted(out,key=lambda k:-len(out[k])):
    if not k.startswith('blog'): print(len(out[k]),k)
