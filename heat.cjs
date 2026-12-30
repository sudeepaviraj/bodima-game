'use strict';
// Police heat, shared by the whole bodima. Every sale adds a little, time takes it
// away, and too much of it brings the police to the workshop door.
const rules=require('./rules.js');
module.exports=function heat(world,{shared,fit,give,note,online,indoors}){
 const {law}=rules,random=()=>(world.random||Math.random)(),half=a=>a.map(n=>Math.ceil(n/2)),sum=a=>a.reduce((x,y)=>x+y,0),caught=new Map();
 const book=c=>c.heat??={v:0,at:0,last:0,level:0,raid:null,lawyer:0};
 const tellAll=what=>{for(const s of online())give(s,what)};
 function add(c,n){const h=book(c);h.v=Math.min(100,h.v+n);h.last=Date.now()}
 const level=c=>rules.heated(book(c).v);
 function search(c,h){
  const w=fit(c.workshop),packs=half(c.stock),loose=half(w.loose),n=sum(packs),m=sum(loose);
  packs.forEach((k,i)=>c.stock[i]-=k);loose.forEach((k,i)=>w.loose[i]-=k);h.raid.done=true;h.v=n+m?law.after:law.clean;h.level=level(c);
  note(c,null,n+m?'Police took '+n+' packs and '+m+' loose':'Police searched and found nothing');
  for(const s of online())give(s,{raided:n,loose:m,busted:+(n+m>0&&indoors(s))})
 }
 function watch(now){
  if(!online().length)return;
  const c=shared(),h=book(c),gap=h.at?now-h.at:0;h.at=now;
  // Things cool down while everyone is away, but nobody is raided in their sleep.
  h.v=Math.max(0,h.v-gap/law.cool*(now-h.last>law.quiet?2:1));
  if(h.raid){
   if(gap>15000)h.raid.at+=gap;
   if(!c.workshop)h.raid=null;
   else if(!h.raid.done&&h.v<law.calm&&h.raid.at-now>law.drive){h.raid=null;tellAll({say:'The police turned back. Things have cooled down enough.'})}
   else if(!h.raid.done&&now>=h.raid.at)search(c,h);
   else if(h.raid.done&&now-h.raid.at>law.leave)h.raid=null
  }else if(h.v>=law.raid&&c.workshop&&c.workshop.owed<rules.workshop.grace){h.raid={at:now+law.warning,done:false};tellAll({raid:1})}
  const l=level(c);if(l>h.level&&!h.raid)tellAll({heat:l});h.level=l
 }
 // A dealer on a hot street may be picked up. True when that happens.
 function pickup(c,who,h,now){
  const l=level(c);if(random()>=law.risk[l])return false;
  h.held=now+law.held;h.why='held';note(c,null,who.name+' was arrested');tellAll({say:who.name+' was arrested · Pay the bail or wait '+law.held/60000+' minutes'});return true
 }
 function act(slot,{type,value,index},now){
  if(!world.players.has(slot))return;
  const c=shared(),h=book(c);
  if(type==='heat_sale'&&Number.isInteger(value)&&value>0&&value<=6)add(c,law.street[0]+law.street[1]*value);
  // An arrest satisfies them for a while.
  if(type==='police_custody'&&now-(caught.get(slot)||0)>1e5){caught.set(slot,now);h.v=Math.max(0,h.v-law.arrest)}
  if(type==='heat_lawyer'&&now>=h.lawyer&&h.v>=1&&c.money>=law.fee){c.money-=law.fee;h.v=Math.max(0,h.v-law.help);h.lawyer=now+law.rest;h.level=level(c);note(c,slot,'Called the lawyer',-law.fee);tellAll({say:'The lawyer made some calls. The police are less interested now.'})}
  if(type==='heat_bail'){
   const s=c.staff?.[value];if(!s||!(s.held>now)||c.money<law.bail)return;
   c.money-=law.bail;s.held=0;s.next=now+5000;s.why='wait';note(c,slot,'Paid bail for '+rules.staff[value].name,-law.bail)
  }
 }
 const view=c=>{const h=book(c);return {v:Math.round(h.v),raid:h.raid,lawyer:h.lawyer}};
 return {watch,act,view,add,pickup}
};
