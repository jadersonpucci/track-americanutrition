// 11/12/2026: grams 320 no item (0,32 kg por frasco, o mesmo do no Etiqueta US). Sem ele o pedido nascia com peso 0 e a
// etiqueta feita a mao no admin da Shopify falhava (AN-17103: 'valor orcado nao correspondeu ao preco recalculado').
const pi = $json;
const md = pi.metadata || {};
const esc = function(v){ return (v===undefined||v===null||v==='') ? 'NULL' : "'"+String(v).replace(/'/g,"''")+"'"; };
const intOr = function(v){ var n=parseInt(v,10); return Number.isFinite(n)? String(n) : 'NULL'; };
const pi_id = pi.id;
const paid = pi.status === 'succeeded';
const status = paid ? 'converted' : 'pending';
var qty = parseInt(md.qty,10); if(!Number.isFinite(qty)||qty<1) qty=1;
const country = md.country || 'United States';
const conv = paid ? 'now()' : 'NULL';
const cur = (pi.currency||'usd').toUpperCase();
const aff_ref = md.ref || md.aff_ref || '';
const bg_ref = md.bg_ref || '';
const cols = 'pi_id,status,email,first_name,last_name,ddi,phone,address,complement,city,state,zip,country,qty,coupon,subtotal_cents,discount_cents,shipping_cents,amount_cents,currency,shipping_method,utm_source,utm_medium,utm_campaign,utm_content,utm_term,convertido_em,updated_at';
const vals = [esc(pi_id),esc(status),esc(md.email),esc(md.first_name),esc(md.last_name),esc(md.ddi),esc(md.phone),esc(md.address),esc(md.complement),esc(md.city),esc(md.state),esc(md.zip),esc(country),intOr(qty),esc(md.coupon),intOr(md.subtotal_cents),intOr(md.discount_cents),intOr(md.shipping_cents),intOr(pi.amount),esc(pi.currency||'usd'),esc(md.shipping),esc(md.utm_source),esc(md.utm_medium),esc(md.utm_campaign),esc(md.utm_content),esc(md.utm_term),conv,'now()'].join(',');
const sets = ['status=EXCLUDED.status','email=COALESCE(EXCLUDED.email,public.carrinhos_us.email)','first_name=COALESCE(EXCLUDED.first_name,public.carrinhos_us.first_name)','last_name=COALESCE(EXCLUDED.last_name,public.carrinhos_us.last_name)','ddi=COALESCE(EXCLUDED.ddi,public.carrinhos_us.ddi)','phone=COALESCE(EXCLUDED.phone,public.carrinhos_us.phone)','address=COALESCE(EXCLUDED.address,public.carrinhos_us.address)','complement=COALESCE(EXCLUDED.complement,public.carrinhos_us.complement)','city=COALESCE(EXCLUDED.city,public.carrinhos_us.city)','state=COALESCE(EXCLUDED.state,public.carrinhos_us.state)','zip=COALESCE(EXCLUDED.zip,public.carrinhos_us.zip)','country=COALESCE(EXCLUDED.country,public.carrinhos_us.country)','qty=EXCLUDED.qty','coupon=COALESCE(EXCLUDED.coupon,public.carrinhos_us.coupon)','subtotal_cents=COALESCE(EXCLUDED.subtotal_cents,public.carrinhos_us.subtotal_cents)','discount_cents=COALESCE(EXCLUDED.discount_cents,public.carrinhos_us.discount_cents)','shipping_cents=COALESCE(EXCLUDED.shipping_cents,public.carrinhos_us.shipping_cents)','amount_cents=EXCLUDED.amount_cents','currency=EXCLUDED.currency','shipping_method=COALESCE(EXCLUDED.shipping_method,public.carrinhos_us.shipping_method)','utm_source=COALESCE(EXCLUDED.utm_source,public.carrinhos_us.utm_source)','utm_medium=COALESCE(EXCLUDED.utm_medium,public.carrinhos_us.utm_medium)','utm_campaign=COALESCE(EXCLUDED.utm_campaign,public.carrinhos_us.utm_campaign)','utm_content=COALESCE(EXCLUDED.utm_content,public.carrinhos_us.utm_content)','utm_term=COALESCE(EXCLUDED.utm_term,public.carrinhos_us.utm_term)',(paid ? 'convertido_em=COALESCE(public.carrinhos_us.convertido_em,now())' : 'convertido_em=public.carrinhos_us.convertido_em'),'updated_at=now()'].join(', ');
const upsert_sql = 'INSERT INTO public.carrinhos_us ('+cols+') VALUES ('+vals+') ON CONFLICT (pi_id) DO UPDATE SET '+sets+' RETURNING shopify_order_id, status;';
var subC = parseInt(md.subtotal_cents,10); if(!Number.isFinite(subC)) subC = (parseInt(pi.amount,10)||0) - (parseInt(md.shipping_cents,10)||0);
var discC = parseInt(md.discount_cents,10); if(!Number.isFinite(discC)) discC = 0;
var shipC = parseInt(md.shipping_cents,10); if(!Number.isFinite(shipC)) shipC = 0;
var unit_full = (qty>0 ? (subC/qty/100) : (subC/100)).toFixed(2);
var disc_dollars = (discC/100).toFixed(2);
var ship_dollars = (shipC/100).toFixed(2);
var total_dollars = ((parseInt(pi.amount,10)||0)/100).toFixed(2);
const fullPhone = ((md.ddi||'')+' '+(md.phone||'')).trim();
var shipRaw = String(md.shipping||'').trim();
var shipTitle;
if (shipRaw==='exp') { shipTitle='Express Shipping'; }
else if (shipRaw==='std' || shipRaw==='') { shipTitle='Standard Shipping'; }
else {
  var low = shipRaw.toLowerCase();
  var carrier = '';
  if (/usps|first class|priority mail|parcel select|ground advantage|media mail|retail ground/.test(low)) carrier='USPS';
  else if (/\bups\b/.test(low)) carrier='UPS';
  else if (/dhl/.test(low)) carrier='DHL';
  else if (/fedex/.test(low)) carrier='FedEx';
  shipTitle = (carrier && low.indexOf(carrier.toLowerCase())!==0) ? (carrier+' \u00b7 '+shipRaw) : shipRaw;
}
// --- GUARDA DE ENDERECO (jul/2026) ---
// Se a rua vier vazia do checkout, a Shopify descarta o shipping_address inteiro.
// Aqui o pedido nasce COM endereco parcial + tag de alerta ENDERECO-FALTANDO.
var addrRaw = String(md.address||'').trim();
var compRaw = String(md.complement||'').trim();
var addr_missing = !addrRaw;
var addr1 = addrRaw || compRaw || 'ENDERECO NAO INFORMADO - CONTATAR CLIENTE';
var addr2 = addrRaw ? compRaw : '';
var tagsOrder = addr_missing ? 'USA, ENDERECO-FALTANDO' : 'USA';
var noteBase = 'Checkout US (Stripe '+pi_id+')';
var noteFinal = addr_missing ? ('*** ENDERECO INCOMPLETO: rua nao informada no checkout. NAO ENVIAR antes de confirmar com o cliente. ***\n'+noteBase) : noteBase;
const note_attrs = [ { name:'pi_id', value: pi_id }, { name:'source', value:'checkout-us' }, { name:'coupon', value: (md.coupon||'') } ];
if (aff_ref) note_attrs.push({ name:'aff_ref', value: aff_ref });
if (bg_ref) note_attrs.push({ name:'bg_ref', value: bg_ref });
if (addr_missing) note_attrs.push({ name:'addr_missing', value: 'true' });
const order_payload = { order: { email: md.email||'', financial_status: 'paid', currency: cur, tags: tagsOrder, send_receipt: true, send_fulfillment_receipt: false, line_items: [{ variant_id: 46382792933548, quantity: qty, price: unit_full, grams: 320 }], shipping_lines: [{ title: shipTitle, price: ship_dollars, code: (md.shipping||'std') }], customer: { first_name: md.first_name||'', last_name: md.last_name||'', email: md.email||'' }, shipping_address: { first_name: md.first_name||'', last_name: md.last_name||'', address1: addr1, address2: addr2, city: md.city||'', province: md.state||'', zip: md.zip||'', country: country, phone: fullPhone }, note: noteFinal, note_attributes: note_attrs, transactions: [{ kind:'sale', status:'success', amount: total_dollars, currency: cur, gateway:'Stripe' }] } };
if (discC > 0) { order_payload.order.discount_codes = [{ code: (md.coupon||'DISCOUNT'), amount: disc_dollars, type: 'fixed_amount' }]; }
return [{ json: { pi_id: pi_id, is_paid: paid, status: status, addr_missing: addr_missing, upsert_sql: upsert_sql, order_payload: order_payload, aff_ref: aff_ref, bg_ref: bg_ref, coupon: (md.coupon||''), qty: qty, subtotal_usd: Number((subC/100).toFixed(2)), discount_usd: Number(disc_dollars), shipping_usd: Number(ship_dollars), currency: cur } }];
