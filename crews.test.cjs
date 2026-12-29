'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const rules=require('./rules.js'),{world,handle,prune,exportState,importState}=require('./world-server.cjs'),{fileStore,createPersistence}=require('./world-persistence.cjs');
let n=0,clock=Date.now();const real=Date.now;Date.now=()=>clock;test.after(()=>Date.now=real);
const W=rules.workshop,T=rules.tow,at={};
const join=(slot,pose={x:0,z:0})=>{at[slot]=pose;return handle({op:'join',slot,token:'t'+slot,playerId:String(slot).repeat(32),pose:{...pose,pid:'p'+slot}})};
const act=(slot,type,value,index,extra={})=>handle({op:'sync',slot,token:'t'+slot,pose:{...at[slot],pid:'p'+slot},events:type?[{id:'c'+n++,type,value,index}]:[],...extra});
const mine=slot=>act(slot).crew.mine,heard=[],listen=()=>{for(const e of world.events)if(e.kind==='crew'&&!heard.includes(e))heard.push(e)},notes=slot=>{listen();return heard.filter(e=>e.recipient===slot).map(e=>JSON.parse(e.detail))};
const pass=ms=>{for(let t=0;t<ms;t+=1000){clock+=1000;if(t%10000===0)for(const s of world.players.keys())act(+s);listen();prune(clock)}};

test('friends form a crew, share a safe, and nobody can take what is not there',()=>{
 join(1);join(2);join(3);
 act(1,'crew_new',0);assert.equal(mine(1).name,'Boarding Boys');act(3,'crew_new',0);assert.equal(mine(3),null,'names are taken once');
 act(3,'crew_answer',1,1);assert.equal(mine(3),null,'no joining without an invitation');
 act(1,'crew_invite',2);assert.equal(act(2).crew.invites[0].name,'Boarding Boys');act(2,'crew_answer',act(2).crew.invites[0].id,1);
 assert.deepEqual(mine(1).members,[[1,true],[2,true]]);assert(!JSON.stringify(act(1).crew).includes('1111'),'save keys stay on the server');
 act(1,'crew_fund',7000);act(2,'crew_fund',4000);assert.equal(mine(2).money,11000);
 act(2,'crew_take',1000);assert.equal(mine(1).money,10000);assert.deepEqual(notes(2).at(-1),{cash:1000});
 for(const bad of [20000,-5,1.5,NaN,'9'])act(2,'crew_take',bad);act(2,'crew_fund',-500);act(3,'crew_take',100);assert.equal(mine(1).money,10000);
 act(3,'crew_fund',300);assert.deepEqual(notes(3).at(-1),{cash:300,back:1},'money comes back when it cannot be taken')
});

test('the workshop is rented together, stores stock, and locks when rent is not paid',()=>{
 act(1,'crew_rent');assert.equal(mine(1).workshop,null,'only at the door');
 at[1]={x:W.door[0]+1,z:W.door[1]};act(1,'crew_rent');assert.equal(mine(1).workshop.owed,0);assert.deepEqual(mine(1).workshop.pots,[null,null,null]);assert.equal(mine(1).money,0);
 act(2,'crew_fund',50);assert.deepEqual(notes(2).at(-1),{cash:50,back:1},'the safe is in the workshop now');
 act(1,'crew_store',0,12);act(1,'crew_store',2,9);assert.deepEqual(mine(2).stock,[12,0,9]);
 act(1,'crew_store',1,W.room);assert.deepEqual(notes(1).at(-1),{pack:1,n:W.room,back:1},'a full rack returns the rest');
 act(1,'crew_unstore',0,13);assert.equal(mine(1).stock[0],12);act(2,'crew_unstore',0,5);assert.equal(mine(1).stock[0],12,'not from far away');
 act(1,'crew_unstore',0,5);assert.equal(mine(1).stock[0],7);
 act(1,'crew_fund',W.rent);pass(W.day+3000);assert.equal(mine(1).money,0);assert.equal(mine(1).workshop.owed,0);
 pass(W.day*W.grace+3000);assert.equal(mine(1).workshop.owed,W.grace);act(1,'crew_unstore',0,1);assert.equal(mine(1).stock[0],7,'locked');
 act(1,'crew_fund',W.rent*W.grace);act(1,'crew_settle');assert.deepEqual([mine(1).workshop.owed,mine(1).money],[0,0]);act(1,'crew_unstore',0,1);assert.equal(mine(1).stock[0],6)
});

test('a crew grows plants together and the packs land on the rack',()=>{
 at[2]={x:W.x,z:W.z};const pots=()=>mine(1).workshop.pots,stock=()=>mine(1).stock.slice(),was=stock();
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
 const c=[...world.crews.values()][0];c.workshop.pots[2].water=rules.strains[2].minutes*6e4;c.stock=[W.room,0,0];pass(rules.strains[2].minutes*6e4+2000);act(1,'crew_pick',2);assert(pots()[2],'waits for room on the rack');assert(/too full/.test(notes(1).at(-1).say));
 c.stock=[0,0,0];act(1,'crew_pick',2);assert.equal(stock()[2],rules.strains[2].yield+1);c.stock=was;
 // More pots, up to the limit. Only from inside, and only while the rent is paid.
 c.money=W.pot*5;for(let i=0;i<5;i++)act(1,'crew_pot');assert.equal(pots().length,W.most);assert.equal(c.money,W.pot*2);
 const away=at[2];at[2]={x:0,z:0};act(2,'crew_seeds',0,1);assert.equal(mine(1).workshop.seeds[0],0);at[2]=away;c.workshop.owed=W.grace;act(1,'crew_seeds',0,1);assert.equal(mine(1).workshop.seeds[0],0);c.workshop.owed=0;
 // A workshop saved before there were plants gets its pots.
 c.workshop={meter:0,owed:0};assert.equal(mine(1).workshop.pots.length,W.pots);c.money=0;c.stock=was
});

test('crews and towed vehicles survive a restart, and an old save still loads',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'valley-')),file=path.join(dir,'sub','world.json'),store=createPersistence(fileStore(file),{exportState,importState});
 assert.equal(await fileStore(file).get(),null);store.schedule();await store.close();
 const before=JSON.stringify(mine(1));world.crews.clear();await createPersistence(fileStore(file),{exportState,importState}).load();
 assert.equal(JSON.stringify(mine(1)),before);const old=exportState();delete old.crews;delete old.crewId;const keep=exportState();importState(JSON.parse(JSON.stringify(old)));assert.equal(world.crews.size,0);importState(JSON.parse(JSON.stringify(keep)));
 act(2,'crew_leave');assert.equal(mine(2),null);act(1,'crew_fund',900);act(1,'crew_leave');assert(notes(1).some(e=>e.cash===900));assert(notes(1).some(e=>e.pack===2&&e.n===9));assert.equal(world.crews.size,0)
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
