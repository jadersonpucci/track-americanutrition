// Gera o QR de um lote: node qr_lote.js 9821US  ->  qr_lote_9821US.svg (+ .pdf vetorial)
const QR = require('qrcode'), fs = require('fs'), path = require('path');
const lote = String(process.argv[2] || '').toUpperCase().replace(/[^A-Z0-9-]/g, '');
if (!lote) { console.error('uso: node qr_lote.js CODIGO'); process.exit(1); }
const url = 'https://americanutrition.com/pages/batch?l=' + lote;
QR.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0A1A3F', light: '#0000' } }, (e, s) => {
  if (e) throw e;
  fs.writeFileSync(path.join(__dirname, 'qr.svg'), s);              // usado pelo rótulo (build2/build3)
  fs.writeFileSync(path.join(__dirname, `qr_lote_${lote}.svg`), s);
  console.log(url);
});
