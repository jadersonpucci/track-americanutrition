<?php
// https://representantes.americanutrition.com/cadastro/ : o mesmo painel, aberto direto no cadastro e com a prévia
// própria no WhatsApp ("Seja um representante"). Fonte: automations/afiliados/cadastro/hostinger-cadastro-index.php
$ch = curl_init('https://n8n.americanutrition.com/webhook/afiliados');
curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_FOLLOWLOCATION => true, CURLOPT_TIMEOUT => 20]);
$html = curl_exec($ch);
curl_close($ch);
header('Content-Type: text/html; charset=utf-8');
if ($html === false || $html === '') { http_response_code(502); echo 'Não foi possível abrir o cadastro. Tente de novo em instantes.'; exit; }
$t = 'Seja um representante · America Nutrition';
$d = 'Indique com o seu link e ganhe 20% de comissão sobre os produtos. Cadastro online, sem estoque.';
$img = 'https://cdn.shopify.com/s/files/1/0643/9000/4908/t/27/assets/representante-cadastro-og.jpg?v=1797992035';
$url = 'https://representantes.americanutrition.com/cadastro/';
$html = preg_replace('~<title>.*?</title>~s', '<title>' . $t . '</title>', $html, 1);
foreach (['name="description"' => $d, 'property="og:title"' => $t, 'property="og:description"' => $d, 'property="og:url"' => $url,
          'property="og:image"' => $img, 'property="og:image:secure_url"' => $img, 'name="twitter:image"' => $img] as $a => $v) {
  $html = preg_replace('~<meta ' . preg_quote($a, '~') . ' content="[^"]*">~', '<meta ' . $a . ' content="' . $v . '">', $html, 1);
}
$html = preg_replace('~<head[^>]*>~i', '$0<script>if(!location.hash)history.replaceState(null,"","#cadastro")</script>', $html, 1);
echo $html;
