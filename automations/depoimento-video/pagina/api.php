<?php
// https://avaliacoes.americanutrition.com/video/api.php : recebe os videos da campanha "Mande seu video" em partes.
// Fonte: automations/depoimento-video/pagina/api.php. Os arquivos ficam fora do public_html (videos-privados/), sem link publico.
//   POST ?acao=iniciar   JSON com dados e autorizacoes       -> {ok, id, t}
//   PUT  ?acao=parte&id&t&off   corpo = pedaco (ate 8 MB)    -> {ok, tem}   (retoma: devolve quantos bytes ja chegaram)
//   POST ?acao=concluir&id&t   confere e avisa a equipe      -> {ok, protocolo}
//   GET  ?acao=dados&id&k      metadados (o n8n confere aqui que o envio e verdadeiro)
//   POST ?acao=apagar&id&k    apaga o video e os dados (cliente cancelou a autorizacao)
//   GET  ?acao=ver&id&k[&baixar=1]   o video, so com a assinatura k
error_reporting(0);
const TERMO = '1.0';
const MAX = 1073741824;          // 1 GB por video
const PARTE = 8388608;           // 8 MB por pedaco
const POR_IP = 6;                // envios por IP em 24 h
const TETO = 64424509440;        // 60 GB no total
const N8N = 'https://n8n.americanutrition.com/webhook/video-depoimento-recebido';
$RAIZ = dirname(__DIR__, 2) . '/videos-privados';
if (!is_dir($RAIZ)) { mkdir($RAIZ, 0700, true); file_put_contents($RAIZ . '/.htaccess', "Require all denied\n"); }
if (!is_file($RAIZ . '/segredo')) { file_put_contents($RAIZ . '/segredo', bin2hex(random_bytes(32)), LOCK_EX); chmod($RAIZ . '/segredo', 0600); }
$SEG = trim(file_get_contents($RAIZ . '/segredo'));
header('X-Robots-Tag: noindex'); header('Cache-Control: no-store'); header('X-Content-Type-Options: nosniff');

function sai($d, $c = 200) { http_response_code($c); header('Content-Type: application/json; charset=utf-8'); echo json_encode($d, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES); exit; }
function erro($m, $c = 400) { sai(['ok' => false, 'erro' => $m], $c); }
function txt($v, $n) { return mb_substr(trim(preg_replace('/[\x00-\x1F\x7F<>]+/u', ' ', (string)$v)), 0, $n); }
function assina($q, $id) { global $SEG; return substr(hash_hmac('sha256', $q . ':' . $id, $SEG), 0, 32); }
function pasta($id) { global $RAIZ; if (!preg_match('/^[a-f0-9]{24}$/', $id)) erro('envio inválido', 404); $p = $RAIZ . '/' . $id; if (!is_dir($p)) erro('envio não encontrado', 404); return $p; }
function meta($p, $m = null) { if ($m !== null) { file_put_contents($p . '/meta.json', json_encode($m, JSON_UNESCAPED_UNICODE), LOCK_EX); return $m; } return json_decode(file_get_contents($p . '/meta.json'), true); }
$acao = $_GET['acao'] ?? ''; $id = (string)($_GET['id'] ?? ''); $met = $_SERVER['REQUEST_METHOD'];

if ($acao === 'iniciar' && $met === 'POST') {
  $b = json_decode(file_get_contents('php://input', false, null, 0, 20000), true);
  if (!is_array($b)) erro('dados inválidos');
  if (!empty($b['empresa'])) sai(['ok' => true, 'id' => bin2hex(random_bytes(12)), 't' => 'x']);   // campo escondido: robo
  $nome = txt($b['nome'] ?? '', 90); $fone = preg_replace('/\D/', '', (string)($b['whatsapp'] ?? '')); $email = strtolower(txt($b['email'] ?? '', 120));
  if (mb_strlen($nome) < 5 || strpos($nome, ' ') === false) erro('Escreva seu nome e sobrenome.');
  if (strlen($fone) === 10 || strlen($fone) === 11) $fone = '55' . $fone;
  if (strlen($fone) < 11 || strlen($fone) > 15) erro('Confira o WhatsApp, com DDD.');
  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) erro('Confira o e-mail.');
  foreach (['uso', 'saude', 'maior'] as $c) if (($b['aceite_' . $c] ?? false) !== true) erro('Marque as três autorizações para enviar.');
  $ext = strtolower((string)($b['ext'] ?? '')); $tam = (int)($b['tamanho'] ?? 0);
  if (!in_array($ext, ['mp4', 'mov', 'm4v', 'webm', '3gp'], true)) erro('Envie o vídeo em MP4 ou MOV.');
  if ($tam < 50000) erro('O arquivo parece vazio.');
  if ($tam > MAX) erro('O vídeo passa de 1 GB. Grave um mais curto ou mande pelo WhatsApp.');
  $ip = $_SERVER['HTTP_X_FORWARDED_FOR'] ?? $_SERVER['REMOTE_ADDR'] ?? ''; $ip = trim(explode(',', $ip)[0]);
  $lim = $RAIZ . '/limite.json'; $h = fopen($lim, 'c+'); flock($h, LOCK_EX); $L = json_decode(stream_get_contents($h), true) ?: [];
  $chave = substr(hash_hmac('sha256', $ip, $SEG), 0, 16); $agora = time();
  foreach ($L as $k => $v) { $L[$k] = array_values(array_filter($v, function ($x) use ($agora) { return $x > $agora - 86400; })); if (!$L[$k]) unset($L[$k]); }
  $cheio = count($L[$chave] ?? []) >= POR_IP; if (!$cheio) $L[$chave][] = $agora;
  ftruncate($h, 0); rewind($h); fwrite($h, json_encode($L)); fclose($h);
  if ($cheio) erro('Muitos envios hoje. Tente amanhã ou mande pelo WhatsApp.', 429);
  // apaga envios largados pela metade ha mais de 2 dias e soma o espaco
  $total = 0;
  foreach (glob($RAIZ . '/*', GLOB_ONLYDIR) as $d) {
    $m = json_decode(@file_get_contents($d . '/meta.json'), true) ?: [];
    if (empty($m['concluido']) && filemtime($d) < $agora - 172800 && preg_match('/^[a-f0-9]{24}$/', basename($d))) { array_map('unlink', glob($d . '/*')); rmdir($d); continue; }
    $total += (int)@filesize($d . '/video');
  }
  if ($total + $tam > TETO) erro('Não estamos recebendo pela página agora. Mande o vídeo pelo WhatsApp.', 503);
  $id = bin2hex(random_bytes(12)); $p = $RAIZ . '/' . $id; mkdir($p, 0700);
  touch($p . '/video');
  meta($p, ['id' => $id, 'nome' => $nome, 'whatsapp' => $fone, 'email' => $email, 'tempo_uso' => txt($b['tempo_uso'] ?? '', 40), 'credito' => txt($b['credito'] ?? '', 30),
    'duracao' => max(0, min(36000, (int)($b['duracao'] ?? 0))), 'ext' => $ext, 'tamanho' => $tam, 'origem' => txt($b['origem'] ?? '', 60), 'criado_em' => gmdate('c'), 'concluido' => null,
    'aceite' => ['termo' => TERMO, 'uso' => true, 'saude' => true, 'maior' => true, 'em' => gmdate('c'), 'ip' => $ip, 'navegador' => txt($_SERVER['HTTP_USER_AGENT'] ?? '', 250)]]);
  sai(['ok' => true, 'id' => $id, 't' => assina('envio', $id), 'parte' => 6291456]);
}

if (in_array($acao, ['parte', 'concluir'], true)) {
  $p = pasta($id); if (!hash_equals(assina('envio', $id), (string)($_GET['t'] ?? ''))) erro('envio inválido', 403);
  $m = meta($p); $arq = $p . '/video';
  if ($acao === 'parte') {
    if ($met !== 'PUT' && $met !== 'POST') erro('método', 405);
    if (!empty($m['concluido'])) sai(['ok' => true, 'tem' => (int)$m['tamanho']]);
    $f = fopen($arq, 'c+b'); if (!flock($f, LOCK_EX | LOCK_NB)) erro('ocupado', 423);
    fseek($f, 0, SEEK_END); $tem = ftell($f);
    if ((int)($_GET['off'] ?? -1) === $tem && $tem < $m['tamanho']) {
      $in = fopen('php://input', 'rb'); $n = stream_copy_to_stream($in, $f, min(PARTE, $m['tamanho'] - $tem) ); fflush($f); $tem += (int)$n;
    }
    flock($f, LOCK_UN); fclose($f); touch($p); sai(['ok' => true, 'tem' => $tem]);
  }
  clearstatcache(); if (filesize($arq) !== (int)$m['tamanho']) sai(['ok' => false, 'erro' => 'incompleto', 'tem' => filesize($arq)], 409);
  $cab = file_get_contents($arq, false, null, 0, 16);
  $eh = in_array(substr($cab, 4, 4), ['ftyp', 'moov', 'mdat', 'wide', 'free', 'skip'], true) || substr($cab, 0, 4) === "\x1A\x45\xDF\xA3";
  if (!$eh) erro('O arquivo não parece ser um vídeo. Envie em MP4 ou MOV.', 415);
  if (empty($m['concluido'])) { $m['concluido'] = gmdate('c'); meta($p, $m); }
  if (empty($m['avisado'])) {
    $c = curl_init(N8N); curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 25, CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
      CURLOPT_POSTFIELDS => json_encode(['id' => $id, 'k' => assina('ver', $id)])]);
    $r = json_decode((string)curl_exec($c), true); curl_close($c);
    if (!empty($r['ok'])) { $m['avisado'] = gmdate('c'); meta($p, $m); }
    else { file_put_contents($RAIZ . '/falhas.log', gmdate('c') . ' ' . $id . "\n", FILE_APPEND | LOCK_EX); sai(['ok' => false, 'erro' => 'registro', 'tentar' => true], 502); }
  }
  sai(['ok' => true, 'protocolo' => strtoupper(substr($id, 0, 6))]);
}

if (in_array($acao, ['dados', 'ver', 'apagar'], true)) {
  $p = pasta($id); if (!hash_equals(assina('ver', $id), (string)($_GET['k'] ?? ''))) erro('link inválido', 403);
  if ($acao === 'apagar') { if ($met !== 'POST') erro('método', 405); foreach (['video', 'meta.json'] as $x) @unlink($p . '/' . $x); rmdir($p); sai(['ok' => !is_dir($p)]); }
  $m = meta($p); if (empty($m['concluido'])) erro('envio incompleto', 409);
  if ($acao === 'dados') sai(['ok' => true, 'dados' => $m]);
  $arq = $p . '/video'; $tam = filesize($arq); $ini = 0; $fim = $tam - 1;
  $tipo = ['mp4' => 'video/mp4', 'm4v' => 'video/mp4', 'mov' => 'video/mp4', 'webm' => 'video/webm', '3gp' => 'video/3gpp'][$m['ext']] ?? 'video/mp4';
  if (!empty($_GET['baixar'])) header('Content-Disposition: attachment; filename="depoimento-' . substr($id, 0, 6) . '.' . $m['ext'] . '"');
  if (preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'] ?? '', $r)) {
    if ($r[1] === '') { $ini = max(0, $tam - (int)$r[2]); } else { $ini = (int)$r[1]; if ($r[2] !== '') $fim = min($fim, (int)$r[2]); }
    if ($ini > $fim) { header('Content-Range: bytes */' . $tam); http_response_code(416); exit; }
    http_response_code(206); header("Content-Range: bytes $ini-$fim/$tam");
  }
  header('Content-Type: ' . $tipo); header('Accept-Ranges: bytes'); header('Content-Length: ' . ($fim - $ini + 1));
  if ($met === 'HEAD') exit; while (ob_get_level()) ob_end_clean(); set_time_limit(0);
  $f = fopen($arq, 'rb'); fseek($f, $ini); $falta = $fim - $ini + 1;
  while ($falta > 0 && !connection_aborted()) { $x = fread($f, min(262144, $falta)); if ($x === false || $x === '') break; echo $x; flush(); $falta -= strlen($x); }
  exit;
}
erro('ação desconhecida', 404);
