'use strict';
// Smooth playback of another player's movement. Updates arrive unevenly, so they
// are shown a moment late, just enough to always have the next one in hand.
function motionTrack(){
 const KEYS=['x','z','altitude','jump','pitch','bank','slope','walk','step','spin'],list=[];
 let offset=null,jitter=8,gap=50,play=null,asked=0,calm=false,shown=null,ox=0,oz=0,oy=0,ran=0;
 const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 // A curve through the neighbours, so corners are round instead of bent.
 const speed=(p,q,r,k,f)=>{const s=r.ts-p.ts;return s>0&&q.ts-p.ts<400&&r.ts-q.ts<400?f(p,r)/s:null};
 const curve=(v0,d,m0,m1,span,f)=>{const a=m0===null?d:m0*span,b=m1===null?d:m1*span,g=f*f,h=g*f;return v0+(h-2*g+f)*a+(3*g-2*h)*d+(h-g)*b};
 function find(t){
  while(list.length>3&&list[2].ts<=t)list.shift();
  let i=0;while(i<list.length-2&&list[i+1].ts<=t)i++;
  const a=list[i],b=list[i+1];
  if(!b||t<=a.ts)return {...a,late:t-a.ts,vx:0,vz:0,cut:false};
  const span=b.ts-a.ts,far=Math.hypot(b.x-a.x,b.z-a.z),out={};
  // A teleport is a cut, not a slide.
  if(far>Math.max(6,span*.09))return {...(t>=b.ts?b:a),late:t-b.ts,vx:0,vz:0,cut:true};
  const vx=(b.x-a.x)/span,vz=(b.z-a.z)/span;
  if(t<=b.ts){
   const near=(q,r)=>q&&r&&Math.hypot(r.x-q.x,r.z-q.z)<=Math.max(6,(r.ts-q.ts)*.09),f=(t-a.ts)/span,p=near(list[i-1],a)?list[i-1]:null,n=near(b,list[i+2])?list[i+2]:null;for(const k of KEYS)out[k]=a[k]+(b[k]-a[k])*f;
   for(const k of ['x','z'])out[k]=curve(a[k],b[k]-a[k],p?speed(p,a,b,k,(q,r)=>r[k]-q[k]):null,n?speed(a,b,n,k,(q,r)=>r[k]-q[k]):null,span,f);
   out.yaw=curve(a.yaw,turn(a.yaw,b.yaw),p?speed(p,a,b,0,(q,r)=>turn(q.yaw,r.yaw)):null,n?speed(a,b,n,0,(q,r)=>turn(q.yaw,r.yaw)):null,span,f)
  }else{
   // Nothing newer yet: carry on briefly, easing to a stop.
   Object.assign(out,b);
   if(span<400){const hold=calm?620:260,more=Math.min(hold,t-b.ts),f=more*(1-more/hold/2)/span;for(const k of ['x','z','step','spin'])out[k]=b[k]+(b[k]-a[k])*f;out.yaw=b.yaw+turn(a.yaw,b.yaw)*Math.min(f,3)*.6}
  }
  out.late=t-b.ts;out.vx=vx;out.vz=vz;out.cut=false;return out
 }
 return {
  // ts is the sender's own clock; only differences matter.
  push(ts,q,now){
   if(!Number.isFinite(ts))return false;
   const last=list.at(-1);if(last&&ts<=last.ts)return false;
   const late=now-ts;
   if(offset===null)offset=late;
   else{const e=late-offset;if(Math.abs(e)>1500){offset=late;list.length=0;play=null}else{offset+=e*(e<0?.25:.05);jitter+=(Math.abs(e)-jitter)*.1}}
   const row={ts,yaw:q.yaw||0};for(const k of KEYS)row[k]=Number.isFinite(q[k])?q[k]:0;
   if(last&&list.length){
    const wait=ts-last.ts;
    if(wait<400)gap+=(wait-gap)*.1;
    // Someone who stood still sends little. Do not spread their first step over the pause.
    else list.push({...last,ts:ts-Math.min(80,wait/2)})
   }
   list.push(row);while(list.length>60)list.shift();return true
  },
  // A pillion rider does not steer, so being shown later costs them nothing. They
  // get a longer buffer, which hides far bigger gaps.
  calm(on){calm=!!on},
  at(now){
   if(!list.length)return null;
   const want=calm?Math.max(160,Math.min(520,gap*2+jitter*4+70)):Math.max(45,Math.min(320,gap*1.15+jitter*2.4)),dt=Math.min(100,Math.max(0,now-asked));asked=now;
   // The playback clock runs at an even pace and only drifts gently towards
   // where it should be, so a wobble in the network never becomes one on screen.
   const goal=now-offset-want,off=play===null?Infinity:goal-play-dt,most=calm?.05:.12;
   if(Math.abs(off)>900)play=goal;else play+=dt*(1+Math.max(-most,Math.min(most,off/(calm?1500:500))));
   const m=find(play);
   // After a guess, slide back to the true path instead of jumping to it.
   if(shown&&ran>0&&!m.cut&&dt<100){ox=shown.x+m.vx*dt-m.x;oz=shown.z+m.vz*dt-m.z;oy=turn(m.yaw,shown.yaw)}
   if(m.cut||Math.hypot(ox,oz)>8)ox=oz=oy=0;
   const fade=Math.exp(-dt/(calm?260:110));ox*=fade;oz*=fade;oy*=fade;ran=m.late;
   m.x+=ox;m.z+=oz;m.yaw+=oy;shown={x:m.x,z:m.z,yaw:m.yaw};return m
  },
  get delay(){return play===null?0:asked-offset-play},get last(){return list.at(-1)}
 }
}
if(typeof module!=='undefined')module.exports=motionTrack;
