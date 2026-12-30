'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const rules=require('./rules.js'),{world,handle,prune,exportState,importState}=require('./world-server.cjs'),P=rules.phone;
let n=0,clock=Date.now(),seed=7;const real=Date.now;Date.now=()=>clock;test.after(()=>Date.now=real);
world.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
const at={},join=(slot,x=0,z=0)=>{at[slot]={x,z};return handle({op:'join',slot,token:'t'+slot,playerId:String(slot).repeat(32),pose:{x,z,pid:'p'+slot}})};
const act=(slot,type,value,index)=>handle({op:'sync',slot,token:'t'+slot,pose:{...at[slot],pid:'p'+slot},events:type?[{id:'o'+n++,type,value,index}]:[]});
const phone=(slot=1)=>act(slot).crew.phone,heard=[],listen=()=>{for(const e of world.events)if(e.kind==='crew'&&!heard.includes(e))heard.push(e)},notes=slot=>{listen();return heard.filter(e=>e.recipient===slot).map(e=>JSON.parse(e.detail))};
const pass=ms=>{for(let i=0;i<ms;i+=1000){clock+=1000;if(i%10000===0)for(const s of world.players.keys())act(+s);prune(clock);listen()}};
const until=(ok,most=9e5)=>{for(let i=0;i<most&&!ok();i+=1000)pass(1000);assert(ok(),'in time')};
const go=(slot,o)=>{at[slot]={x:rules.places[o.place][1]+1,z:rules.places[o.place][2]}},book=()=>[...world.crews.values()][0].phone;
const accept=()=>{until(()=>phone().orders.some(o=>!o.ok));const o=phone().orders.find(o=>!o.ok);act(1,'order_yes',o.id);return phone().orders.find(q=>q.id===o.id)};
const drop=()=>{for(const o of phone().orders)if(!o.ok)act(1,'order_no',o.id)};

test('customers ring with a place, a time and a price that beats the street',()=>{
 join(1);join(2);assert.equal(phone().people.length,P.first);assert.deepEqual(phone().orders,[]);
 for(let i=0;i<40;i++){
  until(()=>phone().orders.length>0);const o=phone().orders[0],far=rules.far(o.place);
  assert(rules.customers[o.who].places.includes(o.place));assert(o.who<P.first);assert(o.n>=1&&o.n<=2,'new customers start small');assert.equal(o.kind,0,'only what a new crew can get');
  assert(o.price>rules.street(o.kind)*o.n);assert(o.from-clock>=P.lead+far*P.pace-2000);assert(o.until-o.from>=P.stay);act(1,'order_no',o.id)
 }
 assert(notes(1).some(e=>e.ring!==undefined)&&notes(2).some(e=>e.ring!==undefined),'every phone rings');
 // Unanswered calls end without hard feelings, and never pile up.
 let most=0;for(let i=0;i<600;i++){pass(1000);most=Math.max(most,phone().orders.length)}assert(most>=1&&most<=P.most);assert(phone().people.every(p=>p[1]===0));
 act(1,'order_quiet',1);pass(P.ring+2000);assert.equal(phone().orders.length,0);pass(3e5);assert.equal(phone().orders.length,0,'the phone is off');act(2,'order_quiet',0)
});

test('an order is handed over once, at the right place and time',()=>{
 const o=accept(),deal=o.kind*100+o.n,back=slot=>notes(slot).filter(e=>e.back).length;assert(o.ok&&phone(2).orders.some(q=>q.id===o.id),'shared with everyone');
 go(1,o);act(1,'order_give',o.id,deal);assert.equal(back(1),1,'too early');at[2]={x:0,z:0};pass(o.from-clock+1000);
 act(2,'order_give',o.id,deal);assert.deepEqual(notes(2).at(-1).back,1,'too far away');act(1,'order_give',o.id,300+o.n);assert.deepEqual([notes(1).at(-1).pack,notes(1).at(-1).n],[3,o.n],'the wrong product comes back');
 go(2,o);act(1,'order_give',o.id,deal);const sale=notes(1).at(-1);assert.deepEqual(sale,{sold:o.who,kind:o.kind,n:o.n,amount:o.price,quick:1});
 act(2,'order_give',o.id,deal);assert.equal(notes(2).at(-1).back,1,'only paid once');assert(notes(2).some(e=>e.dealt===1&&e.amount===o.price));
 assert.deepEqual(phone().people.find(p=>p[0]===o.who),[o.who,2,1]);
 for(const bad of [-1,1.5,NaN,99999,'5',null])act(1,'order_give',o.id,bad);assert(!phone().orders.some(q=>q.id===o.id));
 const {makeWallet}=require('./purse.js'),b=makeWallet(null,[{}]);b.select(0);const cash=b.data.cash;b.deliver('Nethmi',0,2,620);assert.deepEqual([b.data.cash-cash,b.data.sold,b.data.rep],[620,2,1])
});

test('happy customers become regulars, order more and bring friends; missed ones cool off',()=>{
 const love=who=>phone().people.find(p=>p[0]===who)[1];let guard=0;
 while(!phone().people.some(p=>p[1]>=3)&&guard++<30){drop();const o=accept();go(1,o);pass(Math.max(0,o.from-clock+1000));act(1,'order_give',o.id,o.kind*100+o.n)}
 assert.equal(phone().people.length,P.first+1,'a friend');assert(notes(2).some(e=>/regular and told Kavindi/.test(e.say||'')));
 const who=phone().people.find(p=>p[1]>=3)[0],was=love(who);book().people[who].best=1;let o;do{drop();o=accept();if(o.who!==who)book().open=[]}while(o.who!==who&&guard++<200);
 at[1]={x:0,z:0};pass(o.until-clock+2000);assert.equal(love(who),Math.max(0,was-P.missed));assert(notes(1).some(e=>/went home/.test(e.say||'')));
 // Slipping and climbing back does not bring the same friend twice.
 book().people[who].love=2;const count=phone().people.length;book().open=[{id:9999,who,kind:0,n:1,place:0,price:310,ring:clock,from:clock-1000,until:clock+9e4,ok:true}];go(1,{place:0});act(1,'order_give',9999,1);assert(love(who)>=3);assert.equal(phone().people.length,count);
 assert(rules.offer(0,0,2)>rules.offer(0,0,0)&&rules.offer(0,15,0)>rules.offer(0,0,0),'trust and distance pay')
});

test('customers ask for mixes only when the workshop has some',()=>{
 const c=[...world.crews.values()][0];c.known=[4];const seen=new Set(),rings=k=>{for(let i=0;i<k;i++){until(()=>phone().orders.length>0);for(const o of phone().orders)seen.add(o.kind);drop()}};
 book().open=[];rings(40);assert(!seen.has(4));c.stock[4]=6;rings(60);assert(seen.has(4));c.stock[4]=0
});

test('orders wait while everyone is away, and survive a restart',()=>{
 book().open=[];drop();const o=accept();handle({op:'leave',slot:1,token:'t1'});handle({op:'leave',slot:2,token:'t2'});
 importState(JSON.parse(JSON.stringify(exportState())));clock+=36e5;prune(clock);join(1);pass(2000);
 const now=phone().orders.find(q=>q.id===o.id);assert(now,'still open an hour later');assert(Math.abs(now.until-clock-(o.until-clock+36e5))<8000);
 const old=exportState();delete old.crews[0].phone;importState(old);assert.equal(phone().people.length,P.first,'older worlds get a phone')
});

test('every place can be reached on foot, and customers are really there',()=>{
 const before=global.document;global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;const THREE=require('./three.min.js');try{land=require('./valley.js')(THREE)}finally{if(before===undefined)delete global.document;else global.document=before}
 const ok=(x,z,r)=>land.can(x,z,r,land.surfaceAt(x,z));
 for(const [name,x,z] of rules.places){
  assert(ok(x,z,.5),name);assert(!land.road(x,z,0),name+' is off the road');const seen=new Set(),q=[[x,z]];let hit=false;
  while(q.length&&seen.size<9000&&!hit){const [u,v]=q.shift(),k=Math.round(u*2)+','+Math.round(v*2);if(seen.has(k))continue;seen.add(k);if(land.road(u,v,-1))hit=true;for(const [i,j] of [[.5,0],[-.5,0],[0,.5],[0,-.5]])if(ok(u+i,v+j,.3))q.push([u+i,v+j])}
  assert(hit,name+' reaches the road')
 }
 assert.equal(land.crowd.length,127+rules.customers.length+rules.staff.length+2*rules.big.corners.length,'the rest of the town is unchanged');assert.equal(new Set(rules.customers.map(c=>c.name)).size,rules.customers.length);
 for(const c of rules.customers)assert(c.places.every(i=>rules.places[i])&&c.likes<3);
 const cam={position:new THREE.Vector3(31,1.5,-14)},o={id:1,who:0,kind:0,n:1,place:0,price:1,from:50000,until:90000,ok:true},ctl={peers:new Map(),x:31,z:-13,outside:true,crew:{mine:null,phone:{orders:[o]}}},npc=land.customers.people[0];
 const see=t=>{land.update(t,null,cam,700,1,ctl);land.update(t+.1,null,cam,700,1,ctl);return !npc.hidden};
 assert.equal(npc.name,'Nethmi');assert.equal(see(40),false,'not there yet');assert.equal(see(51),true);assert(Math.hypot(npc.x-30.8,npc.z+16.2)<.1);
 ctl.crew.phone.orders=[];assert.equal(see(53),true,'does not vanish in front of you');assert.equal(see(90),false)
});
