'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const journeys=require('./journeys.js'),{hypot,abs,sin,cos,atan2}=Math;
const original=global.document;
global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
const T=require('./three.min.js'),land=require('./valley.js')(T);
if(original===undefined)delete global.document;else global.document=original;
const net=land.roadNet,camera={position:new T.Vector3(0,1.5,-8)};let t=1;
const run=(seconds,control,each)=>{for(let i=0;i<seconds*5;i++){t+=.2;land.update(t,null,camera,970,1,control);each?.()}};

test('the roads form one network with no dead ends',()=>{
 assert(net.nodes.filter(n=>n.out.length).every(n=>n.out.length>=2));
 for(const narrow of [true,false]){
  const start=net.nearest(0,-12,undefined,narrow).lane,seen=new Set([start]),queue=[start];
  while(queue.length)for(const b of net.choices(queue.pop(),narrow))if(!seen.has(b)){seen.add(b);queue.push(b)}
  assert.equal(seen.size,net.lanes.filter(l=>narrow||l.w>5).length,'every lane can be reached')
 }
});

test('patrols drive long closed rounds, the same for everyone',()=>{
 const a=net.round(12,-12,5),b=net.round(12,-12,5);assert(a.len>1500);
 for(let d=0;d<a.len;d+=7){const p=a.at(d),q=a.at(d+.5);assert.deepEqual(p,b.at(d));assert(hypot(p.x-q.x,p.z-q.z)<.8);assert(cos(p.h-q.h)>.9,'no turning on the spot')}
 const p=a.at(0),q=a.at(a.len-.01);assert(hypot(p.x-q.x,p.z-q.z)<1,'the round closes')
});

test('cars make trips over many roads without turning back, and people go to new places',()=>{
 const cars=land.trafficVehicles,roads=cars.map(()=>new Set()),still=cars.map(()=>0),people=land.crowd.filter(n=>!n.vendor),places=people.map(()=>new Set());
 let last=null,off=0,looks=0,inside=0;const parked=new Map();
 run(100,{peers:new Map()},()=>{
  cars.forEach((v,i)=>{
   if(last){assert(hypot(v.x-last[i].x,v.z-last[i].z)<5,'no jumps');assert(cos(v.yaw-last[i].yaw)>.3,'no turning on the spot');still[i]=hypot(v.x-last[i].x,v.z-last[i].z)<.01?still[i]+.2:0;assert(still[i]<40,'car '+i+' is stuck')}
   looks++;if(!land.road(v.x,v.z))off++;roads[i].add(net.nearest(v.x,v.z,v.yaw).lane.edge)
  });
  last=cars.map(v=>({x:v.x,z:v.z,yaw:v.yaw}));
  // Two cars may brush past, but never sit inside each other.
  for(let i=0;i<cars.length;i++)for(let j=0;j<i;j++){const k=i+'-'+j;if(hypot(cars[i].x-cars[j].x,cars[i].z-cars[j].z)<1.2){parked.set(k,(parked.get(k)||0)+.2);assert(parked.get(k)<3,'cars '+k+' overlap')}}
  people.forEach((n,i)=>{places[i].add((n.x/5|0)+','+(n.z/5|0));if(!land.can(n.x,n.z,.1,n.upper?12.955:land.surfaceAt(n.x,n.z)))inside++})
 });
 const middle=a=>a.sort((x,y)=>x-y)[a.length>>1];
 assert(off/looks<.002,'cars stay on the road');assert(middle(roads.map(r=>r.size))>=4,'cars use several roads');
 assert(middle(places.map(p=>p.size))>=8,'people cover new ground');assert(inside<people.length,'people keep out of walls '+inside)
});

test('another player can take over the traffic without a jump',()=>{
 const cars=land.trafficVehicles,row=v=>({x:v.x,z:v.z,yaw:v.yaw,vx:v.vx,vz:v.vz,condition:100,stoppedUntil:0,phaseDelay:0});
 const guest={peers:new Map(),trafficMaster:false,sharedTraffic:cars.map(row),sharedCrowd:land.crowd.map(n=>[n.x,n.z,n.heading||0]),sharedTrafficAt:performance.now()};
 run(2,guest);const before=cars.map(v=>[v.x,v.z]),people=land.crowd.map(n=>[n.x,n.z]);
 run(.2,{peers:new Map()});
 cars.forEach((v,i)=>assert(hypot(v.x-before[i][0],v.z-before[i][1])<4.5,'car '+i));
 land.crowd.forEach((n,i)=>assert(hypot(n.x-people[i][0],n.z-people[i][1])<1.5,'person '+n.name));
 run(6,{peers:new Map()});assert(cars.filter((v,i)=>hypot(v.x-before[i][0],v.z-before[i][1])>5).length>cars.length*.7,'and they carry on')
});

test('cars stop for someone crossing',()=>{
 const car=land.trafficVehicles.find(v=>hypot(v.vx,v.vz)>5&&net.nearest(v.x,v.z,v.yaw).lane.len-net.nearest(v.x,v.z,v.yaw).s>45);assert(car);
 const at=net.nearest(car.x,car.z,car.yaw),spot=net.along(at.lane,at.s+22),player={peers:new Map(),outside:true,x:spot.x,z:spot.z};
 run(8,player,()=>{const dx=player.x-car.x,dz=player.z-car.z;assert(!(abs(dx*cos(car.yaw)-dz*sin(car.yaw))<car.width/2&&abs(dx*sin(car.yaw)+dz*cos(car.yaw))<car.length/2),'nobody is run over')});
 assert(hypot(car.vx,car.vz)<.1)
});
