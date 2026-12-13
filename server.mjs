import http from 'node:http';import fs from 'node:fs';import path from 'node:path';
const root=new URL('./public/',import.meta.url).pathname;
const types={'.html':'text/html','.json':'application/json','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css'};
http.createServer((req,res)=>{let p=req.url==='/'?'index.html':req.url.slice(1);p=path.normalize(p).replace(/^(\.\.[/\\])+/, '');
 const f=path.join(root,p); if(!f.startsWith(root)||!fs.existsSync(f)){res.writeHead(404);return res.end('not found')}
 res.writeHead(200,{'content-type':types[path.extname(f)]??'application/octet-stream'});fs.createReadStream(f).pipe(res);
}).listen(process.env.PORT||4173,()=>console.log('Tendency Proof on',process.env.PORT||4173));
