"""16/12/2026 - reescreve o template product.imunofosfo_phaseone.json sem alegacao de doenca/cancer,
sem 'Laboratorio certificado pelo FDA', sem urgencia falsa (contador aleatorio e countdown desativados).
Uso: python3 reescreve_phaseone.py <entrada.json> <saida.json>"""
import json,re,sys
raw=open(sys.argv[1]).read(); j=json.loads(raw); S=j['sections']
def blk(sec,suf):
    ks=[k for k in S[sec]['blocks'] if k.endswith(suf)]; assert len(ks)==1,(sec,suf); return S[sec]['blocks'][ks[0]]
def setb(sec,suf,campo,valor):
    b=blk(sec,suf); assert campo in b['settings'],(sec,suf,campo); b['settings'][campo]=valor
LP_SEGURO='O ImunoFosfo é um suplemento alimentar produzido nos EUA com certificação GMP e laudo de pureza em cada lote. Se você está grávida, amamentando, faz algum tratamento ou usa medicamentos, converse com um profissional de saúde antes de começar.'
# topo (secao desativada, limpa mesmo assim)
setb('image_with_text_i4cVii','cGKdXD','heading','A FÓRMULA ORIGINAL, PRODUZIDA NOS EUA')
setb('image_with_text_i4cVii','UEFwVx','text','<p>Fosfoetanolamina sintética bioidêntica, com laudo de pureza em cada lote.</p>')
setb('image_with_text_i4cVii','ie3zGU','text','<p>▶️ <strong>Fosfoetanolamina bioidêntica micronizada</strong><br/>▶️ <strong>A fórmula original</strong><br/>▶️ <strong>650 mg por cápsula</strong><br/>▶️ <strong>Produzido nos EUA, com certificação GMP</strong><br/>▶️ <strong>Opção vegana, livre de corantes e aditivos</strong></p>')
# o que e o Phase One
setb('rich_text_EqB9fT','qKEWfx','text','<p><strong>O que é o Protocolo Phase One?</strong><br/><br/>É um <strong>Kit ImunoFosfo Phase One + eBook</strong>, com o passo a passo da <strong>Fase de Reforço</strong>: 7 dias de uso mais intenso do ImunoFosfo, para quando você precisa de um reforço na rotina.<br/><br/>Depois dos 7 dias, você segue na manutenção.</p>')
setb('rich_text_EqB9fT','HPAez7','text','<p><strong>7 dias de reforço, com orientação passo a passo.</strong><br/><br/>➜ Kit completo: ImunoFosfo Phase One + guia da Fase de Reforço<br/>➜ Fórmula original: fosfoetanolamina sintética bioidêntica<br/>➜ Ultra-micronizada<br/>➜ eBook exclusivo com o passo a passo<br/>➜ Fase de Reforço: 6 cápsulas por dia, por 7 dias, com ao menos 3 horas entre as doses<br/>➜ Produzido nos EUA, com certificação GMP e laudo de pureza em cada lote<br/>➜ Sem fórmulas modificadas</p>')
# bloco "Chega de viver no limite"
assert S['rich_text_JUmyPi']['settings']['description'].startswith('<p>A esperança')
S['rich_text_JUmyPi']['settings']['description']='<p>A fosfoetanolamina original, para a sua rotina.</p>'
setb('rich_text_JUmyPi','FFxdgB','heading','Fosfoetanolamina sintética bioidêntica, com laudo de pureza em cada lote.')
setb('rich_text_JUmyPi','cJeULz','text','<p>➜ Fosfoetanolamina sintética bioidêntica<br/>➜ Ultra-micronizada<br/>➜ A síntese <em><strong>ORIGINAL</strong></em><br/>➜ Laudo de pureza em cada lote<br/>➜ Mais de 10 mil clientes<br/>➜ Produzido nos EUA, com certificação GMP<br/></p>')
# sobre a fosfoetanolamina
setb('video_with_text_MThkfU','mPyhYw','text','<p>A <strong>fosfoetanolamina</strong> é uma molécula naturalmente presente no organismo dos mamíferos, incluindo os humanos. Ela faz parte das membranas das células e é produzida pelo próprio corpo. O ImunoFosfo entrega essa molécula na forma sintética bioidêntica, como suplemento alimentar.</p><p><em>Assista ao vídeo sobre a história da fosfoetanolamina, no botão abaixo.</em></p>')
# componentes
S['multicolumn_with_icons_3jjVJq']['settings']['heading']='A COMBINAÇÃO DA FÓRMULA ORIGINAL'
for suf,txt in [('pk637A','Mineral presente em todas as células e parte da estrutura da fosfoetanolamina.'),
 ('xrxVj7','Contribui para a manutenção de ossos e dentes.'),
 ('MxXFn8','Auxilia na proteção dos danos causados pelos radicais livres e no funcionamento normal do sistema imune.'),
 ('bHXgFB','Auxilia no metabolismo energético e no funcionamento normal dos músculos.'),
 ('yyXPjV','A fosfoetanolamina original, sintética bioidêntica, com laudo de pureza em cada lote.')]:
    setb('multicolumn_with_icons_UkVcri',suf,'text','<p>'+txt+'</p>')
# caixa de compra
setb('main-product','ATCqLC','text','<strong>Kit ImunoFosfo + Phase One + eBook</strong>, com o passo a passo da Fase de Reforço. <em><strong>Neste KIT você garante Phase One + eBook + Frete GRÁTIS</strong></em>')
setb('main-product','fxkHT6','text','Fórmula original - <strong>fosfoetanolamina sintética bioidêntica</strong>, produzida nos EUA com laudo de pureza em cada lote.')
blk('main-product','HRdFED')['disabled']=True   # contador aleatorio "pessoas comprando agora"
blk('main-product','ntdown')['disabled']=True   # countdown "Sale end in"
# tabela / whatsapp
setb('rich_text_WQxh74','Yg8rMh','text','<p>O <strong>ImunoFosfo</strong> é formulado com <strong>fosfoetanolamina</strong> pura, seguindo a <strong>fórmula original</strong>, com laudo de pureza em cada lote. Cada cápsula contém <strong>650 mg</strong> do ativo.</p>')
setb('images_with_text_3z4nKN','4VFMw6','text','<p>Temos um canal direto no WhatsApp, sempre aberto para troca de informações e esclarecimento de dúvidas. Priorizamos um atendimento humanizado e acessível, para você ter suporte sempre que precisar.</p>')
# secoes desativadas, limpas para nao voltarem com o texto antigo
c=S['collage']['settings']; c['heading']='ImunoFosfo: a fórmula original'
c['description']='<p>A <strong>fosfoetanolamina sintética bioidêntica</strong> com a <strong>fórmula ORIGINAL</strong>, ultra-micronizada, produzida nos EUA com certificação GMP e <strong>laudo de pureza em cada lote</strong>. <em>(COA disponível)</em></p>'
for suf,h in [('mage-1','Fórmula original'),('mage-2','Laudo por lote'),('mage-3','Alta pureza'),('mage-4','Produzido nos EUA')]: setb('collage',suf,'heading',h)
setb('video-hero','lide-2','heading','a fórmula original, na sua rotina')
setb('video-hero','lide-3','heading','com laudo de pureza em cada lote')
setb('video-hero','lide-4','heading','Pureza que você pode comprovar')
# FAQ
F=[('tion-1',None,'O ImunoFosfo é um suplemento alimentar com fosfoetanolamina sintética bioidêntica, uma molécula presente nas membranas de todas as células do corpo. Cada frasco tem 90 cápsulas de 650 mg.'),
 ('tion-2',None,'Adultos e crianças a partir de 7 anos que buscam incluir a suplementação na rotina de bem-estar.'),
 ('tion-3','O que é a fosfoetanolamina?','A fosfoetanolamina é um componente natural das membranas celulares, que o próprio corpo produz. O ImunoFosfo entrega essa molécula na forma bioidêntica e pura, como suplemento alimentar para a sua rotina.'),
 ('tion-4',None,'A dose do dia a dia é de 3 cápsulas, de preferência junto das refeições, com ao menos 3 horas entre as doses. Na Fase de Reforço do Phase One, são 6 cápsulas por dia durante 7 dias; depois, siga na manutenção.'),
 ('tion-5','O ImunoFosfo é seguro?',LP_SEGURO),
 ('ChJGt4',None,'Não. O ImunoFosfo é um suplemento alimentar e não substitui tratamentos médicos. Ele complementa a sua rotina de cuidados.'),
 ('jCLAHk',None,'Recomenda-se que gestantes, lactantes e pessoas em tratamento médico consultem um profissional de saúde antes de iniciar o uso.'),
 ('UzGFFd','Posso tomar o ImunoFosfo com Ômega 3?','Sim. Muitos clientes tomam os dois juntos, e o Ômega 3 ainda é a gordura saudável que recomendamos junto das cápsulas.'),
 ('hRHxzL',None,'Sim! O ImunoFosfo não contém substâncias proibidas e pode fazer parte da rotina de suplementação de atletas e praticantes de atividades físicas intensas.'),
 ('DCdAFg',None,'Não. O ImunoFosfo não contém glúten nem lactose. As cápsulas tradicionais são de gelatina, de origem animal. Para quem segue uma alimentação vegana, temos o ImunoFosfo em cápsulas veganas.'),
 ('68pJHc',None,'Cada organismo responde de um jeito, conforme alimentação, estilo de vida e metabolismo. O mais importante é a constância: o ImunoFosfo foi pensado para uso diário e contínuo.'),
 ('jpKYyU',None,'Sim! Ele pode ser combinado com outros suplementos, como Ômega 3, Vitamina D3 com K2 e Própolis, que também fazem parte da linha America Nutrition.')]
for suf,tit,txt in F:
    b=blk('faq',suf)
    if tit: b['settings']['title']=tit
    b['settings']['text']='<p>'+txt+'</p>'
out=json.dumps(j,ensure_ascii=False,indent=2)
bad=re.findall(r'(?i)c[aâ]ncer|tumor|combate ao|preven[cç][aã]o de doen|anti-inflamat|sem efeitos colatera|certificad[oa] pelo FDA|mais que um tratamento|Protocolo de Choque|tratamento doloroso',out)
assert not bad,bad
open(sys.argv[2],'w').write(out); print('ok',len(raw),'->',len(out))
