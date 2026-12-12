// AppMax · Atualizar pedido (sub-workflow), no "Montar leitura". Entrada: { id: 'amx_<n>', force?: bool, motivo? }.
const j = $input.first().json || {};
const id = 'amx_' + String(j.id || '').replace(/^amx_/, '').replace(/[^0-9]/g, '');
return [{ json: { id, force: j.force === true, origem: String(j.origem || ''), query: "select (select row_to_json(p) from appmax_pedidos p where p.id = '" + id + "') as row, (select json_object_agg(chave, valor) from checkout_config where chave like 'appmax%') as cfg" } }];
