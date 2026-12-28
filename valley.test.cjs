'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const rules=require('./rules.js'),work=require('./roadwork.js');
test('taxi rates respect occupied seats and increase with distance',()=>{
 const [boarding,temple,lake]=rules.stops;
 assert.equal(work.fare(boarding,temple,0),null);
 assert.equal(work.fare(boarding,boarding,3),null);
 for(const seats of [1,2,3]){
  const short=work.fare(boarding,temple,seats,()=>.999),long=work.fare(boarding,lake,seats,()=>.999);
  assert.equal(short.count,seats);assert.ok(short.pay<long.pay)
 }
});
test('vehicle spawns clear terrain and passing traffic, and traffic yields to parking',t=>{
 // Use the normal valley geometry and vehicle simulator. Only canvas label painting is stubbed.
 const original=global.document;
 global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 t.after(()=>{if(original===undefined)delete global.document;else global.document=original});
 const T=require('./three.min.js'),land=require('./valley.js')(T);
 const camera={position:new T.Vector3()},control={peers:new Map()};
 assert.equal(land.can(0,5,.36,0),false,'vehicles cannot enter the boarding');
 assert.equal(land.can(-1.8,-1.91,.36,0),true,'starter bike remains accessible in the yard');
 const move=seconds=>land.update(seconds,null,camera,970,1,control);
 for(const v of land.fleet){
  const radius=v.kind==='car'?.94:v.kind==='tuk'?.62:.36;
  for(let d=0;d<=4;d+=.1){
   const x=v.x-d*Math.sin(v.yaw),z=v.z-d*Math.cos(v.yaw);
   assert.ok(land.can(x,z,radius,land.surfaceAt(x,z)),v.name+' has a blocked exit');
   for(const other of land.fleet){
    const r=other.kind==='car'?.94:other.kind==='tuk'?.62:.36;
    assert.ok(other===v||Math.hypot(other.x-x,other.z-z)>=r+radius,v.name+' hits '+other.name)
   }
  }
 }
 assert.equal(land.crowd.filter(n=>n.student).length,46);
 const routes=work.checkpoints(land);
 assert.equal(routes.length,8);
 for(const route of routes)assert.equal(new Set(route.map(p=>p.x+','+p.z)).size,3);
 const taxi=land.fleet[8];
 assert.ok(work.distance(rules.stops[0],taxi)<8);
 move(1);
 const traffic=land.trafficVehicles;
 for(let i=1;i<=300;i++){
  const before=traffic.map(v=>({x:v.x,z:v.z}));
  if(i===100)camera.position.set(2345,0,-38);
  if(i===200)camera.position.set(0,0,0);
  move(1+i*.2);
  for(const [j,car] of traffic.entries()){
   assert.ok(car.ready&&work.distance(car,before[j])<6,'traffic jumped at '+j);
   assert.ok(work.distance(car,taxi)>car.width/2+.62,'boarding pickup collision');
   assert.ok(car.phaseDelay<.01,'initial parking blocked lane '+j)
  }
 }
 // Deliberately park a tuk ahead of moving traffic.
 const car=traffic[0];
 taxi.x=car.x+car.vx;taxi.z=car.z+car.vz;
 for(let i=1;i<=10;i++)move(61+i*.2);
 assert.ok(car.phaseDelay>.2&&Math.hypot(car.vx,car.vz)===0,'traffic should wait behind parked taxi');
 const parked={x:taxi.x,z:taxi.z},heading=car.yaw;
 for(let i=1;i<=65;i++){
  move(63+i*.2);
  assert.ok(work.distance(car,parked)>car.width/2+.62,'passing traffic must clear the taxi')
 }
 assert.ok((car.x-parked.x)*Math.sin(heading)+(car.z-parked.z)*Math.cos(heading)>4,'traffic should pass a parked taxi on a clear road');
 car.condition=0;car.stoppedUntil=77;
 move(76.2);assert.equal(car.vx,0);assert.equal(car.vz,0);
 move(77.1);assert.ok(car.condition>0,'wrecks should recover after the stop expires');
 Object.assign(taxi,{x:rules.bikes[8][1],z:rules.bikes[8][2]});
 move(77.3);
 assert.ok(Math.hypot(car.vx,car.vz)>0,'traffic should resume after taxi leaves')
});

