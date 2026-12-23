#!/usr/bin/env python3
"""Gera o site avaliacoes.americanutrition.com (HTML estatico, legivel pelo Google sem JavaScript).
uso: python3 build.py AVAL_PRIV.json PASTA_SAIDA [--indexar]
Sem --indexar sai com noindex (previa). AVAL_PRIV.json vem do selecao.py e a PASTA_SAIDA tem nome de cliente: fora do repo."""
import json, pathlib, sys
from html import escape as e
A = pathlib.Path(__file__).resolve().parent
D = json.loads((A / 'dados.json').read_text()); V = json.loads(pathlib.Path(sys.argv[1]).read_text()); O = pathlib.Path(sys.argv[2]); IDX = '--indexar' in sys.argv
U = 'https://avaliacoes.americanutrition.com'; LOJA = 'https://www.americanutrition.com'; WA = 'https://wa.me/13472225493'; TRACK = 'https://track.americanutrition.com'
LOGO = 'https://cdn.shopify.com/s/files/1/0643/9000/4908/files/LOGOTIPO_COLORIDO_FUNDO_TRANSPARENTE_b3e90bc4-6ae7-457f-9786-a816a58d64ce.png'
OG = 'https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/avaliacoes-og.jpg'
HOJE = '2026-12-23'; n = lambda x: f'{x:,}'.replace(',', '.'); BR = D['br']; med = str(V['media']).replace('.', ',')[:3]
MES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(); PER = 'dezembro de 2025 a novembro de 2026'
dias = lambda d: f'{d} dia' + ('s' if d > 1 else '')
PG = [('/', 'Avaliações'), ('/entrega/', 'Entrega'), ('/america-nutrition-e-confiavel/', 'É confiável?'), ('/reclamacoes/', 'Ajuda')]
def pagina(url, titulo, desc, corpo, faq=(), js=''):
    g = [{'@type': 'Organization', '@id': LOJA + '/#org', 'name': 'America Nutrition', 'url': LOJA, 'logo': LOGO, 'taxID': '11.298.909/0001-94', 'email': 'contato@americanutrition.com', 'sameAs': ['https://www.instagram.com/americanutrition_br', 'https://www.facebook.com/imunofosfobrasil', 'https://www.youtube.com/comunidadeimunofosfo', 'https://www.tiktok.com/@imunofosfo'], 'contactPoint': {'@type': 'ContactPoint', 'contactType': 'customer service', 'telephone': '+1-347-222-5493', 'availableLanguage': 'Portuguese'}},
         {'@type': 'WebSite', '@id': U + '/#site', 'url': U + '/', 'name': 'Avaliações America Nutrition', 'inLanguage': 'pt-BR', 'publisher': {'@id': LOJA + '/#org'}},
         {'@type': 'WebPage', 'url': U + url, 'name': titulo, 'description': desc, 'inLanguage': 'pt-BR', 'dateModified': HOJE, 'isPartOf': {'@id': U + '/#site'}, 'about': {'@id': LOJA + '/#org'}}]
    if url != '/': g.append({'@type': 'BreadcrumbList', 'itemListElement': [{'@type': 'ListItem', 'position': 1, 'name': 'Avaliações', 'item': U + '/'}, {'@type': 'ListItem', 'position': 2, 'name': dict(PG)[url], 'item': U + url}]})
    if faq: g.append({'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': r}} for q, r in faq]})
    nav = ''.join(f'<a href="{u}"' + (' aria-current="page"' if u == url else '') + f'>{t}</a>' for u, t in PG)
    h = f'''<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(titulo)}</title><meta name="description" content="{e(desc)}"><link rel="canonical" href="{U}{url}"><meta name="robots" content="{'index,follow,max-image-preview:large' if IDX else 'noindex,nofollow'}">
<meta property="og:type" content="website"><meta property="og:locale" content="pt_BR"><meta property="og:site_name" content="Avaliações America Nutrition"><meta property="og:title" content="{e(titulo)}"><meta property="og:description" content="{e(desc)}"><meta property="og:url" content="{U}{url}"><meta property="og:image" content="{OG}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#07388e"><link rel="icon" href="{LOGO}?width=64"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap"><link rel="stylesheet" href="/estilo.css?v=2">
<script type="application/ld+json">{json.dumps({'@context': 'https://schema.org', '@graph': g}, ensure_ascii=False)}</script></head><body>
<header class="topo"><div class="w"><a href="/" aria-label="Avaliações America Nutrition, início"><img src="{LOGO}?width=360" alt="America Nutrition" width="180" height="38" style="width:auto"></a><nav aria-label="Páginas">{nav}</nav></div></header>
<main>{corpo}</main>
<footer class="pe"><div class="w"><div><p><strong>America Nutrition</strong> · CNPJ 11.298.909/0001-94</p><p>Este site é da própria America Nutrition. Os números saem do sistema de pedidos da loja e os comentários foram enviados por clientes.</p><p>Atualizado em 23/12/2026.</p></div><div><p><a href="{LOJA}">Loja oficial: americanutrition.com</a></p><p><a href="{WA}" rel="nofollow">WhatsApp: +1 (347) 222-5493</a></p><p><a href="mailto:contato@americanutrition.com">contato@americanutrition.com</a></p><p><a href="{TRACK}">Rastrear um pedido</a></p></div></div></footer>{js}</body></html>'''
    f = O / url.strip('/') / 'index.html'; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(h)
est = lambda k: f'<span class="est" role="img" aria-label="Nota {k} de 5">' + '★' * k + (f'<s>' + '★' * (5 - k) + '</s>' if k < 5 else '') + '</span>'
def fala(x):
    a, m = x['data'].split('-')
    return f'<article class="fala">{est(x["nota"])}<p>{e(x["texto"])}</p><footer><b>{e(x["nome"])}</b> · {MES[int(m)-1]} {a}' + (' · compra verificada' if x['verificada'] else '') + '</footer></article>'
faqs = lambda F: '<div class="faq">' + ''.join(f'<details><summary>{e(q)}</summary><p>{e(r)}</p></details>' for q, r in F) + '</div>'
def regua():
    mx = max(BR['h']); bars = ''.join(f'<i class="{"a" if i <= BR["metade"] else "b" if i <= BR["nove"] else ""}" style="height:{max(1.5, 100*v/mx):.1f}%"></i>' for i, v in enumerate(BR['h'], 1))
    ops = '<option value="BR">todo o Brasil</option>' + ''.join(f'<option value="{u}">{v["nome"]}</option>' for u, v in D['uf'].items())
    return f'''<div class="regua"><div class="w"><label class="pergunta">Quanto tempo leva para chegar em <select id="uf">{ops}</select></label>
<p class="resp" id="resp" aria-live="polite">Metade dos pedidos chega em até <b>{dias(BR["metade"])}</b>, e 9 em cada 10 em até <b>{dias(BR["nove"])}</b>.</p>
<div class="barras" id="barras" role="img" aria-label="Quantidade de pedidos entregues por número de dias depois da compra">{bars}</div><div class="dias" aria-hidden="true">{"".join(f"<span>{i if i < 21 else '21+'}</span>" for i in range(1, 22))}</div>
<p class="leg"><span style="--c:var(--blue)">a primeira metade dos pedidos</span><span style="--c:var(--mid)">até 9 em cada 10</span><span style="--c:var(--pale)">os mais demorados</span></p>
<p class="nota" id="base">Dias corridos entre a compra e a entrega. Base: {n(BR["n"])} entregas no Brasil confirmadas pela transportadora, de {PER}.</p></div></div>'''
JS = '<script>const D=' + json.dumps({'BR': BR, **D['uf']}, ensure_ascii=False, separators=(',', ':')) + ''';const $=i=>document.getElementById(i),d=x=>x+(x>1?" dias":" dia");$("uf").onchange=e=>{const k=e.target.value,o=D[k],m=Math.max(...o.h);[...$("barras").children].forEach((b,i)=>{b.style.height=Math.max(1.5,100*o.h[i]/m)+"%";b.className=i+1<=o.metade?"a":i+1<=o.nove?"b":""});$("resp").innerHTML="Metade dos pedidos chega em até <b>"+d(o.metade)+"</b>, e 9 em cada 10 em até <b>"+d(o.nove)+"</b>.";$("base").textContent="Dias corridos entre a compra e a entrega. Base: "+o.n.toLocaleString("pt-BR")+" entregas "+(k=="BR"?"no Brasil":"("+o.nome+")")+" confirmadas pela transportadora, de '''+PER+'''."+(o.n<30?" São poucos pedidos, então trate como estimativa.":"")}</script>'''
sp = D['uf']['SP']
F1 = [('A America Nutrition entrega mesmo?', f'Sim. De {PER}, {n(D["enviados"])} dos {n(D["pagos"])} pedidos pagos e não cancelados foram enviados. Em {n(BR["n"])} deles a transportadora confirmou a entrega no Brasil.'),
      ('Quanto tempo demora para chegar?', f'Metade dos pedidos chega em até {BR["metade"]} dias corridos depois da compra e 9 em cada 10 em até {BR["nove"]} dias. Em São Paulo os prazos são menores: {sp["metade"]} e {sp["nove"]} dias.'),
      ('De onde vêm estas avaliações?', f'De {V["total"]} avaliações enviadas por clientes no site da loja ou pelo WhatsApp. Só contamos as que têm registro de quem enviou. Avaliações sem essa comprovação ficam de fora da nota e da página.'),
      ('Por que não há comentários sobre efeitos dos produtos?', 'Porque suplemento alimentar não pode ser divulgado com promessa de tratar ou curar doenças, nem por meio de depoimento de cliente. Aqui publicamos só o que as pessoas contam sobre a compra, a entrega e o atendimento.')]
dist = ''.join(f'<span>{k}</span><u style="--p:{100*V["notas"][str(k)]/V["total"]:.1f}%"></u><span>{V["notas"][str(k)]}</span>' for k in (5, 4, 3, 2, 1))
pagina('/', 'America Nutrition: avaliações de clientes e prazo de entrega', f'Vai chegar? {n(D["enviados"])} pedidos enviados em 12 meses. Veja o prazo real no seu estado e o que clientes contam da compra e do atendimento.', f'''
<div class="hero"><div class="w"><h1>Comprei na America Nutrition. Vai chegar?</h1><p class="lead">Em 12 meses, {n(D["enviados"])} dos {n(D["pagos"])} pedidos pagos foram enviados. Abaixo está quanto tempo cada entrega levou, incluindo as que demoraram.</p></div>{regua()}</div>
<section class="sec"><div class="w"><div class="duo"><div><h2>O que os clientes contam da compra</h2><div class="dist" role="img" aria-label="Distribuição das notas">{dist}</div></div><div><p>São {V["total"]} avaliações com nota média de {med} em 5, enviadas por clientes no site da loja ou pelo WhatsApp. Esta página mostra as que falam de compra, entrega e atendimento. O texto é o do cliente, sem correção.</p><p>A nota inclui todas as {V["total"]}, também as baixas. As críticas estão logo depois, em destaque.</p></div></div><div class="falas">{"".join(map(fala, V["itens"][:12]))}</div><details class="mais"><summary>Ler mais {len(V["itens"]) - 12} comentários</summary><div class="falas">{"".join(map(fala, V["itens"][12:]))}</div></details></div></section>
<section class="sec wash"><div class="w"><div class="duo"><div><h2>Também recebemos críticas</h2><p style="margin-top:18px">Nem toda compra sai perfeita. Estas são as críticas que chegaram nas avaliações sobre entrega, preço e pagamento.</p></div><div class="falas" style="columns:1;margin:0">{"".join(map(fala, V["criticas"]))}</div></div>
<div class="fatos"><div><strong>{D["reembolsos"]} reembolsos em 12 meses</strong><p>De {n(D["pagos_total"])} pedidos pagos. Quando algo dá errado, o dinheiro volta.</p></div><div><strong>30 dias para pedir troca ou devolução</strong><p>Produto fechado, na embalagem original. O frete pago também é devolvido.</p></div><div><strong>Código de rastreio por e-mail</strong><p>Chega quando o pacote é despachado, e dá para acompanhar pela <a href="{TRACK}">página de rastreio</a>.</p></div></div></div></section>
<section class="sec"><div class="w"><h2>Perguntas antes de comprar</h2>{faqs(F1)}<p style="margin-top:30px">Quer conferir a empresa por conta própria? Veja <a href="/america-nutrition-e-confiavel/">como checar se a loja é de verdade</a>.</p></div></section>''', F1, JS)

linhas = ''.join(f'<tr><td>{v["nome"]}</td><td>{dias(v["metade"])}</td><td>{dias(v["nove"])}</td><td>{n(v["n"])}</td></tr>' for v in D['uf'].values())
F2 = [('O prazo conta a partir de quando?', 'Nesta página, do momento da compra até a entrega na porta, em dias corridos. Inclui o tempo de separação, fins de semana e feriados.'),
      ('Como acompanho meu pedido?', 'O código de rastreio chega por e-mail quando o pacote é despachado. Com ele ou com o número do pedido você consulta a página track.americanutrition.com.'),
      ('Meu pedido passou do prazo. O que faço?', 'Chame no WhatsApp +1 (347) 222-5493 com o número do pedido. A equipe verifica com a transportadora e, se o pacote tiver se perdido, resolve com reenvio ou reembolso.')]
pagina('/entrega/', 'Prazo de entrega da America Nutrition em cada estado', f'Quantos dias a America Nutrition leva para entregar em cada estado, medido em {n(BR["n"])} entregas confirmadas nos últimos 12 meses.', f'''
<div class="hero"><div class="w"><h1>Quanto tempo a America Nutrition leva para entregar</h1><p class="lead">Não é o prazo prometido, é o que aconteceu: {n(BR["n"])} entregas confirmadas pela transportadora, de {PER}.</p></div>{regua()}</div>
<section class="sec"><div class="w"><h2>Prazo real por estado</h2><div class="rol"><table><thead><tr><th>Estado</th><th>Metade chega em até</th><th>9 em cada 10 em até</th><th>Entregas medidas</th></tr></thead><tbody>{linhas}</tbody></table></div><p class="nota">Dias corridos desde a compra. Pedidos enviados cuja entrega a transportadora não confirmou no sistema ficaram fora da conta. Estados com menos de 30 entregas servem só como estimativa.</p></div></section>
<section class="sec wash"><div class="w"><h2>Dúvidas sobre a entrega</h2>{faqs(F2)}</div></section>''', F2, JS)

F3 = [('A America Nutrition é confiável?', f'Somos parte interessada, então prefira os fatos: a empresa tem CNPJ 11.298.909/0001-94, enviou {n(D["enviados"])} de {n(D["pagos"])} pedidos pagos em 12 meses, envia o código de rastreio por e-mail e fez {D["reembolsos"]} reembolsos no período. Você pode conferir o CNPJ no site da Receita Federal.'),
      ('Qual é o site oficial da America Nutrition?', 'americanutrition.com. O pagamento acontece em checkout.americanutrition.com ou seguro.americanutrition.com. No Brasil, todo endereço oficial termina em americanutrition.com.'),
      ('O WhatsApp com número dos Estados Unidos é golpe?', 'O atendimento oficial é pelo +1 (347) 222-5493. O número é dos Estados Unidos e o atendimento é em português. Se outro número falar em nome da loja, confirme por este antes de pagar.')]
pagina('/america-nutrition-e-confiavel/', 'America Nutrition é confiável? Como conferir antes de comprar', 'CNPJ, site oficial, WhatsApp, lote do produto e histórico de entregas: o passo a passo para verificar a America Nutrition por conta própria.', f'''
<div class="hero"><div class="w"><h1>A America Nutrition é confiável?</h1><p class="lead">Quem responde aqui é a própria loja, então não acredite só na palavra. Estas são as formas de conferir por conta própria antes de pagar.</p></div></div>
<section class="sec"><div class="w duo"><h2>O que dá para verificar em cinco minutos</h2><ul class="lista">
<li><h3>O CNPJ existe e está ativo</h3><p>Consulte 11.298.909/0001-94 no site da Receita Federal. O nome e a situação da empresa aparecem na hora, de graça.</p></li>
<li><h3>O endereço do site está certo</h3><p>A loja oficial é <a href="{LOJA}">americanutrition.com</a>. Páginas de pagamento, rastreio e atendimento sempre terminam em americanutrition.com. Desconfie de qualquer variação.</p></li>
<li><h3>O pagamento é em nome da empresa</h3><p>Pague pelo site ou por um link com final americanutrition.com. No PIX, confira o nome de quem recebe antes de confirmar.</p></li>
<li><h3>O pote tem lote, e o lote tem página</h3><p>Digite o número impresso no frasco na <a href="{LOJA}/pages/batch">consulta de lote</a> para ver os dados daquele lote.</p></li>
<li><h3>Alguém responde</h3><p>Mande uma pergunta no <a href="{WA}" rel="nofollow">WhatsApp +1 (347) 222-5493</a> antes de comprar. O jeito como a loja responde diz muito.</p></li></ul></div></section>
<section class="sec wash"><div class="w"><h2>O histórico, em números</h2><div class="fatos"><div><strong>{n(D["enviados"])} de {n(D["pagos"])} pedidos enviados</strong><p>Pedidos pagos e não cancelados, de {PER}.</p></div><div><strong>{BR["ate10"]}% entregues em até 10 dias</strong><p>Entre as {n(BR["n"])} entregas confirmadas no Brasil. Veja o <a href="/entrega/">prazo do seu estado</a>.</p></div><div><strong>Nota {med} em {V["total"]} avaliações</strong><p>Contando todas, também as baixas. Leia <a href="/">o que os clientes escreveram</a>.</p></div></div></div></section>
<section class="sec"><div class="w"><h2>Perguntas frequentes</h2>{faqs(F3)}</div></section>''', F3)

F4 = [('Em quanto tempo o reembolso cai?', 'Depois de aprovado, em até 10 dias úteis. No cartão, o valor pode aparecer só na fatura seguinte. No boleto, a devolução é feita na conta bancária que você informar.'),
      ('Posso desistir da compra?', 'Sim. Em compras pela internet, o Código de Defesa do Consumidor garante 7 dias a partir do recebimento para desistir. A loja aceita pedidos de troca ou devolução por até 30 dias, com o produto fechado.'),
      ('E se a loja não resolver?', 'Você pode registrar a reclamação no consumidor.gov.br, que é o serviço público do governo federal, no Procon do seu estado ou no Reclame Aqui.')]
pagina('/reclamacoes/', 'Reclamação sobre a America Nutrition: como resolver', 'Pedido atrasado, produto com defeito, troca ou reembolso: o que mandar, para quem e em quanto tempo a America Nutrition resolve.', f'''
<div class="hero"><div class="w"><h1>Teve um problema com a America Nutrition?</h1><p class="lead">Mande o número do pedido no WhatsApp. É o caminho mais rápido, e quem atende consegue ver o pedido e o rastreio na hora.</p><p style="margin-top:26px"><a href="{WA}?text=Preciso%20de%20ajuda%20com%20meu%20pedido" rel="nofollow" style="display:inline-block;background:var(--blue);color:#fff;font-weight:700;text-decoration:none;padding:15px 24px;border-radius:10px">Chamar no WhatsApp</a></p></div></div>
<section class="sec"><div class="w duo"><h2>O que mandar em cada caso</h2><ul class="lista">
<li><h3>O pedido atrasou ou o rastreio parou</h3><p>Número do pedido e CEP. Confira antes na <a href="{TRACK}">página de rastreio</a>: às vezes o pacote espera retirada nos Correios.</p></li>
<li><h3>Consta entregue e você não recebeu</h3><p>Número do pedido. Pergunte na portaria e aos vizinhos, porque a transportadora pode ter deixado com eles, e avise a loja no mesmo dia.</p></li>
<li><h3>Chegou danificado, errado ou com defeito</h3><p>Número do pedido e fotos do produto e da caixa. Você escolhe entre um produto novo e o dinheiro de volta, sem custo.</p></li>
<li><h3>Quer trocar ou devolver</h3><p>Até 30 dias, com o produto fechado e na embalagem original. O valor do frete também é devolvido. As regras completas estão na <a href="{LOJA}/policies/refund-policy">política de reembolso</a>.</p></li></ul></div></section>
<section class="sec wash"><div class="w"><h2>Prazos e direitos</h2>{faqs(F4)}</div></section>''', F4)
(O / 'estilo.css').write_text((A / 'estilo.css').read_text())
(O / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {U}/sitemap.xml\n')
(O / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(f'<url><loc>{U}{u}</loc><lastmod>{HOJE}</lastmod></url>\n' for u, _ in PG) + '</urlset>\n')
print('ok', 'INDEXAVEL' if IDX else 'NOINDEX', [str(f.relative_to(O)) for f in O.rglob('*') if f.is_file()])
