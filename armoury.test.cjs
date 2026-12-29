'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const rules=require('./rules.js'),{makeWallet}=require('./purse.js');
global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
const T=require('./three.min.js'),land=require('./valley.js')(T),{vault}=land;
const camera={position:new T.Vector3(49,1.5,4),matrixWorld:new T.Matrix4(),updateMatrixWorld(){}};

test('the monk gives weapons, ammunition and skins for free',()=>{
 const bank=makeWallet(null,[]);bank.select(0);const d=bank.data,cash=d.cash;
 assert.equal(bank.skin(1,2),false,'skins must be taken from the monk first');
 assert(bank.donate(1)&&bank.donate(2)&&bank.donate(0));
 assert.equal(d.guns,3);assert.equal(d.ammo,120);bank.donate(0);assert.equal(d.ammo,120,'no endless stockpile');
 rules.skins.forEach((s,n)=>assert(bank.skin(1,n,true)));
 assert(bank.skin(1,2)&&bank.fire(1));assert.equal(d.cash,cash);assert.equal(d.log.length,0);
 assert.equal(bank.donate(3),false);assert.equal(bank.skin(1,99,true),false);
 const saved=JSON.parse(JSON.stringify(d));bank.select(1);bank.restore(saved);
 assert.deepEqual([bank.data.skins,bank.data.finishes],[d.skins,d.finishes],'skins survive saving');
 bank.restore({...saved,skins:[7,99],finishes:[1,'x']});
 assert.deepEqual([bank.data.skins,bank.data.finishes],[[0,0],[1,1]],'bad saves fall back to factory');
 bank.restore({cash:5});assert.deepEqual(bank.data.skins,[0,0],'older saves still load')
});

test('the storeroom is sealed until its loose panel is pushed',()=>{
 const walk=()=>{
  const seen=new Set(['0,0']),todo=[[0,0]];
  while(todo.length){
   const [i,j]=todo.pop();
   for(const [a,b] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]]){
    const x=48+a*.1,z=8+b*.1,key=a+','+b;
    if(seen.has(key)||x<42||x>58||z<-7||z>9||!land.can(x,z,.178,land.surfaceAt(x,z)))continue;
    seen.add(key);todo.push([a,b])
   }
  }
  return [...seen].some(k=>{const [a,b]=k.split(',');return vault.inside(48+a*.1,8+b*.1)&&8+b*.1>3.2})
 };
 const me={x:46.9,z:1.9,actor:null,peers:new Map()};
 const run=(from,to)=>{for(let t=from;t<to;t+=.05)vault.update(t,null,camera,me)};
 run(0,2);assert(vault.closed);assert.equal(walk(),false);
 assert(vault.atDoor(46.9,1.9));assert(!vault.atDoor(52.4,1.9),'the matching panel is only decoration');
 vault.push();run(2,4);assert.equal(walk(),true);
 me.x=46.9;me.z=2.7;run(4,16);assert(land.can(46.9,2.7,.178,0),'never closes on someone in the doorway');
 me.z=5;run(16,22);assert.equal(walk(),false);
 me.z=0;me.peers.set(1,{x:46.9,z:2.7});run(22,24);assert.equal(walk(),true,'a friend walking through opens it for you');
 assert.equal(vault.monk.role,'monk');assert.notEqual(typeof vault.monk.vendor,'string','no talk prompt through the wall');
 assert(!rules.stops.some(s=>vault.inside(s.x,s.z)))
});

test('every skin fits both weapons and looks different',()=>{
 assert.equal(rules.skins.length,vault.finishes.length);
 for(const type of [0,1]){
  const prop=vault.carried(type),looks=new Set(),size=prop.colors.length;
  for(const k of ['colors','kind'])prop[k]=Uint8Array.from(prop[k]);
  rules.skins.forEach((s,n)=>{vault.dress(prop,n);assert.equal(prop.colors.length,size);looks.add(Buffer.from(prop.colors).toString('base64'))});
  assert.equal(looks.size,rules.skins.length)
 }
});

test('skins reach other players through the shared world',()=>{
 const {handle}=require('./world-server.cjs');
 handle({op:'join',slot:3,token:'a',pose:{x:0,z:0}});handle({op:'join',slot:4,token:'b',pose:{x:0,z:0}});
 handle({op:'sync',slot:3,token:'a',pose:{x:0,z:0,weapon:2,finish:6}});
 const seen=handle({op:'sync',slot:4,token:'b',pose:{x:0,z:0}}).players.find(p=>p.slot===3).pose;
 assert.equal(seen.weapon,2);assert.equal(seen.finish,6);
 // Every way a pose can arrive copies the same list, and the list has the weapon and its skin.
 const code=require('node:fs').readFileSync(__dirname+'/rooms.js','utf8');
 assert.match(code,/const STATE=\[[^\]]*'weapon','finish'/);assert.equal(code.match(/of STATE\)/g).length,3)
});
