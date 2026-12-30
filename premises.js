'use strict';
// The police yard with its tow truck, and the crew's first workshop. High
// graphics draws the furniture and the truck from props.bin; the plain shapes
// here stand in for them until it loads, and in Performance mode.
function valleyPremises({T,MAT,rules,make,box,rod,ball,face,label,block,blocks,as,aside,tile,tint,surface,net}){
 const {PI,abs,min,max,sin,cos,hypot,atan2}=Math,M=T.Matrix4,ink=0x1c2026,steel=0x8f979d,{tow,workshop}=rules;
 const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
 const prop=(look,draw,tone)=>{const q=make(true);q.look=look;q.swap=true;q.prop=true;q.gloss=true;if(tone!==undefined)q.tint=tone;draw();return q};
 const place=(q,x,y,z,yaw=0)=>{q.matrix.makeRotationY(yaw).setPosition(x,y,z);return q};
 // ---- Police yard, on Palm City's higher ground -----------------------------
 aside(()=>{
  for(const [x,z,yaw] of tow.slots){
   const y=surface(x,z)+.075;tile(x,z);as(MAT.stone,()=>{const f=yaw?1:-1;for(const s of [-1,1])box(0xf0c23a,x+s*1.25,y,z,.08,.014,5);box(0xf0c23a,x,y,z-f*2.5,2.58,.014,.08)})
  }
  // Low posts with a chain at the back of each row, clear of the way out.
  for(const [x0,x1,z] of [[2441.9,2463.6,-102.2],[2441,2464.7,-126.4]])for(let x=x0;x<=x1+.1;x+=(x1-x0)/8){const y=surface(x,z);tile(x,z);as(MAT.metal,()=>{rod(ink,[x,y,z],[x,y+.8,z],.04,.04,8);ball(0xf2b632,x,y+.83,z,.06)});if(x<x1-.1)as(MAT.metal,()=>rod(steel,[x,y+.62,z],[x+(x1-x0)/8,y+.62,z],.014,.014,5))}
  for(const [x,z,a] of [[2446,-102.3,0],[2461,-126.2,PI]]){const y=surface(x,z);tile(x,z);for(const s of [-1,1])as(MAT.metal,()=>rod(ink,[x+s*1.7,y,z],[x+s*1.7,y+3,z],.05,.05,8));label('POLICE YARD',x,y+2.55,z+(a?-.07:.07),3.7,.86,a,'#152b52','#ffffff','TOWED VEHICLES  •  PAY FINE HERE')}
 });
 // ---- Tow truck --------------------------------------------------------------
 const trucks=Array.from({length:3},()=>{
  const body=prop('tow',()=>{
   const red=0xd9a21b;box(ink,0,.55,-.4,2,.25,5.6);box(red,0,1.45,2.15,2.1,1.5,1.7);box(0x2c3b45,0,1.75,3.02,1.8,.7,.05);box(0x2c3b45,0,1.75,2.2,2.13,.6,.9);
   box(0x3a3e43,0,.88,-1.15,2.3,.1,4.45);for(const s of [-1,1])box(red,s*1.17,.9,-1.15,.09,.2,4.45);box(0xff9d1f,0,2.3,2.2,1.2,.14,.24);
   for(const z of [1.85,-1.6])for(const s of [-1,1])rod(0x16171b,[s*.78,.44,z],[s*1.05,.44,z],.44,.44,14)
  },0xf0b21c);
  body.spin=0;body.omit=true;
  const beam=make(true);beam.glow=true;ball(0xffa022,0,0,0,.2,.12,.16,8,5,0);beam.omit=true;
  return {body,beam,from:null,path:null}
 });
 // The way from a vehicle to the police station, the same on every screen.
 const goal=net.nodes.reduce((a,b)=>hypot(b.x-2428,b.z+90)<hypot(a.x-2428,a.z+90)?b:a);
 function journey(t){
  const near=net.nearest(t.x,t.z,undefined,false),parts=[near.lane];let last=near.lane,total=near.lane.len-near.s;
  if(last.to!==goal)for(const b of net.plan(last,goal,false,()=>.4)||[]){const q=net.turn(last,b);parts.push(q,b);total+=q.len+b.len;last=b;if(total>520)break}
  return {len:total,at(d){d+=near.s;let i=0;while(i<parts.length-1&&d>parts[i].len){d-=parts[i].len;i++}return net.along(parts[i],min(d,parts[i].len))}}
 }
 // Where a towed vehicle is drawn: loading, riding on the bed, then in the yard.
 function carry(fleet,time){
  for(const t of trucks)t.used=false;
  for(const v of fleet){
   v.riding=null;if(!v.towed)continue;const age=time-v.towedAt;if(!(age>=0&&age<tow.ride/1000))continue;
   const truck=trucks.find(t=>t.from===v.towed.at)||trucks.find(t=>!t.used&&!t.from)||trucks.find(t=>!t.used);if(!truck)continue;
   if(truck.from!==v.towed.at){truck.from=v.towed.at;truck.path=journey(v.towed);truck.gone=0}
   truck.used=true;
   const run=max(0,age-6),d=min(truck.path.len,run<5?run*run*1.3:32.5+(run-5)*13),p=truck.path.at(d),y=surface(p.x,p.z),lift=smooth((age-1)/4);
   place(truck.body,p.x,y,p.z,p.h);truck.body.spin+=(d-truck.gone)/.45;truck.gone=d;
   place(truck.beam,p.x+2.2*sin(p.h),y+2.42,p.z+2.2*cos(p.h));truck.beam.flash=time*7%2<1;
   const cx=p.x-1.15*sin(p.h),cz=p.z-1.15*cos(p.h),turn=atan2(sin(p.h+PI-v.towed.yaw),cos(p.h+PI-v.towed.yaw));
   v.riding={x:v.towed.x+(cx-v.towed.x)*lift,z:v.towed.z+(cz-v.towed.z)*lift,y:y+.93*smooth((age-1)/2.2),yaw:v.towed.yaw+turn*lift}
  }
  for(const t of trucks){if(!t.used)t.from=null;t.body.omit=!t.used;t.beam.omit=!t.used||!t.beam.flash}
 }
 // ---- Workshop ---------------------------------------------------------------
 const L=26.6,R=36.4,N=6,B=13.4,H=3.2,cx=(L+R)/2,cz=(N+B)/2,w=R-L,d=B-N,DZ=workshop.door[1],DW=3,lime=0xd9d3c3;
 let door,gate,open=0;const at={safe:{x:34.5,z:11.7},rack:{x:28.4,z:9.7},bench:{x:29.6,z:7.7},door:{x:R+1.1,z:DZ},barrel:{x:34.5,z:7.5},cabinet:{x:32.5,z:7.75}};
 // Pots stand in two rows under the lights, with room to walk all round.
 const beds=[[30.2,9.05],[31.5,9.05],[32.8,9.05],[30.2,10.55],[31.5,10.55],[32.8,10.55]];
 aside(()=>{
  tile(cx,cz);
  as(MAT.stone,()=>box(0x6f716f,cx,.02,cz,w+.5,.05,d+.5));
  as(MAT.plaster,()=>{
   box(lime,cx,H/2,N-.1,w+.4,H,.2);box(lime,cx,H/2,B+.1,w+.4,H,.2);box(lime,L-.1,H/2,cz,.2,H,d);
   const a=DZ-DW/2-N,b=B-DZ-DW/2;box(lime,R+.1,H/2,N+a/2,.2,H,a);box(lime,R+.1,H/2,B-b/2,.2,H,b);box(lime,R+.1,H-.2,DZ,.2,.4,DW)
  });
  block(cx,N-.1,w+.4,.2,H);block(cx,B+.1,w+.4,.2,H);block(L-.1,cz,.2,d,H);
  {const a=DZ-DW/2-N,b=B-DZ-DW/2;block(R+.1,N+a/2,.2,a,H);block(R+.1,B-b/2,.2,b,H)}
  // A tin roof on timber, high windows and a gutter.
  as(MAT.shutter,()=>box(0x7f8a8c,cx,H+.13,cz,w+1,.1,d+1));as(MAT.metal,()=>box(ink,R+.55,H+.02,cz,.1,.12,d+1));
  as(MAT.beam,()=>{for(let i=0;i<5;i++)box(0x5a3b24,L+1+i*(w-2)/4,H-.02,cz,.12,.2,d)});
  for(const x of [29,34]){as(MAT.glass,()=>box(0x3b5058,x,2.45,B+.21,1.5,.5,.02));as(MAT.metal,()=>{for(let i=-2;i<3;i++)box(ink,x+i*.3,2.45,B+.23,.03,.54,.03)})}
  for(const x of [29.6,33.4]){const g=make(false,false,60);g.glow=true;box(0xfff0d6,x,H-.16,cz,.14,.05,2.4);tile(cx,cz)}
  label('WORKSHOP',R+.23,H-.21,DZ,2.6,.35,PI/2,'#2b2f33','#ffcf70');
  door=make(true);door.gloss=true;as(MAT.shutter,()=>box(0x4d6a72,0,1.4,0,.08,2.8,DW));as(MAT.metal,()=>{for(let i=0;i<13;i++)box(0x5d7d86,.045,.12+i*.22,0,.02,.05,DW);box(ink,.06,.9,1.1,.04,.12,.3)});
  block(R+.1,DZ,.3,DW,2.8);gate=blocks.at(-1)
 });
 // Furniture. Solid pieces block the way; small things sit on top of them.
 const wood=0x8b5e34,brown=0xb08455,solid=(x,z,a,b,h)=>block(x,z,a,b,h);
 const still=[],fill=[];
 const bench=()=>{box(wood,0,.86,0,2.4,.1,.68);for(const x of [-1.1,1.1])for(const z of [-.25,.25])box(0x6f4a28,x,.42,z,.1,.84,.1);box(0x453a35,-.2,1.6,-.32,1.2,1,.03);box(0xb3261e,-.35,.4,0,.7,.7,.5)};
 const cabinet=()=>{box(0xc9ccca,0,1.35,-.1,1.3,1.35,.75);box(0x35474c,0,1.05,.3,1.1,.5,.03);for(const x of [-.58,.58])for(const z of [-.4,.35])box(steel,x,.36,z,.06,.72,.06)};
 const shelf=()=>{for(const y of [.47,.94,1.4,1.86])box(0x5a4336,0,y,0,1.4,.05,.5);for(const x of [-.68,.68])for(const z of [-.23,.23])box(0x4a382e,x,.95,z,.05,1.9,.05)};
 const rack=()=>{for(const y of [.08,.86,1.58])box(0xc79a4a,0,y,0,2.8,.05,.72);for(const x of [-1.38,-.46,.46,1.38])for(const z of [-.34,.34])box(0x2f57a8,x,1.2,z,.06,2.4,.06)};
 const safe=()=>{box(0x24272b,0,.68,0,.78,1.1,.9);box(steel,.1,.72,.47,.09,.09,.05);for(const x of [-.3,.3])for(const z of [-.35,.35])box(0x111317,x,.07,z,.1,.14,.1)};
 const boxes=()=>{box(brown,-.35,.14,.2,.5,.29,.45);box(0xa57a4c,.3,.14,.1,.5,.29,.45);box(0xba8d5d,-.02,.42,.12,.45,.28,.36)};
 const barrels=()=>{rod(0x7e6a62,[-.36,0,0],[-.36,.94,0],.3,.3,14);rod(0x86736a,[.36,.31,-.45],[.36,.31,.47],.3,.3,14)};
 const jar=()=>{rod(0xc9d6cf,[0,0,0],[0,.16,0],.07,.07,10);rod(0x9a7b4b,[0,.16,0],[0,.2,0],.08,.07,10)};
 const items=()=>box(0xb9bdc2,0,.1,0,.54,.2,.44),bag=()=>box(0x4d5330,0,.15,0,.95,.28,.34),phone=()=>box(0x15181d,0,.008,0,.06,.014,.13);
 const put=(list,look,draw,...pose)=>{const q=place(prop(look,draw),...pose);list.push(q);return q};
 aside(()=>{
  put(still,'bench',bench,29.6,.045,6.48,0);solid(29.6,6.45,2.5,.75,1);
  put(still,'cabinet',cabinet,32.5,.045,6.62,0);solid(32.5,6.6,1.4,1.05,2);
  put(still,'rack',rack,27.05,.045,9.7,PI/2);solid(27.05,9.7,.8,2.9,2.4);
  for(const x of [29.1,30.7])put(still,'shelf',shelf,x,.045,13.08,PI);solid(29.9,13.08,3.1,.6,1.9);
  put(still,'safe',safe,34.5,.045,12.8,PI);solid(34.5,12.8,.85,1.05,1.25);
  put(still,'barrels',barrels,35.4,.045,6.7,.4);solid(35.4,6.7,1.2,.95,.95);
  put(still,'phone',phone,30.25,.96,6.62,.5);put(still,'bag',bag,32.6,.045,12.9,.15);
  // Stock fills the rack box by box, then the jars; money shows on the safe.
  for(const [y,z] of [[.13,8.75],[.13,9.7],[.13,10.65],[.905,8.75],[.905,9.7],[.905,10.65]])put(fill,'boxes',boxes,27.05,y,z,PI/2);
  for(let i=0;i<8;i++)put(fill,'jar',jar,28.62+(i%4)*.32+(i>3?1.6:0),i>3?.99:1.45,13.02,i)
 });
 // ---- The garden. Three plants made for this game, one for each product.
 const green=[0x3f8a68,0x7c942f,0x2f6b3b],petal=[0xcfe8ff,0xffb52a,0xb064dd],garden=[],lamps=[],drops=[];let pour=-9,poured=0;
 aside(()=>{
  for(const [i,[x,z]] of beds.entries()){
   const pot=place(prop('pot',()=>{rod(0xb05a33,[0,0,0],[0,.35,0],.15,.215,14);rod(0x3a281a,[0,.32,0],[0,.335,0],.19,.19,12)}),x,.056,z,i),plant=prop('plant0',()=>{for(let k=0;k<9;k++)ball(green[k%3],.16*cos(k*2.4)*(k%3)/2,.16+.05*k,.16*sin(k*2.4)*(k%3)/2,.13,.1,.13)});
   const blooms=petal.map((c,k)=>prop('bloom'+k,()=>{for(let j=0;j<7;j++)ball(c,.17*cos(j*2.4),.48+.03*j,.17*sin(j*2.4),.045)}));
   block(x,z,.5,.5,1);garden.push({pot,plant,blooms,solid:blocks.at(-1)});for(const q of [pot,plant,...blooms])q.omit=true
  }
  for(const x of [30.2,31.5,32.8]){
   lamps.push(place(prop('light',()=>{box(0x1c1f24,0,.05,0,1.25,.05,.42);box(0xffd9f2,0,.02,0,1.15,.01,.34)}),x,1.95,9.8,PI/2));
   tile(cx,cz);as(MAT.metal,()=>rod(ink,[x,2.36,9.8],[x,H-.1,9.8],.008,.008,5))
  }
  put(still,'seeds',()=>box(0x7a5430,0,.04,0,.5,.08,.3),28.98,.945,6.62,.12);
  for(let i=0;i<10;i++){const q=make(true);q.gloss=true;ball(0x9fd4e8,0,0,0,.012,.02,.012,6,4,0);q.omit=true;drops.push(q)}
 });
 const can=place(prop('can',()=>{rod(0x2f8f6a,[0,0,0],[0,.18,0],.1,.09,14);rod(0x267457,[.08,.05,0],[.25,.21,0],.016,.011,6)}),34.35,.045,7.35,-.9);
 // ---- Mixing bowl, ingredient tins, and a pouch on the rack for what is packed.
 const pouches=[],worktop=.752;let bowl;
 aside(()=>{
  bowl=prop('bowl',()=>{rod(0xc3c9cd,[0,0,0],[0,.17,0],.09,.21,16);rod(0xe9dcc0,[0,.12,0],[0,.13,0],.17,.17,14);rod(0xb98550,[.05,.1,.02],[.17,.41,.08],.011,.011,6)});
  for(const [i,c] of [0x8a4b2a,0xe0a52a,0xdfeef2].entries())place(prop('tin',()=>rod(c,[0,0,0],[0,.115,0],.046,.046,12),c),32.02,worktop,6.52+i*.13,PI/2-.2*i);
  for(let i=0;i<14;i++)pouches.push(place(prop('pouch',()=>box(0xe6ded0,0,.08,0,.1,.16,.05)),27.12,1.655,8.6+i*.17,PI/2+.12*sin(i*2.3)))
 });
 const blend=(a,b,f)=>[16,8,0].reduce((v,s)=>v|Math.round((a>>s&255)+((b>>s&255)-(a>>s&255))*f)<<s,0);
 function craft(w,stock,now,time,far){
  const m=w?.mixer;bowl.omit=far||!m;
  if(m){const q=rules.mixed(m,now),f=Math.round(q.part*8)/8;bowl.tint=blend(rules.hues[m.plant],rules.hues[rules.blend(m.plant,m.add)],f);place(bowl,32.55,worktop,6.62,q.done?.6:time*2.6)}
  let i=0;stock.forEach((n,k)=>{for(let j=0;j<Math.ceil(n/4)&&i<pouches.length;j++){pouches[i].tint=rules.hues[k];pouches[i++].omit=far}});for(;i<pouches.length;i++)pouches[i].omit=true
 }
 const grow=new M(),tall=new M();
 function tend(pots,now,time,far){
  garden.forEach((g,i)=>{
   const [x,z]=beds[i],mine=i<pots.length,p=mine?rules.plant(pots[i],now):null,show=mine&&!far;g.solid.open=!mine;g.pot.omit=!show;g.plant.omit=!show||!p;
   g.blooms.forEach((q,k)=>q.omit=!show||!p||k!==pots[i].kind||p.part<.7);if(!show||!p)return;
   // Leaves hang a little when the soil is dry.
   const kind=pots[i].kind,s=.13+.87*smooth(.12+.88*p.part),sag=p.water>0||p.ripe?1:.84;g.plant.look='plant'+kind;
   grow.makeRotationY(i*1.7+.4+.012*sin(time*1.3+i));g.plant.matrix.copy(grow).multiply(tall.makeScale(s*(2-sag),s*sag,s*(2-sag))).setPosition(x,.368,z);
   const f=s*(.74+.26*smooth((p.part-.7)/.3));g.blooms[kind].matrix.copy(grow).multiply(tall.makeScale(f,f*sag,f)).setPosition(x,.368,z)
  });
  const age=time-pour,[x,z]=beds[poured];drops.forEach((q,k)=>{const f=(age*2.4+k*.1)%1;q.omit=far||age<0||age>1.1;if(!q.omit)q.matrix.makeTranslation(x+.07*sin(k*2.4),1.05-f*.66,z+.07*cos(k*2.4))})
 }
 for(let i=0;i<6;i++)fill[i].size=.62;
 const cash=place(prop('case',items),34.5,1.28,12.8,PI-.2);
 const inside=(x,z)=>x>L&&x<R+.2&&z>N&&z<B;
 let hired=false,shut=true,clock=0;
 function update(time,control,now){
  const dt=min(.1,max(0,time-clock));clock=time;const mine=control.crew?.mine,job=mine?.workshop;hired=!!job;shut=!job||job.owed>=workshop.grace;
  // Opens for the crew when they walk up, and never closes on anyone.
  const near=[control,...(control.peers?.values()||[])].filter(a=>a&&Number.isFinite(a.x)),wide=near.some(a=>abs(a.z-DZ)<2.2&&abs(a.x-R)<(a===control?2.6:1.2));
  // The police open it themselves.
  const search=control.crew?.heat?.raid,searched=!!search&&now>search.at-3500&&now<search.at+18500;
  const want=near.some(a=>abs(a.x-R)<.7&&abs(a.z-DZ)<DW/2)||wide&&(!shut||inside(control.x,control.z))||searched?1:0;
  open+=max(-dt*1.1,min(dt*1.1,want-open));gate.open=open>.75;
  door.matrix.makeScale(1,max(.04,1-open*.96),1).setPosition(R+.1,2.8*open*.96,DZ);
  const n=mine&&hired?mine.stock.reduce((a,b)=>a+b,0):0,far=hypot(control.x-cx,control.z-cz)>60;
  still.forEach(q=>q.omit=far||!hired&&!inside(control.x,control.z)&&q.look==='bag');
  // Boxes for packs, jars for what still waits to be packed.
  const raw=hired?(job.loose||[]).reduce((a,b)=>a+b,0):0;fill.forEach((q,i)=>q.omit=far||(i<6?n<=i*8:raw<=(i-6)*4));craft(hired?job:null,n?mine.stock:[],now,time,far);cash.omit=far||!(mine?.money>0&&hired);can.omit=far||control.can>0;
  lamps.forEach(q=>q.omit=far||!hired);tend(hired&&job.pots||[],now,time,far)
 }
 return {carry,update,inside,at,trucks,beds,garden,water(i,time){poured=i;pour=time},get hired(){return hired},get shut(){return shut}}
}
if(typeof module!=='undefined')module.exports=valleyPremises;
