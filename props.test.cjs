'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const data=zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'props.bin'))),length=data.readUInt32LE(4),head=JSON.parse(data.subarray(8,8+length)),body=data.subarray(8+length);
const code=['premises.js','empire.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).join('\n'),used=[...code.matchAll(/(?:put\((?:still|fill),|prop\()'(\w+)'/g)].map(m=>m[1]).flatMap(n=>n==='bloom'||n==='plant0'?[0,1,2].map(i=>n.replace(/\d/,'')+i):n);
test('every prop in the workshop has a sound model of a sensible size',()=>{
 assert.deepEqual([...new Set(used)].sort(),Object.keys(head.models).sort());
 const tall={bench:[1.9,2.4],cabinet:[1.9,2.2],shelf:[1.7,2],rack:[2.2,2.6],safe:[1,1.4],tow:[2.2,2.7],van:[2.2,2.6],washer:[.8,.95],jar:[.15,.25],phone:[.005,.03],pot:[.3,.4],bowl:[.35,.45],pouch:[.14,.18],tin:[.1,.14],plant0:[.5,.8],plant1:[.7,1],plant2:[.5,.8]};
 for(const [name,m] of Object.entries(head.models)){
  if(tall[name])assert(m.size[1]>=tall[name][0]&&m.size[1]<=tall[name][1],name+' height '+m.size[1]);
  for(const l of m.lods)for(let i=0;i<l.solid+l.glass;i++)assert((l.wide?body.readUInt32LE(l.i+i*4):body.readUInt16LE(l.i+i*2))<l.n,name)
 }
 assert.equal(head.models.tow.hubs.length,2);assert.equal(head.models.van.hubs.length,2)
});
test('every prop author is credited in both places',()=>{
 for(const f of ['CREDITS.md','index.html']){const text=fs.readFileSync(path.join(__dirname,f),'utf8');for(const a of ['goldie','Daniel Zhabotinsky','OliverTriplett','Ellie3D','ELIZION','siddharthkalbage','mounica.choco9','notanotherapocalypticco','3dhdscan','pixelgrapher','mmkh','sousinho','dadybandit'])assert(text.includes(a),a+' in '+f)}
});
