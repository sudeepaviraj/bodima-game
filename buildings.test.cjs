'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const data=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'buildings.bin'))),length=data.readUInt32LE(4);
const head=JSON.parse(data.subarray(8,8+length)),body=data.subarray(8+length);
const NAMES=['bungalow','modern','villa','shutter','school','flats','hotel','inn','office1','office2','office3','office4','tower'];

test('building models are complete',()=>{
 assert.equal(data.toString('latin1',0,4),'BVEH');
 for(const name of NAMES){
  const m=head.models[name];assert(m,name);assert.equal(m.lods.length,2);
  assert(m.lods[1].solid<=m.lods[0].solid,name+' distant version is no heavier');
  for(const l of m.lods){
   const size=l.wide?4:2;assert(l.solid>0&&l.i+l.solid*size<=body.length);
   let top=0;for(let i=0;i<l.solid;i++)top=Math.max(top,l.wide?body.readUInt32LE(l.i+i*4):body.readUInt16LE(l.i+i*2));
   assert(top<l.n,name+' indices stay inside the model')
  }
 }
});

test('every modelled building is placed and every author is credited',()=>{
 const original=global.document;
 global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 try{
  const land=require('./valley.js')(require('./three.min.js')),homes=land.list.filter(q=>q.look&&q.swap===2);
  const used=new Set(homes.map(q=>q.look));
  for(const look of used)assert(head.models[look],look);
  for(const name of NAMES)assert(used.has(name),name+' appears in the world');
  for(const q of homes)assert(q.frame.elements.every(Number.isFinite),q.look+' has a place')
 }finally{if(original===undefined)delete global.document;else global.document=original}
 const page=fs.readFileSync(path.join(__dirname,'index.html'),'utf8'),notes=fs.readFileSync(path.join(__dirname,'CREDITS.md'),'utf8');
 for(const text of [page,notes])
  for(const author of ['kelp.strewn','Er.B.Nijithkumar','imaginemotions','Alben Tan','swjeta','Colin.Greenall','aitortilla01'])assert(text.includes(author),author)
});
