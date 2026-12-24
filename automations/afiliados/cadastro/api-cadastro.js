// [Afiliados - Cadastro + Termo] no "Cadastrar": POST /webhook/aff-cadastro (tela #cadastro do Painel do Parceiro).
// Valida, grava o representante em afiliados com status 'pending' no programa de 20% e devolve o codigo.
// Os dados extras (CPF, cidade, UF, pagina) e o registro do aceite do termo (versao, data, IP, navegador) vao em
// afiliados.observacoes (JSON), porque o usuario do n8n nao pode alterar a tabela.
// Segredos ficam so no n8n: o arquivo do repositorio usa os marcadores <<...>> (o build.py troca na hora do deploy).
const crypto = require('crypto');
const SB = 'https://supabase.americanutrition.com/rest/v1/';
const SK = '<<SUPABASE_SERVICE_KEY>>';
const APROVAR_SECRET = '<<APROVAR_SECRET>>';
const APROVAR_URL = 'https://n8n.americanutrition.com/webhook/aff-cadastro-aprovar';
const PROGRAMA_20 = '600ee580-2387-4752-8a85-7b95c4df1afe'; // "America Nutrition" 20%
const TERMO_VERSAO = '1.0';
const MAX_POR_IP_HORA = 5;

const root = $input.first().json || {};
const b = root.body || {};
const H = root.headers || {};
const http = (o) => this.helpers.httpRequest(o);
const enc = encodeURIComponent;
const NL = String.fromCharCode(10);
const sb = (method, path, body, prefer) => {
  const headers = { apikey: SK, Authorization: 'Bearer ' + SK, 'Content-Type': 'application/json' };
  if (prefer) headers.Prefer = prefer;
  return http({ method, url: SB + path, headers, body: body == null ? undefined : body, json: true, timeout: 20000 });
};
const fim = (status, body, extra) => [{ json: Object.assign({ status, body }, extra || {}) }];
const erro = (msg, campo, status) => fim(status || 400, { ok: false, erro: msg, campo: campo || null });
const dig = (s) => String(s == null ? '' : s).replace(/\D/g, '');
const txt = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n || 120);
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function cpfOk(c) {
  c = dig(c); if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  for (let t = 9; t < 11; t++) { let s = 0; for (let i = 0; i < t; i++) s += +c[i] * (t + 1 - i); if (+c[t] !== (s * 10) % 11 % 10) return false; }
  return true;
}
function hashPw(pw) { const salt = crypto.randomBytes(16).toString('hex'); return salt + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
const semAcento = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const assinatura = (id) => crypto.createHmac('sha256', APROVAR_SECRET).update(String(id)).digest('hex').slice(0, 24);

if (b.action !== 'cadastro') return erro('Requisicao invalida.');
// robo: o campo escondido "empresa" so e preenchido por bots; responde como se tivesse dado certo e nao grava nada
if (txt(b.empresa)) return fim(200, { ok: true, ref_code: '' });

const ip = txt(String(H['cf-connecting-ip'] || H['x-real-ip'] || String(H['x-forwarded-for'] || '').split(',')[0] || ''), 60);
const ua = txt(H['user-agent'], 300);
const sd = $getWorkflowStaticData('global');
const agora = Date.now();
sd.ips = sd.ips || {};
for (const k of Object.keys(sd.ips)) { sd.ips[k] = (sd.ips[k] || []).filter((t) => agora - t < 3600000); if (!sd.ips[k].length) delete sd.ips[k]; }
if (ip && (sd.ips[ip] || []).length >= MAX_POR_IP_HORA) return erro('Muitas tentativas seguidas. Tente de novo daqui a uma hora.', null, 429);
if (ip) sd.ips[ip] = (sd.ips[ip] || []).concat([agora]);

// ---------- validacao (mesmas regras da tela) ----------
const nomeCompleto = txt(b.nome_completo, 120);
const partes = nomeCompleto.split(' ').filter(Boolean);
if (partes.length < 2) return erro('Informe seu nome e sobrenome.', 'nome_completo');
const cpf = dig(b.cpf);
if (!cpfOk(cpf)) return erro('CPF invalido.', 'cpf');
let tel = dig(b.telefone);
if (tel.length < 10 || tel.length > 11) return erro('Informe o WhatsApp com DDD.', 'telefone');
tel = '55' + tel;
const email = txt(b.email, 120).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erro('E-mail invalido.', 'email');
const cidade = txt(b.cidade, 80);
if (cidade.length < 2) return erro('Informe sua cidade.', 'cidade');
const UFS = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ');
const uf = txt(b.uf, 2).toUpperCase();
if (UFS.indexOf(uf) < 0) return erro('Selecione o estado.', 'uf');
const pagina = txt(b.pagina, 160);
const pixTipo = ['cpf', 'email', 'telefone', 'aleatoria'].indexOf(String(b.pix_tipo)) >= 0 ? String(b.pix_tipo) : '';
if (!pixTipo) return erro('Selecione o tipo da chave PIX.', 'pix_tipo');
const pixChave = txt(b.pix_chave, 120);
if (pixChave.length < 4) return erro('Informe a chave PIX.', 'pix_chave');
let ref = String(b.ref_code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
if (b.ref_code && !/^[A-Z0-9]{4,15}$/.test(ref)) return erro('O codigo deve ter de 4 a 15 letras ou numeros, sem espaco.', 'ref_code');
const senha = String(b.senha || '');
if (senha.length < 8 || senha.length > 64) return erro('A senha precisa ter pelo menos 8 caracteres.', 'senha');
if (String(b.termo_versao || '') !== TERMO_VERSAO) return erro('O termo foi atualizado. Recarregue a pagina e aceite a versao nova.');

// ---------- duplicados ----------
const porEmail = await sb('GET', 'afiliados?email=ilike.' + enc(email) + '&select=id,status&limit=1');
if (porEmail && porEmail.length) return erro('Este e-mail ja tem cadastro. Entre no painel ou fale com a gente no WhatsApp.', 'email', 409);
const porCpf = await sb('GET', 'afiliados?observacoes=ilike.' + enc('*"cpf":"' + cpf + '"*') + '&select=id&limit=1');
if (porCpf && porCpf.length) return erro('Este CPF ja tem cadastro. Entre no painel ou fale com a gente no WhatsApp.', 'cpf', 409);

const livre = async (c) => {
  const r = await sb('GET', 'afiliados?or=(ref_code.ilike.' + enc(c) + ',cupom_code.ilike.' + enc(c) + ',vanity_slug.ilike.' + enc(c) + ')&select=id&limit=1');
  return !(r && r.length);
};
if (ref) {
  if (!(await livre(ref))) return erro('Este codigo ja esta em uso. Escolha outro.', 'ref_code', 409);
} else {
  let base = semAcento(partes[0]).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  if (base.length < 4) base = (base + semAcento(partes[partes.length - 1]).toUpperCase().replace(/[^A-Z0-9]/g, '')).slice(0, 10);
  if (base.length < 4) base = (base + 'REP').slice(0, 10);
  for (let i = 0; i < 15 && !ref; i++) {
    const c = i === 0 ? base : base + String(10 + Math.floor(Math.random() * 90));
    if (await livre(c)) ref = c;
  }
  if (!ref) return erro('Nao foi possivel gerar seu codigo. Escolha um no campo "Seu codigo".', 'ref_code', 409);
}

// ---------- grava ----------
const aceitoEm = new Date().toISOString();
const obs = {
  cadastro: { origem: 'painel #cadastro', enviado_em: aceitoEm, cpf, cidade, uf, pagina },
  termo: { versao: TERMO_VERSAO, aceito_em: aceitoEm, ip, user_agent: ua }
};
const row = {
  nome: partes[0] + ' ' + partes[partes.length - 1], nome_completo: nomeCompleto, email, telefone: tel, ref_code: ref,
  tag_afiliado: 'AF: ' + nomeCompleto, programa_id: PROGRAMA_20, cupom_percentual: 0, pix_tipo: pixTipo, pix_chave: pixChave,
  senha_hash: hashPw(senha), status: 'pending', observacoes: JSON.stringify(obs)
};
let ins;
try { ins = await sb('POST', 'afiliados', row, 'return=representation'); }
catch (e) {
  const m = String((e && e.message) || e);
  if (/ref_code/i.test(m)) return erro('Este codigo ja esta em uso. Escolha outro.', 'ref_code', 409);
  if (/email/i.test(m)) return erro('Este e-mail ja tem cadastro.', 'email', 409);
  throw e;
}
const id = ins && ins[0] && ins[0].id;
if (!id) throw new Error('insert sem id');

const link = APROVAR_URL + '?id=' + id + '&k=' + assinatura(id);
const tg = '🆕 <b>NOVO CADASTRO DE REPRESENTANTE</b>' + NL + NL +
  '<b>' + esc(nomeCompleto) + '</b>' + NL +
  '📍 ' + esc(cidade) + '/' + uf + NL +
  '📱 +' + tel + NL +
  '✉️ ' + esc(email) + NL +
  (pagina ? '📣 ' + esc(pagina) + NL : '') +
  '🔑 Código: <b>' + ref + '</b> · Programa 20%' + NL +
  '📄 Termo v' + TERMO_VERSAO + ' aceito' + NL + NL +
  '👉 <a href="' + link + '">Ver cadastro e aprovar ou recusar</a>';
return fim(200, { ok: true, ref_code: ref }, { tg });
