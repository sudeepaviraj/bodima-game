'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const {createTurn}=require('./turn.cjs');
const answer={iceServers:[{urls:['stun:stun.cloudflare.com:3478','stun:stun.cloudflare.com:443']},{urls:['turn:turn.cloudflare.com:3478?transport=udp','turn:turn.cloudflare.com:3478?transport=tcp','turns:turn.cloudflare.com:5349?transport=tcp','turn:turn.cloudflare.com:443?transport=udp','turn:turn.cloudflare.com:80?transport=tcp','turns:turn.cloudflare.com:443?transport=tcp'],username:'user',credential:'pass'}]};
const id='0123456789abcdef0123456789abcdef',token='k1-secret-secret-secret';
function make(reply,extra={}){
 const calls=[],lines=[];let clock=1e12;
 const turn=createTurn({id,token,now:()=>clock,log:{log:m=>lines.push(String(m)),error:(...m)=>lines.push(m.join(' '))},fetch:async(url,o)=>{calls.push({url,o});return reply(calls.length)},...extra});
 return {turn,calls,lines,pass:ms=>clock+=ms}
}
const ok=()=>({ok:true,status:201,json:async()=>answer});

test('players get relay addresses but never the API token',async()=>{
 const {turn,calls,lines}=make(ok),got=await turn.servers();
 assert.equal(calls[0].url,'https://rtc.live.cloudflare.com/v1/turn/keys/'+id+'/credentials/generate-ice-servers');
 assert.equal(calls[0].o.headers.Authorization,'Bearer '+token);
 const {ttl}=JSON.parse(calls[0].o.body);assert(ttl>=60&&ttl<=172800);
 assert.equal(got.flatMap(s=>s.urls).length,4,'few enough to connect quickly');
 assert.deepEqual(got[1],{urls:['turn:turn.cloudflare.com:3478?transport=udp','turns:turn.cloudflare.com:443?transport=tcp','turn:turn.cloudflare.com:443?transport=udp'],username:'user',credential:'pass'});
 assert(!JSON.stringify(got).includes(token)&&!lines.join().includes(token))
});

test('sign-ins are shared, renewed in time, and survive an outage',async()=>{
 let broken=false;const {turn,calls,pass,lines}=make(()=>broken?{ok:false,status:500}:ok());
 await Promise.all([turn.servers(),turn.servers(),turn.servers()]);await turn.servers();assert.equal(calls.length,1);
 broken=true;pass(7*3600e3);assert(await turn.servers(),'still good while renewal fails');await new Promise(r=>setImmediate(r));
 assert.equal(calls.length,2);await turn.servers();assert.equal(calls.length,2,'no hammering');
 pass(5*3600e3);assert.equal(await turn.servers(),null,'expired sign-ins are not handed out');
 broken=false;pass(61e3);assert(await turn.servers());assert(lines.some(l=>/500/.test(l)))
});

test('missing or wrong settings are explained and never stop the game',async()=>{
 for(const bad of [{id:'',token:''},{id:'../../evil?x=',token},{id,token:''}]){const {turn,calls}=make(ok,bad);assert.equal(turn.enabled,false);assert.equal(await turn.servers(),null);assert.equal(calls.length,0)}
 const {turn,lines}=make(()=>({ok:false,status:401}));assert.equal(await turn.servers(),null);assert.match(lines[0],/refused TURN_API_TOKEN/);
 const lost=make(()=>({ok:false,status:404}));await lost.turn.servers();assert.match(lost.lines[0],/TURN_APP_ID/);assert(!lines.join().includes(token));
 const compose=fs.readFileSync(__dirname+'/compose.yml','utf8'),example=fs.readFileSync(__dirname+'/.env.example','utf8');
 for(const k of ['TURN_APP_ID','TURN_API_TOKEN']){assert(compose.includes(k+': ${'+k+':-}'));assert(example.includes(k+'=\n'),'the example holds no secret')}
 assert(fs.readFileSync(__dirname+'/.gitignore','utf8').split('\n').includes('.env'))
});
