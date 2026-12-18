// AN - AppMax (Painel), no "Resultado": resposta do teste de conexao (grava appmax_teste_ok_<env> quando a API autenticou).
const r = $input.first().json || {};
const P = r._in || {};
if (!P.testando) return [{ json: { resposta: P.resposta, sql: P.sql || 'select 1' } }];
const st = Number(r.status || 0);
const ok = st === 404 || st === 200 || st === 422;
const lit = (v) => "'" + String(v).replace(/'/g, "''") + "'";
const k = 'appmax_teste_ok_' + P.env;
const sql = ok ? 'insert into checkout_config (chave, valor, atualizado_em) values (' + lit(k) + ', ' + lit(new Date().toISOString()) + ', now()) on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()'
  : "delete from checkout_config where chave = " + lit(k);
return [{ json: { resposta: { ok, ambiente: P.env, http: st, msg: ok ? 'Conexão com a AppMax OK (' + P.env + ').' : 'Falhou (' + P.env + '): HTTP ' + st + ' ' + (r.erro || '') + '. Confira a credencial "AppMax ' + (P.env === 'producao' ? 'Producao' : 'Sandbox') + '" no n8n.' }, sql } }];
