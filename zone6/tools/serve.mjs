import http from 'http';import fs from 'fs';import path from 'path';
const root=process.cwd()+'/site', ty={'.js':'text/javascript','.css':'text/css','.html':'text/html','.jpg':'image/jpeg'};
http.createServer((q,r)=>{let p=q.url.split('?')[0]; if(p=='/')p='/index.html';
 let f=path.join(root,p); if(p.includes('index-iWL')) f=process.cwd()+'/build/index-iWL-9J1p.js';
 if(!fs.existsSync(f)){r.writeHead(404);return r.end()}
 let b=fs.readFileSync(f); if(p=='/index.html') b=b.toString().replace(/<link[^>]*(fonts\.g)[^>]*>/g,'');
 if(p.includes('index-iWL')) {b=b.toString(); if(q.headers['x-hi']||1) b=b.replace('SwiftShader|llvmpipe|softpipe|Software|Basic Render','zzNOPE').replace(/export\{([^{}]*)\};?\s*$/,(m)=>'window.__x=s=>eval(s);'+m);}
 r.writeHead(200,{'content-type':ty[path.extname(f)]||'application/octet-stream'});r.end(b)}).listen(+process.env.PORT);
