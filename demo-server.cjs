// Shared-world server and static file host.
const http = require('http');
const fs = require('fs');
const path = require('path');
const world = require('./world-server.cjs');
const root = __dirname;
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg'};
http.createServer((req,res)=>{
  const url = new URL(req.url, 'http://localhost');
  if(url.pathname==='/api/room'&&req.method==='POST'){
    let body='';
    req.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy()});
    req.on('end',()=>{
      try{const result=world.handle(JSON.parse(body));res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(result))}
      catch(err){res.writeHead(err.status||400,{'Content-Type':'application/json'}).end(JSON.stringify({error:err.message}))}
    });return
  }
  let name;
  try { name = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname); }
  catch { res.writeHead(400).end(); return; }
  const file = path.resolve(root, '.' + name);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  const queryFile = file + url.search;
  const target = url.search && fs.existsSync(queryFile) ? queryFile : file;
  fs.readFile(target,(err,data)=>{
    if(err){res.writeHead(404).end('Not found');return}
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':'no-store'});res.end(data)
  });
}).listen(Number(process.env.PORT)||4173,process.env.HOST||'127.0.0.1',()=>console.log('Shared world server listening'));
