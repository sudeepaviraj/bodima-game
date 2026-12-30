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
  ['Gajaba W16',36.2,-29.9,Math.PI,0xc8141c],
  ['Bodima van',40.8,15,0,0x2f8f8a]
 ],
 // Supercars are 18 to 24. The van belongs to everyone, once the bodima buys it.
 supers:18,van:25,isSuper:num=>num>=18&&num<25,
 // Top speed and pull, in metres per second.
 tune:{18:[38,8.5],19:[41,9.3],20:[43,9.6],21:[46,10.4],22:[48,11.2],23:[51,12.2],24:[55,12.8],25:[27,5.5]},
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
 fine:num=>valleyRules.tow.fines[valleyRules.isSuper(num)?'super':valleyRules.kind(num)],
 // Everything that can be sold: the three plants, then each plant mixed with each
 // ingredient, in order. All invented for this game.
 packs:['Moon Mint','Sun Drop','Orchid','Night Cinnamon','Moon Honey','Silver Tide','Ember Drop','Golden Kithul','Sea Sun','Spiced Orchid','Velvet Orchid','Pearl Orchid'],
 hues:[0x6ae4b6,0xffbc63,0xd8a4ff,0x9c6b4a,0xe8d27a,0xbfe3ee,0xe8623a,0xf2a516,0xffe08a,0xa8467e,0x7a3fc4,0xf0d9ff],
 // Added to the plain price of a pack, by plant and ingredient.
 extra:[[90,60,140],[70,160,110],[120,210,170]],
 ingredients:[{name:'Cinnamon',cost:40},{name:'Kithul honey',cost:70},{name:'Lagoon salt',cost:55}],
 // The mixing cabinet takes up to eight at once, with one ingredient for every two.
 mixing:{most:8,time:90000,stir:12000,rest:2500},pouch:15,shelf:60,
 blend:(plant,add)=>3+plant*3+add,
 mixed(m,now){const passed=Math.min(this.mixing.time,Math.max(0,now-m.at)+m.cut);return {part:passed/this.mixing.time,done:passed>=this.mixing.time,left:this.mixing.time-passed}},
 // ---- Phone orders. Times are real milliseconds; people are known by position.
 places:[['Bus stop',30.8,-16.2],['Grocery 01',10.3,-16.2],['Temple gate',49.8,-16.2],['Book Shop',-36.1,-16.3],['Maamage Kade',-19.7,-16.2],['Playground',13,-28],
  ['Lantern Market',-10,343],['Lake Gardens',2.5,-345.4],['Palm Fair',348.6,-15.4],['Firefly Bay',330.9,237.5],['Hill Temple',-348.5,-14.8],['Campus',-177.9,-223.4],
  ['Tea cafe',253,101],['Thattayage Kade',88,-322],['Kiri Kade',-162,-115],['Ruby Cinema',2497.3,-47.3],['Union Plaza',2440,-10],['City Cafe',2383.8,-47]],
 // The first four know you already. The rest hear about you from happy regulars.
 customers:[
  {name:'Nethmi',likes:0,places:[0,1,5,12]},
  {name:'Pasan',likes:0,places:[3,4,1,11]},
  {name:'Dilki',likes:1,places:[2,0,6,8]},
  {name:'Supun',likes:0,places:[4,5,9,14]},
  {name:'Kavindi',likes:1,places:[1,8,13,12]},
  {name:'Roshan',likes:2,places:[2,10,7,3]},
  {name:'Amaya',likes:1,places:[9,6,8,12]},
  {name:'Lahiru',likes:0,places:[11,14,13,7]},
  {name:'Ishara',likes:2,places:[15,17,6,2]},
  {name:'Tharu',likes:2,places:[16,15,10,9]},
  {name:'Minoli',likes:1,places:[17,16,12,8]},
  {name:'Sahan',likes:2,places:[16,17,7,13]}],
 phone:{first:4,most:3,start:40000,every:[70000,120000],ring:75000,lead:100000,stay:150000,pace:90,reach:2.6,away:15000,missed:2,top:12,grown:[0,2,6]},
 // Metres from the workshop, and how much a customer trusts you: new, regular, best.
 far(place){const [,x,z]=this.places[place];return Math.hypot(x-this.workshop.x,z-this.workshop.z)},
 trust:['New','Regular','Best customer'],regular:love=>love>=8?2:love>=3?1:0,
 base:i=>i<3?i:Math.floor((i-3)/3),
 // What buyers pay for one plain pack in the street, and what an order pays for one.
 street(i){const p=this.base(i);return [260,440,665][p]+(i<3?0:this.extra[p][(i-3)%3])},
 offer(i,place,level){return Math.round(this.street(i)*(1.2+.1*level+Math.min(.6,this.far(place)/4000))/10)*10},
 // ---- People to hire. Need is how many phone orders the bodima has delivered.
 staff:[
  {name:'Siripala',job:'grow',title:'Grower',fee:3000,share:.15,need:0},
  {name:'Kumari',job:'pack',title:'Packer',fee:2500,share:.08,need:0},
  {name:'Chooty',job:'sell',title:'Dealer',fee:4000,share:.25,rate:1,need:3,at:['Main Road',23.5,-16.2]},
  {name:'Rosa',job:'sell',title:'Dealer',fee:9000,share:.25,rate:1.1,need:10,at:['Lantern Market',14.5,343]},
  {name:'Banda',job:'sell',title:'Dealer',fee:18000,share:.3,rate:1.4,need:25,at:['Palm City',2404,-47]},
  {name:'Sirima',job:'wash',title:'Laundry keeper',fee:6000,share:.05,need:0,at:['Sudu Laundry',-50,-21.2]}],
 washer:5,
 crewing:{grow:7000,pack:6000,wash:9000,purse:10000,sell:[45000,75000],report:300000,keep:4,keeps:[0,2,4,8,12]},
 // ---- Police heat, from 0 to 100. It cools by one every `cool` milliseconds, and
 // twice as fast once nothing has been sold for a while.
 law:{names:['Calm','Noticed','Watched','Hot'],steps:[25,50,75],cool:10000,quiet:120000,street:[2,1.2],order:[1,.8],dealer:.8,
  sight:[32,45,65,90],plain:[0,0,.12,.3],risk:[0,0,.08,.16],held:300000,bail:2000,arrest:15,
  fee:2500,help:30,rest:300000,raid:85,calm:60,warning:100000,drive:15000,leave:30000,after:35,clean:15},
 heated:v=>valleyRules.law.steps.filter(n=>v>=n).length,
 // ---- Growth. Cash goes through the laundry and comes out clean; only clean money
 // buys the van, the warehouse, the corners and the house.
 big:{
  laundry:{name:'Sudu Laundry',x:-52,z:-22.5,w:9,d:7,price:20000,machines:3,most:6,machine:4000,load:5000,least:500,time:180000,keep:.9},
  van:{price:20000,hold:60,near:18},
  store:{name:'Warehouse',x:2500,z:-151,w:14,d:10,price:45000,hold:300},
  corners:[{name:'Studio Corner',x:2400,z:-36,price:10000,rate:1.5,seller:'Podi'},{name:'Cinema Street',x:2474,z:-36,price:15000,rate:1.6,seller:'Nadee'},{name:'Vista Park',x:2480.7,z:9.9,price:22000,rate:1.7,seller:'Chamara'},
   {name:'Library Steps',x:2540.7,z:9.9,price:30000,rate:1.8,seller:'Iresha'},{name:'Serendib Row',x:2534.6,z:-86.1,price:40000,rate:2,seller:'Malli'}],
  sell:[50000,80000],share:.3,heat:.5,samples:10,trouble:[420000,600000],answer:240000,debt:200000},
 cornerPrice:(i,lost)=>valleyRules.big.corners[i].price/(lost.includes(i)?2:1),
 story:[
  ['The letter','Rent the workshop','Seela Nanda lost the papers of the boarding house to the Harbour Mudalali. He wants Rs 200,000 in clean money, or everyone is out.'],
  ['First batch','Pack your first goods','The landlord asks no questions. Grow something, pack it, and keep the lights low.'],
  ['The phone rings','Deliver 3 phone orders','People are talking about you. The good kind of talking, so far.'],
  ['More hands','Hire 2 helpers','You cannot water, pack and sell all at once. Siripala and Kumari need work.'],
  ['Clean hands','Wash Rs 10,000','The Mudalali will not take cash that smells of the bay. The laundry on Main Road is for sale.'],
  ['Wheels','Buy the van','The valley is too small to save the house. The money is in Palm City, and it is a long walk.'],
  ['The city','Buy the warehouse','A quiet building on the south road. No sign, no questions, and room for 300 packs.'],
  ['Corners','Hold 3 street corners','Every corner in the city pays the Mudalali. Take three, and he will have to listen.'],
  ['The debt','Pay Rs 200,000 in clean money','He listens now. Pay him what Seela Nanda owes, and the papers come home.'],
  ['Home','The boarding house is yours','Seela Nanda put the papers in the rice tin and cooked for everybody. Nobody has to leave. The lights stay on tonight.']],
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
