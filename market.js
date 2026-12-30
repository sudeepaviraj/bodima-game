"use strict";
function bayMarket({$,land,p,ctrl,page,openPanel,panel,clock,tone,show,onRefresh,goMap}){
 const spots=land.bay.spots;
 let storage;try{storage=window.localStorage}catch{}
 const bank=makeWallet(storage,spots),route=bayNavigation(land.routes);
 const box=$('market'),items=bank.products,rs=n=>'Rs '+n.toLocaleString('en-US');
 const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
 const leaf='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" stroke="none" d="M16 2q4 6 1.8 14Q21 9 27 8q-1.1 6.3-7.7 11Q25 16 31 18q-4 5-12 4 5 1 6 5-5.6-.2-9-5-3.6 5-9 5 1-4 6-5Q5 23 1 18q5-2 11.5 1Q6 14 5 8q6 1 9.3 8Q12 8 16 2"/><path d="M16 21v8"/></svg>';
 const pin='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></svg>';
 const pack=i=>'<i class="pack" style="--t:'+items[i].color+'">'+leaf+'</i>';
 let target=null,lastPoint=null,lastFocus=null,menu='bag',contact=null,pick=0,qty=1,notice='',frozen=-1;
 function sync(reset=false){
  let d=bank.data;if(!d)return;
  $('balance').textContent=rs(d.cash);$('load').textContent=bank.count()+Object.values(d.items).reduce((a,b)=>a+b,0)+(d.parcel>=0?1:0)+(d.guns&1)+(d.guns>>1&1)+d.ammo+' items';
  $('wallet').setAttribute('aria-label','Wallet · '+rs(d.cash)+' · '+$('load').textContent);
  target=land.focus=spots[d.goal]||null;
  if(reset)lastPoint=null;
  onRefresh(reset);
  update(true)
 }
 function update(force=false){
  if(!bank.data)return;
  const mins=clock();
  if(mins!==frozen||force){
   frozen=mins;
   for(let a of land.crowd)if(a.trade!=null)
    a.highlight=a.trade===0||a.trade===target?.id||bank.count()>0&&!bank.request(a.trade,mins).rest
  }
  if(force||target!==lastFocus||target&&(!lastPoint||Math.hypot(p.x-lastPoint.x,p.z-lastPoint.z)>2)){
   lastPoint={x:p.x,z:p.z};lastFocus=target;
   land.guidance=route(lastPoint,target)
  }
 }
 function choose(id){bank.save();bank.select(id);sync(true)}
 function setGoal(id){
  bank.track(id);sync(true);
  panel.close();
  show(target?'Tracking '+target.name+' · '+target.area+' · M for the map':'Route cleared',2.7)
 }
 function distance(s){return Math.round(Math.hypot(p.x-s.x,p.z-s.z))}
 function nearby(){
  if(!ctrl.outside||ctrl.riding)return null;
  return spots.find(s=>!land.crowd.some(n=>n.trade===s.id&&n.dead)&&Math.hypot(p.x-s.x,p.z-s.z)<(s.id?2.42:2.97)&&Math.abs(land.surfaceAt(s.x,s.z)-p.y+1.52)<1.12)
 }
 function button(action,label,cls='',off=false){
  return '<button type="button" data-do="'+action+'" class="'+cls+'"'+(off?' disabled':'')+'>'+label+'</button>'
 }
 function frame(title,kicker){
  const d=bank.data;
  return '<section class="bayhero"><div class="eyebrow">'+kicker+'</div><h2>'+title+'</h2><div class="cashLine"><b>'+rs(d.cash)+'</b><span>'+leaf+bank.count()+' / '+bank.size()+'</span></div></section>'
 }
 function details(){
  const d=bank.data,lv=bank.level(),next=[2,5,12][lv],msg=next?(next-d.rep)+' more '+(next-d.rep===1?'sale':'sales')+' to '+bank.ranks[lv+1]:'Top rank';
  return '<div class="bayRank"><b>★ '+bank.ranks[lv]+'</b><span>'+msg+'</span></div><div class="bayProg"><i style="width:'+Math.min(100,100*d.rep/(next||12))+'%"></i></div>'
 }
 function status(){
  return notice?'<div role="status" class="bayNotice">'+notice+'</div>':''
 }
 function contactRow(s){
  const here=nearby()===s,selected=target===s;
  const o=bank.request(s.id,clock()),note=o?(o.rest?'Back in '+o.rest+' game min':items[o.preferred].name+' preferred · up to '+o.max):'Buy weed packs';
  return '<div class="contact"><i class="marker '+(o?'buyer':'')+'">'+(o?pin:leaf)+'</i><div><b>'+s.name+' <em>· '+s.area+'</em></b><small>'+note+' · '+distance(s)+' m</small></div>'+button(here?'trade-'+s.id:'track-'+s.id,here?'Trade':selected?'Clear':'Track',here?'mint':selected?'selected':'')+'</div>'
 }
 function walletUI(){
  const d=bank.data,bag=bank.count(),cost=[800,1750][d.upgrades];
  let s=frame(ctrl.actor.name+'’s wallet','FIREFLY BAY &nbsp; / &nbsp; ගුනේ අයියගේ ගන්ජා කඩේ');
  s+='<div class="baybody"><div class="baytabs">'+['Bag','Contacts','History'].map(tab=>button(tab.toLowerCase(),tab==='Bag'?'Packs':tab,menu===tab.toLowerCase()?'active':'')).join('')+'</div>'+status();
  if(menu==='bag'){
   s+=details();
   s+='<div class="packs">'+items.map((it,i)=>it.made&&!d.stock[i]?'':'<div>'+pack(i)+'<div><b>'+it.name+'</b><small>'+(d.rep<it.unlock&&!d.stock[i]?'After '+it.unlock+' sales':d.stock[i]+(d.stock[i]===1?' pack':' packs'))+'</small></div></div>').join('')+'</div>';
   s+='<div class="baylabel">WEED TRADE</div>'+contactRow(spots[0]);
   if(bag){
    const buyers=spots.slice(1).sort((a,b)=>distance(a)-distance(b));
    const suggested=buyers.find(v=>!bank.request(v.id,clock()).rest)||buyers[0];
    s+=contactRow(target?.id?target:suggested);
    s+=button('contacts','See all 7 buyers →','baylink')
   }else s+='<p>Meet Gune at the green sign in Firefly Bay. Buy your first pack, then find a buyer with a gold diamond.</p>';
   s+='<div class="rowbtn">'+button('map','Open valley map','mint')+button('upgrade',cost?'Bag +4 · '+rs(cost):'Bag at maximum','',!cost||d.cash<cost)+'</div>';
   if(d.cash<180&&!bag)s+='<p>Short on cash? Take a parcel job at any shop to earn Rs 500–5,000.</p>';
  }else if(menu==='contacts'){
   s+='<p>Press E beside a contact to trade. Buyers accept any pack and pay extra for a favourite. Night bonus from 6:30 PM to 6 AM.</p>';
   s+=contactRow(spots[0])+'<div class="baylabel">BUYERS  ·  '+d.visited.length+'/7 MET</div>';
   s+=spots.slice(1).sort((a,b)=>distance(a)-distance(b)).map(contactRow).join('');
   s+='<p>'+(d.bonus?'All seven buyers reached. Rs 1,500 bonus earned.':'Sell to all seven buyers to earn Rs 1,500.')+'</p>'+button('map','Open valley map','mint wide')
  }else{
   s+='<div class="summary"><div><b>'+d.deals+'</b>Sales</div><div><b>'+d.sold+'</b>Packs sold</div><div><b>'+rs(d.margin)+'</b>Trade profit</div></div><div class="baylabel">RECENT TRANSACTIONS</div>';
   s+=d.log.map(l=>'<div class="entry"><span>'+escape(l.name)+'</span><b class="'+(l.amount>0?'positive':'')+'">'+(l.amount>0?'+':'−')+rs(Math.abs(l.amount))+'</b></div>').join('')||'<p>Your first purchase or parcel job will appear here.</p>'
  }
  return s+'<small class="saveLine">'+(bank.local?'Saved on this device':'Session only · browser storage unavailable')+'</small></div>'
 }
 function tradeUI(){
  const d=bank.data,s=contact,o=bank.request(s.id,clock()),it=items[pick],buy=!o,n=d.stock[pick],unit=buy?it.cost:o.rates[pick];
  const cap=buy?Math.min(bank.size()-bank.count(),Math.floor(d.cash/unit)):Math.min(n,o.max);
  qty=Math.max(1,Math.min(qty,cap));
  const closed=!!o?.rest,shortage=closed?'Back in '+o.rest+' game min':cap>0?'':buy?(bank.size()===bank.count()?'Your bag is full':'Not enough cash'):'No '+it.name+' in your bag';
  const welcome=buy?'Pick a pack. Isha is next door at the arcade.':closed?'Thanks! Come back a little later.':s.line;
  let html=frame((buy?'Buy from ':'Sell to ')+s.name,(buy?'SUPPLIER':'BUYER')+' &nbsp; / &nbsp; '+s.area.toUpperCase());
  html+='<div class="baybody">'+(notice?status():'<p class="quote">“'+welcome+'”</p>');
  html+='<div class="baylabel">'+(buy?'WEED PACKS  ·  BUY PRICE':'SELL PRICE  ·  UP TO '+o.max+' PACKS'+(o.bonus?'  ·  NIGHT BONUS +35':''))+'</div><div class="offers">';
  html+=items.map((item,i)=>{
   // Mixes come from your own workshop, so only show the ones you carry.
   if(item.made&&(buy||!d.stock[i]))return '';
   let lock=d.rep<item.unlock&&(buy||!d.stock[i]),note=lock?'Unlock after '+item.unlock+' sales':d.stock[i]+' in bag'+(o?.preferred===(item.plant??i)?'  ·  Favourite':'');
   return button('pick-'+i,pack(i)+'<span><b>'+item.name+'</b><small>'+note+'</small></span><b>'+rs(buy?item.cost:o.rates[i])+'</b>','offer'+(pick===i?' selected':''),lock)
  }).join('')+'</div>';
  html+='<div class="qty">'+button('minus','−','',qty<=1)+'<strong>'+qty+'</strong>'+button('plus','+','',qty>=cap||closed)+'<div><small>'+(buy?'Balance after purchase':'Profit on sale')+'</small><b>'+(shortage?'—':buy?rs(d.cash-unit*qty):'+'+rs((unit-it.cost)*qty))+'</b></div></div>';
  html+=button('confirm',shortage||((buy?'Buy ':'Sell ')+qty+' × '+it.name+' · '+rs(unit*qty)),'mint wide',!!shortage);
  html+='<div class="rowbtn">'+button('contacts',buy?'Find buyers':'All contacts','baylink')+button('bag','My wallet','baylink')+button('leave','Leave','baylink')+'</div></div>';
  return html
 }
 function paint(){box.innerHTML=contact?tradeUI():walletUI()}
 function open(s=null){
  if(!ctrl.actor)return;
  if(s&&s!==nearby())return;
  page('market');notice='';menu='bag';contact=s;qty=1;pick=0;
  if(s?.id){
   const d=bank.data,o=bank.request(s.id,clock());
   // Start with the best price among what you carry.
   pick=Math.max(0,d.stock.reduce((a,v,i)=>v&&(a<0||o.rates[i]>o.rates[a])?i:a,-1))
  }
  paint();openPanel()
 }
 box.onclick=e=>{
  const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
  const [a,i]=b.dataset.do.split('-'),id=Number(i);
  notice='';
  if(a==='leave'){panel.close();return}
  if(a==='track'){setGoal(target?.id===id?null:id);return}
  if(a==='trade')return open(spots[id]);
  if(a==='map')return goMap();
  if(['bag','contacts','history'].includes(a)){menu=a;contact=null;panel.scrollTop=0}
  if(a==='pick'){pick=id;qty=1}
  if(a==='minus')qty=Math.max(1,qty-1);
  if(a==='plus')qty++;
  if(a==='upgrade'&&bank.upgrade()){sync();notice='Upgraded your bag to '+bank.size()+' packs.'}
  if(a==='confirm'){
   if(!contact||contact!==nearby())return;
   if(!contact.id){
    if(!bank.buy(pick,qty))return;
    if(target?.id===0||!target){
     const ready=spots.slice(1).find(s=>!bank.request(s.id,clock()).rest);
     bank.track(ready?.id??null)
    }
    notice='Bought '+qty+' × '+items[pick].name+' · '+(bank.data.goal?spots[bank.data.goal].name+' is marked on your map.':'Stock added to your bag.')
   }else{
    let result=bank.sell(contact.id,pick,qty,clock());if(!result)return;ctrl.sale?.(qty);
    notice='Received '+rs(result.amount)+' · Profit '+rs(result.gain)+(result.prize?' · Bonus '+rs(result.prize):'')+(result.rank?' · '+result.rank+' unlocked':'')
   }
   tone(594,.146,.049,725);tone(942,.18,.042,1192,'sine',.113);qty=1;sync(true)
  }
  paint()
 };
 $('wallet').onclick=()=>open();
 window.addEventListener('pagehide',bank.save);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)bank.save()});
 return {choose,open,bank,sync,update,nearby}
}
