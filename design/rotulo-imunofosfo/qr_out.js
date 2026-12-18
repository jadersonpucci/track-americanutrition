const QR=require('qrcode'),fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const lote='10326US', url='https://americanutrition.com/pages/batch?l='+lote, out=path.join(__dirname,'qr_'+lote);
(async()=>{const b=await chromium.launch();
for (const [nome,cor] of [['preto','#000000'],['azul','#0A1A3F']]) {
  const svg=await QR.toString(url,{type:'svg',margin:1,errorCorrectionLevel:'M',color:{dark:cor,light:'#0000'}});
  fs.writeFileSync(path.join(out,`qr_lote_${lote}_${nome}.svg`),svg);
  const p=await b.newPage();await p.setContent(`<style>@page{size:300px 300px;margin:0}html,body{margin:0}svg{display:block;width:300px;height:300px}</style>${svg}`);
  await p.pdf({path:path.join(out,`qr_lote_${lote}_${nome}.pdf`),width:'300px',height:'300px',printBackground:true,pageRanges:'1'});
  await p.setViewportSize({width:300,height:300});await p.setContent(`<style>html,body{margin:0;background:#fff}svg{display:block;width:300px;height:300px}</style>${svg}`);
  await p.screenshot({path:path.join(out,`check_${nome}.png`)});await p.close();
}
await b.close();console.log(url);})();
