"""Publica os posts reescritos: titulo, corpo, resumo e SEO (metafields global.title_tag/description_tag).
Uso: python3 publica.py <id> [<id>...]   (ou 'todos')"""
import json,sys,time,os
sys.path.insert(0,'/tmp/claude-0/s/877610281874/scratchpad'); import shop
D='/tmp/claude-0/s/877610281874/scratchpad/blog_rw'
ids=[f[:-5] for f in sorted(os.listdir(D+'/out'))] if sys.argv[1]=='todos' else sys.argv[1:]
log=[]
for i in ids:
    o=json.load(open(f'{D}/out/{i}.json')); n=json.load(open(f'{D}/in/{i}.json'))
    r=shop.call({"acao":"atualizar_pedido","endpoint":f"blogs/{n['blog_id']}/articles/{i}.json","metodo":"PUT",
        "payload":{"article":dict(id=int(i),title=o['title'],body_html=o['body_html'],summary_html=o['summary_html'],**({"handle":o["handle"]} if o.get("handle") else {}))}})
    ok=[r.get('status')]; time.sleep(1.2)
    if o.get('handle'):
        blog=n['url'].split('/')[2]
        x=shop.call({"acao":"atualizar_pedido","endpoint":"redirects.json","metodo":"POST","payload":{"redirect":{"path":n['url'],"target":f"/blogs/{blog}/{o['handle']}"}}})
        ok.append(('redirect',x.get('status'))); time.sleep(1.2)
    mf={m['key']:m for m in shop.call({"acao":"consultar","endpoint":f"articles/{i}/metafields.json"}).get('dados',{}).get('metafields',[]) if m['namespace']=='global'}
    for key,val in (('title_tag',o['seo_title']),('description_tag',o['seo_description'])):
        if not val: continue
        if key in mf:
            if mf[key]['value']==val: continue
            x=shop.call({"acao":"atualizar_pedido","endpoint":f"metafields/{mf[key]['id']}.json","metodo":"PUT","payload":{"metafield":{"id":mf[key]['id'],"value":val,"type":mf[key]['type']}}})
        else:
            x=shop.call({"acao":"atualizar_pedido","endpoint":f"articles/{i}/metafields.json","metodo":"POST","payload":{"metafield":{"namespace":"global","key":key,"value":val,"type":"single_line_text_field"}}})
        ok.append((key,x.get('status'))); time.sleep(1.2)
    log.append(dict(id=i,url=n['url'],titulo=o['title'],status=ok)); print(i,ok,o['title'][:70])
json.dump(log,open(f'{D}/publicados_{int(time.time())}.json','w'),ensure_ascii=False,indent=1)
