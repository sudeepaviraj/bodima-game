'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const rules=require('./rules.js'),{world,handle,prune,exportState,importState}=require('./world-server.cjs'),W=rules.workshop,K=rules.crewing;
let n=0,clock=Date.now(),seed=11;const real=Date.now;Date.now=()=>clock;test.after(()=>Date.now=real);world.random=()=>(seed=(seed*16807)%2147483647)/2147483647;
const at={},join=slot=>{at[slot]={x:W.x,z:W.z};return handle({op:'join',slot,token:'t'+slot,playerId:String(slot).repeat(32),pose:{...at[slot],pid:'p'+slot}})};
const act=(slot,type,value,index)=>handle({op:'sync',slot,token:'t'+slot,pose:{...at[slot],pid:'p'+slot},events:type?[{id:'h'+n++,type,value,index}]:[]}).crew;
const heard=[],says=()=>heard.map(e=>JSON.parse(e.detail).say||'');
const pass=ms=>{for(let i=0;i<ms;i+=1000){clock+=1000;if(i%10000===0)for(const s of world.players.keys())act(+s);prune(clock);for(const e of world.events)if(e.kind==='crew'&&!heard.includes(e))heard.push(e)}};
const crew=()=>[...world.crews.values()][0],one=i=>act(1).staff.hired.find(h=>h.id===i),total=a=>a.reduce((x,y)=>x+y,0);
const [GROW,PACK,MAIN,,CITY]=[0,1,2,3,4];

test('helpers are hired from the shared safe, by anyone, once',()=>{
 join(1);join(2);act(1,'order_quiet',1);act(1,'staff_hire',GROW);assert.deepEqual(act(1).staff.hired,[],'no workshop, no helpers');
 act(1,'crew_fund',W.price+2000);act(1,'crew_rent');act(1,'staff_hire',GROW);assert.equal(one(GROW),undefined,'not enough money');
 act(1,'crew_fund',20000);act(2,'staff_hire',GROW);assert.equal(crew().money,22000-rules.staff[GROW].fee);act(1,'staff_hire',GROW);assert.equal(crew().money,22000-rules.staff[GROW].fee,'only once');
 act(1,'staff_hire',MAIN);assert.equal(one(MAIN),undefined,'dealers want to see orders first');for(const bad of [9,-1,1.5,NaN,'0',null])act(1,'staff_hire',bad);assert.equal(act(2).staff.hired.length,1)
});

test('a grower keeps the pots going and is paid a share of each harvest',()=>{
 const start=crew().money;pass(60000);let pots=act(1).mine.workshop.pots;assert(pots.every(p=>p&&p.kind===0),'every pot planted');assert(pots.every(p=>rules.plant(p,clock).water>0),'and wet');
 assert.equal(crew().money,start-3*rules.strains[0].seed);heard.length=0;pass(rules.strains[0].minutes*6e4+30000);
 const w=crew().workshop,q=one(GROW);assert.equal(w.loose[0],12,'never dry, so four each');assert.equal(q.made,12);assert.equal(q.paid,3*Math.round(rules.street(0)*4*.15));
 assert(w.pots.every(Boolean),'planted again');assert(!says().some(s=>/needs water|ready to harvest/.test(s)),'and nobody is bothered');
 act(1,'staff_set',GROW,3);act(1,'staff_set',GROW,7);assert.equal(one(GROW).set,3);pass(rules.strains[0].minutes*6e4+60000);assert(crew().workshop.pots.every(p=>!p),'nothing new when told so');assert.equal(one(GROW).why,'wait')
});

test('a packer packs, buys pouches, and can leave plain goods for mixing',()=>{
 const c=crew(),w=c.workshop;w.loose=Array(12).fill(0);w.loose[0]=9;w.loose[4]=3;c.stock.fill(0);w.pouches=1;act(1,'staff_hire',PACK);act(1,'staff_set',PACK,1);const money=c.money;
 pass(40000);assert.deepEqual([w.loose[0],w.loose[4],c.stock[4]],[9,0,3],'mixes only');assert.equal(money-c.money,20*rules.pouch+Math.round(rules.street(4)*.08)+Math.round(rules.street(4)*2*.08));
 act(2,'staff_set',PACK,0);pass(60000);assert.deepEqual([w.loose[0],c.stock[0]],[0,9]);assert.equal(one(PACK).made,12);
 act(1,'staff_rest',PACK,1);w.loose[0]=4;pass(30000);assert.equal(w.loose[0],4,'on a break');assert.equal(one(PACK).why,'rest');act(1,'staff_rest',PACK,0);
 // Never spend the next rent, and never overfill the rack.
 c.money=W.rent;pass(20000);assert.equal(w.loose[0],4);assert.equal(one(PACK).why,'pay');c.money=9000;c.stock[0]=W.room-3;pass(20000);assert.equal(one(PACK).why,'rack');c.stock.fill(0)
});

test('dealers sell what is spare, keep their share and fill the safe',()=>{
 const c=crew();act(1,'staff_rest',PACK,1);c.workshop.loose.fill(0);c.phone.people[0].deals=25;c.money=60000;act(1,'staff_hire',MAIN);act(1,'staff_hire',CITY);
 c.stock[0]=10;c.stock[4]=K.keep;c.workshop.meter=0;const start=c.money;pass(15*60000);const a=one(MAIN),b=one(CITY);
 assert.equal(c.stock[0],K.keep,'some stay for phone orders');assert.equal(c.stock[4],K.keep);assert.equal(a.made+b.made,10-K.keep);assert(a.made&&b.made);
 assert.equal(a.brought,Math.round(rules.street(0)*a.made*.75));assert(b.brought/b.made>a.brought/a.made,'the city pays more');assert.equal(a.why,'stock');
 assert.equal(c.money,start+a.brought+b.brought);assert(says().some(s=>/dealers put Rs/.test(s)));
 act(1,'staff_keep',0);act(1,'staff_keep',99);assert.equal(act(1).staff.keep,0);pass(12*60000);assert.equal(total(c.stock),0);act(1,'staff_keep',4)
});

test('hiring pays: a plain pack earns more than it costs with every helper',()=>{
 for(const k of [0,1,2]){const street=rules.street(k),cost=rules.strains[k].seed/4+rules.pouch+street*(.15+.08+.25);assert(street-cost>street*.3,rules.packs[k])}
});

test('helpers stop when the rent is owed, wait while everyone is away, and survive a restart',()=>{
 const c=crew();act(1,'staff_set',GROW,1);c.money=50000;c.workshop.owed=W.grace;pass(20000);assert(c.workshop.pots.every(p=>!p));assert.equal(one(GROW).why,'locked');c.workshop.owed=0;
 handle({op:'leave',slot:1,token:'t1'});handle({op:'leave',slot:2,token:'t2'});const money=c.money;for(let i=0;i<600;i++){clock+=1000;prune(clock)}assert.equal(crew().money,money);
 importState(JSON.parse(JSON.stringify(exportState())));join(1);assert.equal(act(1).staff.hired.length,4);pass(30000);assert(crew().workshop.pots.some(p=>p?.kind===1));
 act(1,'staff_fire',CITY);assert.equal(one(CITY),undefined);const old=exportState();delete old.crews[0].staff;delete old.crews[0].keep;importState(old);assert.deepEqual([act(1).staff.hired,act(1).staff.keep],[[],K.keep])
});

test('helpers are seen at work and never walk through the furniture',()=>{
 const before=global.document;global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;const THREE=require('./three.min.js');try{land=require('./valley.js')(THREE)}finally{if(before===undefined)delete global.document;else global.document=before}
 const h=(id,more)=>({id,on:true,set:0,made:0,paid:0,brought:0,at:0,act:'',turn:0,why:'',...more}),pots=Array(6).fill(null),hired=[h(0),h(1,{act:'pack'}),h(2)];
 const cam={position:new THREE.Vector3(34,1.5,9.8)},ctl={peers:new Map(),x:34,z:9.8,outside:true,crew:{mine:{money:1,stock:Array(12).fill(0),workshop:{owed:0,pots,loose:Array(12).fill(0)}},staff:{hired}}};
 const [grower,packer,dealer,rosa]=land.helpers.people;let t=100;const run=s=>{for(let i=0;i<s*10;i++){t+=.1;land.update(t,null,cam,700,1,ctl);for(const q of [grower,packer])if(!q.hidden)assert(land.can(q.x,q.z,.18,0),q.name+' at '+q.x.toFixed(1)+','+q.z.toFixed(1))}};
 run(2);assert.equal(grower.name,'Siripala');assert(!grower.hidden&&!packer.hidden);assert(rosa.away);
 for(const i of [0,5,2,3,4,1,5]){Object.assign(hired[0],{at:i,act:'water',turn:hired[0].turn+1});run(14);const [x,z]=land.premises.beds[i];assert(Math.hypot(grower.x-x,grower.z-z)<1,'stands by pot '+(i+1))}
 assert(Math.hypot(dealer.x-23.5,dealer.z+16.2)<.1);for(const q of rules.staff)if(q.at)assert(land.can(q.at[1],q.at[2],.5,land.surfaceAt(q.at[1],q.at[2]))&&!land.road(q.at[1],q.at[2],0),q.at[0]);
 hired[0].on=false;run(14);assert(Math.hypot(grower.x-33.8,grower.z-10.4)<.1,'takes a break by the door');hired.length=0;run(1);assert(grower.away&&dealer.away)
});
