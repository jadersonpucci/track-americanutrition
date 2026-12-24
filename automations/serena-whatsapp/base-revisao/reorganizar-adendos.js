// Reorganiza serena_config.system_prompt (adendos) por tema, sem mudar o texto de nenhum adendo.
// Tira os adendos de promocao vencida (Esquenta e Black Friday 2026) e poe um aviso curto no lugar.
const sp = String(($input.first().json || {}).sp || '');
const norm = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const blocos = sp.split(/\n(?=#{2,3} )/);
const topo = blocos.shift();
const VENCIDO = /esquenta|black friday 2026/;
const TEMAS = [
  ['ATENDIMENTO E CONVERSA', null],
  ['VENDAS, PAGAMENTO E FRETE', null],
  ['PROMOCOES', null],
  ['PRODUTOS, POSOLOGIA E PROTOCOLOS', null],
  ['SAUDE: COMO FALAR', null],
  ['ASSINATURA', null],
  ['POS-VENDA, ENTREGA E RECLAMACOES', null],
  ['CONFIANCA, EMPRESA E COMUNIDADE', null],
  ['PARCERIAS, REVENDA E INTERNACIONAL', null]
];
function tema(h) {
  h = h.replace(/^#+\s*adendo aprovado em [0-9\/]+\s*[\u00b7\-]\s*/, '');
  if (/cris nunca/.test(h)) return 'ATENDIMENTO E CONVERSA';
  if (/assinatura|assinante|compra programada/.test(h)) return 'ASSINATURA';
  if (/promoc|encerrad/.test(h)) return 'PROMOCOES';
  if (/parceria|revenda|atacado|internacional|outro pais/.test(h)) return 'PARCERIAS, REVENDA E INTERNACIONAL';
  if (/meta|selo|concorrente|laudo|reclame|video|\bprova\b|quimico|sigilo|empresa|comunidade|facebook|modulo 12|modulo 01/.test(h)) return 'CONFIANCA, EMPRESA E COMUNIDADE';
  if (/modulo 07|cirurgia|rins|doenca|nodulo|tumor|cisto/.test(h)) return 'SAUDE: COMO FALAR';
  if (/modulo 11|retirada|vizinho|incompleto|nao chegou|avaria|devolucao|reembolso|troca|origem do envio|depoimento|rastreio|entrega/.test(h)) return 'POS-VENDA, ENTREGA E RECLAMACOES';
  if (/modulo 00|checkout|frete|pix|boleto|zona rural|brinde|desconto|cancelamento|valor errado|fechamento/.test(h)) return 'VENDAS, PAGAMENTO E FRETE';
  if (/modulo 06|modulo 08|produto|posolog|protocolo|frasco|liquid|d3|imunopet|creatina|propolis|lactose|fase de reforco|plus 180|catalogo|portfolio/.test(h)) return 'PRODUTOS, POSOLOGIA E PROTOCOLOS';
  return 'ATENDIMENTO E CONVERSA';
}
const grupos = {}; TEMAS.forEach(t => grupos[t[0]] = []);
const removidos = [];
blocos.forEach((b, i) => {
  const h = norm(b.split('\n')[0]);
  if (VENCIDO.test(h)) { removidos.push(b.split('\n')[0]); return; }
  grupos[tema(h)].push(b.replace(/\s+$/, ''));
});
grupos['PROMOCOES'].push('### Promocoes encerradas (atualizado em 05/12/2026)\nO Esquenta Black Friday (ate 26/11) e a Black Friday 2026 (27 a 30/11) terminaram. Nao aplique mais esses descontos nem os cupons ESQ10-U5E e ESQ15-U5E, e nao fale delas como se estivessem valendo. Se o cliente pedir o desconto da Black ou do Esquenta, diga com gentileza que a promocao terminou em 30/11 e atenda com os precos e condicoes normais (inclusive o desconto por volume, quando houver).');
const cab = String(topo).replace(/\s+$/, '') + '\nOs adendos estao agrupados por tema; dentro de cada tema, do mais antigo para o mais recente.';
const partes = [cab];
const mapa = {};
for (const [t] of TEMAS) {
  if (!grupos[t].length) continue;
  partes.push('# ' + t + '\n\n' + grupos[t].join('\n\n'));
  mapa[t] = grupos[t].map(b => b.split('\n')[0].slice(0, 90));
}
partes.push('# ADENDOS NOVOS (os aprovados depois de 05/12/2026 entram aqui; o mais recente vale)');
const novo = partes.join('\n\n') + '\n';
// conferencia: todo bloco mantido aparece uma vez, igual
const mantidos = blocos.filter(b => !VENCIDO.test(norm(b.split('\n')[0]))).map(b => b.replace(/\s+$/, ''));
const faltando = mantidos.filter(b => novo.split(b).length !== 2).map(b => b.split('\n')[0].slice(0, 80));
return [{ json: {
  payload: JSON.stringify({ texto: novo }),
  antes: sp.length, depois: novo.length, blocos_antes: blocos.length, mantidos: mantidos.length,
  removidos, faltando, por_tema: Object.fromEntries(Object.entries(mapa).map(([k, v]) => [k, v.length])), mapa
} }];
