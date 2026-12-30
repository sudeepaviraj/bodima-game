"use strict";
// Fictional items, counters and currency for this single-player save.
function makeWallet(storage,spots){
 const products=[
  {name:'Moon Mint',cost:180,color:'#6ae4b6',unlock:0},
  {name:'Sun Drop',cost:310,color:'#ffbc63',unlock:2},
  {name:'Orchid',cost:460,color:'#d8a4ff',unlock:5}
 ];
 const shop0=typeof module!=='undefined'?require('./rules.js'):valleyRules,plain=[80,130,205];
 // What the crew mixes can be sold, but Gune never has it. Cost is what it takes to make.
 shop0.packs.slice(3).forEach((name,i)=>products.push({name,cost:[70,100,140][Math.floor(i/3)],color:'#'+shop0.hues[i+3].toString(16).padStart(6,'0'),unlock:0,made:true,plant:Math.floor(i/3),price:products[Math.floor(i/3)].cost+plain[Math.floor(i/3)]+shop0.extra[Math.floor(i/3)][i%3]}));
 const ranks=['Newcomer','Regular','Insider','Bay legend'];
 const key='boarding-after-hours.wallet.v1.';
 const profiles=new Map();
 let player=null,account=null,local=!!storage;
 const fresh=()=>({mapVersion:11,owned:[],warned:false,outfit:0,previous:{},guns:0,ammo:0,skins:[0,0],finishes:[1,1],paint:{},cash:5000,fare:500,hunger:100,stock:products.map(()=>0),deals:0,sold:0,margin:0,rep:0,upgrades:0,orders:{},log:[],items:{},parcel:-1,parcelPerson:null,goal:null,visited:[],bonus:false});
 const int=(x,n=0)=>Number.isSafeInteger(x)&&x>=0?x:n;
 function load(id){
  let d=fresh();
  if(!storage)return d;
  try{
   let u=JSON.parse(storage.getItem(key+id)||'null');
   if(!u)return d;
   for(let k of ['guns','ammo','cash','deals','sold','margin','rep','upgrades'])d[k]=int(u[k],d[k]);
   if(Number.isSafeInteger(u.cash))d.cash=u.cash;d.fare=int(u.fare,500);d.hunger=Number.isFinite(u.hunger)?Math.max(0,Math.min(100,u.hunger)):100;
   d.owned=Array.isArray(u.owned)?[...new Set(u.owned.filter(v=>Number.isInteger(v)&&rules.prices[v]))]:[];
   for(const num of d.owned)if(rules.isSuper(num)&&rules.paints[u.paint?.[num]])d.paint[num]=u.paint[num];
   d.warned=u.warned===true;
   // Finish 0 always belongs to you. Never wear one that is not owned.
   d.finishes=d.finishes.map((v,i)=>(int(u.finishes?.[i])&(1<<rules.skins.length)-1)|1);
   d.skins=d.skins.map((v,i)=>d.finishes[i]>>int(u.skins?.[i])&1?int(u.skins?.[i]):0);
   d.outfit=rules.outfits[int(u.outfit)]?int(u.outfit):0;
   for(let i=0;i<60;i++)if(Number.isInteger(u.previous?.[i]))d.previous[i]=u.previous[i];
   d.upgrades=Math.min(2,d.upgrades);
   d.stock=d.stock.map((v,i)=>Math.min(14,int(u.stock?.[i])));
   d.parcel=Number.isInteger(u.parcel)?u.parcel:-1;
   d.parcelPerson=Number.isInteger(u.parcelPerson)&&u.parcelPerson>=0?u.parcelPerson:null;
   d.goal=spots[u.goal]?u.goal:null;
   d.log=Array.isArray(u.log)?u.log.filter(l=>typeof l?.name==='string'&&Number.isSafeInteger(l.amount)).slice(0,24):[];
   d.visited=Array.isArray(u.visited)?u.visited.filter(i=>spots[i]&&i>0):[];
   d.bonus=u.bonus===true;
   for(let i=0;i<60;i++)if(int(u.items?.[i]))d.items[i]=u.items[i];
   if(!u.mapVersion){
    // Migrate v10 receipts once. Retired parcels can be dropped at the nearest surviving shop.
    const next=[0,1,1,2,3,1,3,0,1,12,3,1,0,4,5,6,7,8,9,10,11,0];
    d.parcel=next[d.parcel]??-1;
    const items={};for(const [k,n] of Object.entries(d.items)){
     if([0,1,3,4,13,14,15,16,17,18,19,20].includes(+k))items[next[k]]=n
    }
    d.items=items
   }
   for(let s of spots)if(s.id&&u.orders?.[s.id]){
    let a=u.orders[s.id];d.orders[s.id]={turn:int(a.turn),rest:Math.min(75,int(a.rest))}
   }
  }catch{local=false}
  return d
 }
 function select(id){
  if(!profiles.has(id))profiles.set(id,load(id));
  player=id;account=profiles.get(id);
  return account
 }
 function save(){
  if(!local||account===null)return;
  try{storage.setItem(key+player,JSON.stringify(account))}catch{local=false}
 }
 function add(name,amount){
  account.cash+=amount;
  account.log.unshift({name,amount});
  account.log.length=Math.min(24,account.log.length)
 }
 const size=()=>6+4*account.upgrades;
 const count=()=>account.stock.reduce((a,b)=>a+b,0);
 const level=()=>[0,2,5,12].filter(n=>account.rep>=n).length-1;
 const track=id=>{account.goal=spots[id]?id:null;save()};
 function buy(i,n){
  const p=products[i];
  if(!p||p.made||account.rep<p.unlock||!int(n)||count()+n>size()||account.cash<p.cost*n)return false;
  account.stock[i]+=n;add(p.name+' × '+n,-p.cost*n);
  save();return true
 }
 function request(id,now){
  if(!spots[id]||!id)return null;
  const {turn=0,rest=0}=account.orders[id]||{};
  const preferred=(id-1+turn)%3,night=now<360||now>=1110;
  const max=1+((id+turn*2)%3),bonus=night?35:0;
  const rates=products.map((p,i)=>(p.price||p.cost+plain[i])+((p.plant??i)===preferred?60:0)+bonus+((id+turn)%3)*10);
  return {preferred,max,rates,bonus,rest:Math.ceil(rest)}
 }
 function sell(id,i,n,now){
  const o=request(id,now),p=products[i];
  if(!o||!p||!int(n)||n>o.max||n>account.stock[i]||o.rest>0)return false;
  const amount=n*o.rates[i],prev=level();
  account.stock[i]-=n;account.deals++;account.sold+=n;
  account.rep++;account.margin+=amount-p.cost*n;
  if(!account.visited.includes(id))account.visited.push(id);
  account.orders[id]={turn:(account.orders[id]?.turn||0)+1,rest:75};
  add(spots[id].name+' • '+p.name+' × '+n,amount);
  let prize=0;
  if(account.visited.length>=spots.length-1&&!account.bonus){
   prize=1500;account.bonus=true;add('All seven contacts',prize)
  }
  if(account.goal===id)account.goal=null;
  save();
  return {amount,prize,rank:level()>prev?ranks[level()]:'',gain:amount-p.cost*n}
 }
 // A phone order: the server names the price, the packs are already out of the bag.
 function deliver(name,i,n,amount){
  const prev=level();account.deals++;account.sold+=n;account.rep++;account.margin+=amount-products[i].cost*n;
  add(name+' • '+products[i].name+' × '+n,amount);save();return level()>prev?ranks[level()]:''
 }
 function tick(minutes){
  if(minutes<=0)return;
  for(let d of profiles.values())for(let a of Object.values(d.orders))if(a.rest)a.rest=Math.max(0,a.rest-minutes)
 }
 function upgrade(){
  const cost=[800,1750][account.upgrades];
  if(!cost||account.cash<cost)return false;
  account.upgrades++;add('Bag upgrade',-cost);save();return true
 }
 function shop(item,i){
  if(account.cash<item.price)return false;
  add(item.item,-item.price);account.items[i]=(account.items[i]||0)+1;save();return true
 }
 const rules=typeof module!=='undefined'?require('./rules.js'):valleyRules;
 function eat(i,shops){
  if(!account.items[i]||!rules.food(shops[i]?.item))return false;
  if(!--account.items[i])delete account.items[i];save();return true
 }
 function acquire(id){
  const gun=rules.guns[id-1],cost=gun?gun.cost:120;
  if(account.cash<cost||(!gun&&id!==0)||gun&&(account.guns&id))return false;
  if(gun)account.guns|=id;account.ammo+=gun?24:16;
  add(gun?.name||'16 rounds',-cost);save();return true
 }
 // The storeroom gives everything away. Ammunition is topped up, not piled up.
 function donate(id){
  if(id&&!rules.guns[id-1])return false;
  if(id)account.guns|=id;
  account.ammo=Math.max(account.ammo,id?60:120);save();return true
 }
 function skin(id,n,take=false){
  if(!rules.guns[id-1]||!rules.skins[n]||!take&&!(account.finishes[id-1]>>n&1))return false;
  account.finishes[id-1]|=1<<n;account.skins[id-1]=n;save();return true
 }
 // Car skins come free with the car.
 function respray(num,n){
  if(!rules.isSuper(num)||!account.owned.includes(num)||!rules.paints[n])return false;
  account.paint[num]=n;save();return true
 }
 function fire(id){
  if(!rules.guns[id-1]||!(account.guns&id)||account.ammo<=0)return false;
  account.ammo--;save();return true
 }
 function courier(index,fare=500,person=null){
  if(account.parcel===-1){account.parcel=index;account.parcelPerson=person;account.fare=fare;account.goal=null}
  else if(account.parcel===index){account.parcel=-1;account.parcelPerson=null;add('Parcel delivered',account.fare)}
  else return false;
  save();return true
 }
 function restore(a){
  const safe=makeWallet({getItem:()=>JSON.stringify(a)},spots).select('safe');
  Object.assign(account,safe);save()
 }
 return {restore,charge(name,n){add(name,n);save()},eat,acquire,donate,skin,respray,fire,select,save,track,products,ranks,level,size,count,buy,sell,deliver,tick,upgrade,request,shop,courier,get data(){return account},get local(){return local}}
}

// Build a road graph from the same curves that the tyres use.
function bayNavigation(routes){
 const nodes=[],bins=new Map(),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function link(u,v){const w=dist(u,v);u.next.push([v,w]);v.next.push([u,w])}
 for(const path of routes){
  let prev;
  for(let k=0;k<path.length;k++){
   const a=path[k],u={x:a.x,z:a.z,next:[]},i=Math.floor(a.x/5),j=Math.floor(a.z/5);
   if(prev)link(prev,u);
   for(let x=i-1;x<=i+1;x++)for(let y=j-1;y<=j+1;y++)for(const v of bins.get(x*500+y)||[])if(v.path!==path&&dist(u,v)<2.15)link(u,v);
   u.path=path;nodes.push(u);prev=u;
   const b=i*500+j;if(!bins.has(b))bins.set(b,[]);bins.get(b).push(u)
  }
 }
 function nearest(a){
  let best,score=Infinity;
  for(let u of nodes){
   const d=(a.x-u.x)**2+(a.z-u.z)**2;
   if(d<score){score=d;best=u}
  }
  return best
 }
 let last;
 return function route(start,goal){
  if(!goal)return [];
  if(last!==goal){
   last=goal;const end=nearest(goal);
   for(const v of nodes){v.cost=Infinity;v.parent=null;v.mark=false}
   let queue=[end];end.cost=0;
   while(queue.length){
    let i=0;for(let j=1;j<queue.length;j++)if(queue[j].cost<queue[i].cost)i=j;
    let u=queue[i];queue[i]=queue.at(-1);queue.pop();
    if(u.mark)continue;u.mark=true;
    for(let [v,w] of u.next)if(!v.mark&&u.cost+w<v.cost){v.cost=u.cost+w;v.parent=u;queue.push(v)}
   }
  }
  const simple=[{x:start.x,z:start.z},goal];
  if(dist(start,goal)<12)return simple;
  let at=nearest(start);
  if(!Number.isFinite(at.cost))return simple;
  const line=[simple[0]];
  while(at){line.push({x:at.x,z:at.z});at=at.parent}
  line.push(goal);return line
 }
}
if(typeof module!=='undefined')module.exports={makeWallet,bayNavigation};
