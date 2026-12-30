'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const rules=require('./rules.js'),{world,handle,prune,exportState,importState}=require('./world-server.cjs'),{fileStore,createPersistence}=require('./world-persistence.cjs');
let n=0,clock=Date.now();const real=Date.now;Date.now=()=>clock;test.after(()=>Date.now=real);
const W=rules.workshop,T=rules.tow,at={};
const join=(slot,pose={x:0,z:0})=>{at[slot]=pose;return handle({op:'join',slot,token:'t'+slot,playerId:String(slot).repeat(32),pose:{...pose,pid:'p'+slot}})};
const act=(slot,type,value,index,extra={})=>handle({op:'sync',slot,token:'t'+slot,pose:{...at[slot],pid:'p'+slot},events:type?[{id:'c'+n++,type,value,index}]:[],...extra});
const mine=slot=>act(slot).crew.mine,heard=[],listen=()=>{for(const e of world.events)if(e.kind==='crew'&&!heard.includes(e))heard.push(e)},notes=slot=>{listen();return heard.filter(e=>e.recipient===slot).map(e=>JSON.parse(e.detail))};
const pass=ms=>{for(let t=0;t<ms;t+=1000){clock+=1000;if(t%10000===0)for(const s of world.players.keys())act(+s);listen();prune(clock)}};

test('everyone who logs in shares one safe, and nobody can take what is not there',()=>{
 join(1);assert.equal(mine(1).money,0,'ready from the first login');join(2);join(3);
 assert.equal(world.crews.size,1);assert(!JSON.stringify(act(1).crew).includes('1111'),'save keys stay on the server');
 for(const old of ['crew_new','crew_invite','crew_answer','crew_leave'])act(1,old,1,1);assert.equal(world.crews.size,1,'nothing to join or leave');
 act(1,'crew_fund',7000);act(2,'crew_fund',4000);assert.equal(mine(2).money,11000);
 act(2,'crew_take',1000);assert.equal(mine(1).money,10000);assert.deepEqual(notes(2).at(-1),{cash:1000});
 for(const bad of [20000,-5,1.5,NaN,'9'])act(2,'crew_take',bad);act(2,'crew_fund',-500);assert.equal(mine(1).money,10000);
 act(3,'crew_fund',300);assert.equal(mine(1).money,10300,'the third housemate is in too');act(3,'crew_take',300);assert.deepEqual(notes(3).at(-1),{cash:300})
});

test('the workshop is rented together, stores stock, and locks when rent is not paid',()=>{
 act(1,'crew_rent');assert.equal(mine(1).workshop,null,'only at the door');
 at[1]={x:W.door[0]+1,z:W.door[1]};act(1,'crew_rent');assert.equal(mine(1).workshop.owed,0);assert.deepEqual(mine(1).workshop.pots,[null,null,null]);assert.equal(mine(1).money,0);
 act(2,'crew_fund',50);assert.deepEqual(notes(2).at(-1),{cash:50,back:1},'the safe is in the workshop now');
 act(1,'crew_store',0,12);act(1,'crew_store',2,9);assert.deepEqual(mine(2).stock.slice(0,3),[12,0,9]);
 act(1,'crew_store',1,W.room);assert.deepEqual(notes(1).at(-1),{pack:1,n:W.room,back:1},'a full rack returns the rest');
 act(1,'crew_unstore',0,13);assert.equal(mine(1).stock[0],12);act(2,'crew_unstore',0,5);assert.equal(mine(1).stock[0],12,'not from far away');
 act(1,'crew_unstore',0,5);assert.equal(mine(1).stock[0],7);
 act(1,'crew_fund',W.rent);pass(W.day+3000);assert.equal(mine(1).money,0);assert.equal(mine(1).workshop.owed,0);
 pass(W.day*W.grace+3000);assert.equal(mine(1).workshop.owed,W.grace);act(1,'crew_unstore',0,1);assert.equal(mine(1).stock[0],7,'locked');
 act(1,'crew_fund',W.rent*W.grace);act(1,'crew_settle');assert.deepEqual([mine(1).workshop.owed,mine(1).money],[0,0]);act(1,'crew_unstore',0,1);assert.equal(mine(1).stock[0],6)
});

test('housemates grow plants together and the harvest lands on the shelves',()=>{
 at[2]={x:W.x,z:W.z};const pots=()=>mine(1).workshop.pots,stock=()=>mine(1).workshop.loose.slice(),was=stock();
 act(1,'crew_plant',0,0);assert.equal(pots()[0],null,'no seed, no plant');act(1,'crew_seeds',0,2);assert.equal(mine(1).workshop.seeds[0],0,'the safe is empty');
 act(1,'crew_fund',5000);act(1,'crew_seeds',0,2);act(2,'crew_seeds',2,1);for(const bad of [0,-3,1.5,999])act(1,'crew_seeds',1,bad);
 assert.deepEqual(mine(1).workshop.seeds,[2,0,1]);assert.equal(mine(1).money,5000-2*rules.strains[0].seed-rules.strains[2].seed);
 act(1,'crew_plant',0,0);act(1,'crew_plant',0,0);act(1,'crew_plant',7,0);act(2,'crew_plant',1,0);assert.deepEqual(mine(1).workshop.seeds,[0,0,1]);
 // One plant is kept wet, the other is forgotten for a while.
 act(2,'crew_water',0);const now=()=>clock;assert(rules.plant(pots()[0],now()).water>rules.water-2000);
 pass(rules.water/2);act(1,'crew_water',0);assert(Math.abs(rules.plant(pots()[0],now()).part-1/3)<.03);assert.equal(rules.plant(pots()[1],now()).part,0,'dry plants wait');
 act(1,'crew_pick',0);assert(pots()[0],'not ripe yet');act(1,'crew_water',1);pass(rules.water);assert(notes(1).some(e=>/needs water/.test(e.say||'')));
 act(1,'crew_water',0);act(1,'crew_water',1);pass(rules.water);assert(rules.plant(pots()[0],now()).ripe);assert(notes(2).some(e=>/pot 1 is ready/.test(e.say||'')));
 assert.equal(notes(2).filter(e=>/pot 1 is ready/.test(e.say||'')).length,1,'said once');
 act(2,'crew_pick',0);act(1,'crew_pick',0);assert.deepEqual([pots()[0],stock()[0]-was[0]],[null,rules.strains[0].yield+1],'a well kept plant gives one more');
 assert(rules.plant(pots()[1],now()).ripe);act(1,'crew_pick',1);assert.equal(stock()[0]-was[0],rules.strains[0].yield*2+1,'a neglected one does not');
 assert(notes(1).some(e=>e.picked===2&&e.n===rules.strains[0].yield+1));
 // Growth carries on while nobody is there, until the water runs out.
 act(1,'crew_plant',2,2);act(1,'crew_water',2);const pot=JSON.parse(JSON.stringify(pots()[2]));assert(Math.abs(rules.plant(pot,clock+864e5).grown-rules.water)<5);
 const c=[...world.crews.values()][0];c.workshop.pots[2].water=rules.strains[2].minutes*6e4;c.workshop.loose[0]=rules.shelf;pass(rules.strains[2].minutes*6e4+2000);act(1,'crew_pick',2);assert(pots()[2],'waits for room on the shelves');assert(/too full/.test(notes(1).at(-1).say));
 c.workshop.loose[0]=0;act(1,'crew_pick',2);assert.equal(stock()[2],rules.strains[2].yield+1);
 // More pots, up to the limit. Only from inside, and only while the rent is paid.
 c.money=W.pot*5;for(let i=0;i<5;i++)act(1,'crew_pot');assert.equal(pots().length,W.most);assert.equal(c.money,W.pot*2);
 const away=at[2];at[2]={x:0,z:0};act(2,'crew_seeds',0,1);assert.equal(mine(1).workshop.seeds[0],0);at[2]=away;c.workshop.owed=W.grace;act(1,'crew_seeds',0,1);assert.equal(mine(1).workshop.seeds[0],0);c.workshop.owed=0;
 // A workshop saved before there were plants gets its pots.
 c.workshop={meter:0,owed:0};assert.equal(mine(1).workshop.pots.length,W.pots);c.money=0
});

test('plants are mixed, stirred together, packed and sold for more',()=>{
 const c=[...world.crews.values()][0],w=()=>mine(1).workshop,{mixing:Q,blend}=rules;mine(1);at[2]={x:W.x,z:W.z};
 c.money=5000;c.workshop.loose=[9,0,3];act(1,'crew_mix',0,9);act(1,'crew_mix',1,4);act(1,'crew_mix',0,34);act(1,'crew_mix',0,0);assert.equal(w().mixer,null,'nothing impossible');
 act(1,'crew_mix',0,18);const cost=4*rules.ingredients[1].cost;assert.deepEqual([w().loose[0],c.money,w().mixer.n],[1,5000-cost,8]);act(2,'crew_mix',2,3);assert.equal(w().loose[2],3,'one bowl at a time');
 act(1,'crew_empty');assert(w().mixer,'not finished');for(let i=0;i<5;i++)act(1,'crew_stir');assert.equal(w().mixer.cut,Q.stir,'nobody stirs non-stop');act(2,'crew_stir');assert.equal(w().mixer.cut,Q.stir*2,'two are faster');
 pass(Q.time-Q.stir*2+1000);assert(rules.mixed(w().mixer,clock).done);assert(notes(2).some(e=>/Moon Honey is mixed/.test(e.say||'')));act(2,'crew_empty');act(1,'crew_empty');
 const honey=blend(0,1);assert.equal(rules.packs[honey],'Moon Honey');assert.deepEqual([w().loose[honey],w().mixer],[8,null]);assert.deepEqual(mine(1).known,[honey]);assert(notes(1).some(e=>e.made===honey&&e.fresh===1));
 // One pouch for each pack, and no more than fits.
 const had=w().pouches,before=mine(1).stock[honey];act(1,'crew_pack',honey,5);assert.deepEqual([w().loose[honey],w().pouches,mine(1).stock[honey]-before],[3,had-5,5]);
 c.workshop.pouches=2;act(1,'crew_pack',honey,99);assert.equal(w().loose[honey],1);assert.equal(w().pouches,0);act(1,'crew_pack',honey,1);assert.equal(w().loose[honey],1);
 const cash=c.money;act(1,'crew_pouches',20);assert.deepEqual([w().pouches,c.money],[20,cash-20*rules.pouch]);
 // Carry it out and sell it. Every mix beats its plain plant, and Gune never has one.
 act(1,'crew_unstore',honey,4);assert.deepEqual(notes(1).at(-1),{pack:honey,n:4});
 const {makeWallet}=require('./purse.js'),b=makeWallet(null,[{name:'Gune'},{name:'A'},{name:'B'},{name:'C'}]);b.select(0);b.data.stock[honey]=4;
 assert.deepEqual(b.products.map(p=>p.name),rules.packs);const o=b.request(1,700);for(let p=0;p<3;p++)for(let i=0;i<3;i++)assert(o.rates[blend(p,i)]>o.rates[p],rules.packs[blend(p,i)]);
 b.data.rep=20;b.data.cash=9e4;assert.equal(b.buy(honey,1),false);const money=b.data.cash,r=b.sell(1,honey,1,700);assert.equal(r.amount,o.rates[honey]);assert.equal(b.data.cash,money+r.amount);
 // What you grew yourself can be sold from the first day; only buying it is locked.
 b.data.rep=0;b.data.stock[2]=1;assert.equal(b.buy(2,1),false);assert(b.sell(2,2,1,700));assert.match(fs.readFileSync(__dirname+'/market.js','utf8'),/lock=d\.rep<item\.unlock&&\(buy\|\|!d\.stock\[i\]\)/);
 b.restore({mapVersion:11,stock:[2,1,0],cash:10});assert.equal(b.data.stock.length,12);assert.deepEqual(b.data.stock.slice(0,3),[2,1,0]);
 // A crew saved when there were three products keeps its stock.
 c.stock=[1,2,3];delete c.known;delete c.workshop.loose;delete c.workshop.pouches;delete c.workshop.mixer;const m=mine(1);assert.deepEqual([m.stock.length,m.stock[2],m.workshop.loose.length,m.known.length],[12,3,12,0]);c.stock=Array(12).fill(0);c.stock[0]=6;c.stock[2]=9;c.money=0
});

test('the shared safe and towed vehicles survive a restart, and an old save still loads',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'valley-')),file=path.join(dir,'sub','world.json'),store=createPersistence(fileStore(file),{exportState,importState});
 assert.equal(await fileStore(file).get(),null);store.schedule();await store.close();
 const before=JSON.stringify(mine(1));world.crews.clear();await createPersistence(fileStore(file),{exportState,importState}).load();
 assert.equal(JSON.stringify(mine(1)),before);const old=exportState();delete old.crews;delete old.crewId;const keep=exportState();importState(JSON.parse(JSON.stringify(old)));assert.equal(world.crews.size,0);importState(JSON.parse(JSON.stringify(keep)));
 // Logging out and in again, on any device, finds the same safe.
 const kept=JSON.stringify(mine(1));handle({op:'leave',slot:2,token:'t2'});handle({op:'join',slot:2,token:'t2',playerId:'f'.repeat(32),pose:{x:0,z:0,pid:'p2'}});assert.equal(JSON.stringify(mine(2)),kept)
});

test('a vehicle left by the road is towed, fined and returned',()=>{
 at[1]={x:0,z:0};at[2]={x:0,z:0};at[3]={x:0,z:0};
 const b=world.bikes[0],car=world.bikes[19];Object.assign(b,{x:80,z:-12,last:2});Object.assign(car,{x:120,z:-10});act(1);prune(clock+=1000);
 act(1,'abandoned',0);assert.equal(world.bikes[0].towed,null,'not straight away');
 at[2]={x:85,z:-12};pass(T.wait+4000);act(1,'abandoned',0);assert.equal(world.bikes[0].towed,null,'someone is beside it');
 at[2]={x:0,z:0};act(2);pass(T.wait+4000);act(2,'abandoned',0);assert.equal(world.bikes[0].towed,null,'only the traffic leader reports');
 act(1,'abandoned',0);act(1,'abandoned',19);const yard=([x,z])=>T.slots.some(s=>s[0]===x&&s[1]===z);
 assert(yard([world.bikes[0].x,world.bikes[0].z])&&yard([world.bikes[19].x,world.bikes[19].z])&&world.bikes[0].x!==world.bikes[19].x);
 assert.equal(world.events.findLast(e=>e.kind==='towed'&&e.detail===0).slot,2);
 at[1]={x:world.bikes[0].x,z:world.bikes[0].z+1};act(1,'untow',0,0);assert(world.bikes[0].towed,'still on the truck');act(1,'board',0,0);assert.equal(world.bikes[0].driver,null);
 pass(T.ride+1000);act(3,'untow',0,0);assert(world.bikes[0].towed,'pay at the yard');act(1,'untow',0,0);assert.equal(world.bikes[0].towed,null);act(1,'board',0,0);assert.equal(world.bikes[0].driver,1);act(1,'park',0,[0,30,0,100,100]);
 act(3,'untow',19,1);assert(world.bikes[19].towed,'only an owner can collect a car');act(3,'untow',19,1,{save:{bank:{owned:[19]}}});assert.equal(world.bikes[19].towed,null);assert.equal(world.bikes[19].x,rules.bikes[19][1]);
 // Shared bikes go back to their stand by themselves; one at its stand is never towed.
 Object.assign(world.bikes[3],{x:90,z:-12});pass(T.wait+4000);act(1,'abandoned',3);assert(world.bikes[3].towed);pass(T.back+2000);assert.equal(world.bikes[3].towed,null);assert.equal(world.bikes[3].x,rules.bikes[3][1]);
 pass(T.wait+4000);act(1,'abandoned',4);assert.equal(world.bikes[4].towed,null)
});

test('a world saved with several crews becomes one, and nothing is lost',()=>{
 const saved=exportState(),old=(id,money,stock,workshop,known)=>({id,name:'Old '+id,members:[{key:'k'+id,slot:id}],invites:[],log:[],money,stock,workshop,known}),plant=kind=>({kind,grown:5,water:0,dry:0,at:clock});
 const shed=(pots,more)=>({meter:0,owed:0,pots,seeds:[1,0,0],loose:[2,0,0],pouches:4,mixer:null,...more});
 importState({...saved,crews:[old(4,700,[1,2,3]),old(5,50,[1,0,0],shed([plant(0),null,plant(1)],{owed:2}),[4]),old(9,1000,Array(12).fill(1),shed([plant(2),plant(2),plant(2),plant(2),plant(1)],{mixer:{plant:0,add:1,n:6,at:clock,cut:0}}),[4,7])],crewId:9});
 const m=mine(1),w=m.workshop;
 assert.equal(m.money,1750+W.price,'the second workshop is refunded');assert.deepEqual(m.stock.slice(0,4),[3,3,4,1]);assert.deepEqual(m.known,[4,7]);
 assert.deepEqual([w.owed,w.loose[0],w.pouches,w.mixer.n],[0,4,8,6]);assert.equal(w.pots.length,W.most);assert.equal(w.pots.filter(Boolean).length,6);assert.deepEqual(w.seeds,[2,1,0],'the seventh plant is a seed again');
 const again=JSON.parse(JSON.stringify(exportState()));assert.equal(again.crews.length,1);importState(again);assert.equal(mine(1).money,1750+W.price,'only once');importState(saved)
});

test('the yard and workshop are reachable and every bay is clear',()=>{
 const original=global.document;global.document={createElement:()=>({getContext:()=>new Proxy({getImageData:()=>({data:new Uint8Array(4)})},{get:(o,k)=>o[k]||(()=>{})})})};
 let land;const THREE=require('./three.min.js');try{land=require('./valley.js')(THREE)}finally{if(original===undefined)delete global.document;else global.document=original}
 for(const [x,z,yaw] of T.slots)for(let d=0;d<=4;d+=.2)assert(land.can(x-d*Math.sin(yaw),z-d*Math.cos(yaw),.94,land.surfaceAt(x,z)),'bay '+x+','+z);
 // The yard is painted on the ground it stands on, not under it.
 const paint=land.list.filter(b=>!b.dynamic&&b.sphere&&Math.hypot(b.sphere.center.x-2453,b.sphere.center.z+100)<60);let near=0;for(const b of paint)for(let i=0;i<b.xyz.length;i+=3)if(Math.abs(b.xyz[i]-T.slots[0][0]-1.25)<.06&&Math.abs(b.xyz[i+2]-T.slots[0][1])<2.6){const h=b.xyz[i+1]-land.surfaceAt(b.xyz[i],b.xyz[i+2]);if(h>.05&&h<.1)near++}
 assert(near>3,'bay lines lie on the pavement');
 const q=land.premises.at;for(const k of ['safe','rack','bench'])assert(land.can(q[k].x,q[k].z,.3,0),k);assert(land.can(q.door.x+.6,q.door.z,.3,0));
 const cam={position:new THREE.Vector3(37,1.5,9.7)},run=(crew,x)=>{for(let i=0;i<60;i++)land.update(100+run.t++*.1,null,cam,700,1,{peers:new Map(),x,z:W.door[1],outside:true,crew})};run.t=0;
 run(null,37.8);assert.equal(land.can(W.door[0]+.1,W.door[1],.3,0),false,'shut until rented');
 const crew={mine:{money:5,stock:[20,0,0],workshop:{owed:0}}};run(crew,37.8);assert.equal(land.can(W.door[0]+.1,W.door[1],.3,0),true,'opens for the crew');run(crew,60);assert.equal(land.can(W.door[0]+.1,W.door[1],.3,0),false);
 run({mine:{...crew.mine,workshop:{owed:W.grace}}},37.8);assert.equal(land.premises.shut,true);
 // The garden: walk round every pot, and see each plant grow, bloom and droop.
 const shed=land.premises,now0=(land.epoch||0);crew.mine.workshop.pots=[{kind:0,grown:0,water:0,dry:0,at:0},{kind:1,grown:rules.strains[1].minutes*6e4,water:0,dry:0,at:0},{kind:2,grown:rules.strains[2].minutes*3e4,water:0,dry:0,at:0},null,null,null];
 run(crew,31);const [a,b,d]=shed.garden,size=g=>g.plant.matrix.elements[5];assert(size(a)<.3&&size(b)>.95&&size(d)>size(a)&&size(d)<size(b));assert.deepEqual([a,b,d].map(g=>g.plant.look),['plant0','plant1','plant2']);
 assert.deepEqual(b.blooms.map(q=>q.omit),[true,false,true]);assert(d.blooms.every(q=>q.omit),'no flowers yet');assert(shed.garden[3].plant.omit&&!shed.garden[3].pot.omit);
 for(const [x,z] of shed.beds){assert.equal(land.can(x,z,.2,0),false);for(const s of [-1,1])assert(land.can(x,z+s*.72,.25,0),'reach pot at '+x)}
 crew.mine.workshop.pots.length=3;run(crew,31);assert(shed.garden[3].pot.omit);assert(land.can(...shed.beds[4],.2,0),'no pot, nothing in the way');
 // A towed car rides on the truck, then stands in its bay.
 const v=land.fleet[19];v.towed={at:5,x:100,z:-12,yaw:0};v.towedAt=1000;[v.x,v.z,v.yaw]=T.slots[0];
 const see=t=>{land.update(t,null,cam,700,1,{peers:new Map(),x:0,z:0});return [v.renderX,v.renderZ,land.showroom.cars[1].body.matrix.elements[13]]};
 assert(Math.hypot(see(1000)[0]-100,see(1000)[1]+12)<1);const on=see(1012);assert(on[2]>.8,'on the bed');assert(Math.hypot(on[0]-100,on[1]+12)>8,'and moving');assert(land.premises.trucks.some(t=>!t.body.omit));
 assert.deepEqual(see(1000+T.ride/1000+1).slice(0,2),[v.x,v.z]);assert(land.premises.trucks.every(t=>t.body.omit))
});
