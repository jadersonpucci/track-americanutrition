// AN - AppMax (Painel), POST /webhook/appmax-painel-api { t, acao, ... }. t = checkout_config.pix_admin_token (o mesmo do
// painel de provedor do PIX). Acoes: estado | definir {chave, valor} | voltar_tudo | testar.
// Trava de seguranca: so liga 'appmax' num metodo depois de um "testar" OK no ambiente atual (credencial funcionando)
// e com o External ID desse ambiente preenchido (sem ele o checkout nao tokeniza o cartao).
const w = $('API').first().json || {};
let b = w.body || {};
if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
const L = $input.first().json || {};
const cfg = L.cfg || {};
const lit = (v) => v == null ? 'null' : "'" + String(v).replace(/'/g, "''") + "'";
const fim = (resposta, extra) => [{ json: Object.assign({ resposta, sql: 'select 1', path: '' }, extra || {}) }];
if (!cfg.pix_admin_token || String(b.t || '') !== cfg.pix_admin_token) return fim({ ok: false, erro: 'nao autorizado' });
const env = cfg.appmax_env === 'producao' ? 'producao' : 'sandbox';
const estado = () => ({
  ok: true,
  provedores: { cartao: cfg.card_provider || 'pagarme', pix: cfg.pix_provider || 'inter', boleto: cfg.boleto_provider || 'inter' },
  ambiente: env,
  external_id: { sandbox: !!cfg.appmax_external_id_sandbox, producao: !!cfg.appmax_external_id_producao },
  webhook_secret: !!cfg.appmax_webhook_secret,
  teste_ok: { sandbox: cfg.appmax_teste_ok_sandbox || null, producao: cfg.appmax_teste_ok_producao || null },
  taxas: { cartao_pct: cfg.appmax_taxa_cartao_pct || '', cartao_fixa: cfg.appmax_taxa_cartao_fixa || '', pix_pct: cfg.appmax_taxa_pix_pct || '', boleto_fixa: cfg.appmax_taxa_boleto_fixa || '' },
  resumo: L.resumo || [], ultimos: L.ultimos || []
});
const acao = String(b.acao || 'estado');
if (acao === 'estado') return fim(estado());
const upsert = (k, v) => 'insert into checkout_config (chave, valor, atualizado_em) values (' + lit(k) + ', ' + lit(v) + ", now()) on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()";
if (acao === 'voltar_tudo') {
  return fim({ ok: true, msg: 'Voltou: cartão no Pagar.me, Pix e boleto no Inter.' }, { sql: [upsert('card_provider', 'pagarme'), upsert('pix_provider', 'inter'), upsert('boleto_provider', 'inter')].join(';\n') });
}
if (acao === 'testar') {
  // GET de um pedido que nao existe: 404 = credencial OK (chegou na API autenticado); 401/403 = credencial errada.
  return [{ json: { resposta: null, sql: 'select 1', env, method: 'GET', path: '/v1/orders/1', testando: true } }];
}
if (acao === 'definir') {
  const k = String(b.chave || ''), v = String(b.valor == null ? '' : b.valor).trim();
  const PROV = { card_provider: ['pagarme', 'appmax'], pix_provider: ['inter', 'pagarme', 'appmax'], boleto_provider: ['inter', 'pagarme', 'appmax'], appmax_env: ['sandbox', 'producao'] };
  const LIVRE = { appmax_external_id_sandbox: /^[A-Za-z0-9-]{8,80}$/, appmax_external_id_producao: /^[A-Za-z0-9-]{8,80}$/, appmax_webhook_secret: /^[\x21-\x7e]{32,64}$/,
    appmax_taxa_cartao_pct: /^(\d{1,2}([.,]\d{1,3})?)?$/, appmax_taxa_cartao_fixa: /^(\d{1,2}([.,]\d{1,2})?)?$/, appmax_taxa_pix_pct: /^(\d{1,2}([.,]\d{1,3})?)?$/, appmax_taxa_boleto_fixa: /^(\d{1,2}([.,]\d{1,2})?)?$/ };
  if (PROV[k]) {
    if (PROV[k].indexOf(v) < 0) return fim({ ok: false, erro: 'valor invalido para ' + k });
    if (v === 'appmax') {
      if (!cfg['appmax_teste_ok_' + env]) return fim({ ok: false, erro: 'Teste a conexão com a AppMax (' + env + ') antes de ligar.' });
      if (k === 'card_provider' && !cfg['appmax_external_id_' + env]) return fim({ ok: false, erro: 'Preencha o External ID da loja (' + env + ') antes de ligar o cartão.' });
    }
    const extra = [];
    if (k === 'appmax_env' && v !== env) { extra.push(upsert('card_provider', 'pagarme'), upsert('pix_provider', cfg.pix_provider === 'appmax' ? 'inter' : (cfg.pix_provider || 'inter')), upsert('boleto_provider', cfg.boleto_provider === 'appmax' ? 'inter' : (cfg.boleto_provider || 'inter'))); }
    return fim({ ok: true, msg: k + ' = ' + v + (extra.length ? ' (trocar de ambiente desliga a AppMax ate testar de novo)' : '') }, { sql: [upsert(k, v)].concat(extra).join(';\n') });
  }
  if (LIVRE[k]) {
    if (!LIVRE[k].test(v)) return fim({ ok: false, erro: 'formato invalido para ' + k });
    return fim({ ok: true, msg: k + ' salvo' }, { sql: upsert(k, v) });
  }
  return fim({ ok: false, erro: 'chave nao permitida' });
}
return fim({ ok: false, erro: 'acao desconhecida' });
