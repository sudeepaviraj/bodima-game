"use strict";
// Hired people, seen at work: the grower and packer in the workshop, dealers on
// their streets. The server decides the work; here they only walk to it.
function valleyHelpers({rules,make,aside,person,road,premises}){
 const {sin,cos,hypot,atan2,PI,abs,min}=Math,AWAY=[0,-9999,0],people=[],state=[];
 aside(()=>{for(const [k,who] of rules.staff.entries()){const npc=person([[AWAY[0],AWAY[1],1,0]],'customer');npc.name=who.name;npc.staff=k;npc.post=AWAY;npc.away=true;people.push(npc);state.push(null)}});
 const facing=rules.staff.map(({at})=>{if(at)for(let r=1;r<16;r+=.5)for(let a=0;a<16;a++)if(road(at[1]+r*sin(a*PI/8),at[2]+r*cos(a*PI/8),-.5))return a*PI/8;return 0});
 // Three clear lanes run beside the pots, joined at both ends.
 const near=z=>z<9.8?8.15:11.45;
 function route(a,b){
  if(abs(a.z-b.z)<.35)return [b];
  const end=abs(a.x-29.2)+abs(b.x-29.2)<abs(a.x-33.8)+abs(b.x-33.8)?29.2:33.8;
  return [{x:end,z:a.z},{x:end,z:b.z},b]
 }
 const bench={x:29.7,z:7.7,yaw:PI},rack={x:28.75,z:9.7,yaw:-PI/2},idle={x:33.8,z:10.4,yaw:-PI/2};
 function post(h,job,now){
  if(!h.on||h.why==='locked')return job==='pack'?{x:33.8,z:9.2,yaw:-PI/2}:idle;
  if(job==='pack')return h.why===''&&Math.floor(now/6000)%3===2?rack:bench;
  if(!h.act)return idle;const [x,z]=premises.beds[h.at]||premises.beds[0],lane=near(z);return {x,z:lane,yaw:lane<z?0:PI}
 }
 let clock=0;
 function update(time,control,now){
  const dt=min(.2,Math.max(0,time-clock));clock=time;const hired=control?.crew?.staff?.hired||[];
  people.forEach((npc,k)=>{
   const h=hired.find(q=>q.id===k),who=rules.staff[k];npc.going=0;
   if(!h||h.held>now){if(!npc.away){npc.away=true;npc.post=AWAY;state[k]=null}return}
   if(who.at){
    const [,x,z]=who.at,close=control.outside&&hypot(control.x-x,control.z-z)<5;
    npc.away=false;npc.post=[x,z,close?atan2(control.x-x,control.z-z):facing[k]];return
   }
   const to=post(h,who.job,now);let s=state[k];
   if(!s||npc.away){s=state[k]={x:to.x,z:to.z,yaw:to.yaw,path:[],goal:to,turn:h.turn};npc.away=false}
   if(s.goal.x!==to.x||s.goal.z!==to.z){s.goal=to;s.path=route(s,to)}
   let left=npc.knocked?0:1.25*dt;
   while(left>0&&s.path.length){
    const q=s.path[0],dx=q.x-s.x,dz=q.z-s.z,d=hypot(dx,dz);if(d>.02)s.yaw=atan2(dx,dz);
    if(d>left){s.x+=dx/d*left;s.z+=dz/d*left;npc.going=1;left=0}else{s.x=q.x;s.z=q.z;left-=d;s.path.shift()}
   }
   if(!s.path.length){s.yaw=to.yaw;if(s.turn!==h.turn){s.turn=h.turn;if(h.act==='water')premises.water(h.at,time)}}
   npc.post=[s.x,s.z,s.yaw]
  })
 }
 return {people,update,route}
}
if(typeof module!=='undefined')module.exports=valleyHelpers;
