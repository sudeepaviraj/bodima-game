'use strict';
// Valley Supercars: the showroom opposite Valley Motors, and the simple car
// shapes that Performance mode draws. High graphics uses supercars.bin.
function valleySupercars({T,MAT,rules,list,make,tile,box,rod,ball,face,label,block,as,aside,bulb,person,crowd,surface,tint,leaves}){
 const {PI,abs,min,sin,cos,hypot}=Math,M=T.Matrix4;
 const looks=['r34','r35','saba','goblin','sesto','p1','veyron'];
 // ---- The showroom ---------------------------------------------------------
 const L=26.9,R=45.5,B=-32.7,F=-21.3,H=3.5,cx=(L+R)/2,cz=(F+B)/2,w=R-L,d=F-B,desk=rules.showroom;
 const ink=0x17191e,steel=0x9aa3a8,wood=0x8a5a34,glow=(draw,range=70)=>{const g=make(false,false,range);g.glow=true;draw();return g};
 let keeper;
 // Keep the branches of the trees behind above the roof.
 for(const l of leaves)if(l[0]+l[3]>L-.7&&l[0]-l[3]<R+.7&&l[2]+l[5]>B-.2&&l[1]-l[4]<H+.4&&l[1]>H+1)l[4]=l[1]-H-.4;
 aside(()=>{
  tile(cx,cz);
  as(MAT.stone,()=>{box(0x33363c,cx,.02,cz+1,w+.6,.05,d+2.6);for(let i=0;i<7;i++)box(0x4b4f57,L+1.35+i*2.65,.047,cz,.02,.006,d)});
  // Walls: plaster outside, timber slats and glass inside.
  as(MAT.plaster,()=>{
   box(0xe8e4da,cx,H/2,B-.1,w+.4,H,.2);
   for(const x of [L-.1,R+.1]){box(0xe8e4da,x,H/2,B+1.6,.2,H,3.2);box(0xe8e4da,x,.35,cz+1.6,.2,.7,d-3.2)}
  });
  block(cx,B-.1,w+.4,.2,H);block(L-.1,cz,.2,d,H);block(R+.1,cz,.2,d,H);
  as(MAT.wood,()=>{for(let i=0;i<46;i++)box(i%2?wood:0x77492a,L+.22+i*.4,H/2,B+.03,.2,H-.02,.05)});
  as(MAT.metal,()=>{for(const x of [L-.1,R+.1])for(let i=0;i<4;i++)box(ink,x,2.1,B+3.25+i*(d-3.3)/3,.1,2.8,.09);for(const x of [L-.1,R+.1])box(ink,x,.74,cz+1.6,.14,.08,d-3.2)});
  // A flat roof with a deep dark edge, held by slim columns at the front.
  as(MAT.metal,()=>{box(ink,cx,H+.17,cz+.05,w+1.4,.34,d+1);for(const x of [L-.1,R+.1])box(steel,x,H/2,F+.6,.16,H,.16)});
  for(const x of [L-.1,R+.1])block(x,F+.6,.2,.2,H);
  as(MAT.plaster,()=>box(0xf1eee6,cx,H-.02,cz,w-.1,.04,d));
  // Strips of light over every bay.
  glow(()=>{for(const x of [L+2.5,cx,R-2.5])box(0xfff0d2,x,H-.055,cz,.16,.03,d-1);box(0xffc977,cx,H+.02,F+.57,w+1.1,.05,.03)});
  for(const [x,z] of [[L+2.5,-24.5],[R-2.5,-24.5],[L+2.5,-29.5],[R-2.5,-29.5],[cx,-27]])bulb(x,H-.09,z,.05);
  tile(cx,cz);
  // Numbered plinth lines on the floor.
  for(const [,x,z,yaw] of rules.bikes.slice(rules.supers,rules.van)){
   const side=abs(sin(yaw))>.5,a=side?5:2.5,b=side?2.5:5;
   as(MAT.stone,()=>{box(0xc9cbc9,x,.046,z,a,.012,b);box(0x24272c,x,.052,z,a-.1,.012,b-.1)})
  }
  as(MAT.wood,()=>{box(wood,desk.x,.52,desk.z-.65,1.5,1,.5);box(0x3a2618,desk.x,1.04,desk.z-.65,1.62,.05,.6)});
  as(MAT.metal,()=>{box(ink,desk.x+.4,1.2,desk.z-.7,.42,.27,.03);box(ink,desk.x+.4,1.09,desk.z-.7,.05,.08,.05)});
  block(desk.x,desk.z-.65,1.5,.5,1.1);
  label('VALLEY SUPERCARS',cx,H+.3,F+.62,4.9,.66,0,'#14161b','#ffd98f');
  label('වේගය  •  SPEED',cx,2.95,B+.075,3.1,.42,0,'#14161b','#ffd98f');
  // A tall sign by the road, clear of the shop in front.
  tile(43,-17.6);as(MAT.metal,()=>box(ink,44.3,2,-17.4,.16,4,.16));block(44.3,-17.4,.2,.2,4);
  for(const a of [0,PI])label('SUPERCARS',44.3,3.5,-17.4+(a?-.09:.09),2.9,.95,a,'#14161b','#ffd98f','VALLEY MOTORS  •  DRIVE IN');
  person([[desk.x-.1,desk.z-1.12,1,0]],true,'dealer')
 });
 keeper=crowd.at(-1);keeper.name='Nuwan';keeper.line='Take your time. Every colour is free with the car.';

 // ---- Simple cars for Performance mode -------------------------------------
 // Two tones per car. Each skin only swaps the colours of those panels.
 const profile=[[2.27,.42,.62,.8],[2.02,.6,.9,.92],[1.35,.7,.96,.95],[.55,.84,.97,.96],[-1.1,.93,1,.97],[-1.9,.95,.98,.95],[-2.25,.86,.88,.86]];
 function car(num){
  const paint=rules.bikes[num][4],body=make(true),spans=[];
  body.gloss=body.swap=true;body.look=looks[num-rules.supers];body.tint=paint;body.spin=0;body.livery=0;
  const tone=(which,draw)=>{const from=body.xyz.length;draw();spans.push([from,body.xyz.length,which])},grey=0x808080;
  const tyre=0x1c1c22,glass=0x26343f,low=.2;
  box(tyre,0,.3,0,1.7,.2,4.1);
  tone(0,()=>{
   for(let i=1;i<profile.length;i++){
    const [z1,y1,u1,w1]=profile[i-1],[z2,y2,u2,w2]=profile[i];
    face(tint(grey,1.12),[-u1*.86,y1,z1],[u1*.86,y1,z1],[u2*.86,y2,z2],[-u2*.86,y2,z2]);
    for(const s of [-1,1]){
     face(tint(grey,.98),[s*u1*.86,y1,z1],[s*w1,y1*.72,z1],[s*w2,y2*.72,z2],[s*u2*.86,y2,z2]);
     face(tint(grey,.8),[s*w1,y1*.72,z1],[s*w1,low,z1],[s*w2,low,z2],[s*w2,y2*.72,z2])
    }
   }
   const n=profile[0],t=profile.at(-1);
   face(tint(grey,.9),[-n[2]*.86,n[1],n[0]],[n[2]*.86,n[1],n[0]],[n[3],low,n[0]+.04],[-n[3],low,n[0]+.04]);
   face(tint(grey,.7),[-t[2]*.86,t[1],t[0]],[t[2]*.86,t[1],t[0]],[t[3],low,t[0]],[-t[3],low,t[0]]);
   box(grey,0,1.17,-.35,1.2,.05,1.05)
  });
  // Cabin: raked screens and side glass under the painted roof.
  const roof=[.62,1.16,.2,-.9],base=[.8,.84,.98,-1.75];
  face(glass,[-base[0],.82,base[2]],[base[0],.82,base[2]],[roof[0],roof[1],roof[2]],[-roof[0],roof[1],roof[2]]);
  face(tint(glass,.8),[-base[0],.95,base[3]],[base[0],.95,base[3]],[roof[0],roof[1],roof[3]],[-roof[0],roof[1],roof[3]]);
  for(const s of [-1,1])face(tint(glass,.9),[s*base[0],.82,base[2]],[s*base[0],.95,base[3]],[s*roof[0],roof[1],roof[3]],[s*roof[0],roof[1],roof[2]]);
  tone(1,()=>{
   for(const s of [-1,1]){box(grey,s*.24,.99,-1.55,.16,.03,.5);box(grey,s*.965,.34,0,.03,.16,2);rod(grey,[s*.6,.93,-2.05],[s*.6,1.14,-2.14],.03,.03,6)}
   box(grey,0,1.17,-2.12,1.7,.04,.3);box(grey,0,.24,2.3,1.6,.05,.18)
  });
  for(const s of [-1,1]){
   box(0xfff3d0,s*.6,.55,2.16,.42,.07,.12);box(0xe8322a,s*.56,.72,-2.27,.5,.09,.04);
   for(const z of [1.33,-1.38]){rod(tyre,[s*.72,.345,z],[s*.985,.345,z],.345,.345,18);rod(0x8f969c,[s*.985,.345,z],[s*.995,.345,z],.23,.23,12)}
  }
  const base0=body.colors.slice();let worn=-1;
  const sh=make(true);sh.shadow=true;sh.fog=false;face(0x929292,[-1.45,0,-2.8],[-1.45,0,2.8],[1.45,0,2.8],[1.45,0,-2.8]);
  function skin(n){
   if(n===worn||!(body.colors instanceof Uint8Array))return;
   worn=n;body.livery=n;
   const [,main,trim]=rules.paints[n],pair=[n?main:paint,n?trim:0x1c1d22];
   for(const [from,to,which] of spans)for(let i=from;i<to;i+=3)for(let k=0;k<3;k++)body.colors[i+k]=min(255,base0[i+k]/128*(pair[which]>>(16-8*k)&255));
   body.lastPaint=-1;
   if(body.night)for(let i=0;i<body.colors.length;i+=3){
    body.night[i]=min(255,body.colors[i]*.41+3);body.night[i+1]=min(255,body.colors[i+1]*.49+5);body.night[i+2]=min(255,body.colors[i+2]*.68+15)
   }
   const a=body.mesh?.geometry.attributes;if(a)for(const k of ['color','night'])if(a[k])a[k].needsUpdate=true
  }
  return Object.assign(function(draw,x,z,yaw,damage=0){
   body.omit=sh.omit=!draw;if(!draw)return;
   const gone=(x-(body.wasX??x))*sin(yaw)+(z-(body.wasZ??z))*cos(yaw);body.wasX=x;body.wasZ=z;if(abs(gone)<4)body.spin+=gone/.345;
   const y=surface(x,z),slope=Math.atan2(y-surface(x+sin(yaw),z+cos(yaw)),1);
   body.matrix.makeRotationY(yaw).multiply(new M().makeRotationX(slope)).multiply(new M().makeRotationZ(damage*.0015)).setPosition(x,y+(showing(x,z)?.05:0),z);
   sh.matrix.makeRotationY(yaw).setPosition(x,y+.062,z)
  },{body,skin})
 }
 const inside=(x,z)=>x>L-.6&&x<R+.6&&z>B-.4&&z<F+2.2,showing=inside;
 const cars=[];aside(()=>{for(let i=rules.supers;i<rules.van;i++)cars.push(car(i))});
 // The chase camera stays below the ceiling here.
 const covered=(x,z)=>x>L-.8&&x<R+.8&&z>B-.6&&z<F+.7;
 return {cars,inside,covered,keeper,desk}
}
if(typeof module!=='undefined')module.exports=valleySupercars;
