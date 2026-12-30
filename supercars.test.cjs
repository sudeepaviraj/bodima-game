'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const rules=require('./rules.js'),{makeWallet}=require('./purse.js');
const supers=[...rules.bikes.keys()].filter(n=>rules.isSuper(n));
const data=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'supercars.bin'))),length=data.readUInt32LE(4);
const head=JSON.parse(data.subarray(8,8+length)),body=data.subarray(8+length);

test('supercar models are complete, life size and light enough to draw',()=>{
 for(const [name,m] of Object.entries(head.models)){
  assert.equal(m.hubs.length,2,name+' has two axles');
  assert(m.size[0]>1.8&&m.size[0]<2.3&&m.size[1]>1&&m.size[1]<1.5&&m.size[2]>4.3&&m.size[2]<5,name+' size '+m.size);
  const [near,far]=m.lods;assert((near.solid+near.glass)/3<=35000);assert((far.solid+far.glass)/3<=4300);
  for(const l of m.lods){
   let painted=0;for(let i=0;i<l.n;i++){if(body[l.c+i*4+3]===255)painted++;assert(body[l.x+i*4+2]<=head.layers)}
   assert(painted/l.n>.12,name+' has panels for skins');
   for(let i=0;i<l.solid+l.glass;i++)assert((l.wide?body.readUInt32LE(l.i+i*4):body.readUInt16LE(l.i+i*2))<l.n)
  }
 }
});

test('every supercar has a price, a speed, a model and a credit',()=>{
 assert.equal(supers.length,7);
 const original=global.document;
 global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;try{land=require('./valley.js')(require('./three.min.js'))}finally{if(original===undefined)delete global.document;else global.document=original}
 const looks=land.showroom.cars.map(c=>c.body.look);
 assert.deepEqual([...looks].sort(),Object.keys(head.models).sort());
 for(const n of supers){
  assert(rules.prices[n]>rules.prices[17]);assert(rules.tune[n][0]>29,'faster than the ordinary cars');
  const [name,x,z]=rules.bikes[n];assert.equal(rules.kind(n),'car');assert(land.showroom.inside(x,z),name);
  for(const f of ['CREDITS.md','index.html'])assert(fs.readFileSync(path.join(__dirname,f),'utf8').includes(name),name+' in '+f)
 }
 for(const f of ['CREDITS.md','index.html'])for(const a of ['Lexyc16','Socksthecat','ollitei','ALIEEEN','andikapratamaw'])assert(fs.readFileSync(path.join(__dirname,f),'utf8').includes(a),a);
 assert(land.can(rules.showroom.x,rules.showroom.z,.3,0),'you can reach the desk');
 // Every skin repaints the simple car too, and going back restores it.
 const car=land.showroom.cars[0],seen=new Set();
 for(let n=0;n<rules.paints.length;n++){car.skin(n);seen.add(Buffer.from(car.body.colors).toString('base64'))}
 assert.equal(seen.size,rules.paints.length);car.skin(0);assert(seen.has(Buffer.from(car.body.colors).toString('base64')));
 // One branch per skin in the shader.
 const code=fs.readFileSync(path.join(__dirname,'realism.js'),'utf8');for(let n=1;n<rules.paints.length;n++)assert(code.includes('if(skin=='+n+')'),rules.paints[n][0])
});

test('skins come with the car and survive saving',()=>{
 const bank=makeWallet(null,[]);bank.select(0);
 assert.equal(bank.respray(18,3),false,'not yours yet');
 bank.data.owned.push(18,16);assert(bank.respray(18,3));assert.equal(bank.respray(16,3),false);assert.equal(bank.respray(18,99),false);
 const other=makeWallet(null,[]);other.select(1);other.restore(JSON.parse(JSON.stringify(bank.data)));
 assert.equal(other.data.paint[18],3);other.restore({mapVersion:11,owned:[],paint:{18:4}});assert.deepEqual(other.data.paint,{})
});

test('the server lets only owners repaint, and shows everyone',()=>{
 const world=require('./world-server.cjs');let id=0;
 const sync=(slot,type,value,index,owned=[],pose={x:29.3,z:-23.1})=>world.handle({op:'sync',slot,token:'t'+slot,pose,save:{bank:{owned}},events:type?[{id:'p'+id++,type,value,index}]:[]});
 for(const slot of [0,1])world.handle({op:'join',slot,token:'t'+slot});
 const skin=s=>s.bikes[18].skin;
 assert.equal(skin(sync(0,'livery',18,4)),0,'a stranger cannot');
 assert.equal(skin(sync(0,'livery',18,4,[18])),4);assert.equal(skin(sync(1)),4,'friends see it');
 assert.equal(skin(sync(0,'livery',18,99,[18])),4);
 assert.equal(sync(0,'board',18,0,[18]).bikes[18].driver,0);
 assert.equal(skin(sync(1,'livery',18,2,[18])),4,'not while someone else drives');
 assert.equal(skin(sync(0,'livery',18,6,[18])),6);
 const saved=JSON.parse(JSON.stringify(world.exportState()));world.importState(saved);assert.equal(world.handle({op:'world'}).bikes[18].skin,6);
 // A world saved before the supercars existed still loads.
 saved.bikes.length=18;world.importState(saved);assert.equal(world.handle({op:'world'}).bikes.length,rules.bikes.length)
});
