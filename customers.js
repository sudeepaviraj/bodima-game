"use strict";
// People who order by phone. They stand at the place they named, from the time they
// named, and stay a moment after the hand-over before walking off.
function valleyCustomers({rules,make,ball,face,tint,aside,person,crowd,surface,road,M}){
 const {sin,cos,hypot,atan2,PI}=Math,people=[],gems=[],AWAY=[0,-9999,0];
 aside(()=>{
  // Made in reverse so that each name keeps the same look.
  for(let k=rules.customers.length-1;k>=0;k--){
   const npc=person([[AWAY[0],AWAY[1],1,0]],'customer'),who=rules.customers[k];
   npc.name=who.name;npc.client=k;npc.post=AWAY;npc.away=true;people[k]=npc
  }
  for(let i=0;i<rules.phone.most;i++){
   const gem=make(true,false,30);gem.glow=true;gem.omit=true;gems.push(gem);
   for(let j=0;j<4;j++){const p=q=>[.141*sin(PI*q/2),0,.141*cos(PI*q/2)];for(let d of [-1,1])face(tint(0x66ffc9,(j%2?.85:1)*(d<0?.68:1)),p(j),p(j+1),[0,.201*d,0])}
   gem.night=Uint8Array.from(gem.colors)
  }
 });
 // Everyone waits facing the street.
 const facing=rules.places.map(([,x,z])=>{for(let r=1;r<16;r+=.5)for(let a=0;a<16;a++)if(road(x+r*sin(a*PI/8),z+r*cos(a*PI/8),-.5))return a*PI/8;return 0});
 const spot=i=>[rules.places[i][1],rules.places[i][2],facing[i]];
 function update(time,control,now){
  const orders=(control?.crew?.phone?.orders||[]).filter(o=>o.ok);let g=0;
  people.forEach((npc,k)=>{
   const o=orders.find(q=>q.who===k),here=o&&now>=o.from;
   if(here){npc.post=spot(o.place);npc.left=0;npc.away=false}
   else if(!npc.away){
    // Served, or tired of waiting. Never vanish in front of somebody.
    npc.left||=time;const near=hypot(npc.post[0]-control.x,npc.post[1]-control.z);
    if(o||time-npc.left>25||near>45||time<npc.left){npc.away=true;npc.post=AWAY;npc.knocked=npc.dead=false}
   }
   if(npc.away)return;
   const near=control.outside&&hypot(npc.post[0]-control.x,npc.post[1]-control.z)<6;
   npc.post=[npc.post[0],npc.post[1],near?atan2(control.x-npc.post[0],control.z-npc.post[1]):facing[rules.places.findIndex(q=>q[1]===npc.post[0]&&q[2]===npc.post[1])]];
   if(here&&g<gems.length){const gem=gems[g++];gem.omit=npc.hidden;gem.matrix.makeRotationY(time*1.83).setPosition(npc.post[0],surface(npc.post[0],npc.post[1])+2.177+.055*sin(time*2),npc.post[1])}
  });
  for(;g<gems.length;g++)gems[g].omit=true
 }
 return {people,update,spot}
}
if(typeof module!=='undefined')module.exports=valleyCustomers;
