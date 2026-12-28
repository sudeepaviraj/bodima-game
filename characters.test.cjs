'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const faces=require('./faces.js');

test('sculpted faces have a nose, eye sockets and symmetric sides',()=>{
 const {skin,on}=faces.sculpt({jaw:1,nose:.04,bridge:.04});
 for(let u=0;u<=1;u+=.05)for(let t=0;t<=1;t+=.05)for(const v of skin(...faces.column(u,t)))assert(Number.isFinite(v));
 assert(on(0,-.07)[2]>on(.05,-.07)[2]+.02,'the nose stands out');
 assert(on(.07,-.002)[2]<on(.07,.045)[2],'eyes sit below the brow');
 assert(Math.abs(on(.06,-.1)[2]-on(-.06,-.1)[2])<1e-9)
});

test('housemates have adult proportions and distinct features',()=>{
 const T=require('./three.min.js'),model=require('./model.js')(T);
 assert.equal(model.life.actors.length,9);
 const looks=new Set();
 for(const actor of model.life.actors){
  const inverse=actor.neck.matrixWorld.clone().invert(),p=new T.Vector3();
  let low=9,high=-9,count=0;
  for(const q of model.items){
   if(q.actor!==actor)continue;
   for(const n of q.norm)assert(Number.isFinite(n));
   if(q.base!==actor.neck)continue;
   for(let i=0;i<q.xyz.length;i+=3){p.fromArray(q.xyz,i).applyMatrix4(inverse);if(p.y>.01){low=Math.min(low,p.y);high=Math.max(high,p.y)}count++}
  }
  assert(high>.24&&high<.33,actor.name+' has a life-size head');
  looks.add(count+':'+high.toFixed(4))
 }
 assert.equal(looks.size,9)
});
