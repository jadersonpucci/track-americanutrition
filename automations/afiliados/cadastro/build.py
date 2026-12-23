#!/usr/bin/env python3
"""Monta o cadastro de representantes.

  python3 build.py workflow SEGREDOS.json SAIDA.js   -> codigo SDK do workflow "Afiliados - Cadastro + Termo"
                                                         (sem SEGREDOS.json: gera com os marcadores <<...>>)
  python3 build.py painel PAINEL_ATUAL.html SAIDA.html -> painel com o link "Cadastre-se" e a tela #cadastro/#termo

SEGREDOS.json (fora do repositorio): {"SUPABASE_SERVICE_KEY": "...", "APROVAR_SECRET": "...", "AFW_KEY": "..."}
"""
import json
import pathlib
import re
import sys

AQUI = pathlib.Path(__file__).resolve().parent
TG_CHAT = '-1003766435449'
TG_TOPICO = 553  # topico de afiliados do grupo de alertas


def segredos(js, mapa):
    for k, v in (mapa or {}).items():
        js = js.replace('<<' + k + '>>', v)
    return js


def workflow(arq_segredos, saida):
    mapa = json.loads(pathlib.Path(arq_segredos).read_text()) if arq_segredos and arq_segredos != '-' else {}
    api = segredos((AQUI / 'api-cadastro.js').read_text(), mapa)
    apr = segredos((AQUI / 'aprovar.js').read_text(), mapa)
    J = json.dumps
    code = f"""// GERADO por automations/afiliados/cadastro/build.py (fontes: api-cadastro.js e aprovar.js)
import {{ workflow, node, trigger, ifElse, expr }} from '@n8n/workflow-sdk';

const wCad = trigger({{ type: 'n8n-nodes-base.webhook', version: 2.1, config: {{ name: 'aff-cadastro', parameters: {{ httpMethod: 'POST', path: 'aff-cadastro', responseMode: 'responseNode', options: {{ allowedOrigins: '*' }} }} }} }});
const cad = node({{ type: 'n8n-nodes-base.code', version: 2, config: {{ name: 'Cadastrar', onError: 'continueRegularOutput', parameters: {{ jsCode: {J(api)} }} }} }});
const rCad = node({{ type: 'n8n-nodes-base.respondToWebhook', version: 1.4, config: {{ name: 'Responder cadastro', parameters: {{ respondWith: 'json', responseBody: expr('{{{{ JSON.stringify($json.body || {{ ok: false, erro: "Erro ao salvar o cadastro. Tente de novo em alguns minutos." }}) }}}}'), options: {{ responseCode: expr('{{{{ $json.status || 500 }}}}') }} }} }} }});
const temTg = ifElse({{ version: 2.2, config: {{ name: 'Avisar equipe?', parameters: {{ conditions: {{ options: {{ caseSensitive: true, leftValue: '', typeValidation: 'loose' }}, conditions: [{{ leftValue: expr('{{{{ $json.tg }}}}'), operator: {{ type: 'string', operation: 'notEmpty', singleValue: true }}, rightValue: '' }}], combinator: 'and' }} }} }} }});
const tg = node({{ type: 'n8n-nodes-base.telegram', version: 1.2, config: {{ name: 'TG Novo Cadastro', onError: 'continueRegularOutput', credentials: {{ telegramApi: {{ id: '5FInpXVy62zrG60P', name: 'Telegram account' }} }}, parameters: {{ resource: 'message', operation: 'sendMessage', chatId: '{TG_CHAT}', text: expr('{{{{ $json.tg }}}}'), additionalFields: {{ appendAttribution: false, disable_web_page_preview: true, parse_mode: 'HTML', message_thread_id: {TG_TOPICO} }} }} }} }});

const wApr = trigger({{ type: 'n8n-nodes-base.webhook', version: 2.1, config: {{ name: 'aff-cadastro-aprovar', parameters: {{ httpMethod: 'GET', path: 'aff-cadastro-aprovar', responseMode: 'responseNode', options: {{}} }} }} }});
const wDec = trigger({{ type: 'n8n-nodes-base.webhook', version: 2.1, config: {{ name: 'aff-cadastro-decidir', parameters: {{ httpMethod: 'POST', path: 'aff-cadastro-decidir', responseMode: 'responseNode', options: {{}} }} }} }});
const apr = node({{ type: 'n8n-nodes-base.code', version: 2, config: {{ name: 'Aprovar', parameters: {{ jsCode: {J(apr)} }} }} }});
const rApr = node({{ type: 'n8n-nodes-base.respondToWebhook', version: 1.4, config: {{ name: 'Responder pagina', parameters: {{ respondWith: 'text', responseBody: expr('{{{{ $json.html }}}}'), options: {{ responseHeaders: {{ entries: [{{ name: 'Content-Type', value: 'text/html; charset=utf-8' }}, {{ name: 'X-Robots-Tag', value: 'noindex' }}] }} }} }} }} }});

export default workflow('aff-cadastro', 'Afiliados - Cadastro + Termo')
  .add(wCad).to(cad).to(rCad).to(temTg.onTrue(tg))
  .add(wApr).to(apr).to(rApr)
  .add(wDec).to(apr);
"""
    pathlib.Path(saida).write_text(code)
    print('workflow ->', saida, len(code), 'bytes')


OG_INICIO = '<meta name="description" content="Acompanhe suas vendas, comissões e links de parceiro da America Nutrition.">'
OG_FIM = 'LOGOTIPO_COLORIDO_FUNDO_TRANSPARENTE_b3e90bc4-6ae7-457f-9786-a816a58d64ce.png">'
ANCORA_LOGIN = '<p class="note" style="text-align:center;margin-top:12px" id="lg_hint"></p>'
LINK_LOGIN = ANCORA_LOGIN + '\n    <p class="note" id="lg_cad" style="text-align:center;margin-top:10px;font-size:14px">Ainda não é representante? <a href="#cadastro" style="color:#07388E;font-weight:700;text-decoration:underline">Cadastre-se</a></p>'


def painel(atual, saida):
    html = pathlib.Path(atual).read_text()
    # tira as tags de previa que o no "Servir" injeta na hora de servir (o deploy guarda o HTML sem elas)
    i = html.find(OG_INICIO)
    if i >= 0:
        j = html.find(OG_FIM, i)
        html = html[:i].rstrip('\n') + html[j + len(OG_FIM):]
    # versao anterior do cadastro (rebuild): remove antes de injetar de novo
    html = re.sub(r'\n<!-- ===== Cadastro de Representantes.*?<!-- ===== fim do Cadastro de Representantes ===== -->\n', '', html, flags=re.S)
    html = re.sub(r'\n\s*<p class="note" id="lg_cad".*?</p>', '', html, flags=re.S)
    if ANCORA_LOGIN not in html:
        sys.exit('ancora do login nao encontrada')
    html = html.replace(ANCORA_LOGIN, LINK_LOGIN, 1)
    termo = re.sub(r'^<!--.*?-->\s*', '', (AQUI / 'termo-v1.html').read_text(), flags=re.S)
    bloco = (AQUI / 'cadastro-overlay.html').read_text().replace('__TERMO_HTML__', termo)
    k = html.rfind('</body>')
    if k < 0:
        sys.exit('</body> nao encontrado')
    html = html[:k] + '\n' + bloco.strip() + '\n' + html[k:]
    pathlib.Path(saida).write_text(html)
    print('painel ->', saida, len(html.encode()), 'bytes')


if __name__ == '__main__':
    if len(sys.argv) >= 4 and sys.argv[1] == 'workflow':
        workflow(sys.argv[2], sys.argv[3])
    elif len(sys.argv) >= 4 and sys.argv[1] == 'painel':
        painel(sys.argv[2], sys.argv[3])
    else:
        sys.exit(__doc__)
