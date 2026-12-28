"use strict";
const valleyRules={
 bikes:[
  ['Lagoon',-1.8,-1.91,0,0x276abe],['Pearl',-.6,-1.91,0,0xf5eddf],
  ['Carbon',.6,-1.91,0,0x394055],['Chilli',1.8,-1.91,0,0xd63326],
  ['Campus',-176.9,-209,0,0x48ad74],['Bay',336,237.5,1.55,0xff9856],
  ['Lantern',8.5,334.5,-1.6,0xd25b9e],['Metro',2343,-38,-Math.PI/4,0x35c9dc],
  ['Bajaj • Green',4.3,-5,-Math.PI/4,0x31a266],['Bajaj • Red',-176,-227,0,0xdd4336],['Bajaj • Gold',2345,-38,0,0xf7af38],
  ...['Surf','Mint','Cloud','Jet','Amber'].map((name,j)=>[name,8.55,1.9+j*2.5,Math.PI/8,[0x347fbe,0x4fb395,0xe7dcca,0x394453,0xffaf41][j]]),
  ['Ceylon GT',34,-6.75,0,0xc33e37],['Pearl Touring',37,-5.4,0,0x99cacc]
 ],
 kind:num=>num>=16?'car':num>=8&&num<=10?'tuk':'bike',
 seats:num=>num>=8&&num<=10?3:1,
 prices:{16:185000,17:250000},
 canDrive(slot,num,owned=[]){return Number.isInteger(num)&&!!this.bikes[num]&&(this.kind(num)!=='car'||owned.includes(num))},
 pumps:[[18,-6],[1200,24],[2341,-33]],
 atPump:v=>valleyRules.pumps.some(([x,z])=>Math.hypot(v.x-x,v.z-z)<6),
 dealer:{name:'Valley Motors',x:30,z:-5},
 stops:[['Boarding',6.5,-5],['Temple',51,-12],['Lake Gardens',0,-342],['Lantern Market',5,338],['Campus',-181,-217],['Palm Fair',352,-12],['Firefly Bay',330,234],['Palm City',2350,-42],['Hill Temple',-345,-12]].map(([name,x,z],id)=>({name,x,z,id})),
 outfits:[['Original'],['Ocean blue',0x228ad2,0x1b2841],['Cinnamon',0xc54630,0x403838],['Lagoon',0x17977d,0xebe0bb],['Midnight',0x25213b,0x6e788e],['Saffron',0xf3aa2a,0x3b3558]],
 guns:[{name:'Comet pistol',cost:35000,damage:4,range:29,delay:.38},{name:'Solar rifle',cost:55000,damage:4,range:55,delay:.18}],
 // Weapon finishes. The drawings are in armoury.js, in the same order.
 skins:[['Factory',0x3a3f49],['Gold leaf',0xeab94e],['Batik',0x27468c],['Three-wheeler',0x1d8c4c],['Cinnamon wood',0xa65a2a],['Monsoon camo',0x546a45],['Blue sapphire',0x2f7be0],['Raksha flame',0xd83a24]],
 food:item=>/^(Kottu|Mangoes|Ice cream|Jaggery|Popcorn|Bananas|Biscuits|Milk tea|Egg roti|Milk)$/.test(item),
 respawn:30000
};
if(typeof module!=='undefined')module.exports=valleyRules;
