'use strict';
// Browser side of the live connection. Keeps a copy of the world up to date from
// small changes and hands it to rooms.js, exactly as if it had asked for all of it.
function liveLink({connection,news,gone,down}){
 let socket=null,mirror=null,ready=false,sent=null,seq=0,rtt=0,beat=null,opening=null;
 const same=(a,b)=>a===b||typeof a==='object'&&typeof b==='object'&&JSON.stringify(a)===JSON.stringify(b);
 const neat=v=>typeof v==='number'?Math.round(v*1000)/1000:v;
 function merge(m){
  const s=mirror;s.now=m.now;s.events=m.events||[];s.signals=m.signals||[];s.ack=m.ack;s.latency=Math.min(800,rtt/2);
  if(m.set)Object.assign(s,m.set);
  for(const [slot,seen,set,del] of m.players||[]){
   const old=s.players.find(p=>p.slot===slot),pose={...(ready||old?.live?old?.pose:{}),...set};for(const k of del||[])delete pose[k];
   const row={slot,seen,pose,live:true};if(old)s.players[s.players.indexOf(old)]=row;else s.players.push(row)
  }
  if(m.slots)s.players=s.players.filter(p=>m.slots.includes(p.slot));
  s.players.sort((a,b)=>a.slot-b.slot);s.slots=s.players.map(p=>p.slot);
  for(const b of m.bikes||[])s.bikes[b.num]=b;
  if(m.impacts)s.impacts=m.impacts;
  for(const [i,x,z,yaw,vx,vz,condition,stoppedUntil,phaseDelay] of m.cars||[])s.traffic[i]={x,z,yaw,vx,vz,condition,stoppedUntil,phaseDelay};
  if(m.trafficAt)s.trafficAt=m.trafficAt;
  for(const [i,x,z,h] of m.people||[])s.crowd[i]=[x,z,h]
 }
 function stop(silent){
  const was=ready;ready=false;clearInterval(beat);clearTimeout(opening);sent=null;
  if(socket){const old=socket;socket=null;old.onopen=old.onmessage=old.onclose=old.onerror=null;try{old.close()}catch{}}
  if(!silent)down(was)
 }
 function open(state,cursor,after){
  if(socket||!window.WebSocket)return;
  mirror={...state,players:state.players.map(p=>({...p})),bikes:[...state.bikes],traffic:[...state.traffic],crowd:[...state.crowd]};
  try{socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/api/live')}catch{return stop()}
  opening=setTimeout(()=>stop(),7000);let heard=performance.now();
  const ping=()=>{if(performance.now()-heard>9000)return stop();if(socket?.readyState===1)socket.send(JSON.stringify({ping:Math.round(performance.now())}))};
  socket.onopen=()=>{const {slot,token}=connection('live');socket.send(JSON.stringify({slot,token,cursor,after}));ping()};
  socket.onclose=socket.onerror=()=>stop();
  socket.onmessage=e=>{
   heard=performance.now();let m;try{m=JSON.parse(e.data)}catch{return}
   if(m.gone){stop(true);return gone()}
   if(m.pong!==undefined){const took=Math.max(1,heard-m.pong);rtt=rtt?rtt+(took-rtt)*(took<rtt?.4:.15):took;return}
   merge(m);const first=!ready;
   if(first){ready=true;clearTimeout(opening);beat=setInterval(ping,2000)}
   news(mirror,first)
  }
 }
 // Send what changed in my own pose, plus anything else. Returns its number.
 function send(pose,extra={},force=false){
  if(!ready||socket.readyState!==1)return 0;
  const next={};for(const k in pose)if(pose[k]!==undefined)next[k]=Array.isArray(pose[k])?pose[k].map(neat):neat(pose[k]);
  const m={n:seq+1,...extra};
  if(!sent)m.full=next;
  else{
   const set={},del=[];let moved=false;
   for(const k in next)if(!same(sent[k],next[k])){set[k]=next[k];if(k!=='ts')moved=true}
   for(const k in sent)if(!(k in next)){del.push(k);moved=true}
   if(!moved&&!force&&!Object.keys(extra).length)return 0;
   m.set=set;if(del.length)m.del=del
  }
  // Drop a pose rather than queue behind a slow uplink. The next one covers it.
  if(socket.bufferedAmount>12000&&!extra.events&&!extra.save)return 0;
  seq++;sent=next;socket.send(JSON.stringify(m));return seq
 }
 return {open,send,stop:()=>stop(true),get ready(){return ready},get busy(){return !!socket},get rtt(){return rtt}}
}
if(typeof module!=='undefined')module.exports=liveLink;
