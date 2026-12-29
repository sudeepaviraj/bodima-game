"use strict";
const valleyRules={
 bikes:[
  ['Lagoon',-1.8,-1.91,0,0x276abe],['Pearl',-.6,-1.91,0,0xf5eddf],
  ['Carbon',.6,-1.91,0,0x394055],['Chilli',1.8,-1.91,0,0xd63326],
  ['Campus',-176.9,-209,0,0x48ad74],['Bay',336,237.5,1.55,0xff9856],
  ['Lantern',11.6,333.5,-1.6,0xd25b9e],['Metro',2343,-38,-Math.PI/4,0x35c9dc],
  ['Bajaj • Green',4.3,-5,-Math.PI/4,0x31a266],['Bajaj • Red',-176,-227,0,0xdd4336],['Bajaj • Gold',2345,-38,0,0xf7af38],
  ...['Surf','Mint','Cloud','Jet','Amber'].map((name,j)=>[name,8.55,1.9+j*2.5,Math.PI/8,[0x347fbe,0x4fb395,0xe7dcca,0x394453,0xffaf41][j]]),
  ['Ceylon GT',34,-6.75,0,0xc33e37],['Pearl Touring',37,-5.4,0,0x99cacc],
  // Supercars, parked nose to the aisle in the showroom.
  ['Ravana GT',29.3,-23.1,-Math.PI/2,0x1c4fc4],['Raksha GT-R',43.1,-23.1,Math.PI/2,0xb9c0c6],
  ['Sigiri V12',29.3,-26.3,-Math.PI/2,0xf2b414],['Yaka V12',43.1,-26.3,Math.PI/2,0x2f8f3a],
  ['Kaputa Carbon',29.3,-29.5,-Math.PI/2,0x24262b],['Monara P-One',43.1,-29.5,Math.PI/2,0xff6a13],
  ['Gajaba W16',36.2,-29.9,Math.PI,0xc8141c]
 ],
 supers:18,
 // Top speed and pull, in metres per second.
 tune:{18:[38,8.5],19:[41,9.3],20:[43,9.6],21:[46,10.4],22:[48,11.2],23:[51,12.2],24:[55,12.8]},
 // Car skins: name, main colour and trim. Drawn by paintwork() in realism.js, in this order.
 paints:[['Factory',0x808890,0x1c1d22],['Midnight purple',0x3b1a78,0x1f8f9c],['Racing stripes',0x1746b8,0xf4f4ee],['Carbon & gold',0x1d1f23,0xe0a63a],['Batik',0x1d3a78,0xf0dfb8],['Three-wheeler',0x178a4a,0xffc928],['Raksha flame',0x17120f,0xff6a14],['Liquid chrome',0xc9d2da,0x59636c],['Lagoon pearl',0x139a9c,0xf0a8cf]],
 kind:num=>num>=16?'car':num>=8&&num<=10?'tuk':'bike',
 seats:num=>num>=8&&num<=10?3:1,
 prices:{16:185000,17:250000,18:450000,19:580000,20:640000,21:790000,22:950000,23:1200000,24:1500000},
 canDrive(slot,num,owned=[]){return Number.isInteger(num)&&!!this.bikes[num]&&(this.kind(num)!=='car'||owned.includes(num))},
 pumps:[[18,-6],[1200,24],[2341,-33]],
 atPump:v=>valleyRules.pumps.some(([x,z])=>Math.hypot(v.x-x,v.z-z)<6),
 dealer:{name:'Valley Motors',x:30,z:-5},
 showroom:{name:'Valley Supercars',x:33.2,z:-31.2},
 stops:[['Boarding',6.5,-5],['Temple',51,-12],['Lake Gardens',0,-342],['Lantern Market',5,338],['Campus',-181,-217],['Palm Fair',352,-12],['Firefly Bay',330,234],['Palm City',2350,-42],['Hill Temple',-345,-12]].map(([name,x,z],id)=>({name,x,z,id})),
 // A vehicle left on or beside a road is towed once nobody has been near it for a
 // while. Times are in milliseconds; slots are bays in the police yard.
 tow:{wait:120000,near:28,ride:38000,back:360000,fines:{bike:800,tuk:1500,car:5000,super:15000},
  slots:[...[2443.5,2446.1,2448.7,2451.3,2457,2459.6,2462.2].map(x=>[x,-99.3,Math.PI]),...Array.from({length:9},(_,i)=>[2442.5+i*2.6,-129.4,0])]},
 fine:num=>valleyRules.tow.fines[num>=valleyRules.supers?'super':valleyRules.kind(num)],
 packs:['Moon Mint','Sun Drop','Orchid'],
 crewNames:['Boarding Boys','Night Shift','Kottu Kings','Palm Valley Co','Three Wheel Mafia','Lagoon Crew','Temple Road Traders','Midnight Kade'],
 // The first workshop: rooms are rented by the game day, which lasts 22 minutes.
 workshop:{name:'Workshop',x:31.5,z:9.7,reach:9.5,door:[36.4,9.7],price:10000,rent:1500,day:1320000,grace:3,room:60,pots:3,most:6,pot:2500},
 // Growing, in the order of the packs. Times are real minutes of watered growth; a
 // plant without water waits, and one that never went dry for long gives an extra pack.
 strains:[{seed:120,minutes:6,yield:3},{seed:220,minutes:9,yield:3},{seed:340,minutes:14,yield:3}],
 water:240000,patience:60000,
 // Where a plant is now, worked out from when it was last touched. The server and
 // every player use the same sum, so nothing needs sending while it grows.
 plant(pot,now){
  if(!pot)return null;
  const need=this.strains[pot.kind].minutes*60000,passed=Math.max(0,now-pot.at),wet=Math.min(passed,pot.water,need-pot.grown),grown=pot.grown+wet,ripe=grown>=need;
  return {grown,need,part:grown/need,ripe,water:ripe?pot.water-wet:Math.max(0,pot.water-passed),dry:pot.dry+(ripe?0:passed-wet),left:need-grown}
 },
 harvest(pot,now){return this.strains[pot.kind].yield+(this.plant(pot,now).dry<=this.patience?1:0)},
 outfits:[['Original'],['Ocean blue',0x228ad2,0x1b2841],['Cinnamon',0xc54630,0x403838],['Lagoon',0x17977d,0xebe0bb],['Midnight',0x25213b,0x6e788e],['Saffron',0xf3aa2a,0x3b3558]],
 guns:[{name:'Comet pistol',cost:35000,damage:4,range:29,delay:.38},{name:'Solar rifle',cost:55000,damage:4,range:55,delay:.18}],
 // Weapon finishes. The drawings are in armoury.js, in the same order.
 skins:[['Factory',0x3a3f49],['Gold leaf',0xeab94e],['Batik',0x27468c],['Three-wheeler',0x1d8c4c],['Cinnamon wood',0xa65a2a],['Monsoon camo',0x546a45],['Blue sapphire',0x2f7be0],['Raksha flame',0xd83a24]],
 food:item=>/^(Kottu|Mangoes|Ice cream|Jaggery|Popcorn|Bananas|Biscuits|Milk tea|Egg roti|Milk)$/.test(item),
 respawn:30000,
 // Game time. Daylight, 5:30 AM to 6:30 PM, lasts 18 real minutes and night 4.
 time:{dawn:330,dusk:1110,day:1080,night:240,start:480},
 // Real seconds since dawn to minutes past midnight, and back.
 clockAt(seconds){
  const {dawn,dusk,day,night}=this.time,cycle=day+night,s=((seconds%cycle)+cycle)%cycle;
  return Math.floor(s<day?dawn+s*(dusk-dawn)/day:dusk+(s-day)*(1440-dusk+dawn)/night+1e-6)%1440
 },
 secondsAt(minute){
  const {dawn,dusk,day,night}=this.time,m=(((minute-dawn)%1440)+1440)%1440,light=dusk-dawn;
  return m<light?m*day/light:day+(m-light)*night/(1440-light)
 }
};
if(typeof module!=='undefined')module.exports=valleyRules;
