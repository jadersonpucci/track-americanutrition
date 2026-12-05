// No "Pagina" do [Serena Tool] Detalhes do Reembolso. GET /webhook/comprovante-estorno?p=AN-XXXXX&k=TOKEN.
// So abre com o token certo (md5 do numero + serena_config.comprovante_segredo). Mostra so o primeiro nome do cliente.
const ok = ($('Validar token').first().json || {}).ok === true;
const d = $input.first().json || {};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const css = '@page{size:A4;margin:16mm}*{box-sizing:border-box}body{font:15px/1.5 Helvetica,Arial,sans-serif;color:#111;margin:0;padding:24px 16px;background:#fff}.w{max-width:720px;margin:0 auto}.h{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #0b1f4b;padding-bottom:10px;margin-bottom:18px;gap:12px;flex-wrap:wrap}.h h1{font-size:22px;margin:0;color:#0b1f4b}.h small{color:#555}.ok{background:#e9f7ef;border:1px solid #1e8e4a;color:#14632f;border-radius:6px;padding:12px 14px;margin-bottom:18px}.ok b{font-size:18px;display:block}table{width:100%;border-collapse:collapse}td{padding:7px 0;border-bottom:1px solid #e6e9f0;vertical-align:top}td:first-child{color:#555;width:45%}td:last-child{font-weight:600;overflow-wrap:anywhere}.box{background:#f3f5fa;border-radius:6px;padding:12px 14px;margin-top:18px}.f{margin-top:18px;font-size:12px;color:#666}.b{display:inline-block;margin-top:14px;padding:10px 16px;background:#0b1f4b;color:#fff;border-radius:6px;text-decoration:none;cursor:pointer;border:0;font-size:15px}@media print{.b{display:none}}';
const pagina = corpo => '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Comprovante de estorno</title><style>' + css + '</style></head><body><div class="w">' + corpo + '</div></body></html>';
if (!ok || !d.reembolsado) {
  return [{ json: { html: pagina('<div class="h"><h1>Comprovante de estorno</h1><small>America Nutrition</small></div><p>Nao encontramos este comprovante. Confira o link recebido ou fale com o nosso atendimento.</p>') } }];
}
const linha = (k, v) => v ? '<tr><td>' + esc(k) + '</td><td>' + esc(v) + '</td></tr>' : '';
const nome = String(d.cliente_nome || '').trim().split(/\s+/)[0] || '';
const hoje = new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
const parcelado = d.cartao && Number(d.parcelas) > 1;
const corpo = '<div class="h"><h1>Comprovante de estorno</h1><small>America Nutrition · emitido em ' + esc(hoje) + '</small></div>'
  + '<div class="ok"><b>Estorno ' + (d.integral ? 'integral ' : '') + 'concluído: ' + esc(d.valor) + '</b>Valor devolvido em ' + esc(d.data) + ' (horário de Brasília).</div>'
  + '<table>' + linha('Pedido', d.pedido) + linha('Cliente', nome) + linha('Forma de devolução', d.cartao ? ('Cartão ' + d.cartao) : d.forma)
  + linha('Compra', d.cartao ? (Number(d.parcelas) > 1 ? 'Parcelada em ' + d.parcelas + 'x' : 'À vista') : '')
  + linha('Código de autorização da compra', d.autorizacao) + linha('NSU', d.nsu) + linha('Código do estorno', d.codigo_estorno)
  + linha('Identificador da devolução Pix', d.pix_referencia) + linha('Situação', 'Concluído') + '</table>'
  + (parcelado ? '<div class="box"><b>Compra parcelada</b><br>O banco que emitiu o cartão continua lançando as parcelas nas faturas e lança também o crédito do estorno, que cobre o valor total. O crédito aparece na fatura atual ou na seguinte, conforme a data de fechamento do cartão. Se não aparecer, o banco localiza o estorno pelo código de autorização e pelo NSU acima.</div>' : '')
  + '<button class="b" onclick="window.print()">Salvar em PDF</button>'
  + '<div class="f">Dados conforme o registro da transação no processador de pagamento. Documento emitido pela America Nutrition.</div>';
return [{ json: { html: pagina(corpo) } }];
