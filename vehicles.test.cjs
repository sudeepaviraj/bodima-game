'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const data=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'vehicles.bin'))),length=data.readUInt32LE(4);
const head=JSON.parse(data.subarray(8,8+length)),body=data.subarray(8+length);

test('vehicle models are complete and life size',()=>{
 assert.equal(data.toString('latin1',0,4),'BVEH');
 const wheels={tuk:3,bike:2};
 for(const name of ['tuk','bike','bus','truck','sedan','hatch','wagon','suv','compact','coupe','minivan','pickup']){
  const m=head.models[name];assert(m,name);
  assert(m.hubs.length>=(wheels[name]||4),name+' has separate wheels');
  assert(m.size[1]>.9&&m.size[1]<3.2&&m.size[2]>1.9&&m.size[2]<9,name+' size '+m.size);
  assert.equal(m.lods.length,2);assert(m.lods[1].solid<m.lods[0].solid,name+' has a lighter distant version');
  for(const l of m.lods){
   const size=l.wide?4:2,count=l.solid+l.glass;assert(l.i+count*size<=body.length);
   let top=0;for(let i=0;i<count;i++)top=Math.max(top,l.wide?body.readUInt32LE(l.i+i*4):body.readUInt16LE(l.i+i*2));
   assert(top<l.n,name+' indices stay inside the model')
  }
 }
});

test('every vehicle in the world has a model and every author is credited',()=>{
 const original=global.document;
 global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 try{
  const land=require('./valley.js')(require('./three.min.js')),looks=new Set(land.list.filter(q=>q.look&&q.swap!==2&&q.livery===undefined&&!q.prop).map(q=>q.look));
  assert(looks.size>=12);for(const look of looks)assert(head.models[look],look)
 }finally{if(original===undefined)delete global.document;else global.document=original}
 const page=fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),notes=fs.readFileSync(path.join(__dirname,'CREDITS.md'),'utf8');
 for(const text of [page,notes]){
  for(const author of ['IanWhittaker','kreems','Comrade1280','own.guest','Daniel Zhabotinsky'])assert(text.includes(author),author);
  assert(text.includes('creativecommons.org/licenses/by/4.0'))
 }
});
