# Gera o codigo SDK dos workflows da AppMax a partir dos arquivos em nodes/ (evita erro de escape ao embutir JS).
import json, sys, os
D = os.path.dirname(os.path.abspath(__file__))
def js(name): return json.dumps(open(os.path.join(D, 'nodes', name)).read())
PG = "{ postgres: { id: 'wXEAOLDYpG7MuiLL', name: 'Postgres account' } }"
CHAMADA = 'iQQ9hZ6hh2bi6iS4'
def code(var, name, f, extra=''):
    return f"const {var} = node({{ type: 'n8n-nodes-base.code', version: 2, config: {{ name: {json.dumps(name)}, {extra}parameters: {{ jsCode: {js(f)} }} }} }});\n"
def pg(var, name, q, extra=''):
    return f"const {var} = node({{ type: 'n8n-nodes-base.postgres', version: 2.6, config: {{ name: {json.dumps(name)}, credentials: {PG}, {extra}parameters: {{ operation: 'executeQuery', query: {json.dumps(q)}, options: {{}} }} }} }});\n"
ATUALIZAR = 'VBIQW0UauXebjyrY'
def ex(var, name, wid=None):
    return f"const {var} = node({{ type: 'n8n-nodes-base.executeWorkflow', version: 1.2, config: {{ name: {json.dumps(name)}, parameters: {{ source: 'database', workflowId: {{ __rl: true, mode: 'id', value: '{wid or CHAMADA}' }}, mode: 'each', options: {{ waitForSubWorkflow: true }} }} }} }});\n"
def iff(var, name, expr):
    return f"const {var} = ifElse({{ version: 2.2, config: {{ name: {json.dumps(name)}, parameters: {{ conditions: {{ options: {{ caseSensitive: true, leftValue: '', typeValidation: 'loose', version: 2 }}, conditions: [{{ leftValue: {json.dumps(expr)}, rightValue: true, operator: {{ type: 'boolean', operation: 'true', singleValue: true }} }}], combinator: 'and' }}, options: {{}} }} }} }});\n"
HDR = "import { workflow, node, trigger, ifElse } from '@n8n/workflow-sdk';\n\n"

def atualizar():
    s = HDR
    s += "const entrada = trigger({ type: 'n8n-nodes-base.executeWorkflowTrigger', version: 1.2, config: { name: 'Entrada', parameters: { inputSource: 'passthrough' } } });\n"
    s += code('montar', 'Montar leitura', 'atualizar-entrada.js')
    s += pg('ler', 'Ler', '={{ $json.query }}')
    s += code('precisa', 'Precisa consultar?', 'atualizar-precisa.js')
    s += ex('consulta', 'Consultar AppMax')
    s += code('aplicar', 'Aplicar', 'consulta-aplicar.js')
    s += pg('gravar', 'Gravar status', '={{ $json.sql }}', 'alwaysOutputData: true, ')
    s += code('decidir', 'Decidir', 'atualizar-decidir.js')
    s += pg('finEst', 'Financeiro (estorno)', '={{ $json.finSql }}', 'executeOnce: true, alwaysOutputData: true, ')
    s += iff('temAlerta', 'Tem alerta?', "={{ $('Decidir').first().json.temAlerta }}")
    s += "const tg = node({ type: 'n8n-nodes-base.telegram', version: 1.2, config: { name: 'Alerta Telegram', credentials: { telegramApi: { id: '5FInpXVy62zrG60P', name: 'Telegram account' } }, onError: 'continueRegularOutput', parameters: { resource: 'message', operation: 'sendMessage', chatId: '-1003766435449', text: \"={{ $('Decidir').first().json.alerta }}\", additionalFields: { parse_mode: 'HTML', appendAttribution: false } } } });\n"
    s += pg('trava', 'Reivindicar', "={{ $('Decidir').first().json.confirmar ? \"update appmax_pedidos set confirmado_shopify_em = now() where id = '\" + $('Decidir').first().json.id + \"' and confirmado_shopify_em is null returning id\" : \"select null::text as id where false\" }}", 'alwaysOutputData: true, ')
    s += code('criar', 'Criar pedido (order.paid)', 'atualizar-criar-pedido.js')
    s += pg('finVenda', 'Financeiro (venda)', '={{ $json.finSql }}', 'alwaysOutputData: true, ')
    s += "const fim = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Fim', executeOnce: true, parameters: { jsCode: \"const D = $('Decidir').first().json || {};\\nreturn [{ json: { ok: true, id: D.id, status: D.novo } }];\" } } });\n"
    s += """
// Termina sempre no "Fim" (no unico): quem chama le o pedido no banco depois. IF no fim devolvia a saida errada.
export default workflow('appmax-atualizar-pedido', 'AppMax · Atualizar pedido')
  .add(entrada).to(montar).to(ler).to(precisa).to(consulta).to(aplicar).to(gravar).to(decidir).to(finEst)
  .to(trava).to(criar).to(finVenda).to(temAlerta.onTrue(tg.to(fim)).onFalse(fim));
"""
    return s

CFGQ = "select coalesce(json_object_agg(chave, valor), '{}'::json) as cfg from checkout_config where chave like 'appmax%' or chave in ('card_provider', 'pix_provider', 'boleto_provider')"
def wh(var, name, method, path, mode, extra_opts=''):
    return f"const {var} = trigger({{ type: 'n8n-nodes-base.webhook', version: 2.1, config: {{ name: {json.dumps(name)}, parameters: {{ httpMethod: '{method}', path: '{path}', responseMode: '{mode}', options: {{ {extra_opts} }} }} }} }});\n"
def resp(var, name, expr):
    return f"const {var} = node({{ type: 'n8n-nodes-base.respondToWebhook', version: 1.4, config: {{ name: {json.dumps(name)}, parameters: {{ respondWith: 'json', responseBody: {json.dumps(expr)}, options: {{ responseHeaders: {{ entries: [{{ name: 'Access-Control-Allow-Origin', value: '*' }}] }} }} }} }} }});\n"
def cron(var, name, minutes):
    return f"const {var} = trigger({{ type: 'n8n-nodes-base.scheduleTrigger', version: 1.2, config: {{ name: {json.dumps(name)}, parameters: {{ rule: {{ interval: [{{ field: 'minutes', minutesInterval: {minutes} }}] }} }} }} }});\n"

def provedor():
    s = HDR
    # criar
    s += wh('wCriar', 'Criar (checkout)', 'POST', 'checkout-appmax-criar', 'responseNode')
    s += pg('cfg', 'Config', CFGQ)
    s += code('prep', 'Preparar', 'criar-preparar.js')
    s += ex('exCli', 'AppMax: cliente')
    s += code('mPed', 'Montar Pedido', 'criar-pedido.js')
    s += ex('exPed', 'AppMax: pedido')
    s += code('mPag', 'Montar Pagamento', 'criar-pagamento.js')
    s += ex('exPag', 'AppMax: pagamento')
    s += code('fmt', 'Formatar', 'criar-formatar.js')
    s += pg('grv', 'Gravar', '={{ $json.sql }}', 'alwaysOutputData: true, ')
    s += resp('rCriar', 'Responder (criar)', "={{ JSON.stringify($('Formatar').first().json.resposta) }}")
    # status
    s += wh('wSt', 'Status (checkout)', 'GET', 'appmax-status', 'responseNode')
    s += "const sId = node({ type: 'n8n-nodes-base.code', version: 2, config: { name: 'Status: id', parameters: { jsCode: \"const q = ($input.first().json || {}).query || {};\\nconst id = 'amx_' + String(q.order_id || '').replace(/^amx_/, '').replace(/[^0-9]/g, '');\\nreturn [{ json: { id, force: false, origem: 'status' } }];\" } } });\n"
    s += ex('sAt', 'Atualizar pedido', ATUALIZAR)
    s += pg('sLer', 'Status: ler', "={{ \"select (select row_to_json(p) from (select status, shopify_order_name, valor_centavos, email from appmax_pedidos where id = '\" + $('Status: id').first().json.id + \"') p) as row\" }}", 'executeOnce: true, alwaysOutputData: true, ')
    s += code('sResp', 'Status: responder', 'status-responder.js')
    s += resp('rSt', 'Responder (status)', '={{ JSON.stringify($json) }}')
    # eventos
    s += wh('wEv', 'Eventos (AppMax)', 'POST', 'appmax-eventos', 'onReceived', 'rawBody: true')
    s += pg('evCfg', 'Eventos: config', CFGQ)
    s += code('evVal', 'Eventos: validar', 'eventos-validar.js')
    s += pg('evIns', 'Eventos: gravar', '={{ $json.query }}', 'alwaysOutputData: true, ')
    s += code('evNext', 'Eventos: proximo passo', 'eventos-proximo.js')
    s += pg('evFin', 'Eventos: financeiro', '={{ $json.finSql }}', 'alwaysOutputData: true, ')
    s += iff('evIf', 'Reconsultar?', '={{ $json.reconsultar }}')
    s += ex('evAt', 'Eventos: atualizar pedido', ATUALIZAR)
    # estorno
    s += wh('wEst', 'Estorno (interno)', 'POST', 'appmax-estorno', 'responseNode')
    s += pg('estLer', 'Estorno: ler', "={{ \"select (select row_to_json(p) from appmax_pedidos p where p.id = '\" + String(($json.body || {}).order_id || '').replace(/[^a-z0-9_]/gi, '') + \"') as row, (select json_object_agg(chave, valor) from checkout_config where chave like 'appmax%') as cfg\" }}")
    s += code('estPrep', 'Estorno: preparar', 'estorno-preparar.js')
    s += ex('estEx', 'AppMax: estorno')
    s += code('estResp', 'Estorno: resposta', 'estorno-responder.js')
    s += pg('estGrv', 'Estorno: gravar', '={{ $json.sql }}', 'alwaysOutputData: true, ')
    s += resp('rEst', 'Responder (estorno)', "={{ JSON.stringify($('Estorno: resposta').first().json.resposta) }}")
    # conferencia
    s += cron('cConf', 'Conferencia (10 min)', 10)
    s += pg('cfLer', 'Conferencia: pendentes', "select id, true as force, 'cron' as origem from appmax_pedidos where (status in ('pending', 'authorized') and criado_em > now() - interval '3 days' and (consultado_em is null or consultado_em < now() - interval '5 minutes')) or (status = 'paid' and confirmado_shopify_em is null) order by criado_em limit 30")
    s += ex('cfEx', 'Conferencia: atualizar', ATUALIZAR)
    # rastreio
    s += cron('cRas', 'Rastreio (30 min)', 30)
    s += pg('rLer', 'Rastreio: pedidos', "select id, ambiente, appmax_order_id, email, criado_em, rastreio_enviado_em from appmax_pedidos where status = 'paid' and ambiente = 'producao' and confirmado_shopify_em is not null and (rastreio_enviado_em is null or shopify_order_name is null) and criado_em > now() - interval '60 days' order by criado_em limit 15")
    s += code('rBus', 'Rastreio: buscar', 'rastreio-buscar.js')
    s += ex('rEx', 'AppMax: rastreio')
    s += code('rGrv', 'Rastreio: gravar', 'rastreio-gravar.js')
    s += pg('rSql', 'Rastreio: salvar', '={{ $json.sql }}', 'alwaysOutputData: true, ')
    # config publica do checkout (GET /webhook/appmax-checkout-cfg)
    s += wh('wCfg', 'Config do checkout', 'GET', 'appmax-checkout-cfg', 'responseNode')
    s += pg('cfgLer', 'Config do checkout: ler', "select coalesce(json_object_agg(chave, valor), '{}'::json) as cfg from checkout_config where chave in ('card_provider', 'appmax_env', 'appmax_external_id_sandbox', 'appmax_external_id_producao')")
    s += code('cfgMontar', 'Config do checkout: montar', 'checkout-cfg.js')
    s += "const cfgResp = node({ type: 'n8n-nodes-base.respondToWebhook', version: 1.4, config: { name: 'Config do checkout: responder', parameters: { respondWith: 'json', responseBody: '={{ JSON.stringify($json) }}', options: { responseHeaders: { entries: [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Cache-Control', value: 'public, max-age=60' }] } } } } });\n"
    s += """
export default workflow('appmax-provedor', 'AN - AppMax (Provedor)')
  .add(wCriar).to(cfg).to(prep).to(exCli).to(mPed).to(exPed).to(mPag).to(exPag).to(fmt).to(grv).to(rCriar)
  .add(wSt).to(sId).to(sAt).to(sLer).to(sResp).to(rSt)
  .add(wEv).to(evCfg).to(evVal).to(evIns).to(evNext).to(evFin)
  .add(evNext).to(evIf.onTrue(evAt))
  .add(wEst).to(estLer).to(estPrep).to(estEx).to(estResp).to(estGrv).to(rEst)
  .add(cConf).to(cfLer).to(cfEx)
  .add(cRas).to(rLer).to(rBus).to(rEx).to(rGrv).to(rSql)
  .add(wCfg).to(cfgLer).to(cfgMontar).to(cfgResp);
"""
    return s

if __name__ == '__main__':
    out = {'atualizar': atualizar, 'provedor': provedor}[sys.argv[1]]()
    open(os.path.join(D, sys.argv[1] + '.workflow.js'), 'w').write('// GERADO por build.py a partir de nodes/*.js. Edite os nodes e rode de novo.\n' + out)
    print(out)
