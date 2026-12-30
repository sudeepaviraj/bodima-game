'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const rules=require('./rules.js'),{world,handle,prune,exportState,importState}=require('./world-server.cjs'),W=rules.workshop,L=rules.law;
let n=0,clock=Date.now(),luck=.99;const real=Date.now;Date.now=()=>clock;test.after(()=>Date.now=real);world.random=()=>luck;
const at={},join=(slot,x=W.x,z=W.z)=>{at[slot]={x,z};return handle({op:'join',slot,token:'t'+slot,playerId:String(slot).repeat(32),pose:{...at[slot],pid:'p'+slot}})};
const act=(slot,type,value,index)=>handle({op:'sync',slot,token:'t'+slot,pose:{...at[slot],pid:'p'+slot},events:type?[{id:'q'+n++,type,value,index}]:[]}).crew;
const heard=[],notes=slot=>heard.filter(e=>e.recipient===slot).map(e=>JSON.parse(e.detail)),listen=()=>{for(const e of world.events)if(e.kind==='crew'&&!heard.includes(e))heard.push(e)};
const pass=ms=>{for(let i=0;i<ms;i+=1000){clock+=1000;if(i%10000===0)for(const s of world.players.keys())act(+s);prune(clock);listen()}};
const crew=()=>[...world.crews.values()][0],heat=()=>act(1).heat,set=v=>{crew().heat.v=v;crew().heat.last=clock};

test('selling raises one shared heat, and time lowers it',()=>{
 join(1);join(2,0,0);act(1,'order_quiet',1);assert.equal(heat().v,0);act(1,'heat_sale',3);act(2,'heat_sale',3);assert.equal(act(2).heat.v,Math.round(2*(L.street[0]+3*L.street[1])));
 const v=crew().heat.v;for(const bad of [0,-4,7,1.5,NaN,'3',1e9])act(1,'heat_sale',bad);assert.equal(crew().heat.v,v);
 pass(60000);assert(Math.abs(crew().heat.v-(v-6))<.2,'one every ten seconds');set(80);pass(L.quiet);const a=crew().heat.v;pass(60000);assert(Math.abs(a-crew().heat.v-12)<.3,'twice as fast when nothing is sold');
 set(20);act(1);pass(1000);heard.length=0;act(1,'heat_sale',6);pass(1000);assert.deepEqual(notes(2).filter(e=>e.heat).map(e=>e.heat),[1],'everyone hears about it');for(let i=0;i<40;i++)act(1,'heat_sale',6);assert.equal(heat().v,100);set(0);
 // Phone orders are quieter than the street.
 assert(L.order[0]+2*L.order[1]<L.street[0]+2*L.street[1])
});

test('the lawyer helps now and then, and an arrest settles things a little',()=>{
 const c=crew();c.money=6000;set(50);act(2,'heat_lawyer');assert.equal(heat().v,50-L.help);assert.equal(c.money,6000-L.fee);act(1,'heat_lawyer');assert.equal(c.money,6000-L.fee,'not twice in a row');
 pass(L.rest+1000);set(40);c.money=L.fee-1;act(1,'heat_lawyer');assert.equal(heat().v,40,'nobody works for free');
 act(1,'police_custody',0);act(1,'police_custody',0);assert.equal(heat().v,40-L.arrest)
});

test('at the top, police search the workshop and take half of what they find',()=>{
 const c=crew();c.money=W.price+20000;set(90);pass(2000);assert.equal(heat().raid,null,'nothing to search yet');set(0);act(1,'crew_rent');assert(c.workshop);
 c.stock[0]=9;c.workshop.loose[1]=4;set(90);heard.length=0;pass(1000);const r=heat().raid;assert(r&&r.at-clock>=L.warning-1500);assert(notes(2).some(e=>e.raid));
 act(1,'crew_unstore',0,5);set(95);pass(L.warning+1000);assert.deepEqual([c.stock[0],c.workshop.loose[1]],[2,2]);assert.equal(heat().v,L.after);
 assert.deepEqual(notes(1).find(e=>e.raided!==undefined),{raided:2,loose:2,busted:1});assert.equal(notes(2).find(e=>e.raided!==undefined).busted,0,'only those inside are chased');at[2]={x:37.8,z:12};
 pass(L.leave+2000);assert.equal(heat().raid,null);
 // An empty workshop, or enough calm, sends them home.
 c.stock[0]=2;set(90);pass(1000);set(95);heard.length=0;pass(L.warning+1000);assert.equal(notes(2).find(e=>e.raided!==undefined).busted,0,'standing outside is safe');pass(L.leave+2000);at[2]={x:0,z:0};
 c.stock.fill(0);c.workshop.loose.fill(0);set(90);pass(1000);set(95);pass(L.warning+1000);assert.equal(heat().v,L.clean);pass(L.leave+2000);
 c.stock[0]=8;set(90);pass(2000);assert(heat().raid);set(L.calm-1);pass(1000);assert.equal(heat().raid,null);assert(notes(1).some(e=>/turned back/.test(e.say||'')));
 set(90);pass(2000);set(95);pass(L.warning-10000);set(10);pass(3000);assert(heat().raid,'too late once they are at the door');pass(L.leave+20000)
});

test('dealers on hot streets can be arrested, and bailed out',()=>{
 const c=crew(),i=2,h=()=>act(1).staff.hired.find(q=>q.id===i);c.phone.people[0].deals=9;c.money=40000;act(1,'staff_hire',i);c.stock[0]=30;
 luck=0;set(10);pass(3*60000);assert(h().made>0&&!h().held,'safe while it is calm');
 for(let k=0;k<200&&!h().held;k++){set(60);pass(1000)}assert(h().held>clock);const made=h().made,stock=c.stock[0];set(0);pass(120000);assert.equal(h().made,made);assert.equal(c.stock[0],stock);
 const money=c.money;act(2,'heat_bail',i);assert.equal(c.money,money-L.bail);assert(!h().held);act(2,'heat_bail',i);assert.equal(c.money,money-L.bail);pass(120000);assert(h().made>made);
 for(let k=0;k<200&&!h().held;k++){set(60);pass(1000)}set(0);pass(L.held+3000);assert(!h().held,'released in the end');luck=.99
});

test('nobody is raided while everyone is away, and heat survives a restart',()=>{
 const c=crew();act(1,'staff_fire',2);c.stock[0]=20;set(95);pass(2000);const left=heat().raid.at-clock;handle({op:'leave',slot:1,token:'t1'});handle({op:'leave',slot:2,token:'t2'});
 importState(JSON.parse(JSON.stringify(exportState())));clock+=60000;prune(clock);join(1);crew().heat.v=95;pass(1000);assert(Math.abs(heat().raid.at-clock-left)<3500,'the clock stopped');assert.equal(crew().stock[0],20);
 const old=exportState();delete old.crews[0].heat;importState(old);assert.deepEqual(heat(),{v:0,raid:null,lawyer:0})
});

test('police can drive to the workshop and walk in',()=>{
 const before=global.document;global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;const THREE=require('./three.min.js');try{land=require('./valley.js')(THREE)}finally{if(before===undefined)delete global.document;else global.document=before}
 for(let z=-12;z<=6;z+=.5)assert(land.can(40.8,z,.93,0),'lane at '+z);
 // The officers' own paths, from the door to where they stand, miss every pot.
 const [,doors,stands]=/doorway=(\[\[.*?\]\]),posts=(\[\[.*?\]\]);/.exec(require('node:fs').readFileSync(__dirname+'/town.js','utf8')).map((v,i)=>i?JSON.parse(v):v);
 stands.forEach(([x,z],i)=>{for(let f=0;f<=1;f+=.02){const u=doors[i][0]+(x-doors[i][0])*f,v=doors[i][1]+(z-doors[i][1])*f;for(const [a,b] of land.premises.beds)assert(Math.hypot(u-a,v-b)>.6,'officer '+i)}});
 const cam={position:new THREE.Vector3(38,1.5,9)},ctl={peers:new Map(),x:38,z:9,outside:true,crew:{mine:{money:1,stock:Array(12).fill(0),workshop:{owed:0,pots:[],loose:Array(12).fill(0)}},heat:{v:90,raid:{at:200000,done:false}}}};
 const shown=t=>{land.update(t,null,cam,700,1,ctl);land.update(t+.01,null,cam,700,1,ctl);return land.list.filter(b=>b.dynamic&&!b.omit&&b.matrix&&Math.abs(b.matrix.elements[12]-40.8)<2&&Math.abs(b.matrix.elements[14]-3)<3.2).length};
 const quiet=shown(100);assert(shown(195)>quiet,'cars at the door');for(let i=0;i<30;i++)shown(198+i*.1);assert(land.can(W.door[0]+.1,W.door[1],.3,0),'the shutter opens for them');for(let t=196;t<230;t+=.5)assert.doesNotThrow(()=>shown(t));assert.equal(shown(231),quiet,'and gone again')
});
