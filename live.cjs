'use strict';
// Live connection for the shared world. Each player keeps one WebSocket open and
// is told only what changed, and mostly only what is near them. The same world
// also answers plain requests (demo-server.cjs), which is the backup.
const crypto=require('node:crypto');
const LIMIT=65536,NEAR_CARS=260,NEAR_PEOPLE=115;

// ---- WebSocket framing (RFC 6455), text messages only -----------------------
function encode(data,op=1){
 const body=Buffer.isBuffer(data)?data:Buffer.from(data),n=body.length,head=Buffer.alloc(n<126?2:n<65536?4:10);
 head[0]=0x80|op;
 if(n<126)head[1]=n;else if(n<65536){head[1]=126;head.writeUInt16BE(n,2)}else{head[1]=127;head.writeBigUInt64BE(BigInt(n),2)}
 return Buffer.concat([head,body])
}
function decoder({message,ping,close}){
 let left=Buffer.alloc(0),parts=[],size=0;
 return chunk=>{
  left=left.length?Buffer.concat([left,chunk]):chunk;
  while(left.length>=2){
   const fin=left[0]&0x80,op=left[0]&15;let n=left[1]&127,at=2;
   if(left[0]&0x70||!(left[1]&0x80))return close(1002);
   if(n===126){if(left.length<4)return;n=left.readUInt16BE(2);at=4}
   else if(n===127){if(left.length<10)return;const big=left.readBigUInt64BE(2);if(big>BigInt(LIMIT))return close(1009);n=Number(big);at=10}
   if(n>LIMIT||size+n>LIMIT)return close(1009);
   if(op>7&&(n>125||!fin))return close(1002);
   if(left.length<at+4+n)return;
   const mask=left.subarray(at,at+4),body=Buffer.from(left.subarray(at+4,at+4+n));for(let i=0;i<n;i++)body[i]^=mask[i&3];
   left=left.subarray(at+4+n);
   if(op===8)return close(1000);
   if(op===9){ping(body);continue}
   if(op===10)continue;
   if(op===0?!parts.length:op!==1||parts.length)return close(op===2?1003:1002);
   parts.push(body);size+=n;
   if(fin){const text=Buffer.concat(parts).toString();parts=[];size=0;if(message(text)===false)return}
  }
 }
}

const same=(a,b)=>a===b||typeof a==='object'&&typeof b==='object'&&JSON.stringify(a)===JSON.stringify(b);
// What turns one flat record into another.
function diff(from={},to={}){
 const set={},del=[];
 for(const k in to)if(to[k]!==undefined&&!same(from[k],to[k]))set[k]=to[k];
 for(const k in from)if(to[k]===undefined)del.push(k);
 return {set,del}
}
const round=(v,k=1000)=>Math.round((v||0)*k)/k;
const SHARED=['code','created','trafficLeader','lights','shutter','yard','checkpoint','saver','saved','collapsed'];

function createLive({world,handle,leader,prune,crews},{changed=()=>{},storage=()=>'memory',spacing=33}={}){
 const conns=new Set();let timer=null,last=0,beat=null;
 function schedule(){
  if(timer||!conns.size)return;
  timer=setTimeout(()=>{timer=null;last=Date.now();for(const c of [...conns])flush(c)},Math.max(0,spacing-(Date.now()-last)))
 }
 function drop(c,code=1000){
  if(!conns.delete(c)&&c.closed)return;c.closed=true;
  try{const b=Buffer.alloc(2);b.writeUInt16BE(code);c.socket.end(encode(b,8))}catch{}
  setTimeout(()=>c.socket.destroy(),1000).unref();
  if(!conns.size){clearInterval(beat);beat=null}
 }
 const tell=(c,m)=>{if(!c.closed)c.socket.write(encode(JSON.stringify(m)))};
 function flush(c){
  if(c.slot===undefined)return;
  const me=world.players.get(c.slot),now=Date.now();
  if(!me||me.token!==c.token){tell(c,{gone:1});return drop(c)}
  // A slow connection skips updates instead of falling further behind.
  if(c.socket.writableLength>48000)return;
  const m={now};let news=false;
  const rows=[],slots=[...world.players.keys()].sort((a,b)=>a-b).join();
  if(slots!==c.slots){c.slots=slots;m.slots=slots.split(',').map(Number);for(const s of c.poses.keys())if(!world.players.has(s)){c.poses.delete(s);c.seen.delete(s)}}
  for(const [slot,p] of world.players){
   if(c.seen.get(slot)===p.seen||slot===c.slot&&c.seen.has(slot))continue;
   const d=diff(c.poses.get(slot),slot===c.slot?{}:p.pose);c.seen.set(slot,p.seen);c.poses.set(slot,slot===c.slot?{}:p.pose);
   rows.push(d.del.length?[slot,p.seen,d.set,d.del]:[slot,p.seen,d.set])
  }
  if(rows.length)m.players=rows;
  const set={};
  for(const k of SHARED){const v=k==='trafficLeader'?leader():k==='code'?c.code:world[k],text=JSON.stringify(v)??'null';if(c.shared[k]!==text){c.shared[k]=text;set[k]=v??null}}
  const crew=JSON.stringify(crews.view(c.slot));if(crew!==c.shared.crew){c.shared.crew=crew;set.crew=JSON.parse(crew)}
  const kept=storage();if(c.shared.storage!==kept)set.storage=c.shared.storage=kept;
  if(Object.keys(set).length)m.set=set;
  // Seats, lights and skins at once; the drift of a moving car twice a second.
  const settle=now-c.bikesAt>=500,bikes=[];if(settle)c.bikesAt=now;
  world.bikes.forEach((b,i)=>{const hot=[b.driver,b.passengers,b.lights,b.fares,b.skin,b.towed?.at].join('|');if(hot===c.hot[i]&&!settle)return;const text=JSON.stringify(b);if(text!==c.bikes[i]){c.bikes[i]=text;c.hot[i]=hot;bikes.push(b)}});
  if(bikes.length)m.bikes=bikes;
  const impacts=[...world.impacts.values()],hits=JSON.stringify(impacts);if(hits!==c.impacts){c.impacts=hits;m.impacts=impacts}
  const events=world.events.filter(e=>e.id>c.cursor);if(events.length){m.events=events;c.cursor=events.at(-1).id}
  const signals=world.signals.filter(s=>s.to===c.slot&&s.sent>c.after);if(signals.length){m.signals=signals;c.after=signals.at(-1).sent}
  if(c.ack!==c.told){m.ack=c.told=c.ack}
  news=Object.keys(m).length>1;
  const guest=leader()!==c.slot||!c.cars.length,x=me.pose.x||0,z=me.pose.z||0;
  if(guest&&now-c.carsAt>=95){
   c.carsAt=now;const out=[];c.turn=(c.turn+1)%10;
   for(let i=0;i<world.traffic.length;i++){
    const v=world.traffic[i];if(!v)continue;
    if(c.cars[i]&&i%10!==c.turn&&Math.hypot(v.x-x,v.z-z)>NEAR_CARS)continue;
    const row=[i,round(v.x,100),round(v.z,100),round(v.yaw),round(v.vx,100),round(v.vz,100),round(v.condition??100,10),round(v.stoppedUntil,100),round(v.phaseDelay,10)],text=row.join();
    if(text!==c.cars[i]){c.cars[i]=text;out.push(row)}
   }
   if(out.length){m.cars=out;m.trafficAt=world.trafficAt;news=true}
  }
  if(guest&&now-c.peopleAt>=190){
   c.peopleAt=now;const out=[];c.lap=(c.lap+1)%6;
   for(let i=0;i<world.crowd.length;i++){
    const v=world.crowd[i];if(!v||c.people[i]&&i%6!==c.lap&&Math.hypot(v[0]-x,v[1]-z)>NEAR_PEOPLE)continue;
    const row=[i,round(v[0],100),round(v[1],100),round(v[2],100)],text=row.join();if(text!==c.people[i]){c.people[i]=text;out.push(row)}
   }
   if(out.length){m.people=out;news=true}
  }
  if(!news&&now-c.sentAt<900)return;
  c.sentAt=now;tell(c,m)
 }
 function hear(c,text){
  let m;try{m=JSON.parse(text)}catch{drop(c,1007);return false}
  if(!m||typeof m!=='object'){drop(c,1002);return false}
  // Allow bursts, but not a flood.
  const now=Date.now();if(now-c.window>1000){c.window=now;c.count=0}if(++c.count>150){drop(c,1008);return false}
  if(c.slot===undefined){
   const player=world.players.get(m.slot);
   if(!player||typeof m.token!=='string'||player.token!==m.token){tell(c,{gone:1});drop(c,1008);return false}
   for(const other of [...conns])if(other!==c&&other.slot===m.slot)drop(other);
   Object.assign(c,{slot:m.slot,token:m.token,cursor:Number(m.cursor)||0,after:Number(m.after)||0,pose:{...player.pose}});
   clearTimeout(c.wait);schedule();return
  }
  if(m.ping!==undefined)return tell(c,{pong:m.ping,now});
  if(Number.isSafeInteger(m.n))c.ack=m.n;
  const pose=m.full&&typeof m.full==='object'?{...m.full}:{...c.pose,...(m.set&&typeof m.set==='object'?m.set:{})};
  if(Array.isArray(m.del))for(const k of m.del)delete pose[k];
  try{handle({op:'sync',slot:c.slot,token:c.token,pose,cars:m.cars,people:m.people,events:m.events,save:m.save,checkpoint:m.checkpoint,cursor:Infinity,after:Infinity});c.pose=pose}
  catch{tell(c,{gone:1});drop(c);return false}
  changed();schedule()
 }
 function upgrade(req,socket,head){
  const key=req.headers['sec-websocket-key'];
  if(req.method!=='GET'||!/websocket/i.test(req.headers.upgrade||'')||req.headers['sec-websocket-version']!=='13'||!key||conns.size>=40){socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');return}
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
  socket.setNoDelay(true);socket.setTimeout(45000,()=>socket.destroy());
  const c={socket,slots:null,seen:new Map(),poses:new Map(),shared:{},bikes:[],hot:[],cars:[],people:[],impacts:null,ack:0,told:0,turn:0,lap:0,bikesAt:0,carsAt:0,peopleAt:0,sentAt:0,window:0,count:0,code:'0000000000000001'};
  conns.add(c);c.wait=setTimeout(()=>drop(c,1008),8000);
  const read=decoder({message:text=>c.closed?false:hear(c,text),ping:b=>socket.write(encode(b,10)),close:code=>drop(c,code)});
  socket.on('data',d=>{if(!c.closed)read(d)});
  const end=()=>{clearTimeout(c.wait);c.closed=true;conns.delete(c);if(!conns.size){clearInterval(beat);beat=null}};
  socket.on('close',end);socket.on('error',()=>socket.destroy());
  if(!beat){beat=setInterval(()=>{prune(Date.now());schedule()},50);beat.unref()}
  if(head?.length)read(head)
 }
 return {upgrade,get size(){return conns.size},close(){for(const c of [...conns])drop(c,1001)}}
}
module.exports={createLive,encode,decoder,diff};
