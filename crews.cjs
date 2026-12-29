'use strict';
// Crews and vehicle towing. The server owns shared money, stock and the workshop;
// each player's own wallet stays in their save, as before.
const rules=require('./rules.js');
module.exports=function crews(world,{leader,tell}){
 const {tow,workshop,crewNames}=rules,whole=(n,most)=>Number.isSafeInteger(n)&&n>0&&n<=most;
 const idle=new Map();let watched=0;
 const key=slot=>world.players.get(slot)?.progressKey,of=slot=>{const k=key(slot);return k===undefined?null:[...world.crews.values()].find(c=>c.members.some(m=>m.key===k))||null};
 const here=(slot,x,z,r)=>{const p=world.players.get(slot)?.pose;return !!p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.hypot(p.x-x,p.z-z)<=r};
 const atWork=slot=>here(slot,workshop.x,workshop.z,workshop.reach);
 const online=c=>[...world.players].filter(([,p])=>c.members.some(m=>m.key===p.progressKey)).map(([slot])=>slot);
 function note(c,slot,text,amount=0){c.log.unshift({slot,text,amount});c.log.length=Math.min(c.log.length,12)}
 // Workshops rented before growing existed get their pots here.
 const fit=w=>{if(w){w.pots??=Array(workshop.pots).fill(null);w.seeds??=[0,0,0]}return w};
 // Hand something to one player's own save. Their game adds it once.
 const give=(slot,what)=>tell(slot,'crew',JSON.stringify(what));

 // ---- Towing ---------------------------------------------------------------
 const taken=b=>b.driver!==null||b.passengers.length>0,home=b=>rules.bikes[b.num],atHome=b=>Math.hypot(b.x-home(b)[1],b.z-home(b)[2])<4.5;
 const spot=()=>tow.slots.find(([x,z])=>!world.bikes.some(b=>Math.hypot(b.x-x,b.z-z)<1.9));
 // Its own stand, or an empty one of the same kind if someone parked there.
 function goHome(b){
  const kind=rules.kind(b.num),room=kind==='car'?1.9:1,free=([,x,z])=>!world.bikes.some(o=>o!==b&&Math.hypot(o.x-x,o.z-z)<room);
  const [,x,z,yaw]=[home(b),...rules.bikes.filter((q,i)=>rules.kind(i)===kind&&(i>=rules.supers)===(b.num>=rules.supers))].find(free)||home(b);
  Object.assign(b,{towed:null,x,z,yaw,lights:false})
 }
 function watch(now){
  if(now-watched<1000)return;const step=Math.min(5000,watched?now-watched:0);watched=now;
  for(const b of world.bikes){
   if(taken(b)||b.towed||!idle.has(b.num)||[...world.players.keys()].some(s=>here(s,b.x,b.z,tow.near)))idle.set(b.num,now);
   // Shared bikes and three-wheelers find their own way back in the end.
   if(b.towed&&rules.kind(b.num)!=='car'&&now-b.towed.at>tow.back)goHome(b)
  }
  for(const c of world.crews.values()){
   const w=fit(c.workshop);if(!w||!online(c).length)continue;
   w.pots.forEach((pot,i)=>{
    if(!pot)return;const p=rules.plant(pot,now),name=rules.packs[pot.kind];
    if(p.ripe&&!pot.told){pot.told=true;for(const s of online(c))give(s,{say:name+' in pot '+(i+1)+' is ready to harvest'})}
    else if(!p.ripe&&!p.water&&!pot.asked){pot.asked=true;for(const s of online(c))give(s,{say:name+' in pot '+(i+1)+' needs water'})}
   });
   w.meter+=step;if(w.meter<workshop.day)continue;w.meter-=workshop.day;
   if(c.money>=workshop.rent){c.money-=workshop.rent;note(c,null,'Workshop rent',-workshop.rent)}
   else if(w.owed<workshop.grace){w.owed++;note(c,null,'Rent not paid',0);for(const s of online(c))give(s,{say:w.owed>=workshop.grace?'The landlord has locked the workshop. Pay the rent at the door.':'The crew could not pay the workshop rent.'})}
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
   const keys=world.progress.get(key(slot))?.bank?.owned;
   if(!rules.canDrive(slot,b.num,Array.isArray(keys)?keys:[])||!index&&!here(slot,b.x,b.z,7))return;
   if(index)goHome(b);else b.towed=null;idle.set(b.num,now)
  }
 }

 // ---- Crews ----------------------------------------------------------------
 function act(slot,{type,value,index}){
  const k=key(slot);if(k===undefined)return;let c=of(slot);
  if(type==='crew_new'&&!c&&crewNames[value]&&![...world.crews.values()].some(o=>o.name===crewNames[value])){
   c={id:++world.crewId,name:crewNames[value],members:[{key:k,slot}],money:0,stock:[0,0,0],log:[],invites:[],workshop:null,created:Date.now()};world.crews.set(c.id,c);note(c,slot,'Started the crew');
   for(const o of world.crews.values())o.invites=o.invites.filter(s=>s!==slot);return
  }
  if(type==='crew_answer'){
   const o=world.crews.get(value);if(!o||!o.invites.includes(slot))return;o.invites=o.invites.filter(s=>s!==slot);
   if(index&&!c&&o.members.length<9){o.members.push({key:k,slot});note(o,slot,'Joined');for(const s of online(o))if(s!==slot)give(s,{joined:slot})}
   return
  }
  // Money or goods already left the player's pocket, so a refusal returns them.
  if(type==='crew_fund'&&whole(value,1e8)){
   if(!c||c.workshop&&!atWork(slot)||c.money+value>1e9)return give(slot,{cash:value,back:1});
   c.money+=value;note(c,slot,'Put in',value);return
  }
  if(type==='crew_store'&&rules.packs[value]&&whole(index,1000)){
   if(!c?.workshop||c.workshop.owed>=workshop.grace||!atWork(slot)||c.stock.reduce((a,b)=>a+b,0)+index>workshop.room)return give(slot,{pack:value,n:index,back:1});
   c.stock[value]+=index;note(c,slot,'Stored '+index+' × '+rules.packs[value]);return
  }
  if(!c)return;
  if(type==='crew_invite'&&value!==slot&&world.players.has(value)&&!of(value)&&!c.invites.includes(value)&&c.members.length<9){c.invites.push(value);give(value,{invite:c.name});return}
  if(type==='crew_take'&&whole(value,1e8)&&value<=c.money&&(!c.workshop||atWork(slot)&&c.workshop.owed<workshop.grace)){c.money-=value;note(c,slot,'Took out',-value);give(slot,{cash:value});return}
  if(type==='crew_unstore'&&rules.packs[value]&&whole(index,1000)&&c.workshop&&c.workshop.owed<workshop.grace&&atWork(slot)&&c.stock[value]>=index){c.stock[value]-=index;note(c,slot,'Took '+index+' × '+rules.packs[value]);give(slot,{pack:value,n:index});return}
  if(type==='crew_rent'&&!c.workshop&&atWork(slot)&&c.money>=workshop.price){c.money-=workshop.price;c.workshop=fit({meter:0,owed:0});note(c,slot,'Rented the workshop',-workshop.price);for(const s of online(c))if(s!==slot)give(s,{say:'Your crew has a workshop. It is marked W on the map.'});return}
  if(type==='crew_settle'&&c.workshop?.owed&&atWork(slot)&&c.money>=c.workshop.owed*workshop.rent){const due=c.workshop.owed*workshop.rent;c.money-=due;c.workshop.owed=0;note(c,slot,'Paid late rent',-due);return}
  if(['crew_seeds','crew_pot','crew_plant','crew_water','crew_pick'].includes(type)){if(c.workshop&&c.workshop.owed<workshop.grace&&atWork(slot))garden(c,slot,type,value,index);return}
  if(type==='crew_leave'){
   c.members=c.members.filter(m=>m.key!==k);note(c,slot,'Left');
   if(!c.members.length){if(c.money)give(slot,{cash:c.money});c.stock.forEach((n,i)=>{if(n)give(slot,{pack:i,n})});world.crews.delete(c.id)}
  }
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
   if(c.stock.reduce((a,b)=>a+b,0)+n>workshop.room)return give(slot,{say:'The storage rack is too full for '+n+' packs'});
   c.stock[pot.kind]+=n;w.pots[value]=null;note(c,slot,'Harvested '+n+' × '+rules.packs[pot.kind]);for(const s of online(c))give(s,{picked:slot,kind:pot.kind,n})
  }
 }
 // What one player may see. Save keys stay on the server.
 function view(slot){
  if(slot===null||slot===undefined)return null;
  const c=of(slot),on=c?online(c):[],invites=[...world.crews.values()].filter(o=>o.invites.includes(slot)).map(o=>({id:o.id,name:o.name,by:o.members[0]?.slot??null}));
  return {names:[...world.crews.values()].map(o=>o.name),invites,mine:c&&{id:c.id,name:c.name,money:c.money,stock:c.stock,log:c.log,workshop:c.workshop&&{owed:c.workshop.owed,seeds:fit(c.workshop).seeds,pots:c.workshop.pots.map(p=>p&&{kind:p.kind,grown:p.grown,water:p.water,dry:p.dry,at:p.at})},members:c.members.map(m=>[m.slot,on.includes(m.slot)])}}
 }
 function event(slot,e,now){if(typeof e.type!=='string')return;if(e.type==='abandoned'||e.type==='untow')vehicles(slot,e,now);else if(e.type.startsWith('crew_'))act(slot,e)}
 return {watch,event,view,idle}
};
