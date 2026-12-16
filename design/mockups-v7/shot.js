const { chromium } = require('playwright'); const path=require('path');
const jobs=JSON.parse(process.argv[2]);
(async()=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
for(const j of jobs){const W=j.w||2000,H=j.h||2000;const p=await b.newPage({viewport:{width:W,height:H}});
p.on('pageerror',e=>console.log('pageerror',e.message));
const qs=new URLSearchParams({w:W,h:H,tipo:j.tipo,cor:j.cor,tex:'tex/'+j.tex,ratio:j.ratio,arco:j.arco||0.94,a:j.a||0,alto:j.alto||1}).toString();
await p.goto('file://'+path.join(__dirname,'frasco.html')+'?'+qs);await p.waitForFunction(()=>window.__done===true,null,{timeout:300000});
await p.screenshot({path:path.join(__dirname,'out',j.out)});await p.close();console.log('ok',j.out);}
await b.close();})();
