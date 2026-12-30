'use strict';
// The last part of the story: a laundry that turns cash into clean money, a van, a
// warehouse in Palm City, the street corners it supplies, and the debt on the house.
const rules=require('./rules.js');
module.exports=function empire(world,{shared,fit,give,note,online,here,heat}){
 const {big,story,workshop}=rules,random=()=>(world.random||Math.random)(),between=(a,b)=>a+(b-a)*random(),sum=a=>a.reduce((x,y)=>x+y,0),none=()=>rules.packs.map(()=>0);
 const book=c=>c.big??={clean:0,washed:0,machines:null,van:false,cargo:none(),store:null,corners:{},lost:[],contest:null,next:0,tick:0,debt:big.debt,chapter:0,chapterAt:0};
 const tellAll=what=>{for(const s of online())give(s,what)},money=n=>'Rs '+n.toLocaleString('en-US');
 const van=()=>world.bikes[rules.van],vanAt=(x,z)=>!van().towed&&Math.hypot(van().x-x,van().z-z)<=big.van.near;
 const atLaundry=slot=>here(slot,big.laundry.x,big.laundry.z,7.5),atStore=slot=>here(slot,big.store.x,big.store.z,big.van.near),atRack=slot=>here(slot,workshop.x,workshop.z,workshop.reach+4);
 const pay=(c,slot,n,what)=>{const b=book(c);if(b.clean<n)return false;b.clean-=n;note(c,slot,what+' · clean money',-n);return true};
 // Start one free machine. Returns what went in.
 function wash(c,most,now){
  const b=book(c),i=b.machines?.indexOf(null)??-1,n=Math.min(most,big.laundry.load,c.money);
  if(i<0||!Number.isSafeInteger(n)||n<big.laundry.least)return 0;
  c.money-=n;b.machines[i]={n,at:now};return n
 }
 const done=[
  c=>!!c.workshop,(c,b)=>sum(c.stock)>0||b.washed>0,c=>Object.values(c.phone?.people||{}).reduce((a,p)=>a+p.deals,0)>=3,c=>Object.keys(c.staff||{}).length>=2,
  (c,b)=>b.washed>=10000,(c,b)=>b.van,(c,b)=>!!b.store,(c,b)=>Object.keys(b.corners).length>=3,(c,b)=>b.debt<=0];
 function watch(now){
  if(!online().length)return;
  const c=shared(),b=book(c),gap=b.tick?now-b.tick:0;b.tick=now;
  if(gap>15000){b.next+=gap;if(b.contest)b.contest.until+=gap;for(const q of Object.values(b.corners))q.next+=gap}
  if(b.machines){
   let out=0;b.machines.forEach((m,i)=>{if(m&&now-m.at>=big.laundry.time){const n=Math.round(m.n*big.laundry.keep);b.clean+=n;b.washed+=n;out+=n;b.machines[i]=null}});
   if(out&&!b.machines.some(Boolean)&&!c.staff?.[rules.washer]?.on)tellAll({say:'The laundry is done · '+money(b.clean)+' clean'})
  }
  for(const [id,q] of Object.entries(b.corners)){
   const who=big.corners[id];if(!who||now<q.next||b.contest?.id===+id)continue;q.next=now+between(...big.sell);
   const kinds=b.store?b.store.map((n,i)=>[i,n]).filter(k=>k[1]):[];q.empty=!kinds.length;if(q.empty)continue;
   const [kind,most]=kinds[Math.floor(random()*kinds.length)],n=Math.min(most,1+Math.floor(random()*2)),in_=Math.round(rules.street(kind)*n*who.rate*(1-big.share));
   if(c.money+in_>1e9)continue;b.store[kind]-=n;c.money+=in_;q.sold+=n;q.brought+=in_;heat.add(c,big.heat*n)
  }
  const held=Object.keys(b.corners).map(Number);
  if(b.contest&&now>=b.contest.until){
   const id=b.contest.id;b.contest=null;delete b.corners[id];if(!b.lost.includes(id))b.lost.push(id);b.next=now+between(...big.trouble);
   note(c,null,'Lost '+big.corners[id].name);tellAll({say:'The Mudalali took '+big.corners[id].name+'. You can win it back for half the price.'})
  }else if(!b.contest&&held.length&&b.debt>0){
   b.next||=now+between(...big.trouble);
   if(now>=b.next){const id=held[Math.floor(random()*held.length)];b.contest={id,until:now+big.answer};b.next=0;tellAll({trouble:id})}
  }
  // One chapter at a time, with a moment to read each.
  if(b.chapter<story.length-1&&now-b.chapterAt>6000&&done[b.chapter]?.(c,b)){b.chapter++;b.chapterAt=now;tellAll(b.chapter===story.length-1?{ending:1}:{chapter:b.chapter})}
 }
 function act(slot,{type,value,index}){
  if(!world.players.has(slot))return;
  const c=shared(),b=book(c),now=Date.now(),{laundry:L,store:H}=big,whole=n=>Number.isSafeInteger(n)&&n>0;
  if(type==='big_laundry'&&!b.machines&&atLaundry(slot)&&c.money>=L.price){c.money-=L.price;b.machines=Array(L.machines).fill(null);note(c,slot,'Bought the laundry',-L.price);tellAll({say:'The laundry is yours. Put cash in, take clean money out.'})}
  else if(type==='big_machine'&&b.machines&&b.machines.length<L.most&&atLaundry(slot)&&c.money>=L.machine){c.money-=L.machine;b.machines.push(null);note(c,slot,'Bought a washing machine',-L.machine)}
  else if(type==='big_wash'&&atLaundry(slot)&&whole(value)){let left=Math.min(value,1e6),n=0,k;while(left>0&&(k=wash(c,left,now))){left-=k;n+=k}if(n)note(c,slot,'Washing cash',-n)}
  else if(type==='big_van'&&!b.van&&pay(c,slot,big.van.price,'Bought the van')){b.van=true;tellAll({say:'The van is yours. Load it at the workshop.'})}
  else if(type==='big_load'&&b.van&&rules.packs[value]&&whole(index)&&atRack(slot)&&vanAt(workshop.x,workshop.z)&&c.workshop&&c.workshop.owed<workshop.grace){
   const n=Math.min(index,c.stock[value],big.van.hold-sum(b.cargo));if(n>0){c.stock[value]-=n;b.cargo[value]+=n;note(c,slot,'Loaded '+n+' × '+rules.packs[value])}
  }
  else if(type==='big_unload'&&sum(b.cargo)){
   // At the warehouse it fills the shelves; back at the workshop, the rack.
   const to=b.store&&atStore(slot)&&vanAt(H.x,H.z)?[b.store,H.hold]:c.workshop&&atRack(slot)&&vanAt(workshop.x,workshop.z)?[c.stock,workshop.room]:null;if(!to)return;
   let n=0;b.cargo.forEach((k,i)=>{const m=Math.min(k,to[1]-sum(to[0]));if(m>0){b.cargo[i]-=m;to[0][i]+=m;n+=m}});if(n)note(c,slot,'Unloaded '+n+' packs')
  }
  else if(type==='big_store'&&!b.store&&atStore(slot)&&pay(c,slot,H.price,'Bought the warehouse')){b.store=none();tellAll({say:'The warehouse in Palm City is yours. Police do not know about it.'})}
  else if(type==='big_carry'&&b.store&&rules.packs[value]&&whole(index)&&atStore(slot)&&b.store[value]>=index){b.store[value]-=index;note(c,slot,'Took '+index+' × '+rules.packs[value]+' from the warehouse');give(slot,{pack:value,n:index})}
  else if(type==='big_corner'){
   const q=big.corners[value];if(!q||!b.store||b.corners[value]||!here(slot,q.x,q.z,6)||sum(b.store)<big.samples)return;
   if(!pay(c,slot,rules.cornerPrice(value,b.lost),'Took over '+q.name))return;
   // The first packs are free, so people know who is here now.
   let left=big.samples;for(let i=0;i<b.store.length&&left;i++){const k=Math.min(left,b.store[i]);b.store[i]-=k;left-=k}
   b.corners[value]={next:now+15000,sold:0,brought:0,empty:false};tellAll({say:q.name+' is yours. '+q.seller+' sells from the warehouse now.'})
  }
  else if(type==='big_stand'&&b.contest&&b.contest.id===value&&here(slot,big.corners[value]?.x,big.corners[value]?.z,7)){b.contest=null;b.next=now+between(...big.trouble);heat.add(c,3);note(c,slot,'Kept '+big.corners[value].name);for(const s of online())give(s,{stood:slot,corner:value})}
  else if(type==='big_debt'&&whole(value)&&b.debt>0){const n=Math.min(value,b.debt);if(pay(c,slot,n,'Paid the Mudalali'))b.debt-=n}
 }
 const view=c=>{const {clean,washed,machines,van,cargo,store,corners,lost,contest,debt,chapter}=book(c);return {clean,washed,machines,van,cargo,store,lost,contest,debt,chapter,corners:Object.entries(corners).map(([id,q])=>({id:+id,sold:q.sold,brought:q.brought,empty:!!q.empty}))}};
 return {watch,act,view,wash,keys:c=>book(c).van?[rules.van]:[],open:c=>!!book(c).machines}
};
