'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const read=f=>fs.readFileSync(path.join(__dirname,f)),data=zlib.gunzipSync(read('scenery.bin')),length=data.readUInt32LE(4),head=JSON.parse(data.subarray(8,8+length)),body=data.subarray(8+length),rules=require('./rules.js');
let land;{const before=global.document,warn=console.warn;console.warn=()=>{};global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};try{land=require('./valley.js')(require('./three.min.js'))}finally{console.warn=warn;if(before===undefined)delete global.document;else global.document=before}}
const at=q=>[q.matrix.elements[12],q.matrix.elements[13],q.matrix.elements[14]];
test('every model is sound, light and used',()=>{
 const used=new Set(land.scenery.map(q=>q.look));assert.deepEqual([...used].filter(n=>!head.models[n]),[]);assert.deepEqual(Object.keys(head.models).filter(n=>!used.has(n)&&n!=='basket'),[]);
 for(const [name,m] of Object.entries(head.models)){assert(m.lods[0].solid/3<5200&&m.lods[1].solid/3<1000,name);for(const l of m.lods)for(let i=0;i<l.solid+l.glass;i++)assert((l.wide?body.readUInt32LE(l.i+i*4):body.readUInt16LE(l.i+i*2))<l.n,name)}
 assert(read('scenery.bin').length+read('scenery-color.jpg').length<2.5e6,'a small download')
});
test('nothing stands on a road, on a customer or in a doorway',()=>{
 const people=[...rules.places,...rules.staff.filter(s=>s.at).map(s=>s.at)].map(p=>[p[1],p[2]]).concat(rules.big.corners.map(c=>[c.x,c.z]));
 for(const q of land.scenery){
  const [x,,z]=at(q);if(q.look==='manhole'){assert(land.road(x,z,-.5),'manholes belong in the road');continue}
  if(/lychees|limes|pomegranates|bananas|diya|brasspot|aircon/.test(q.look))continue;
  assert(!land.road(x,z,0),q.look+' at '+x+','+z);for(const [a,b] of people)assert(Math.hypot(a-x,b-z)>1.2,q.look+' in the way at '+x+','+z)
 }
 for(const [,x,z] of rules.places)assert(land.can(x,z,.5,land.surfaceAt(x,z)));for(let z=-12;z<=14;z+=.5)assert(land.can(40.8,z,.93,0),'the van and police lane at '+z)
});
test('things rest on the ground, and only nearby ones are drawn',()=>{
 for(const q of land.scenery){const [x,y,z]=at(q),lift=y-land.surfaceAt(x,z);assert(lift>-.6&&lift<2.6,q.look+' '+lift);assert(q.far>=30&&q.far<=260&&q.near<q.far)}
 for(const look of new Set(land.scenery.map(q=>q.look))){const all=land.scenery.filter(q=>q.look===look);for(const q of all){const [x,,z]=at(q);assert(all.filter(p=>Math.hypot(at(p)[0]-x,at(p)[2]-z)<q.far).length<=48,look+' is too crowded to draw')}}
});
test('Poly Haven and every maker are credited',()=>{
 const names=['Josh Dean','GurJas Studios','James Ray Cock','Monsta3D','Raunox','MP','Rob Tuytel','Rico Cilliers','Amal Kumar','Alexander Shulha','Oliver Harries','Kuutti Siitonen','Fabi_G','Bhargav Kubal','Ulan Cabanilla','Mutanzom3D','Jurita Burger','Jenelle van Heerden'];
 for(const f of ['CREDITS.md','index.html']){const text=String(read(f));assert(text.includes('polyhaven.com'));for(const n of names)assert(text.includes(n),n+' in '+f)}
});
