"use strict";
// The laundry on Main Road, the warehouse in Palm City, the shared van, and the
// people on the city's street corners. Models come from props.bin; the plain shapes
// stand in for them until it loads, and in Performance mode.
function valleyEmpire({M,MAT,rules,make,box,rod,ball,face,label,block,as,aside,tile,surface,road,person}){
 const {PI,sin,cos,abs,min,max,hypot,atan2}=Math,{big}=rules,ink=0x1c2026,steel=0x8f979d,AWAY=[0,-9999,0];
 const prop=(look,draw,tone)=>{const q=make(true);q.look=look;q.swap=true;q.prop=true;q.gloss=true;if(tone!==undefined)q.tint=tone;draw();return q};
 const place=(q,x,y,z,yaw=0)=>{q.matrix.makeRotationY(yaw).setPosition(x,y,z);return q};
 const rooms=[];
 // A plain building with an open front that faces +Z.
 function shell({x,z,w,d,h,gap,wall,roof,name,sub,sign,ground}){
  const y=surface(x,z),L=x-w/2,R=x+w/2,B=z-d/2,F=z+d/2,side=(w-gap)/2;rooms.push({L,R,B,F});tile(x,z);
  as(MAT.stone,()=>{box(ground,x,y+.02,z,w+.4,.05,d+.4);box(0x8b8d89,x,y+.015,F+.7,gap+.8,.04,1.3)});
  as(MAT.plaster,()=>{box(wall,x,y+h/2,B+.1,w,h,.2);for(const s of [-1,1]){box(wall,x+s*(w/2-.1),y+h/2,z,.2,h,d);box(wall,x+s*(w/2-side/2),y+h/2,F-.1,side,h,.2)}box(wall,x,y+h-.35,F-.1,gap,.7,.2)});
  as(MAT.shutter,()=>{box(roof,x,y+h+.08,z,w+.7,.14,d+.7);box(tone(roof,.8),x,y+h-.78,F+.02,gap+.1,.2,.24)});
  as(MAT.metal,()=>{for(const s of [-1,1])box(ink,x+s*gap/2,y+(h-.7)/2,F-.1,.07,h-.7,.24)});
  label(name,x,y+h-.4,F+.04,min(gap+1.4,5.4),.54,0,...sign,sub);
  block(x,B+.1,w,.2);for(const s of [-1,1]){block(x+s*(w/2-.1),z,.2,d);block(x+s*(w/2-side/2),F-.1,side,.2)}
  const lamps=make(false,false,70);lamps.glow=true;for(let i=0;i<2;i++)box(0xfff0d6,x+(i-.5)*w*.45,y+h-.12,z,.14,.05,d*.55);tile(x,z);
  return {y:y+.045,L,R,B,F}
 }
 const tone=(c,f)=>[16,8,0].reduce((v,s)=>v|min(255,(c>>s&255)*f)<<s,0);
 // ---- Laundry ----------------------------------------------------------------
 const wash=big.laundry,machines=[],lights=[],baskets=[];
 aside(()=>{
  const r=shell({...wash,h:3.2,gap:3.6,wall:0xdfe9ea,roof:0x2f7f86,ground:0xb9c4c4,name:'SUDU LAUNDRY',sub:'සුදු ලොන්ඩරිය',sign:['#1d6f78','#ffffff']});
  for(let i=0;i<wash.most;i++){
   const x=wash.x-3.3+i*1.02;machines.push(place(prop('washer',()=>{box(0xe9ecec,0,.43,0,.64,.86,.8);rod(0x2b3338,[0,.42,.38],[0,.42,.42],.21,.21,16);rod(0xc6cccf,[0,.42,.36],[0,.42,.415],.25,.25,16)}),x,r.y,r.B+.72));
   const on=make(true);on.glow=true;ball(0x59f2a4,0,0,0,.028,.028,.028,8,5,0);on.matrix.makeTranslation(x+.2,r.y+.93,r.B+1.02);lights.push(on)
  }
  tile(wash.x,wash.z);block(wash.x-.75,r.B+.7,6.2,.95,.95);
  as(MAT.wood,()=>{box(0x8b5e34,wash.x+3.4,r.y+.5,wash.z+.6,.6,1,2.2);box(0x6b4526,wash.x+3.4,r.y+1.03,wash.z+.6,.72,.06,2.35)});block(wash.x+3.4,wash.z+.6,.7,2.3,1.1);
  as(MAT.wood,()=>{box(0x9a6b3d,wash.x-3.95,r.y+.42,wash.z+1.5,.5,.07,2.4);for(const s of [-1,1])box(0x6b4526,wash.x-3.95,r.y+.2,wash.z+1.5+s,.42,.4,.08)});block(wash.x-3.95,wash.z+1.5,.55,2.5,.5);
  as(MAT.cloth,()=>{for(const [x,z,c] of [[-3.95,.9,0xf4f1e6],[-3.95,1.5,0x7fb6d6],[-3.95,2.1,0xe9a5a0],[3.4,0,0xf4f1e6]])for(let i=0;i<3;i++)box(tone(c,1-i*.05),wash.x+x,r.y+(x>0?1.1:.49)+i*.07,wash.z+z,.36,.065,.44)});
  label('CASH IN  •  CLEAN OUT',wash.x-.75,r.y+1.75,r.B+.22,4.6,.5,0,'#ffffff','#1d6f78')
 });
 // ---- Warehouse --------------------------------------------------------------
 const store=big.store,racks=[],crates=[];
 aside(()=>{
  const r=shell({...store,h:4.4,gap:5.4,wall:0xa9a79c,roof:0x59636a,ground:0x74777a,name:'SOUTH ROAD STORES',sub:'',sign:['#2b2f33','#ffcf70']});
  for(const x of [-4.4,-1.1,2.2])racks.push(place(prop('rack',()=>{for(const y of [.08,.86,1.58])box(0xc79a4a,0,y,0,2.8,.05,.72);for(const a of [-1.38,1.38])for(const b of [-.34,.34])box(0x2f57a8,a,1.2,b,.06,2.4,.06)}),store.x+x,r.y,r.B+.75)),block(store.x+x,r.B+.75,2.9,.8,2.4);
  for(let i=0;i<18;i++){const q=place(prop('boxes',()=>{box(0xb08455,-.35,.14,.2,.5,.29,.45);box(0xa57a4c,.3,.14,.1,.5,.29,.45);box(0xba8d5d,-.02,.42,.12,.45,.28,.36)}),store.x+[-4.4,-1.1,2.2][i%3]+(Math.floor(i/3)%2?.72:-.72),r.y+[.085,.86,1.58][Math.floor(i/6)],r.B+.75,i%2?.05:-.06);q.size=.6;crates.push(q)}
  tile(store.x,store.z);as(MAT.wood,()=>{for(const [x,z] of [[5.4,-2.6],[5.4,-1.1]]){box(0x9a6b3d,store.x+x,r.y+.07,store.z+z,1.2,.14,1.2);box(0xb08455,store.x+x,r.y+.5,store.z+z,1,.72,1)}});block(store.x+5.4,store.z-1.85,1.3,2.8,.95)
 });
 // ---- Van --------------------------------------------------------------------
 const body=prop('van',()=>{
  const c=0x808080;aside(()=>{box(c,0,1.42,-.45,2.05,1.86,3.4);box(c,0,1.05,1.75,1.9,1.1,1.05);box(c,0,1.95,1.5,1.85,.75,.7);box(0x26333a,0,1.8,1.87,1.6,.5,.06);box(ink,0,.45,0,1.9,.25,4.3);for(const z of [1.12,-1.58])for(const s of [-1,1])rod(0x16171b,[s*.7,.36,z],[s*1,.36,z],.36,.36,14)})
 },rules.bikes[rules.van][4]);body.spin=0;
 const shade=make(true);shade.shadow=true;shade.fog=false;aside(()=>face(0x929292,[-1.15,0,-2.3],[-1.15,0,2.3],[1.15,0,2.3],[1.15,0,-2.3]));
 const van=Object.assign((draw,x,z,yaw)=>{
  body.omit=shade.omit=!draw;if(!draw)return;
  const gone=(x-(body.wasX??x))*sin(yaw)+(z-(body.wasZ??z))*cos(yaw);body.wasX=x;body.wasZ=z;if(abs(gone)<4)body.spin+=gone/.35;
  const y=surface(x,z),slope=atan2(y-surface(x+sin(yaw),z+cos(yaw)),1);
  body.matrix.makeRotationY(yaw).multiply(new M().makeRotationX(slope)).setPosition(x,y,z);shade.matrix.makeRotationY(yaw).setPosition(x,y+.05,z)
 },{body});
 // ---- Corners: the Mudalali's man until you take over, then your own seller. ---
 const people=[];
 aside(()=>{for(const [i,q] of big.corners.entries())for(const rival of [false,true]){const npc=person([[0,-9999,1,0]],'customer');npc.name=rival?'Mudalali’s man':q.seller;npc.corner=i;npc.rival=rival;npc.post=AWAY;npc.away=true;people.push(npc)}});
 const facing=big.corners.map(({x,z})=>{for(let r=1;r<20;r+=.5)for(let a=0;a<16;a++)if(road(x+r*sin(a*PI/8),z+r*cos(a*PI/8),-.5))return a*PI/8;return 0});
 // Lights go up over the porch once the house is yours again.
 const hang=f=>[-2.55+5.1*f,2.96-.3*sin(PI*((f*3)%1)),-3.74],party=[];let wire;aside(()=>{
  wire=make(true,false,160);wire.omit=true;for(let i=0;i<48;i++){const a=hang(i/48),b=hang((i+1)/48-1e-6);rod(ink,a,b,.008,.008,4)}
  for(let i=0;i<24;i++){const g=make(true,false,160);g.glow=true;ball([0xffd86b,0xff7a5c,0x6fe0ff,0x8dffa0][i%4],0,0,0,.042,.055,.042,8,6,0);g.omit=true;party.push(g)}});
 const inside=(x,z)=>rooms.some(r=>x>r.L&&x<r.R&&z>r.B&&z<r.F);
 function update(time,control,now){
  const b=control?.crew?.big,far=q=>hypot(control.x-q.x,control.z-q.z)>90;
  const a=far(wash),run=b?.machines||[];
  machines.forEach((q,i)=>{q.omit=a||i>=max(wash.machines,run.length);const on=!!run[i]&&now-run[i].at<wash.time;lights[i].omit=q.omit||!on;q.matrix.elements[12]=wash.x-3.3+i*1.02+(on?.006*sin(time*47+i):0)});
  const c=far(store),n=(b?.store||[]).reduce((x,y)=>x+y,0);racks.forEach(q=>q.omit=c);crates.forEach((q,i)=>q.omit=c||n<=i*14);
  for(const npc of people){
   const q=big.corners[npc.corner],held=b?.corners.some(k=>k.id===npc.corner),fight=b?.contest?.id===npc.corner,show=!!b&&b.debt>0?(npc.rival?!held||fight:held):!npc.rival&&held;
   npc.away=!show;if(!show){npc.post=AWAY;continue}
   const x=q.x+(npc.rival&&fight?1.3:0),close=control.outside&&hypot(control.x-x,control.z-q.z)<6;
   npc.post=[x,q.z,npc.rival&&fight&&!close?-PI/2:close?atan2(control.x-x,control.z-q.z):facing[npc.corner]]
  }
  const home=!!b&&b.debt<=0&&hypot(control.x,control.z)<140;
  wire.omit=!home;party.forEach((g,i)=>{g.omit=!home||(time*1.4+i*.37)%3<.35;if(!g.omit){const [x,y,z]=hang((i+.5)/24);g.matrix.makeTranslation(x,y-.06,z)}})
 }
 return {update,van,people,inside,rooms}
}
if(typeof module!=='undefined')module.exports=valleyEmpire;
