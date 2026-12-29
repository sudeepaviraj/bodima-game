'use strict';
// Smooth playback of another player's movement. Updates arrive unevenly, so they
// are shown a moment late, just enough to always have the next one in hand.
function motionTrack(){
 const KEYS=['x','z','altitude','jump','pitch','bank','slope','walk','step','spin'],list=[];
 let offset=null,jitter=8,gap=50,delay=80,asked=0;
 const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 return {
  // ts is the sender's own clock; only differences matter.
  push(ts,q,now){
   if(!Number.isFinite(ts))return false;
   const last=list.at(-1);if(last&&ts<=last.ts)return false;
   const late=now-ts;
   if(offset===null)offset=late;
   else{const e=late-offset;if(Math.abs(e)>1500){offset=late;list.length=0}else{offset+=e*(e<0?.25:.05);jitter+=(Math.abs(e)-jitter)*.1}}
   const row={ts,yaw:q.yaw||0};for(const k of KEYS)row[k]=Number.isFinite(q[k])?q[k]:0;
   if(last&&list.length){
    const wait=ts-last.ts;
    if(wait<400)gap+=(wait-gap)*.1;
    // Someone who stood still sends little. Do not spread their first step over the pause.
    else list.push({...last,ts:ts-Math.min(80,wait/2)})
   }
   list.push(row);while(list.length>40)list.shift();return true
  },
  at(now){
   if(!list.length)return null;
   const want=Math.max(45,Math.min(320,gap*1.15+jitter*2.4)),dt=Math.min(100,Math.max(0,now-asked));asked=now;
   delay+=Math.max(-dt*.05,Math.min(dt*.12,want-delay));
   const t=now-offset-delay;while(list.length>2&&list[1].ts<=t)list.shift();
   const a=list[0],b=list[1];
   if(!b||t<=a.ts)return {...a,late:t-a.ts};
   const span=b.ts-a.ts,far=Math.hypot(b.x-a.x,b.z-a.z),out={late:t-b.ts};
   // A teleport is a cut, not a slide.
   if(far>Math.max(6,span*.09))return t>=b.ts?{...b,...out}:{...a,...out};
   if(t<=b.ts){const f=(t-a.ts)/span;for(const k of KEYS)out[k]=a[k]+(b[k]-a[k])*f;out.yaw=a.yaw+turn(a.yaw,b.yaw)*f;return out}
   // Nothing newer yet: carry on briefly, easing to a stop.
   Object.assign(out,b);
   if(span<400){const more=Math.min(260,t-b.ts),f=more*(1-more/520)/span;for(const k of ['x','z','step','spin'])out[k]=b[k]+(b[k]-a[k])*f;out.yaw=b.yaw+turn(a.yaw,b.yaw)*f*.6}
   return out
  },
  get delay(){return delay},get last(){return list.at(-1)}
 }
}
if(typeof module!=='undefined')module.exports=motionTrack;
