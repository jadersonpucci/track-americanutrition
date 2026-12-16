const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const W=process.argv[2];
const L=[
['ImunoFosfo 90 cápsulas','imunofosfo_90caps','V7 150×70 mm','10326US','199284665736'],
['ImunoFosfo 60 cápsulas','imunofosfo_60caps','V7 150×70 mm','10328US','199284665736'],
['ImunoFosfo Phase One 42 cápsulas','imunofosfo_phase1','V7 150×70 mm','10254US','199284665736'],
['ImunoFosfo Plus 180 cápsulas','imunofosfo_plus','210×75 mm','10184IMFPUS','199284665736'],
['ImunoFosfo Vegan 90 cápsulas','imunofosfo_vegan','V7 150×70 mm','10223IMVUS','199284295551'],
['ImunoFosfo Liquid 30 mL','imunofosfo_liquid','115×45 mm','10573IFLUS','199874735573'],
['ImunoFosfo Kids 30 mL','imunofosfo_kids_2026','115×45 mm','10235KUS','199874024929'],
['ImunoPet 30 mL','imunopet','115×45 mm','6224IPUS','199874444666'],
['D3 Vitamin with K2 and A','d3k2a','V7 150×70 mm','2453DUS','199284991248'],
['Vitamins & Minerals Premium 90 cápsulas','multivitamin','V7 150×70 mm','65814VMUS','199284974982'],
['Life Hair 60 cápsulas','lifehair','V7 150×70 mm','3547LFUS','199874825939'],
['Omega 3 Fish Oil 60 softgels','omega3','V7 150×70 mm','5687US','199877010257'],
['Green Propolis 60 cápsulas','green_propolis','V7 150×70 mm','8547US','199284381841'],
['Propolis Extract 60 cápsulas','propolis_extract','V7 150×70 mm','5124PEUS','199284325487']];
const img=f=>'file://'+path.join(W,f+'_oficial.jpg');
let h=`<!doctype html><html><head><meta charset="utf-8"><style>
@page{size:A4 landscape;margin:0}*{box-sizing:border-box}body{margin:0;font-family:'Inter','Helvetica Neue',Arial,sans-serif;color:#0B1B3A}
.pg{width:297mm;height:210mm;padding:14mm 16mm;page-break-after:always;display:flex;flex-direction:column;position:relative}
.top{display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #07388E;padding-bottom:4mm;margin-bottom:6mm}
.top h2{margin:0;font-size:20pt;color:#07388E}.top span{font-size:9pt;color:#5a6680;letter-spacing:.12em;text-transform:uppercase}
.lab{flex:1;display:flex;align-items:center;justify-content:center}.lab img{max-width:100%;max-height:128mm;box-shadow:0 2mm 8mm rgba(8,30,72,.18);border:.3mm solid #d8dfeb}
.meta{display:flex;gap:10mm;font-size:10pt;margin-top:6mm;padding-top:4mm;border-top:.4mm solid #dfe5ef}.meta b{display:block;font-size:7.5pt;color:#7a869c;letter-spacing:.1em;text-transform:uppercase;margin-bottom:1mm}
.n{position:absolute;right:16mm;bottom:8mm;font-size:8pt;color:#9aa5b8}
.cover h1{font-size:30pt;margin:0 0 2mm;color:#07388E}.cover p{margin:0 0 8mm;color:#4a5670}
table{border-collapse:collapse;width:100%;font-size:9.5pt}th{text-align:left;font-size:7.5pt;letter-spacing:.1em;text-transform:uppercase;color:#7a869c;border-bottom:.6mm solid #07388E;padding:2mm}
td{padding:2.1mm 2mm;border-bottom:.3mm solid #e3e8f0}td:first-child{color:#9aa5b8;width:8mm}
.bar{height:3mm;background:linear-gradient(90deg,#07388E 0 52%,#AD0404 52% 100%);margin:-14mm -16mm 10mm}
</style></head><body>
<div class="pg cover"><div class="bar"></div><h1>Rótulos oficiais · America Nutrition</h1>
<p>Amostra dos 14 rótulos finais em 16/12/2026. Todos com EXP 12/2028 e QR do lote apontando para a página de verificação.</p>
<table><tr><th>#</th><th>Produto</th><th>Formato</th><th>Lote</th><th>UPC</th></tr>
${L.map((l,i)=>`<tr><td>${i+2}</td><td>${l[0]}</td><td>${l[2]}</td><td>${l[3]}</td><td>${l[4]}</td></tr>`).join('')}</table>
<div class="n">1</div></div>`;
L.forEach((l,i)=>{h+=`<div class="pg"><div class="top"><h2>${l[0]}</h2><span>Rótulo oficial · ${i+1} de ${L.length}</span></div>
<div class="lab"><img src="${img(l[1])}"></div>
<div class="meta"><div><b>Formato</b>${l[2]}</div><div><b>Lote</b>${l[3]}</div><div><b>UPC</b>${l[4]}</div><div><b>Validade</b>12/2028</div><div><b>Arquivo</b>${l[1]}_oficial${l[1]==='imunofosfo_90caps'?'.pdf':l[1].includes('kids')?'.ai':'.svg'}</div></div>
<div class="n">${i+2}</div></div>`});
h+='</body></html>';fs.writeFileSync(W+'/rotulos.html',h);
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://'+W+'/rotulos.html',{waitUntil:'load'});
await p.pdf({path:process.argv[3],format:'A4',landscape:true,printBackground:true,preferCSSPageSize:true});await b.close()})();
