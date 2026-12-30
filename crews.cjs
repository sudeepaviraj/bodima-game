'use strict';
// The bodima's one crew, and vehicle towing. Everyone who logs in shares it. The server owns shared money, stock and the workshop;
// each player's own wallet stays in their save, as before.
const rules=require('./rules.js');
module.exports=function crews(world,{leader,tell}){
 const {tow,workshop}=rules,whole=(n,most)=>Number.isSafeInteger(n)&&n>0&&n<=most;
 const idle=new Map();let watched=0;
 const key=slot=>world.players.get(slot)?.progressKey;
 const here=(slot,x,z,r)=>{const p=world.players.get(slot)?.pose;return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-x,p.z-z)<=r};
 const indoors=slot=>{const q=world.players.get(slot)?.pose;return !!q&&Math.abs(q.x-workshop.x)<5&&Math.abs(q.z-workshop.z)<4.3};
 const atWork=slot=>here(slot,workshop.x,workshop.z,workshop.reach);
 const online=()=>[...world.players.keys()];
 function note(c,slot,text,amount=0){c.log.unshift({slot,text,amount});c.log.length=Math.min(c.log.length,12)}
 // Workshops rented before growing existed get their pots here.
 const fit=w=>{if(w){w.pots??=Array(workshop.pots).fill(null);w.seeds??=[0,0,0];w.loose??=[];while(w.loose.length<rules.packs.length)w.loose.push(0);w.pouches??=10;w.mixer??=null}return w};
 const sum=a=>a.reduce((x,y)=>x+y,0);
 // Crews saved when there were three products get room for the rest.
 const grown=c=>{if(c){while(c.stock.length<rules.packs.length)c.stock.push(0);c.known??=[]}return c};
 // The shared crew. Worlds saved when there were several are joined into one here:
 // nothing is lost, and the price of each extra workshop goes back in the safe.
 function shared(){
  const all=[...world.crews.values()];if(all.length===1&&all[0].id===1&&!all[0].members)return grown(all[0]);
  const c=grown({id:1,money:0,stock:[],log:[],workshop:null});
  for(const o of all){
   grown(o);c.money+=o.money||0;o.stock.forEach((n,i)=>c.stock[i]+=n);c.known=[...new Set([...c.known,...o.known])];c.phone??=o.phone;c.staff??=o.staff;c.heat??=o.heat;c.big??=o.big;c.log.push(...o.log);
   const w=fit(o.workshop),to=c.workshop;if(!w)continue;if(!to){c.workshop=w;continue}
   c.money+=workshop.price;to.owed=Math.min(to.owed,w.owed);to.pouches+=w.pouches;w.loose.forEach((n,i)=>to.loose[i]+=n);w.seeds.forEach((n,i)=>to.seeds[i]+=n);
   if(w.mixer){if(to.mixer)to.loose[w.mixer.plant]+=w.mixer.n;else to.mixer=w.mixer}
   // Growing plants keep their pots; any that do not fit become seeds again.
   const plants=[...to.pots,...w.pots].filter(Boolean),count=Math.min(workshop.most,to.pots.length+w.pots.length);
   for(const p of plants.splice(count))to.seeds[p.kind]++;to.pots=[...plants,...Array(count-plants.length).fill(null)]
  }
  c.log.length=Math.min(c.log.length,12);world.crews.clear();world.crews.set(1,c);world.crewId=1;return c
 }
 // Hand something to one player's own save. Their game adds it once.
 const give=(slot,what)=>tell(slot,'crew',JSON.stringify(what));

 const heat=require('./heat.cjs')(world,{shared,fit,give,note,online,indoors});
 const phone=require('./orders.cjs')(world,{shared,give,note,online,here,heat}),empire=require('./empire.cjs')(world,{shared,fit,give,note,online,here,heat}),staff=require('./helpers.cjs')(world,{shared,fit,give,note,online,heat,empire});

 // Vehicles this player may drive: their own cars, and the shared van.
 const keys=slot=>{const own=world.progress.get(key(slot))?.bank?.owned;return [...(Array.isArray(own)?own:[]).filter(n=>n!==rules.van),...empire.keys(shared())]};

 // ---- Towing ---------------------------------------------------------------
 const taken=b=>b.driver!==null||b.passengers.length>0,home=b=>rules.bikes[b.num],atHome=b=>Math.hypot(b.x-home(b)[1],b.z-home(b)[2])<4.5;
 const spot=()=>tow.slots.find(([x,z])=>!world.bikes.some(b=>Math.hypot(b.x-x,b.z-z)<1.9));
 // Its own stand, or an empty one of the same kind if someone parked there.
 function goHome(b){
  const kind=rules.kind(b.num),room=kind==='car'?1.9:1,free=([,x,z])=>!world.bikes.some(o=>o!==b&&Math.hypot(o.x-x,o.z-z)<room);
  const [,x,z,yaw]=[home(b),...rules.bikes.filter((q,i)=>rules.kind(i)===kind&&i!==rules.van&&rules.isSuper(i)===rules.isSuper(b.num))].find(free)||home(b);
  Object.assign(b,{towed:null,x,z,yaw,lights:false})
 }
 function watch(now){
  if(now-watched<1000)return;const step=Math.min(5000,watched?now-watched:0);watched=now;
  for(const b of world.bikes){
   if(taken(b)||b.towed||!idle.has(b.num)||[...world.players.keys()].some(s=>here(s,b.x,b.z,tow.near)))idle.set(b.num,now);
   // Shared bikes and three-wheelers find their own way back in the end.
   if(b.towed&&rules.kind(b.num)!=='car'&&now-b.towed.at>tow.back)goHome(b)
  }
  phone.watch(now);staff.watch(now);heat.watch(now);empire.watch(now);
  const c=shared(),w=fit(c.workshop);if(w&&online().length){
   if(!staff.tends(c))w.pots.forEach((pot,i)=>{
    if(!pot)return;const p=rules.plant(pot,now),name=rules.packs[pot.kind];
    if(p.ripe&&!pot.told){pot.told=true;for(const s of online())give(s,{say:name+' in pot '+(i+1)+' is ready to harvest'})}
    else if(!p.ripe&&!p.water&&!pot.asked){pot.asked=true;for(const s of online())give(s,{say:name+' in pot '+(i+1)+' needs water'})}
   });
   if(w.mixer&&!w.mixer.told&&rules.mixed(w.mixer,now).done){w.mixer.told=true;for(const s of online())give(s,{say:rules.packs[rules.blend(w.mixer.plant,w.mixer.add)]+' is mixed · Take it out of the cabinet'})}
   w.meter+=step;if(w.meter<workshop.day)return;w.meter-=workshop.day;
   if(c.money>=workshop.rent){c.money-=workshop.rent;note(c,null,'Workshop rent',-workshop.rent)}
   else if(w.owed<workshop.grace){w.owed++;note(c,null,'Rent not paid',0);for(const s of online())give(s,{say:w.owed>=workshop.grace?'The landlord has locked the workshop. Pay the rent at the door.':'There was not enough in the shared safe for the workshop rent.'})}
  }
 }
 function vehicles(slot,{type,value,index},now){
  const b=world.bikes[value];if(!b)return;
  if(type==='abandoned'){
   // The player running the traffic knows where the roads are; the rest is checked here.
   if(slot!==leader()||taken(b)||b.towed||atHome(b)||now-(idle.get(b.num)??now)<tow.wait)return;
   const place=spot();if(!place)return;
   b.towed={at:now,x:b.x,z:b.z,yaw:b.yaw,by:b.last??null};[b.x,b.z,b.yaw]=place;b.lights=false;
   world.events.push({id:++world.eventId,kind:'towed',slot:b.last??null,detail:b.num,sent:now})
  }
  if(type==='untow'&&b.towed&&now-b.towed.at>=tow.ride){
   if(!rules.canDrive(slot,b.num,keys(slot))||!index&&!here(slot,b.x,b.z,7))return;
   if(index)goHome(b);else b.towed=null;idle.set(b.num,now)
  }
 }

 // ---- The crew -------------------------------------------------------------
 function act(slot,{type,value,index}){
  if(!world.players.has(slot))return;const c=shared();
  // Money or goods already left the player's pocket, so a refusal returns them.
  if(type==='crew_fund'&&whole(value,1e8)){
   if(c.workshop&&!atWork(slot)||c.money+value>1e9)return give(slot,{cash:value,back:1});
   c.money+=value;note(c,slot,'Put in',value);return
  }
  if(type==='crew_store'&&rules.packs[value]&&whole(index,1000)){
   if(!c.workshop||c.workshop.owed>=workshop.grace||!atWork(slot)||c.stock.reduce((a,b)=>a+b,0)+index>workshop.room)return give(slot,{pack:value,n:index,back:1});
   c.stock[value]+=index;note(c,slot,'Stored '+index+' × '+rules.packs[value]);return
  }
  if(type==='crew_take'&&whole(value,1e8)&&value<=c.money&&(!c.workshop||atWork(slot)&&c.workshop.owed<workshop.grace)){c.money-=value;note(c,slot,'Took out',-value);give(slot,{cash:value});return}
  if(type==='crew_unstore'&&rules.packs[value]&&whole(index,1000)&&c.workshop&&c.workshop.owed<workshop.grace&&atWork(slot)&&c.stock[value]>=index){c.stock[value]-=index;note(c,slot,'Took '+index+' × '+rules.packs[value]);give(slot,{pack:value,n:index});return}
  if(type==='crew_rent'&&!c.workshop&&atWork(slot)&&c.money>=workshop.price){c.money-=workshop.price;c.workshop=fit({meter:0,owed:0});note(c,slot,'Rented the workshop',-workshop.price);for(const s of online())if(s!==slot)give(s,{say:'The bodima has a workshop. It is marked W on the map.'});return}
  if(type==='crew_settle'&&c.workshop?.owed&&atWork(slot)&&c.money>=c.workshop.owed*workshop.rent){const due=c.workshop.owed*workshop.rent;c.money-=due;c.workshop.owed=0;note(c,slot,'Paid late rent',-due);return}
  if(['crew_seeds','crew_pot','crew_plant','crew_water','crew_pick'].includes(type)){if(c.workshop&&c.workshop.owed<workshop.grace&&atWork(slot))garden(c,slot,type,value,index);return}
  if(['crew_mix','crew_stir','crew_empty','crew_pouches','crew_pack'].includes(type)){if(c.workshop&&c.workshop.owed<workshop.grace&&atWork(slot))make(c,slot,type,value,index);return}
 }
 function garden(c,slot,type,value,index){
  const w=fit(c.workshop),now=Date.now(),pot=w.pots[value];
  if(type==='crew_seeds'&&rules.strains[value]&&whole(index,50)){
   const cost=rules.strains[value].seed*index;if(c.money<cost)return;
   c.money-=cost;w.seeds[value]+=index;note(c,slot,'Bought '+index+' × '+rules.packs[value]+' seed',-cost)
  }
  if(type==='crew_pot'&&w.pots.length<workshop.most&&c.money>=workshop.pot){c.money-=workshop.pot;w.pots.push(null);note(c,slot,'Bought a pot',-workshop.pot)}
  if(type==='crew_plant'&&pot===null&&w.seeds[index]>0){w.seeds[index]--;w.pots[value]={kind:index,grown:0,water:0,dry:0,at:now,asked:true};note(c,slot,'Planted '+rules.packs[index])}
  if(type==='crew_water'&&pot){
   // Settle the growth so far, then top the soil up.
   const p=rules.plant(pot,now);if(p.ripe)return;Object.assign(pot,{grown:p.grown,dry:p.dry,water:rules.water,at:now,asked:false})
  }
  if(type==='crew_pick'&&pot){
   const p=rules.plant(pot,now),n=rules.harvest(pot,now);if(!p.ripe)return;
   if(sum(w.loose)+n>rules.shelf)return give(slot,{say:'The shelves are too full for '+n+' more'});
   w.loose[pot.kind]+=n;w.pots[value]=null;note(c,slot,'Harvested '+n+' × '+rules.packs[pot.kind]);for(const s of online())give(s,{picked:slot,kind:pot.kind,n})
  }
 }
 // ---- Mixing in the cabinet and packing at the bench -------------------------
 const stirred=new Map();
 function make(c,slot,type,value,index){
  const w=fit(c.workshop),now=Date.now(),{mixing}=rules;
  if(type==='crew_mix'&&!w.mixer&&rules.strains[value]&&whole(index,99)){
   const add=Math.floor(index/10),n=index%10,what=rules.ingredients[add];if(!what||n<1||n>mixing.most||w.loose[value]<n)return;
   const cost=Math.ceil(n/2)*what.cost;if(c.money<cost)return;
   c.money-=cost;w.loose[value]-=n;w.mixer={plant:value,add,n,at:now,cut:0};note(c,slot,'Mixing '+n+' × '+rules.packs[value]+' with '+what.name.toLowerCase(),-cost);return
  }
  // Each stir saves time, so two people finish sooner. Nobody can stir non-stop.
  if(type==='crew_stir'&&w.mixer&&now-(stirred.get(slot)||0)>=mixing.rest-300){stirred.set(slot,now);if(!rules.mixed(w.mixer,now).done)w.mixer.cut+=mixing.stir;return}
  if(type==='crew_empty'&&w.mixer&&rules.mixed(w.mixer,now).done){
   const id=rules.blend(w.mixer.plant,w.mixer.add),n=w.mixer.n;if(sum(w.loose)+n>rules.shelf)return give(slot,{say:'The shelves are too full'});
   w.loose[id]+=n;w.mixer=null;const fresh=!c.known.includes(id);if(fresh)c.known.push(id);note(c,slot,(fresh?'Discovered ':'Mixed ')+rules.packs[id]);for(const s of online())give(s,{made:id,n,fresh:+fresh});return
  }
  if(type==='crew_pouches'&&whole(value,200)&&c.money>=value*rules.pouch){c.money-=value*rules.pouch;w.pouches+=value;note(c,slot,'Bought '+value+' pouches',-value*rules.pouch);return}
  if(type==='crew_pack'&&rules.packs[value]&&whole(index,99)){
   const n=Math.min(index,w.loose[value],w.pouches,workshop.room-sum(c.stock));if(n<1)return;
   w.loose[value]-=n;w.pouches-=n;c.stock[value]+=n;note(c,slot,'Packed '+n+' × '+rules.packs[value])
  }
 }
 // What one player may see. Save keys stay on the server.
 function view(slot){
  if(slot===null||slot===undefined||!world.players.has(slot))return null;const c=shared();
  return {phone:phone.view(c),staff:staff.view(c),heat:heat.view(c),big:empire.view(c),mine:{money:c.money,stock:c.stock,known:c.known,log:c.log,workshop:c.workshop&&{owed:c.workshop.owed,seeds:fit(c.workshop).seeds,loose:c.workshop.loose,pouches:c.workshop.pouches,mixer:c.workshop.mixer&&{plant:c.workshop.mixer.plant,add:c.workshop.mixer.add,n:c.workshop.mixer.n,at:c.workshop.mixer.at,cut:c.workshop.mixer.cut},pots:c.workshop.pots.map(p=>p&&{kind:p.kind,grown:p.grown,water:p.water,dry:p.dry,at:p.at})}}}
 }
 function event(slot,e,now){if(typeof e.type!=='string')return;if(e.type==='abandoned'||e.type==='untow')vehicles(slot,e,now);else if(e.type.startsWith('crew_'))act(slot,e);else if(e.type.startsWith('order_'))phone.act(slot,e);else if(e.type.startsWith('staff_'))staff.act(slot,e);else if(e.type.startsWith('heat_')||e.type==='police_custody')heat.act(slot,e,now);else if(e.type.startsWith('big_'))empire.act(slot,e)}
 return {watch,event,view,idle,keys}
};
