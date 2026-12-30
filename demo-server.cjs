// Shared-world server and static file host.
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const world = require('./world-server.cjs');
const {createLive} = require('./live.cjs');
const {createPersistence,fileStore}=require('./world-persistence.cjs');
const {createAdminAuth,safeConnection,ADMIN_PASSWORD}=require('./admin-auth.cjs');
const {createTurn}=require('./turn.cjs');
const root = __dirname;
const turn=createTurn({id:process.env.TURN_APP_ID||process.env.TURN_KEY_ID,token:process.env.TURN_API_TOKEN||process.env.TURN_KEY_API_TOKEN});
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.jpg':'image/jpeg','.wav':'audio/wav'};
let persistence=null,redis=null;
const storage=()=>persistence?(redis?(redis.isReady?'redis':'offline'):'file'):'memory';
const live=createLive(world,{changed:()=>persistence?.schedule(),storage});
const admin=createAdminAuth(ADMIN_PASSWORD);
const server=http.createServer((req,res)=>{
  const url = new URL(req.url, 'http://localhost');
  if((url.pathname==='/api/admin/login'||url.pathname==='/api/admin/action'||url.pathname==='/api/admin/logout')&&req.method==='POST'){
    const ip=req.socket.remoteAddress||'';
    if(!safeConnection(req)){res.writeHead(403,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Open the game with https:// to use admin over the internet.'}));return}
    let body='';req.on('data',chunk=>{body+=chunk;if(body.length>8192)req.destroy()});
    req.on('end',()=>{
      try{
        const input=JSON.parse(body);
        if(url.pathname==='/api/admin/login'){
          const result=admin.login(ip,input.password);
          res.writeHead(result.ok?200:result.status,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(result));return
        }
        const token=(req.headers.authorization||'').match(/^Bearer ([a-f0-9]{64})$/)?.[1];
        if(!admin.valid(token)){res.writeHead(401,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({error:'Admin session expired.'}));return}
        if(url.pathname==='/api/admin/logout'){admin.revoke(token);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({ok:true}));return}
        const result=world.adminAction(input);persistence?.schedule();
        res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(result))
      }catch(err){res.writeHead(err.status||400,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({error:err.message}))}
    });return
  }
  // Relay sign-ins, for players who have joined.
  if(url.pathname==='/api/ice'&&req.method==='POST'){
    let body='';req.on('data',chunk=>{body+=chunk;if(body.length>2048)req.destroy()});
    req.on('end',async()=>{
      const send=(code,value)=>res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(value));
      try{
        const {slot,token}=JSON.parse(body),player=world.world.players.get(slot);
        if(!player||typeof token!=='string'||player.token!==token)return send(403,{error:'Join the game first.'});
        send(200,{iceServers:await turn.servers()})
      }catch{send(400,{error:'Bad request.'})}
    });return
  }
  if(url.pathname==='/api/room'&&req.method==='POST'){
    let body='';
    req.on('data',chunk=>{body+=chunk;if(body.length>65536)req.destroy()});
    req.on('end',()=>{
      try{
        const result=world.handle(JSON.parse(body));persistence?.schedule();result.storage=storage();
        const head={'Content-Type':'application/json','Cache-Control':'no-store'},text=JSON.stringify(result);
        if(/\bgzip\b/.test(req.headers['accept-encoding']||'')){res.writeHead(200,{...head,'Content-Encoding':'gzip'}).end(zlib.gzipSync(text,{level:1}))}
        else res.writeHead(200,head).end(text)
      }
      catch(err){res.writeHead(err.status||400,{'Content-Type':'application/json'}).end(JSON.stringify({error:err.message}))}
    });return
  }
  let name;
  try { name = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname); }
  catch { res.writeHead(400).end(); return; }
  const file = path.resolve(root, '.' + name);
  if (!file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if(name.slice(1).includes('/')||!['.html','.js','.css','.svg','.jpg','.bin','.wav'].includes(path.extname(file))||name.split('/').some(part=>part.startsWith('.'))){res.writeHead(404).end('Not found');return}
  fs.readFile(file,(err,data)=>{
    if(err){res.writeHead(404).end('Not found');return}
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':/^\/(materials-\w+\.jpg|(vehicles|supercars|props|scenery|buildings)(-\w+\.jpg|\.bin))$/.test(name)?'public, max-age=604800':'no-store'});res.end(data)
  });
});
server.on('upgrade',(req,socket,head)=>{
  socket.on('error',()=>socket.destroy());
  if(req.url.split('?')[0]==='/api/live')live.upgrade(req,socket,head);
  else socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n')
});
async function start(){
 if(process.env.REDIS_URL){
  const {createClient}=require('redis');
  redis=createClient({url:process.env.REDIS_URL,disableOfflineQueue:true,socket:{connectTimeout:5000,reconnectStrategy:retries=>Math.min(1000*2**Math.min(retries,5),30000)}});
  redis.on('error',err=>console.error('Redis connection error:',err.message));
  await redis.connect();persistence=createPersistence(redis,world,process.env.WORLD_REDIS_KEY||undefined);
  await persistence.load();console.log('Redis world persistence enabled')
 }else if(process.env.WORLD_FILE!=='off'){
  const file=path.resolve(process.env.WORLD_FILE||path.join(root,'data','world.json'));
  persistence=createPersistence(fileStore(file),world);
  try{await persistence.load()}
  catch(err){
   // Keep an unreadable save for repair instead of writing over it.
   const aside=file+'.bad-'+Date.now();await fs.promises.rename(file,aside).catch(()=>{});console.error('Saved world could not be read ('+err.message+'). Kept as '+aside+'; starting fresh.')
  }
  console.log('World is saved to '+file)
 }else console.log('Using temporary in-memory world state');
 server.listen(Number(process.env.PORT)||4173,process.env.HOST||'127.0.0.1',()=>{console.log('Shared world server listening');turn.enabled?turn.servers():console.log('No relay set: players connect directly or through this server')})
}
let stopping=false;
async function shutdown(){
 if(stopping)return;stopping=true;
 live.close();server.close();
 try{await persistence?.close();if(redis?.isOpen)await redis.close()}
 catch(err){console.error('Unable to save world on shutdown:',err.message);process.exitCode=1}
}
process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
start().catch(err=>{console.error('Unable to start shared world:',err.message);process.exitCode=1;redis?.destroy()});
