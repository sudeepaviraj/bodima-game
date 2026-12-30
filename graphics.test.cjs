'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {frameGovernor}=require('./lighting.js'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const play=(g,cost,frames)=>{let sum=0;for(let i=0;i<frames;i++){const ms=Math.max(16.7,cost(g.res));sum+=ms;g.frame(ms)}return sum/frames};
test('a slow graphics chip gets a smaller picture and a smooth game',()=>{
 for(const fill of [16,20,30]){const g=frameGovernor(),cost=r=>5+fill*r*r;play(g,cost,2500);assert(play(g,cost,400)<20.5,'fill '+fill);assert(g.res<1)}
 const fast=frameGovernor();play(fast,()=>9,2000);assert.equal(fast.res,1,'a fast one keeps full size')
});
test('a slow processor keeps full size, because a smaller picture would not help',()=>{
 const g=frameGovernor();let low=0;for(let i=0;i<6000;i++){g.frame(28);if(g.res<.99)low++}assert(low<1200,'mostly full size: '+low);
 const h=frameGovernor(),busy=r=>5+20*r*r;play(h,busy,2000);assert(h.res<1);play(h,()=>8,4000);assert.equal(h.res,1,'recovers when the scene gets lighter');
 const k=frameGovernor();for(const bad of [NaN,-3,0,900,undefined])k.frame(bad);assert.equal(k.res,1)
});
test('joining small batches keeps every triangle, and nothing empty is drawn',()=>{
 const before=global.document;global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;const warn=console.warn;console.warn=()=>{};try{land=require('./valley.js')(require('./three.min.js'))}finally{console.warn=warn;if(before===undefined)delete global.document;else global.document=before}
 const L=land.list;assert(L.every(b=>b.idx.length||b.dynamic||b.look));assert(L.length<5200,L.length+' batches');
 for(const b of L){const n=b.xyz.length/3;assert.equal(b.colors.length,n*3);assert.equal(b.norm.length,n*3);assert.equal(b.kind.length,n);let top=0;for(const i of b.idx)if(i>top)top=i;assert(top<n||!n)}
 assert(L.reduce((a,b)=>a+b.idx.length/3,0)>1.4e6,'the town is all there')
});
test('the sky moves with the player, wherever they go',()=>{
 assert.match(read('render.js'),/q\.dynamic\|\|q\.shift\|\|q\.sky\|\|!q\.placed/)
});
test('marks that link the shaders agree with each other',()=>{
 const real=read('realism.js'),light=read('lighting.js');
 assert.match(real,/gl_FragColor=vec4\(c,-1\.\)/);assert.match(light,/shot\.a>-\.5/);assert.match(light,/s\.a<-\.5/);assert.match(real,/still=2\./);assert.match(light,/mark>3\.6/)
});
