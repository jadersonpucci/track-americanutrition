// [Serena WhatsApp] Entrada Samuel (zeJ8nScEpt7TckFb), ramo paralelo "Origem: extrair" (16/12/2026).
// Religa a atribuicao propria da Serena, que morreu com o Respond.io em 08/09/2026: o gatilho "Click-to-Chat Ads"
// do Respond.io chamava /webhook/serena-origem e o casamento do botao do site ([AN-XXXXXX] -> wpp_cliques) tambem
// era feito la. Agora a Entrada le direto o evento da Evolution:
//   - anuncio que abre conversa no WhatsApp: contextInfo.externalAdReply (sourceId = id do anuncio, ctwaClid);
//   - botao do site: codigo [AN-XXXXXX] na primeira mensagem (gerado pelo site e gravado em wpp_cliques).
// Nao mexe na resposta da Serena: so devolve item quando ha origem; o resto do fluxo nao depende deste ramo.
const p = $input.first().json.body || $input.first().json;
const ev = String(p.event || '').toLowerCase().replace(/_/g, '.');
if (ev !== 'messages.upsert') return [];
const d = p.data || {};
const key = d.key || {};
if (key.fromMe === true) return [];
const jid = String(key.remoteJid || '');
if (!jid || jid.endsWith('@g.us') || jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return [];

const m = d.message || {};
const inner = (m.ephemeralMessage && m.ephemeralMessage.message) || (m.viewOnceMessage && m.viewOnceMessage.message) || (m.viewOnceMessageV2 && m.viewOnceMessageV2.message) || m;

// mesma identidade da Triagem: @lid usa remoteJidAlt/senderPn; senao o SQL procura em wa_identidades
const isLid = jid.endsWith('@lid');
const lid = isLid ? jid.split('@')[0].replace(/\D/g, '') : '';
const raw = isLid ? String(key.remoteJidAlt || key.senderPn || d.senderPn || key.participantAlt || '') : jid;
let tel = raw.split('@')[0].split(':')[0].replace(/\D/g, '');
if (tel && (tel.length < 10 || tel.length > 15)) tel = '';
if (!tel && !lid) return [];

const pega = (o, c) => (o && o[c]) ? String(o[c]) : '';
const texto = String(inner.conversation || pega(inner.extendedTextMessage, 'text') || pega(inner.imageMessage, 'caption') || pega(inner.videoMessage, 'caption') || '').trim();

// contextInfo vem no topo do evento (Evolution v2) e/ou dentro da mensagem
const ctx = Object.assign({}, d.contextInfo || {});
for (const v of Object.values(inner)) if (v && typeof v === 'object' && v.contextInfo) Object.assign(ctx, v.contextInfo);
const ad = ctx.externalAdReply || null;
const ctwa = String((ad && ad.ctwaClid) || ctx.ctwaClid || '').slice(0, 500);
let adId = ad ? String(ad.sourceId || '') : '';
if (ad && !adId && ctwa) adId = 'ctwa:' + ctwa.slice(0, 40);

const codigo = ((texto.match(/\[AN-([A-Z0-9]{4,10})\]/i) || [])[1] || '').toUpperCase();
if (!adId && !codigo) return [];

const adLimpo = {};
if (ad) for (const [k, v] of Object.entries(ad)) if (!/thumb/i.test(k)) adLimpo[k] = String(v).slice(0, 300);
return [{ json: {
  telefone: tel, lid: lid, nome: String(d.pushName || '').trim().slice(0, 80), texto: texto.slice(0, 300),
  codigo: codigo, ad_id: adId, ad_url: ad ? String(ad.sourceUrl || '').slice(0, 500) : '', ad_title: ad ? String(ad.title || '').slice(0, 200) : '',
  ctwa_clid: ctwa,
  bruto: { fonte: 'evolution', msg_id: String(key.id || ''), conversionSource: ctx.conversionSource || null,
    entryPoint: ctx.entryPointConversionSource || null, entryApp: ctx.entryPointConversionApp || null, ad: ad ? adLimpo : null }
} }];
