'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');

test('grenades detonate, damage nearby players and persist collapsed houses',()=>{
 const realNow=Date.now;let now=1000000;Date.now=()=>now;
 try{
  const {handle,exportState,importState}=require('./world-server.cjs');
  const district=require('./district.js');
  const buildingId=district.plots.findIndex(p=>p.kind==='house');
  const house=district.plots[buildingId],x=house.x-house.w/2-.5,z=house.z;
  handle({op:'join',slot:0,token:'thrower',pose:{x:x-10,z,altitude:0}});
  handle({op:'join',slot:1,token:'nearby',pose:{x,z,altitude:0}});
  const request=events=>handle({op:'sync',slot:0,token:'thrower',pose:{x:x-10,z,altitude:0},events});
  let state=request([{id:'grenade-1',type:'grenade',value:[x,z,x-10,z,0]}]);
  assert.equal(state.grenades.length,1);assert.equal(state.impacts.length,0);
  now+=1801;state=request([]);
  assert.equal(state.grenades.length,0);assert.equal(state.impacts.find(h=>h.target==='a1').hp,0);
  assert.equal(state.collapsed[buildingId],now);assert(state.events.some(e=>e.kind==='explosion'));
  const saved=JSON.parse(JSON.stringify(exportState()));importState(saved);
  assert.equal(exportState().collapsed[buildingId],now);
  state=request([{id:'bad-grenade',type:'grenade',value:[x+100,z,x-10,z,0]}]);assert.equal(state.grenades.length,0)
 }finally{Date.now=realNow}
});
