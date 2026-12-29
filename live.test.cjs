'use strict';
const {test,after}=require('node:test'),assert=require('node:assert/strict'),http=require('node:http');
const world=require('./world-server.cjs'),{createLive,encode,decoder,diff}=require('./live.cjs'),motionTrack=require('./motion.js');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=2500)=>{const end=Date.now()+ms;while(!f()){if(Date.now()>end)throw new Error('timed out: '+f);await wait(5)}};
const live=createLive(world),server=http.createServer();server.on('upgrade',live.upgrade);
let port;const ready=new Promise(r=>server.listen(0,'127.0.0.1',()=>{port=server.address().port;r()}));
after(()=>{live.close();server.close();server.closeAllConnections()});

// The real browser code, one copy per player.
const {readFileSync}=require('node:fs'),source=readFileSync(__dirname+'/live.js','utf8');
async function player(slot,pose={}){
 await ready;const token='secret'+slot,seen=[];let down=0,gone=0,bytes=0;
 const first=world.handle({op:'join',slot,token,pose:{x:0,z:0,...pose}});
 class Counted extends WebSocket{set onmessage(f){super.onmessage=f&&(e=>{bytes+=e.data.length;f(e)})}}
 const liveLink=new Function('window','location','WebSocket','module',source+';return liveLink')({WebSocket:Counted},{protocol:'http:',host:'127.0.0.1:'+port},Counted,undefined);
 const link=liveLink({connection:()=>({slot,token}),news:data=>{seen.push(JSON.parse(JSON.stringify(data)))},gone:()=>gone++,down:()=>down++});
 const me={slot,token,link,seen,pose:{x:0,z:0,ts:1,...pose},get last(){return seen.at(-1)},get bytes(){return bytes},get down(){return down},get gone(){return gone},
  other:s=>me.last?.players.find(p=>p.slot===s)?.pose,
  move(change,extra,force){Object.assign(me.pose,change,{ts:me.pose.ts+50});return link.send(me.pose,extra,force)}};
 link.open(first,0,0);await until(()=>link.ready);return me
}

test('frames survive masking, splitting and long messages',()=>{
 const got=[],closed=[],read=decoder({message:t=>{got.push(t)},ping(){},close:c=>closed.push(c)});
 const frame=(text,op=1,fin=true)=>{const b=Buffer.from(text),h=encode(b,op);if(!fin)h[0]&=0x7f;const at=h.length-b.length,mask=Buffer.from([1,2,3,4]);h[1]|=0x80;const body=Buffer.from(b);body.forEach((v,i)=>body[i]=v^mask[i&3]);return Buffer.concat([h.subarray(0,at),mask,body])};
 const all=Buffer.concat([frame('hi'),frame('සිංහල'.repeat(60)),frame('x'.repeat(65000)),frame('one ',1,false),frame('two',0)]);
 for(let i=0;i<all.length;i+=777)read(all.subarray(i,i+777));
 assert.deepEqual(got,['hi','සිංහල'.repeat(60),'x'.repeat(65000),'one two']);assert.deepEqual(closed,[]);
 for(const bad of [encode('unmasked'),frame('a'.repeat(65000)+'b'.repeat(1000))]){const c=[];decoder({message(){},ping(){},close:x=>c.push(x)})(bad);assert.equal(c.length,1)}
 assert.deepEqual(diff({a:1,b:[1],c:2},{a:1,b:[2],d:null}),{set:{b:[2],d:null},del:['c']})
});

test('two players see each other move, act and leave over the live connection',async()=>{
 const a=await player(0,{x:1}),b=await player(1,{x:2});
 await until(()=>a.other(1)&&b.other(0));
 const start=performance.now();a.move({x:7.5,action:'read',pursuit:[1,2,3]});
 await until(()=>b.other(0).x===7.5);assert(performance.now()-start<250,'arrives at once');
 assert.equal(b.other(0).action,'read');assert.deepEqual(b.other(0).pursuit,[1,2,3]);
 delete a.pose.action;a.move({});await until(()=>!('action' in b.other(0)));
 // The leader's traffic: close cars and people arrive, in a few bytes.
 const cars=Array.from({length:74},(_,i)=>[i,i*30,0,1,5,0,0]),people=Array.from({length:127},(_,i)=>[i,i*12,3,0]);
 a.move({},{cars,people});await until(()=>b.last.traffic.length===74&&b.last.crowd.length===127&&b.last.crowd[126]);
 assert.equal(b.last.traffic[3].x,90);assert.equal(b.last.trafficLeader,0);
 const before=b.bytes;for(let i=0;i<10;i++){cars.forEach(c=>c[1]+=.4);a.move({x:7.5+i},{cars:cars.map(c=>[...c])});await wait(50)}
 await until(()=>Math.abs(b.last.traffic[2].x-64)<.01);
 assert(b.bytes-before<9000,'half a second of play is small: '+(b.bytes-before));
 // Events are acknowledged and reach the other player once.
 const n=a.move({},{events:[{id:'chat-1',type:'chat',value:'hello'}]});
 await until(()=>a.seen.some(s=>s.ack>=n));await until(()=>b.seen.some(s=>s.events.some(e=>e.detail==='hello')));
 a.move({},{events:[{id:'chat-1',type:'chat',value:'hello'}]});await wait(120);
 assert.equal(b.seen.flatMap(s=>s.events).filter(e=>e.detail==='hello').length,1,'a resent event counts once');
 assert(b.link.rtt>0&&b.link.rtt<200);
 world.handle({op:'leave',slot:0,token:a.token});await until(()=>!b.last.players.some(p=>p.slot===0));await until(()=>a.gone===1);
 world.handle({op:'leave',slot:1,token:b.token});await until(()=>b.gone===1)
});

test('a dropped connection is noticed and can be reopened, and strangers are refused',async()=>{
 const a=await player(2),b=await player(3);await until(()=>a.other(3)&&b.other(2));
 for(const s of [...[a]])s.link.stop();a.link.open(world.handle({op:'world'}),0,0);await until(()=>a.link.ready);
 a.move({x:33});await until(()=>b.other(2).x===33);
 live.close();await until(()=>b.down===1&&!b.link.ready);
 b.link.open(world.handle({op:'world'}),0,0);await until(()=>b.link.ready&&b.other(2)?.x===33);
 const thief=new WebSocket('ws://127.0.0.1:'+port),said=[];thief.onmessage=e=>said.push(e.data);await new Promise(r=>thief.onopen=r);
 thief.send(JSON.stringify({slot:3,token:'guess'}));await new Promise(r=>thief.onclose=r);assert.deepEqual(said,['{"gone":1}']);assert(b.link.ready);
 for(const p of [a,b])world.handle({op:'leave',slot:p.slot,token:p.token});b.link.stop();a.link.stop()
});

test('movement stays smooth when updates arrive late, uneven or not at all',()=>{
 let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,speed=12,track=motionTrack(),post=[];
 for(let t=0;t<9000;t+=50)if(rnd()>.05)post.push({ts:t+777000,at:t+120+rnd()*70,q:{x:speed*t/1000,z:0,yaw:0,walk:1}});
 post.sort((p,q)=>p.at-q.at);let last=null,worst=0,back=0,behind=0,n=0;
 for(let now=0;now<9000;now+=16){
  while(post.length&&post[0].at<=now){const p=post.shift();track.push(p.ts,p.q,now)}
  const m=track.at(now);if(now>2500&&m){if(last!==null){const step=m.x-last;worst=Math.max(worst,Math.abs(step-speed*.016));if(step<-.02)back++}n++;behind+=speed*now/1000-m.x}if(m)last=m.x
 }
 assert(worst<.17,'largest hitch '+worst.toFixed(3)+' m');assert(back<6,'steps backwards '+back);
 assert(behind/n/speed<.34,'shown '+(behind/n/speed*1000|0)+' ms late');
 // Standing still and then setting off, and a teleport.
 const s=motionTrack();for(const [ts,x] of [[0,0],[1000,0],[2000,0],[2050,.3],[2100,.6]])s.push(ts,{x,z:0},ts+50);
 assert(s.at(2060).x<.35);const j=motionTrack();for(let t=0;t<=500;t+=50)j.push(t,{x:t<300?0:500,z:0},t);
 for(let t=200;t<700;t+=10){const x=j.at(t).x;assert(x===0||x===500,'no sliding across the map '+x)}
});

test('a pillion rider gets a steadier ride than anyone else over a poor network',()=>{
 // A bike weaving at 72 km/h; updates lost, uneven, and twice missing for 300 ms.
 const path=t=>{const s=t/1000;return {x:20*s,z:4*Math.sin(s*.9),yaw:Math.atan2(20,3.6*Math.cos(s*.9))}},run=calm=>{
  let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,post=[],track=motionTrack();track.calm(calm);
  for(let t=0;t<14000;t+=50){if(rnd()<.08||t>6000&&t<6300||t>9000&&t<9300)continue;const last=post.at(-1);post.push({ts:t,at:Math.max(last?.at||0,t+130+rnd()*rnd()*140),q:path(t)})}
  let last=null,speed=null,shake=0,n=0,worst=0;
  for(let now=0;now<14000;now+=16){while(post.length&&post[0].at<=now){const p=post.shift();track.push(p.ts,p.q,now)}
   const m=track.at(now);if(now>4000&&last){const v=Math.hypot(m.x-last.x,m.z-last.z)/.016;if(speed!==null){shake+=Math.abs(v-speed);n++}worst=Math.max(worst,Math.abs(v-20));speed=v}if(m)last={x:m.x,z:m.z}}
  return {shake:shake/n,worst}
 };
 const other=run(false),rider=run(true);
 assert(rider.shake<other.shake*.75,'shake '+rider.shake.toFixed(2)+' against '+other.shake.toFixed(2));assert(rider.worst<8,'worst '+rider.worst.toFixed(1)+' m/s off');assert(rider.shake<.5,'shake '+rider.shake.toFixed(2))
});
