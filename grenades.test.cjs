'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

test('legacy grenade requests have no effect',()=>{
 const realNow=Date.now;let now=1000000;Date.now=()=>now;
 try{
  const {handle,exportState}=require('./world-server.cjs');
  const district=require('./district.js');
  const buildingId=district.plots.findIndex(p=>p.kind==='house');
  const house=district.plots[buildingId],x=house.x-house.w/2-.5,z=house.z;
  handle({op:'join',slot:0,token:'thrower',pose:{x:x-10,z,altitude:0}});
  handle({op:'join',slot:1,token:'nearby',pose:{x,z,altitude:0}});
  const request=events=>handle({op:'sync',slot:0,token:'thrower',pose:{x:x-10,z,altitude:0},events});
  let state=request([{id:'grenade-1',type:'grenade',value:[x,z,x-10,z,0]}]);
  now+=2000;state=request([]);
  assert.equal(state.grenades,undefined);assert.deepEqual(state.impacts,[]);
  assert.deepEqual(exportState().collapsed,{});assert.ok(!state.events.some(e=>e.kind==='explosion'))
 }finally{Date.now=realNow}
});
