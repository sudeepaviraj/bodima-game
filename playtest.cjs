// A private loopback test fixture. It serves the real client with local scenarios
// in its own temporary world. Production never imports these controls.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const world=require('./world-server.cjs');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.wav':'audio/wav','.svg':'image/svg+xml'};
http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1');
 if(url.pathname==='/api/room'){
  let body='';req.on('data',chunk=>body+=chunk);req.on('end',()=>{
   try{res.end(JSON.stringify(world.handle(JSON.parse(body))))}
   catch(e){res.writeHead(e.status||400);res.end(JSON.stringify({error:e.message}))}
  });return
 }
 const name=url.pathname==='/'?'index.html':url.pathname.slice(1),type=mime[path.extname(name)];
 if(!type||!/^[-\w.]+$/.test(name)||!fs.existsSync(name)){res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});
 if(name==='game.js')res.end(fs.readFileSync(name,'utf8').replace('frame(performance.now());network.start();',()=>fs.readFileSync('playtest-scenarios.cjs','utf8')+'\nframe(performance.now());network.start();'));
 else fs.createReadStream(name).pipe(res)
}).listen(4188,'127.0.0.1')

