'use strict';
// Phone orders. The server decides who rings, what they want, and when and where
// they wait; whoever brings the packs is paid. All customers are shared.
const rules=require('./rules.js');
module.exports=function orders(world,{shared,give,note,online,here,heat}){
 const {customers,places,phone}=rules,random=()=>(world.random||Math.random)(),between=(a,b)=>a+(b-a)*random();
 // Everything the phone remembers: open orders, and how each known customer feels.
 function book(c){
  c.phone??={next:0,id:0,tick:0,quiet:false,open:[],people:{},friends:0};
  for(let i=0;i<phone.first;i++)c.phone.people[i]??={love:0,deals:0};
  return c.phone
 }
 const tellAll=what=>{for(const s of online())give(s,what)};
 // What they might ask for: whatever Gune sells, and recipes the crew has found.
 function wish(c,who,deals){
  const like=customers[who].likes,plain=[0,1,2].filter(i=>deals>=phone.grown[i]||c.stock[i]>0);
  // Mixes only when the workshop has some: nobody can grow one while they wait.
  const pool=[...plain,...c.known.filter(i=>c.stock[i]+(c.workshop?.loose?.[i]||0)>0)],liked=pool.filter(i=>rules.base(i)===like);
  const from=liked.length&&random()<.6?liked:pool;return from[Math.floor(random()*from.length)]
 }
 function ring(c,b,now){
  const free=Object.keys(b.people).map(Number).filter(i=>customers[i]&&!b.open.some(o=>o.who===i));if(!free.length)return;
  const who=free[Math.floor(random()*free.length)],level=rules.regular(b.people[who].love),deals=Object.values(b.people).reduce((a,p)=>a+p.deals,0);
  // Never two people at one spot.
  const spots=customers[who].places.filter(i=>!b.open.some(o=>o.place===i));if(!spots.length)return;
  const place=spots[Math.floor(random()*spots.length)],far=rules.far(place),kind=wish(c,who,deals);
  const n=1+Math.floor(random()*(2+level*2)),from=now+phone.lead+far*phone.pace;
  b.open.push({id:++b.id,who,kind,n,place,price:n*rules.offer(kind,place,level),ring:now+phone.ring,from,until:from+phone.stay+far*phone.pace,ok:false});
  tellAll({ring:who})
 }
 function watch(now){
  if(!online().length)return;
  const c=shared(),b=book(c),gap=b.tick?now-b.tick:0;b.tick=now;
  // Nobody waits, or gets annoyed, while everyone is away.
  if(gap>phone.away){b.next+=gap;for(const o of b.open){o.ring+=gap;o.from+=gap;o.until+=gap}}
  for(const o of [...b.open]){
   if(!o.ok&&now>o.ring)b.open=b.open.filter(q=>q!==o);
   else if(o.ok&&now>o.until){
    b.open=b.open.filter(q=>q!==o);const p=b.people[o.who];p.love=Math.max(0,p.love-phone.missed);
    note(c,null,customers[o.who].name+' went home without the order');tellAll({say:customers[o.who].name+' waited, then went home. They like you a little less.'})
   }
  }
  if(!b.next)b.next=now+phone.start;
  if(now<b.next)return;
  b.next=now+between(...phone.every);if(!b.quiet&&b.open.length<phone.most)ring(c,b,now)
 }
 function act(slot,{type,value,index}){
  if(!world.players.has(slot))return;
  const c=shared(),b=book(c),now=Date.now(),o=b.open.find(q=>q.id===value);
  if(type==='order_quiet'){b.quiet=!!value;return}
  if(type==='order_yes'&&o&&!o.ok){o.ok=true;note(c,slot,'Took '+customers[o.who].name+'’s order');return}
  if(type==='order_no'&&o&&!o.ok){b.open=b.open.filter(q=>q!==o);return}
  if(type!=='order_give'||!Number.isSafeInteger(index)||index<0)return;
  // The packs already left the player's bag, so a refusal sends the same ones back.
  const kind=Math.floor(index/100),n=index%100;if(!rules.packs[kind]||n<1)return;
  const place=o&&places[o.place];
  if(!o||!o.ok||o.kind!==kind||o.n!==n||now<o.from||now>o.until||!here(slot,place[1],place[2],phone.reach+1))return give(slot,{pack:kind,n,back:1,why:'The customer could not take that. Your packs are back.'});
  b.open=b.open.filter(q=>q!==o);const p=b.people[o.who],was=rules.regular(p.love),quick=now<(o.from+o.until)/2;
  heat.add(c,rules.law.order[0]+rules.law.order[1]*n);p.deals++;p.love=Math.min(phone.top,p.love+(quick?2:1));const level=rules.regular(p.love),who=customers[o.who].name;
  note(c,slot,'Sold '+n+' × '+rules.packs[kind]+' to '+who);give(slot,{sold:o.who,kind,n,amount:o.price,quick:+quick});
  for(const s of online())if(s!==slot)give(s,{dealt:slot,who:o.who,amount:o.price});
  // Each new step in trust brings one friend, once.
  if(level>was&&level>(p.best||0)){
   p.best=level;const next=customers.findIndex((q,i)=>!b.people[i]);
   if(next>=0)b.people[next]={love:0,deals:0};
   tellAll({say:who+' is now '+(level>1?'one of your best customers':'a regular')+(next>=0?' and told '+customers[next].name+' about you':'')+'.'})
  }
 }
 function view(c){
  const b=book(c);
  return {quiet:b.quiet,orders:b.open.map(({id,who,kind,n,place,price,ring,from,until,ok})=>({id,who,kind,n,place,price,ring,from,until,ok})),people:Object.entries(b.people).map(([i,p])=>[+i,p.love,p.deals])}
 }
 return {watch,act,view}
};
