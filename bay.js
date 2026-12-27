"use strict";
const Firefly=(()=>{
 const spots=[
  ['Gune','Firefly Bay',336,227.87,0,'Supplier','Come see me under the green moon.'],
  ['Isha','Bay arcade',326.4,228.9,0,'Buyer','I finish my shift when the lights go out.'],
  ['Nico','Bay pier',342.9,240.2,Math.PI,'Buyer','The little red boat is mine.'],
  ['Zoya','Main Road',13,-6.28,Math.PI,'Buyer','I can hear the bus from here.'],
  ['Dax','Palm Fair',354.9,-17.3,0,'Buyer','One more spin before we go.'],
  ['Mira','Lantern Market',10.2,342.48,Math.PI,'Buyer','You made it just in time for the lights.'],
  ['Rumi','Lake Gardens',-6,-346.8,0,'Buyer','I come for the view.'],
  ['Jett','Hill Temple',-339,-7,Math.PI,'Buyer','That bell carries across the valley.']
 ].map(([name,area,x,z,yaw,role,line],id)=>({name,area,x,z,yaw,role,line,id}));
 const lagoon=(x,z)=>((x-334)/26)**2+((z-261)/16)**2;
 const dock=(x,z)=>Math.abs(x-336)<1.39&&z>242&&z<258;
 const bay=(x,z)=>Math.hypot(x-334,(z-245)*.93)<46;
 function build({tile,make,box,rod,face,ball,label,tint,roof,palm,tree,shrub,block,lamps,animations,person,rr,surface}){
  const night=0x153239,slate=0x203d4d,wood=0x97583d,cream=0xffe7b7,mint=0x78ffd0,hot=0xff657b,gold=0xffc750;
  const {sin,cos,PI}=Math;
  function light(x,y,z,c,r=.1,real=false){
   let g=make(false,false,105);g.glow=true;ball(c,x,y,z,r,r*1.15,r,7,4,0);
   if(real)lamps.push([x,y,z]);tile(x,z,108)
  }
  function line(x,z,X,Z,h,v,n){
   const P=i=>[x+(X-x)*i/n,h-sin(PI*i/n)*v,z+(Z-z)*i/n];
   for(let j=0;j<n;j++){
    const p=P(j);
    rod(night,p,P(j+1),.017,.017,4,false);
    const [a,b,c]=p;
    if(j)light(a,b-.104,c,[gold,mint,hot,cream][j%4],.093,j%6===4)
   }
  }
  function post(x,z,h){
   tile(x,z,112);rod(wood,[x,0,z],[x,h,z],.118,.078,7);light(x,h,z,cream,.155,true);block(x,z,.212,.212,h)
  }
  tile(334,261);
  for(let i=0;i<72;i++){
   const point=(a,r,h)=>[334+26*r*cos(a*PI/36),h,261+16*r*sin(a*PI/36)];
   for(let j=0;j<3;j++){
    let a=[0,.78,.969,1.023],u=a[j],v=a[j+1];
    face([0x278c99,0x40b1af,0x8ae2c4][j],point(i,u,.073),point(i,v,.073),point(i+1,v,.073),point(i+1,u,.073))
   }
   let [x,,z]=point(i,rr(.27,.89),0);
   box(i%2?0x87dbdc:0x57c9cb,x,.082,z,rr(.24,1.24),.009,.068);
   let [a,,b]=point(i,1.047,0);
   if(Math.abs(a-336)>2.7)ball(i%3?0xc99567:0xe1b472,a,.06,b,1.36,.27,1.2,6,4,.14)
  }
  tile(336,250);
  for(let i=0;i<35;i++)box(i%2?wood:0xba7952,336,.104,242.19+i*.454,2.81,.183,.445);
  for(let x of [334.58,337.42])for(let j=0;j<5;j++)post(x,243+j*3.55,j%2?.81:2.7);
  for(let j=0;j<3;j++)line(334.58,243+j*7.1,337.42,243+j*7.1,2.67,.22,5);
  for(let [x,z,col] of [[324,254,hot],[344,259,gold],[333,268,0x586291],[319,265,0x41ba93]]){
   let boat=make(true,false,147);
   ball(col,0,0,0,1.1,.507,2.5,9,6,0);ball(cream,0,.197,0,1.01,.336,2.18,9,5,0);
   rod(wood,[0,0,0],[0,4.55,0],.069);
   face(cream,[0,.96,0],[0,4.49,0],[0,.96,2.02]);
   face(col,[0,.91,0],[0,3.89,0],[0,.91,-1.67]);
   animations.push(t=>boat.matrix.makeRotationY(x+.11*sin(t*.65+x)).setPosition(x,.15+.064*cos(t*1.85+z),z))
  }
  for(let [u,v] of [[315,240],[323,243],[329,241.4],[346,243],[353,241],[358,245],[311,231],[315,220],[321,225],[330.8,226],[341.3,224.7],[352,225],[358,228],[363,238],[356,270],[318,275],[338,280]]){
   palm(u,v,rr(5.8,10.33),true);shrub(u+.7,v,.87,true)
  }
  for(let j=0;j<21;j++)tree(304+j*2.95,rr(208,214),rr(5,11),j%6===0);
  // Open, walk-up shopfronts along the boardwalk.
  for(let [x,name,base,accent,sub] of [[316,'TIDE',0x47818e,gold,'THE MARINA'],[326,'PIXEL',0x664883,hot,'ARCADE'],[336,'ගුනේ අයියගේ ගන්ජා කඩේ',0x176457,mint,'GUNE   /   SUPPLY'],[346,'WAVES',0x9b4a46,gold,'SURF CLUB'],[356,'CLUB 09',0x453763,0xff829d,'LIVE MUSIC']]){
   tile(x,226);
   box(base,x,1.81,222.96,8.78,3.62,5.74);block(x,222.96,8.78,5.74,3.62);
   box(night,x,3.77,224.46,9.06,.32,9.06);
   box(accent,x,3.86,229.014,9.08,.102,.067);
   roof(x,3.87,223.33,9.51,6.71,1.64,tint(base,.57));
   box(night,x,1.91,225.88,6.84,2.77,.13);
   tile(x,227,97);
   for(let j=0;j<8;j++)box(j%2?0x80544c:0x996754,x,.013,225.99+j*.357,8.43,.036,.351);
   box(tint(base,.77),x,.033,227.92,1.84,.018,1.28);
   for(let s of [-1,1]){
    box(base,x+s*4.207,1.84,227.24,.27,3.68,3.39);
    block(x+s*4.207,227.24,.27,3.39,3.68);
    box(accent,x+4.207*s,1.86,228.96,.17,3.55,.06);
    if(x===326){
     for(let j=0;j<2;j++){
      const u=x+s*(1.64+1.41*j),hue=(s<0)===!!j?hot:0x56cfee;
      box(night,u,1.144,227.24,1.22,2.289,1.18);
      box(hue,u,1.532,227.856,1.134,.982,.067);
      box(0x191f3f,u,1.534,227.904,1.038,.89,.064);
      box(tint(hue,.49),u,2.184,227.87,1.246,.252,.21);
      box(hue,u,.998,228.023,1.252,.158,.54);
      for(let b=0;b<3;b++)rod(b%2?gold:hot,[u+.063+b*.136,1.073,228.119],[u+.063+b*.136,1.11,228.119],.049);
      rod(slate,[u-.32,1.061,228.143],[u-.32,1.239,228.143],.025);ball(hot,u-.32,1.242,228.143,.062);
      box(hue,u,.36,227.867,.29,.12,.09);block(u,227.47,1.22,1.66,2.31);
      label(j?'NOVA':'ORBIT',u,2.193,227.987,1.121,.225,0,'#291c46','#ffeeaa');
      const pix=make(false,false,40);pix.glow=true;
      for(let d of [-1,1]){
       box(hue,u+.18*d,1.58,227.97,.28,.119,.016);
       box(hue,u+.145*d,1.67,227.966,.059,.116,.016);
       box(hue,u+.258*d,1.48,227.967,.07,.067,.016);
       box(cream,u+.095*d,1.568,227.983,.045,.047,.013)
      }
      for(let h=0;h<6;h++)box(h%2?hue:gold,u-.35+.139*h,1.236,227.967,.081,.037,.014);
      pix.night=Uint8Array.from(pix.colors);tile(x,227,90)
     }
     continue
    }
    box(slate,x+s*2.32,.53,227.87,2.8,1.06,.76);
    box(wood,x+s*2.32,1.06,227.87,2.93,.117,.862);
    block(x+s*2.32,227.87,2.8,.76,1.09);
    if(x===346){
     for(let j=0;j<3;j++){
      const u=x+s*(1.28+j*.82);
      ball([hot,mint,gold][j],u,1.68,226.37,.354,1.326,.083,11,8,0);
      box(cream,u,1.67,226.459,.041,2.35,.026);
      for(let k=0;k<3;k++)box(night,u,1.736+.084*k,226.469,.686,.04,.02)
     }
    }else if(x===356){
     box(slate,x+s*2.126,1.76,226.27,1.62,2.75,.52);
     for(let y of [1.208,2.374]){
      const u=x+s*2.126;
      for(let j=0;j<3;j++)rod([accent,night,hot][j],[u,y,226.55+j*.059],[u,y,226.616+j*.059],[.56,.51,.183][j],undefined,16)
     }
    }else for(let j=0;j<3;j++){
     const y=1.06+j*.63;
     box(wood,x+s*2.1,y,226.24,2.24,.11,.51);
     for(let k=0;k<5;k++){
      const a=x+s*(1.26+k*.41);
      const c=[mint,gold,hot,0xb493f1][(j+k)%4];
      if(x===336){
       box(c,a,y+.26,226.26,.32,.42,.19);
       box(night,a,y+.267,226.37,.21,.164,.031);
       box(cream,a,y+.418,226.37,.251,.022,.016);
       for(let t of [-1,0,1])rod(c,[a,y+.205,226.393],[a+t*.055,y+.317-.035*Math.abs(t),226.393],.016,.009,4,false)
      }else rod(c,[a,y+.044,226.31],[a,y+rr(.29,.56),226.31],.114,.094,7)
     }
    }
    for(let j=0;j<5;j++)box(j%2?base:accent,x+s*(j*.621+1.04),.62,228.264,.46,.072,.038);
    light(x+s*3.44,2.86,228.43,accent,.179,true)
   }
   box(base,x,3.104,228.766,6.58,1.34,.248);
   label(name,x,3.14,228.906,6.38,1.24,0,'#122b34','#'+accent.toString(16),sub);
   for(let k=0;k<8;k++)for(let i=0;i<4;i++)box((k+i)%2?0xb48467:0xcc9973,x+(k-3.5)*1.245,.013,228.9+i*.543,1.225,.036,.536);
   if(x===336){
    tile(336,224);box(night,336,5.36,227.4,3.04,2.52,.202);
    for(let i=-3;i<=3;i++){
     let a=i*.586,l=1.97-Math.abs(i)*.219,B=[336,4.51,227.54],P=[336+sin(a)*l,4.51+cos(a)*l,227.54];
     let m=make(false,false,178);m.glow=true;
     for(let d of [-1,1])face(mint,B,P,[336+sin(a)*l*.54+.157*cos(a)*d,4.51+cos(a)*l*.54-.157*sin(a)*d,227.54])
     m.night=Uint8Array.from(m.colors)
    }
   }
  }
  for(let z of [229.025,238.2]){
   for(let x of [311,331,351,361])post(x,z,5.7);
   for(let x of [311,331,351])line(x,z,x<351?x+20:361,z,5.65,.97,x<351?18:9)
  }
  for(let x of [311,331,351,361])line(x,229.025,x,238.2,5.65,.44,8);
  tile(312,235);
  for(let [x,z] of [[312,234],[336,239.46]]){
   const a=z===234;
   for(let s of [-1,1])post(x+(a?0:4.25*s),z+(a?4.84*s:0),5.8);
   box(slate,x,5.2,z,a?.43:8.56,1.245,a?9.66:.43);
   for(let d of [-1,1])label('FIREFLY BAY',x+(a?.23*d:0),5.22,z+(a?0:.23*d),7.95,1.134,a?d*PI/2:(d>0?0:PI),'#143348','#ffe099','•   PALM VALLEY   •')
  }
  for(let j=0;j<28;j++){
   const x=rr(310,359),z=rr(242,260),y=rr(.41,2.36);
   const g=make(true,false,39);g.glow=true;ball(gold,0,0,0,.037,.037,.037,5,3,0);
   animations.push(t=>{g.omit=t%4<.32&&j%3===0;g.matrix.makeTranslation(x+.58*sin(t*.76+j),y+.34*sin(t+j),z+.44*cos(t+j))})
  }
  for(let j=0;j<5;j++)person([[314+j*4,239+.29*j,3],[348+j*2,239+.19*j,2],[348,237.79,3],[314+j*4,237.79]]);
  for(let s of spots){
   const npc=person([[s.x,s.z,1,s.yaw]],s.id?'customer':'supplier');
   npc.name=s.name;npc.line=s.line;npc.trade=s.id;
   const gem=make(true,false,30);gem.glow=true;
   for(let i=0;i<4;i++){
    const p=j=>[.141*sin(PI*j/2),0,.141*cos(PI*j/2)];
    for(let d of [-1,1])face(tint(s.id?gold:mint,(i%2?.85:1)*(d<0?.68:1)),p(i),p(i+1),[0,.201*d,0])
   }
   gem.night=Uint8Array.from(gem.colors);
   animations.push(t=>{gem.omit=npc.hidden||!npc.highlight;gem.matrix.makeRotationY(t*1.83).setPosition(s.x,surface(s.x,s.z)+2.177+.055*sin(t*2),s.z)})
  }
 }
 return {spots,lagoon,dock,bay,build}
})();
if(typeof module!=='undefined')module.exports=Firefly;
