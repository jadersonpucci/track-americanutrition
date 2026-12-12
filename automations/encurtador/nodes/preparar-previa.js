// [Encurtador de URL - AN Links] (n8n wF0BxqnZkjKrXXzn), no "Preparar previa", entre o Webhook e o HTTP Request.
// 11/12/2026, pedido do Jaderson: todo link curto sai com previa (imagem, titulo e descricao) para o WhatsApp.
// O redirecionador do AN Links so entrega previa propria quando o link tem og_*; sem isso ele so faz 302 e o
// WhatsApp precisava seguir seguro -> americanutrition.com -> www (dois saltos) e as vezes desistia sem imagem.
// 1) dominio da loja sem www vira www (um salto a menos);
// 2) le og:image / og:title (ou <title>) / og:description da pagina de destino (5s; falhou, segue sem previa).
// Na acao 'og' quem chama ja manda a previa: aqui so normaliza o endereco.
const b = $input.first().json.body || {};
let url = String(b.url || '').trim();
url = url.replace(/^http:\/\//i, 'https://').replace(/^https:\/\/americanutrition\.com(?=[\/?#]|$)/i, 'https://www.americanutrition.com');

const ent = (s) => String(s || '')
  .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
  .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
  .replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&quot;/g, '"')
  .replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const og = { og_title: '', og_description: '', og_image: '' };
// checkout so com o ImunoFosfo Vegano: a arte vegana vem do gatilho anl_links_og_vegano, que so age sem og_image
const veganoSo = /checkout\.americanutrition\.com\/.*items=44436756267180(%3A|:)[0-9]+(%3A|:)?[0-9]*(&|$)/i.test(url);
if (b.acao !== 'og' && !veganoSo && /^https:\/\//i.test(url) && !/\.pdf(\?|#|$)/i.test(url)) {
  try {
    const html = await this.helpers.httpRequest({
      method: 'GET', url, timeout: 5000, json: false,
      headers: { 'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)', 'Accept-Language': 'pt-BR,pt;q=0.9' },
    });
    const s = String(html || '').slice(0, 400000);
    const meta = (p) => {
      const a = s.match(new RegExp('<meta[^>]+(?:property|name)=["\']' + p + '["\'][^>]*content=["\']([^"\']*)["\']', 'i'))
        || s.match(new RegExp('<meta[^>]+content=["\']([^"\']*)["\'][^>]*(?:property|name)=["\']' + p + '["\']', 'i'));
      return a ? ent(a[1]) : '';
    };
    const img = meta('og:image') || meta('twitter:image');
    if (/^https?:\/\//i.test(img)) {
      // na loja o <title> vem em portugues (o og:title de produto as vezes vem em ingles);
      // no resto (checkout etc.) o og:title e o melhor ("ImunoFosfo 90 caps — Finalize sua compra")
      const titulo = ent((s.match(/<title[^>]*>([^<]*)/i) || [])[1] || '');
      const daLoja = /^https:\/\/www\.americanutrition\.com\//i.test(url);
      og.og_title = (daLoja ? (titulo || meta('og:title')) : (meta('og:title') || titulo)).slice(0, 200);
      og.og_description = (meta('og:description') || meta('description')).slice(0, 300);
      og.og_image = img.replace(/^http:\/\//i, 'https://').replace(/^\/\//, 'https://');
    }
  } catch (e) { /* sem previa: o link sai como antes */ }
}
return [{ json: Object.assign({ url }, og) }];
