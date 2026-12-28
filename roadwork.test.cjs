'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const rules=require('./rules.js'),work=require('./roadwork.js'),world=require('./world-server.cjs');
const {makeWallet}=require('./purse.js');
test('shared bikes, car keys, three passengers and seat release',()=>{
 for(let slot=0;slot<9;slot++)for(const num of rules.bikes.keys()){
  if(rules.kind(num)==='bike'){assert.ok(rules.canDrive(slot,num));assert.equal(rules.prices[num],undefined)}
 }
 let eventId=0;
 function send(slot,type,num,index,save){
  const [,x,z]=rules.bikes[num];
  return world.handle({op:'sync',slot,token:String(slot),pose:{x,z},save,events:[{type,value:num,index,id:'test'+eventId++}]}).bikes[num]
 }
 for(let slot=0;slot<=4;slot++)world.handle({op:'join',slot,token:String(slot)});
 assert.equal(send(1,'board',4,0).driver,1);
 assert.equal(send(0,'board',4,0).driver,1);
 send(1,'park',4,[...rules.bikes[4].slice(1,4),100,100]);
 assert.equal(send(0,'board',16,0).driver,null);
 assert.equal(send(0,'board',16,0,{bank:{owned:[16]}}).driver,0);
 send(0,'park',16,[34,-5,0,73,93]);
 send(0,'board',8,0);
 send(0,'fares',8,2);
 send(1,'board',8,1);
 assert.deepEqual(send(2,'board',8,1).passengers,[1]);
 send(0,'fares',8,0);
 send(2,'board',8,1);
 send(3,'board',8,1);
 assert.deepEqual(send(4,'board',8,1).passengers,[1,2,3]);
 world.handle({op:'leave',slot:2,token:'2'});
 assert.deepEqual(send(4,'board',8,1).passengers,[1,3,4]);
 const parked=send(0,'park',8,[6.5,-5,0,40,90]);
 assert.deepEqual(parked.passengers,[]);
 send(0,'board',8,0);
 assert.equal(send(0,'park',8,[6.5,-5,0,100,90]).fuel,40);
 send(0,'board',8,0);
 assert.equal(send(0,'park',8,[18,-6,0,100,90]).fuel,100)
});
test('distant customers are eligible and the last destination is avoided',()=>{
 const pool=[1,2,3].map(id=>({id,x:500*id,z:0,hidden:true}));
 assert.equal(work.courier({x:0,z:0},pool,1,true,()=>0).target.id,2);
 const wallet=makeWallet(null,[]);wallet.select(0);wallet.restore({mapVersion:11,cash:3300,outfit:3,warned:true,owned:[4,16],previous:{1:2},parcel:1,parcelPerson:2,fare:800});
 assert.equal(wallet.data.outfit,3);assert.equal(wallet.data.warned,true);
 assert.deepEqual(wallet.data.owned,[16]);assert.equal(wallet.data.previous[1],2);
 assert.equal(wallet.data.parcelPerson,2);wallet.courier(1);assert.equal(wallet.data.cash,4100)
});
test('a full stop allows inspection and departing triggers a pursuit decision',()=>{
 const tick=work.inspection(),points=[{x:0,z:0,tx:1,tz:0,edge:4}];
 const car={x:1,z:26};
 assert.equal(tick(points,car,true,12,.1).state,'stop');
 assert.equal(tick(points,car,true,0,1).state,'checking');
 assert.equal(tick(points,car,true,0,1.5).state,'search');
 assert.equal(tick(points,car,true,14,.1),null);
 car.z=60;tick(points,car,true,14,.1);car.z=25;tick(points,car,true,14,.1);
 car.z=-37;assert.equal(tick(points,car,true,14,.1).state,'fled')
});
