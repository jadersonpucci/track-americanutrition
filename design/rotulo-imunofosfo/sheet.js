const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
(async()=>{const d=path.join(__dirname,'partes_recortadas');const fl=fs.readdirSync(d).filter(f=>f.endsWith('.svg')).sort();
const cells=fl.map(f=>`<figure><div class="bx"><img src="partes_recortadas/${f}"></div><figcaption>${f}</figcaption></figure>`).join('');
const html=`<!doctype html><style>body{margin:0;padding:16px;font:12px sans-serif;background:#fff;display:grid;grid-template-columns:repeat(5,1fr);gap:12px;width:1800px}
figure{margin:0}.bx{height:180px;display:grid;place-items:center;background:repeating-conic-gradient(#e6e6e6 0 25%,#fff 0 50%) 0/16px 16px;border:1px solid #ccc}
.bx img{max-width:95%;max-height:170px}figcaption{margin-top:4px;color:#333}</style>${cells}`;
fs.writeFileSync(path.join(__dirname,'sheet.html'),html);
const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1832,height:900}});
await p.goto('file://'+path.join(__dirname,'sheet.html'));await p.waitForTimeout(1500);await p.screenshot({path:path.join(__dirname,'partes_folha.png'),fullPage:true});await b.close();})();
