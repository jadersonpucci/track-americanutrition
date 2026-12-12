// [Afiliados - Painel + Deploy] no "Servir": entrega o painel gravado no static data
// e injeta as tags de previa (Open Graph) para o link ficar bonito no WhatsApp (08/12/2026).
const sd = $getWorkflowStaticData('global');
let html = sd.painel_html || '<h1>Painel ainda nao publicado</h1>';
const IMG = 'https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/painel-parceiro-og.jpg?v=1796753879';
const OG = [
  '<meta name="description" content="Acompanhe suas vendas, comissões e links de parceiro da America Nutrition.">',
  '<meta property="og:type" content="website">',
  '<meta property="og:site_name" content="America Nutrition">',
  '<meta property="og:title" content="Painel do Parceiro · America Nutrition">',
  '<meta property="og:description" content="Acompanhe suas vendas, comissões e links de parceiro em um só lugar.">',
  '<meta property="og:url" content="https://representantes.americanutrition.com/">',
  '<meta property="og:image" content="' + IMG + '">',
  '<meta property="og:image:secure_url" content="' + IMG + '">',
  '<meta property="og:image:type" content="image/jpeg">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta name="twitter:card" content="summary_large_image">',
  '<meta name="twitter:image" content="' + IMG + '">',
  '<link rel="icon" href="https://cdn.shopify.com/s/files/1/0643/9000/4908/files/LOGOTIPO_COLORIDO_FUNDO_TRANSPARENTE_b3e90bc4-6ae7-457f-9786-a816a58d64ce.png">'
].join('\n');
if (html.indexOf('og:image') < 0) {
  const i = html.indexOf('</title>');
  html = i >= 0 ? html.slice(0, i + 8) + '\n' + OG + html.slice(i + 8) : html.replace(/<head[^>]*>/i, m => m + '\n' + OG);
}
return [{ json: { html } }];
