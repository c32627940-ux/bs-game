import http from 'http';import fs from 'fs';import {createRequire} from 'module';
const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let W=+(process.env.W||960),H=+(process.env.H||540);
let page;const logs=[];
async function open(){ if(page) await page.close(); page=await b.newPage({viewport:{width:W,height:H}});
 page.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push(m.text().slice(0,400))});page.on('pageerror',e=>logs.push('PAGEERR '+(e.stack||e).toString().slice(0,600)));
 await page.route(/fonts\.g/,r=>r.abort());
 await page.addInitScript(()=>{const q=[];let id=1;window.__raf=q;window.__orig=window.requestAnimationFrame.bind(window);
  window.__hold=false;
  window.requestAnimationFrame=f=>{ if(!window.__hold && !window.__z6) return window.__orig(f); const s=String(f); q.push([id,f]); return id++;};
  window.cancelAnimationFrame=i=>{const k=q.findIndex(x=>x[0]===i); if(k>=0)q.splice(k,1)};
  window.step=(n=1)=>{for(let i=0;i<n;i++){const c=q.splice(0);for(const [,f] of c)f(performance.now())}};
  window.snap=(n=1)=>{window.step(n);const c=window.__z6.renderer.domElement;return c.toDataURL('image/jpeg',.9)};
  });
 await page.goto('http://localhost:'+process.env.PORT+'/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__z6&&window.__z6.map,null,{timeout:300000,polling:500});
 await page.addScriptTag({path:process.cwd()+'/tools/lib.js'});
}
const shot=async(name,n=1)=>{const d=await page.evaluate(n=>window.snap(n),n);fs.writeFileSync(process.cwd()+'/shots/'+name+'.jpg',Buffer.from(d.split(',')[1],'base64'))};
const AF=Object.getPrototypeOf(async function(){}).constructor;
http.createServer((q,r)=>{let s='';q.on('data',d=>s+=d);q.on('end',async()=>{const t=Date.now();let o;try{o=await new AF('page','shot','open','logs','ctx',s)(pp,shot,open,logs,ctx)}catch(e){o='ERR '+(e.stack||e)}
 r.end((typeof o=='string'?o:JSON.stringify(o,null,1)??'')+'\n['+((Date.now()-t)/1e3).toFixed(1)+'s]\n')})}).listen(+process.env.PORT+1);
const pp=new Proxy({},{get:(_,k)=>typeof page[k]=='function'?page[k].bind(page):page[k]});
const ctx={get page(){return page}};
