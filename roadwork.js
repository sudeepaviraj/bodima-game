"use strict";
const roadwork=(()=>{
 const rules=typeof module!=='undefined'?require('./rules.js'):valleyRules;
 const {hypot,abs,min,max,sin,cos,PI}=Math;
 const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
 const choose=(a,random)=>a[Math.floor(random()*a.length)];
 function courier(shop,crowd,previous,long,random=Math.random){
  // Visibility depends on the camera. It must never decide who gets a job.
  const pool=crowd.filter(n=>!n.vendor&&!n.knocked&&!n.dead&&!n.upper&&n.trade==null&&distance(shop,n)>22);
  const nearby=pool.filter(n=>distance(shop,n)<380),far=pool.filter(n=>distance(shop,n)>=380);
  const candidates=(long?far:nearby).length?(long?far:nearby):pool;
  const last=candidates.find(n=>n.id===previous);
  const alternatives=last?candidates.filter(n=>distance(last,n)>22):candidates;
  const picks=alternatives.length?alternatives:candidates.filter(n=>n!==last);
  const target=choose(picks.length?picks:candidates,random);
  if(!target)return null;
  const metres=Math.round(distance(shop,target));
  return {target,metres,fare:metres<380?500+Math.round(metres/10)*20:min(6000,1500+Math.round(metres/50)*100)}
 }
 function fare(origin,end,seats,random=Math.random){
  if(seats<1||origin===end)return null;
  const count=1+Math.floor(random()*min(3,seats)),metres=Math.round(distance(origin,end));
  return {origin,end,count,metres,pay:200+100*count+Math.round(metres*(1.8+count*.4)/10)*10}
 }
 // Each road section cycles through three surveyed pull-offs on the shared clock.
 const patrolRoutes=[[0,[-52,-12],[85,-12],[120,-9]],[2,[0,-46],[15,-86],[3,-141]],
  [8,[-181,-164],[-187,-253],[-49,-342]],[11,[277,239],[354,234],[374,188]],
  [14,[565,-20],[921,-70],[1100,-8]],[14,[1520,-78],[1910,-3],[2260,-34]],
  [5,[352,24],[352,-40],[303,-139]],[7,[-67,338],[63,338],[167,328]]];
 function checkpoints(land){
  return patrolRoutes.map(([index,...places],i)=>places.map(([x,z],j)=>{
   const road=land.routes[index],pt=road.reduce((a,b)=>distance(a,{x,z})<distance(b,{x,z})?a:b);
   const edge=land.plan.width(index)/2+.45;
   return {id:i*3+j,x:pt.x,z:pt.z,tx:pt.tx,tz:pt.tz,edge,yaw:Math.atan2(-pt.tx,-pt.tz)}
  }))
 }
 function inspection(){
  let check=null,cleared=null,held=0;
  return function(points,player,driving,speed,dt){
   if(cleared&&distance(cleared,player)>42)cleared=null;
   if(!check&&driving){
    check=points.find(q=>q!==cleared&&distance(q,player)<32&&abs((player.x-q.x)*q.tx+(player.z-q.z)*q.tz)<q.edge+.7);
    if(check){held=0;return {state:'stop',point:check}}
   }
   if(!check)return null;
   const point=check,d=distance(point,player);
   held=d<=36&&abs(speed)<.45?held+dt:0;
   if(held>=2.5||d>36){
    cleared=check;check=null;
    return {state:held>=2.5?'search':'fled',point}
   }
   return {state:held?'checking':'stop',point,held}
  }
 }
 // Recover invalid parked poses by finding the closest free point, independent of heading.
 function freePoint(x,z,clear){
  if(clear(x,z))return {x,z};
  for(let r=.1;r<=20;r+=r<4?.1:.5)for(let i=0;i<24;i++){
   const a=PI*i/12,u=x+r*cos(a),v=z+r*sin(a);
   if(clear(u,v))return {x:u,z:v}
  }
  return null
 }
 return {courier,fare,checkpoints,inspection,freePoint,distance}
})();
if(typeof module!=='undefined')module.exports=roadwork;
