'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const rules=require('./rules.js'),{world,handle,prune,exportState,importState}=require('./world-server.cjs'),W=rules.workshop,G=rules.big,L=G.laundry,H=G.store;
let n=0,clock=Date.now(),luck=.99;const real=Date.now;Date.now=()=>clock;test.after(()=>Date.now=real);world.random=()=>luck;
const at={},join=(slot,x=W.x,z=W.z)=>{at[slot]={x,z};return handle({op:'join',slot,token:'t'+slot,playerId:String(slot).repeat(32),pose:{...at[slot],pid:'p'+slot}})};
const act=(slot,type,value,index)=>handle({op:'sync',slot,token:'t'+slot,pose:{...at[slot],pid:'p'+slot},events:type?[{id:'e'+n++,type,value,index}]:[]});
const big=(slot=1)=>act(slot).crew.big,crew=()=>[...world.crews.values()][0],go=(slot,q)=>{at[slot]={x:q.x,z:q.z};act(slot)},sum=a=>a.reduce((x,y)=>x+y,0),van=()=>world.bikes[rules.van],park=q=>Object.assign(van(),{x:q.x+6,z:q.z+6});
const heard=[],notes=slot=>heard.filter(e=>e.recipient===slot).map(e=>JSON.parse(e.detail)),listen=()=>{for(const e of world.events)if(e.kind==='crew'&&!heard.includes(e))heard.push(e)};
const pass=ms=>{for(let i=0;i<ms;i+=1000){clock+=1000;if(i%10000===0)for(const s of world.players.keys())act(+s);prune(clock);listen()}};

test('cash is washed in the laundry, and only the machines make clean money',()=>{
 join(1);join(2);act(1,'order_quiet',1);const c=crew();c.money=60000;act(1,'big_laundry');assert.equal(big().machines,null,'only at the laundry');
 go(1,L);act(1,'big_wash',5000);assert.equal(big().clean,0);act(1,'big_laundry');act(1,'big_laundry');assert.equal(c.money,60000-L.price);assert.equal(big(2).machines.length,L.machines);
 for(const bad of [0,-5,1.5,NaN,'9',L.least-1])act(1,'big_wash',bad);assert.equal(c.money,40000);act(2,'big_wash',5000);assert.equal(c.money,40000,'not from far away');
 act(1,'big_wash',99999);assert.equal(c.money,40000-3*L.load,'three machines, five thousand each');act(1,'big_wash',5000);assert.equal(c.money,25000,'all busy');
 pass(L.time-5000);assert.equal(big().clean,0);pass(6000);assert.deepEqual([big().clean,big().washed,big().machines],[13500,13500,[null,null,null]]);pass(20000);assert.equal(big().clean,13500,'only once');
 act(1,'big_machine');assert.equal(big().machines.length,4);assert.equal(c.money,21000);for(let i=0;i<9;i++)act(1,'big_machine');assert.equal(big().machines.length,L.most);assert(c.money>=0)
});

test('a laundry keeper fills the machines but leaves the safe enough',()=>{
 const c=crew();c.money=50000;act(1,'staff_hire',rules.washer);assert.equal(act(1).crew.staff.hired.length,0,'needs the workshop first');go(1,W);act(1,'crew_rent');act(1,'staff_hire',rules.washer);assert.equal(act(1).crew.staff.hired[0].id,rules.washer);
 pass(90000);assert(c.money>=rules.crewing.purse&&c.money<rules.crewing.purse+1100,String(c.money));const h=act(1).crew.staff.hired[0];assert(h.brought>=20000);assert(Math.abs(h.paid-h.brought*.05)<5);act(1,'staff_rest',rules.washer,1);pass(L.time+2000)
});

test('the van is bought once, driven by anyone, and never loses a pack',()=>{
 const c=crew();assert.equal(rules.kind(rules.van),'car');assert(!rules.isSuper(rules.van));go(1,van());act(1,'board',rules.van,0);assert.equal(van().driver,null,'not ours yet');
 c.big.clean=G.van.price-1;act(1,'big_van');assert.equal(big().van,false);c.big.clean=G.van.price;act(1,'big_van');act(1,'big_van');assert.deepEqual([big().van,big().clean],[true,0]);
 go(2,van());act(2,'board',rules.van,0);assert.equal(van().driver,2,'any housemate drives');act(2,'park',rules.van,[van().x,van().z,0,100,100]);assert.equal(van().driver,null);
 go(1,W);c.stock.fill(0);c.stock[0]=40;c.stock[4]=30;const all=()=>sum(c.stock)+sum(c.big.cargo)+sum(c.big.store||[]);act(1,'big_load',0,99);act(1,'big_load',4,99);assert.deepEqual([c.big.cargo[0],c.big.cargo[4],c.stock[4]],[40,20,10],'sixty at most');assert.equal(all(),70);
 for(const bad of [-1,0,1.5,NaN])act(1,'big_load',4,bad);assert.equal(all(),70);Object.assign(van(),{x:300,z:0});act(1,'big_unload');assert.equal(sum(c.big.cargo),60,'the van must be here');
 go(1,H);act(1,'big_store');assert.equal(big().store,null);c.big.clean=H.price;act(1,'big_store');assert(big().store);act(1,'big_unload');assert.equal(sum(c.big.cargo),60);park(H);act(1,'big_unload');assert.deepEqual([sum(c.big.cargo),sum(c.big.store)],[0,60]);
 act(1,'big_carry',0,5);listen();assert.deepEqual(notes(1).at(-1),{pack:0,n:5});assert.equal(c.big.store[0],35);act(1,'big_carry',0,99);assert.equal(c.big.store[0],35);c.stock.fill(0)
});

test('corners are won with clean money, supplied by the warehouse, and defended',()=>{
 const c=crew(),q=G.corners[0];c.big.clean=q.price;act(1,'big_corner',0);assert.equal(big().corners.length,0,'go there first');go(1,q);act(1,'big_corner',0);assert.equal(big().corners.length,1);assert.equal(big().clean,0);assert.equal(sum(c.big.store),55-G.samples);
 const cash=c.money,left=sum(c.big.store);pass(5*60000);const k=big().corners[0];assert(k.sold>0);assert.equal(sum(c.big.store),left-k.sold);assert(k.brought>k.sold*rules.street(0)*q.rate*.6);assert.equal(c.money,cash+k.brought);
 heard.length=0;for(let i=0;i<900&&!big().contest;i++)pass(1000);const t=big().contest;assert(t&&t.id===0);assert(notes(2).some(e=>e.trouble===0));go(2,{x:0,z:0});act(2,'big_stand',0);assert(big().contest,'be there');go(2,q);act(2,'big_stand',0);assert.equal(big().contest,null);assert.equal(big().corners.length,1);
 pass(G.trouble[1]+G.answer+2000);assert.equal(big().corners.length,0,'nobody came');assert.equal(rules.cornerPrice(0,big().lost),q.price/2);c.big.store[0]=20;c.big.clean=q.price/2;act(1,'big_corner',0);assert.equal(big().corners.length,1)
});

test('the story runs from the letter to the papers, and time stops while everyone is away',()=>{
 const saved=exportState();delete saved.crews;importState(saved);const c=crew()||(act(1),crew()),b=()=>big();assert.equal(b().chapter,0);assert.equal(b().debt,G.debt);const next=k=>{pass(8000);assert.equal(b().chapter,k,rules.story[k][0])};
 pass(8000);assert.equal(b().chapter,0);c.money=W.price+90000;go(1,W);act(1,'crew_rent');next(1);c.workshop.loose[0]=20;act(1,'crew_pack',0,9);next(2);c.phone.people[0].deals=3;next(3);act(1,'staff_hire',0);act(1,'staff_hire',1);next(4);
 go(1,L);act(1,'big_laundry');act(1,'big_wash',15000);pass(L.time);next(5);c.big.clean=9e5;act(1,'big_van');next(6);go(1,H);act(1,'big_store');next(7);c.big.store[0]=200;for(const i of [0,1,2]){go(1,G.corners[i]);act(1,'big_corner',i)}next(8);
 for(const bad of [-5,0,1.5,NaN])act(1,'big_debt',bad);assert.equal(b().debt,G.debt);act(2,'big_debt',50000);assert.equal(b().debt,G.debt-50000);const clean=b().clean;act(1,'big_debt',9e8);assert.equal(b().debt,0);assert.equal(b().clean,clean-150000,'never pay too much');heard.length=0;next(9);
 assert(notes(1).some(e=>e.ending)&&notes(2).some(e=>e.ending));assert.equal(rules.story.length,10);pass(G.trouble[1]*2);assert.equal(b().corners.length,3,'and he leaves you alone');
 // A saved world comes back with everything, and nobody loses a corner overnight.
 c.big.debt=10;c.big.next=clock;pass(2000);const left=c.big.contest.until-clock;handle({op:'leave',slot:1,token:'t1'});handle({op:'leave',slot:2,token:'t2'});importState(JSON.parse(JSON.stringify(exportState())));clock+=9e6;prune(clock);join(1);pass(1000);assert(Math.abs(crew().big.contest.until-clock-left)<4000);assert.equal(big().corners.length,3)
});

test('the laundry and warehouse can be walked into, and the van can leave home',()=>{
 const before=global.document;global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;const THREE=require('./three.min.js');try{land=require('./valley.js')(THREE)}finally{if(before===undefined)delete global.document;else global.document=before}
 const ok=(x,z,r=.3)=>land.can(x,z,r,land.surfaceAt(x,z)),walk=(a,b,r)=>{const d=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let i=0;i<=d;i+=.2)assert(ok(a[0]+(b[0]-a[0])*i/d,a[1]+(b[1]-a[1])*i/d,r),(a[0]+(b[0]-a[0])*i/d).toFixed(1)+','+(a[1]+(b[1]-a[1])*i/d).toFixed(1))};
 walk([L.x,-14],[L.x,L.z-1.7]);walk([H.x,H.z+9],[H.x,H.z-3]);assert(!ok(L.x-L.w/2,L.z),'walls are solid');assert(!ok(H.x+3.5,H.z-H.d/2));
 const [,vx,vz]=rules.bikes[rules.van];walk([vx,vz],[vx,-12],.94);for(const q of [L,H]){let near=99;for(let r=1;r<14;r+=.5)for(let a=0;a<16;a++)if(land.road(q.x+r*Math.sin(a*Math.PI/8),q.z+r*Math.cos(a*Math.PI/8),-1))near=Math.min(near,r);assert(near<=G.van.near-1,q.name+' is by a road')}
 for(const q of G.corners)assert(ok(q.x,q.z,.5)&&!land.road(q.x,q.z,0),q.name);
 const cam={position:new THREE.Vector3(L.x,1.5,L.z)},b={clean:0,washed:0,machines:[{n:1,at:0},null,null],van:true,cargo:[],store:Array(12).fill(5),lost:[],contest:{id:1,until:9e9},debt:5,chapter:7,corners:[{id:0},{id:1}]},ctl={peers:new Map(),x:L.x,z:L.z,outside:true,crew:{big:b}};
 for(let t=10;t<14;t+=.1)land.update(t,null,cam,700,1,ctl);const seen=land.empire.people.filter(q=>!q.away).map(q=>q.corner+(q.rival?'r':''));assert.deepEqual(seen.sort(),['0','1','1r','2r','3r','4r']);assert.equal(land.crowd.length,127+rules.customers.length+rules.staff.length+2*G.corners.length);
 const v=land.fleet[rules.van];assert.equal(v.name,'Bodima van');v.x+=2;assert.doesNotThrow(()=>land.update(15,null,cam,700,1,ctl))
});
