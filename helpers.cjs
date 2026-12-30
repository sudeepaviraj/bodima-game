'use strict';
// People the bodima can hire. They work only while somebody is playing, and every
// share is worked out here: growers and packers are paid from the shared safe for
// what they make, dealers keep part of what they sell and put the rest in the safe.
const rules=require('./rules.js');
module.exports=function helpers(world,{shared,fit,give,note,online,heat,empire}){
 const {staff,crewing,workshop}=rules,random=()=>(world.random||Math.random)(),sum=a=>a.reduce((x,y)=>x+y,0);
 const book=c=>{c.staff??={};c.keep??=crewing.keep;c.takings??={at:0,sum:0};return c.staff};
 const orders=c=>Object.values(c.phone?.people||{}).reduce((a,p)=>a+p.deals,0);
 // Helpers never touch the money for the next rent.
 const can=(c,n)=>c.money-n>=workshop.rent;
 const cut=(who,i,n)=>Math.round(rules.street(i)*n*staff[who].share);
 function did(h,at,act,n=0,pay=0){h.at=at;h.act=act;h.turn++;h.made+=n;h.paid+=pay;h.why=''}
 function grow(c,w,h,who,now){
  const pots=w.pots.map((pot,i)=>({pot,i,p:pot&&rules.plant(pot,now)}));
  const dry=pots.filter(q=>q.p&&!q.p.ripe&&q.p.water<rules.water*.35).sort((a,b)=>a.p.water-b.p.water)[0];
  if(dry){Object.assign(dry.pot,{grown:dry.p.grown,dry:dry.p.dry,water:rules.water,at:now,asked:false});return did(h,dry.i,'water')}
  let why='';
  for(const {pot,i,p} of pots)if(p?.ripe){
   const n=rules.harvest(pot,now),pay=cut(who,pot.kind,n);
   if(sum(w.loose)+n>rules.shelf){why='shelf';continue}if(!can(c,pay)){why='pay';continue}
   c.money-=pay;w.loose[pot.kind]+=n;w.pots[i]=null;return did(h,i,'pick',n,pay)
  }
  const kind=h.set,empty=pots.find(q=>!q.pot);
  if(empty&&rules.strains[kind]){
   const price=w.seeds[kind]?0:rules.strains[kind].seed;
   if(can(c,price)){c.money-=price;if(!price)w.seeds[kind]--;w.pots[empty.i]={kind,grown:0,water:0,dry:0,at:now,asked:true};return did(h,empty.i,'plant')}
   why||='pay'
  }
  h.why=why||'wait'
 }
 function pack(c,w,h,who){
  const kind=w.loose.findIndex((n,i)=>n&&(!h.set||i>2));if(kind<0){h.why='wait';return}
  const room=workshop.room-sum(c.stock);if(room<1){h.why='rack';return}
  if(!w.pouches){if(!can(c,rules.pouch*20)){h.why='pay';return}c.money-=rules.pouch*20;w.pouches+=20}
  const n=Math.min(2,w.loose[kind],w.pouches,room),pay=cut(who,kind,n);if(!can(c,pay)){h.why='pay';return}
  c.money-=pay;w.loose[kind]-=n;w.pouches-=n;c.stock[kind]+=n;did(h,kind,'pack',n,pay)
 }
 // Fills the machines, but leaves enough in the safe for seeds, pay and rent.
 function wash(c,h,who,now){
  const spare=c.money-crewing.purse;if(spare<1000){h.why='pay';return}
  const n=empire.wash(c,Math.floor(spare/(1+staff[who].share)/100)*100,now);if(!n){h.why='wait';return}
  const share=Math.round(n*staff[who].share);c.money-=share;h.brought=(h.brought||0)+n;did(h,0,'wash',1,share)
 }
 function sell(c,h,who,now){
  const spare=c.stock.map((n,i)=>[i,n-c.keep]).filter(q=>q[1]>0);if(!spare.length){h.why='stock';return}
  const [kind,most]=spare[Math.floor(random()*spare.length)],n=Math.min(most,1+Math.floor(random()*2));
  const gross=Math.round(rules.street(kind)*n*staff[who].rate),share=Math.round(gross*staff[who].share);
  if(c.money+gross>1e9)return;
  if(heat.pickup(c,staff[who],h,now)){c.stock[kind]-=n;return}
  heat.add(c,rules.law.dealer*n);
  c.stock[kind]-=n;c.money+=gross-share;h.brought=(h.brought||0)+gross-share;c.takings.sum+=gross-share;did(h,kind,'sell',n,share)
 }
 function watch(now){
  if(!online().length)return;
  const c=shared(),all=book(c),w=fit(c.workshop);if(!w)return;
  for(const [id,h] of Object.entries(all)){
   const who=+id,job=staff[who]?.job;if(!job)continue;
   if(h.held>now)continue;if(h.held){h.held=0;h.why='wait'}
   if(w.owed>=workshop.grace){h.why='locked';continue}
   if(!h.on||now<h.next)continue;
   h.next=now+(job==='sell'?crewing.sell[0]+random()*(crewing.sell[1]-crewing.sell[0]):crewing[job]);
   if(job==='grow')grow(c,w,h,who,now);else if(job==='pack')pack(c,w,h,who);else if(job==='wash')wash(c,h,who,now);else sell(c,h,who,now)
  }
  const t=c.takings;t.at||=now;
  if(now-t.at>=crewing.report){if(t.sum){note(c,null,'Dealers’ sales',t.sum);for(const s of online())give(s,{say:'Your dealers put Rs '+t.sum.toLocaleString('en-US')+' in the shared safe.'})}t.at=now;t.sum=0}
 }
 function act(slot,{type,value,index}){
  if(!world.players.has(slot))return;
  const c=shared(),all=book(c),who=staff[value],h=Number.isInteger(value)?all[value]:null;
  if(type==='staff_keep'){if(crewing.keeps.includes(value))c.keep=value;return}
  if(!who||!c.workshop)return;
  if(type==='staff_hire'&&!h&&orders(c)>=who.need&&(who.job!=='wash'||empire.open(c))&&c.money>=who.fee){
   c.money-=who.fee;all[value]={on:true,set:0,next:Date.now()+3000,made:0,paid:0,brought:0,at:0,act:'',turn:0,why:'wait'};note(c,slot,'Hired '+who.name,-who.fee);
   for(const s of online())if(s!==slot)give(s,{say:who.name+' works for the bodima now.'});return
  }
  if(!h)return;
  if(type==='staff_rest'){h.on=!index;if(!h.held)h.why=h.on?'wait':'rest'}
  if(type==='staff_set'&&Number.isInteger(index)&&index>=0&&index<(who.job==='grow'?4:who.job==='pack'?2:0))h.set=index;
  if(type==='staff_fire'){delete all[value];note(c,slot,'Let '+who.name+' go')}
 }
 // While a grower keeps up, nobody needs to hear about thirsty or ripe plants.
 const tends=c=>Object.entries(book(c)).some(([id,h])=>staff[id]?.job==='grow'&&h.on&&!['pay','shelf','locked'].includes(h.why));
 const view=c=>({keep:(book(c),c.keep),orders:orders(c),hired:Object.entries(c.staff).filter(([id])=>staff[id]).map(([id,{on,set,made,paid,brought,at,act,turn,why,held=0}])=>({id:+id,held,on,set,made,paid,brought,at,act,turn,why}))});
 return {watch,act,view,tends}
};
