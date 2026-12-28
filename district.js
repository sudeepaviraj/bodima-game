"use strict";
// The v10 survey in house metres. Never scale the map to lengthen the ride.
const districtV11=(()=>{
 const {abs,min,max,hypot,PI,sin,cos}=Math;
 const plots=[
 [16,'Restaurant','eat',19,-21.9,12.7,6.2],
 [17,'Grocery 01','grocer',7.59,-21.9,6.88,6.2],
 [19,'Saloon','saloon',-29.338,-21.986,6.55,6.2],
 [20,'Book Shop','books',-38.585,-21.973,7.01,6.2],
 [24,'Temple','temple',51.5,-21.1,6.8,6.2],
 [25,'Maamage Kade','grocer',-17.21,-22.638,6.8,6.2],
 [48,'House 4','house',-14.794,1.981,9,7],
 [57,'Thattayage Kade','grocer',84.833,-329.399,9,7],
 [59,'Block 1','house',11.586,-59.915,8,6.6],
 [60,'Block 2','house',-10.154,-62.841,8,6.6],
 [61,'Block 3','house',6.282,-84.538,8,6.6],
 [64,'Block 6','house',28.021,-106.602,8,6.6],
 [65,'Block 7','house',-4.373,-124.985,8,6.6],
 [66,'Block 8','house',55,-33,8,6.6],
 [67,'Block 9','house',-47,14,8,6.6],
 [68,'Block 10','house',14.25,-139.129,8,6.6],
 [71,'Bus stop','bus',30.936,-19.128,4.6,2],
 [null,'Temple','stupa',49.62,-.56,9,7],
 [null,'Japura Tech','uni',-142.377,-219.642,54,60,180],
 [null,'NSBM','uni',-217.503,-215.207,54,60],
 [null,'Cafe 1','cafe',252.35,94.73,7,5],
 [null,'Cafe 2','cafe',199.88,94.94,7,5],
 [null,'Hotel 1','hotel',236.11,84.11,12,8],
 [null,'Hotel 2','hotel',188.43,82.86,12,8],
 [null,'Market 1','market',214.45,73.28,11,8],
 [null,'Market 2','market',206.75,61.62,11,8],
 [null,'Market 3','market',198.84,49.96,11,8],
 [null,'Apartment 1','flat',225.28,112.01,11,9],
 [null,'Apartment 2','flat',225.41,124.04,11,9],
 [null,'Workshop 1','repair',257.94,-42.16,7,6],
 [null,'Kiri Kade','grocer',-164.8,-121.74,6.8,6.2],
 [null,'House 1','house',-202.83,53.21,9,7],
 [null,'House 3','house',-200.2,44.14,9,7],
 [null,'House 13','house',-193.47,31.27,9,7],
 [null,'House 15','house',-181.18,14.59,9,7],
 [null,'Shop 1','grocer',-148.71,-28.12,6.8,6.2],
 [null,'Hotel 3','hotel',-333.02,-37.48,12,8],
 [null,'Ground','park',12.859,-38.128,14,10],
 [null,'School 1','school',-14.88,-38.23,15,11],
 [null,'Park 1','park',243.76,116.47,14,10],
 [null,'Park 2','park',334.75,-70.74,14,10],
 [null,'Restaurant 1','eat',331.87,-86.12,10,7],
 [null,'Restaurant 2','eat',360.19,-75.71,10,7],
 [null,'Garage 1','repair',184.44,31.11,7,6],
 ...[[46,31,-1],[49,-32,0],[50,-49,0],[51,338,-25],[52,338,-6],[53,-332,-16],[54,-332,4],[55,-19,327],[56,22,324],[58,-30,-328]].map(([i,x,z])=>[i,'House '+(i-44),'house',x,z,9,7])
 ].map(([id,name,kind,x,z,w,d,rotation=0])=>({id,name,kind,x,z,w,d,rotation}));
 const roads=[
 [[147,1],[353.533,-58.374]],
 [[250.52,-30.95],[247.741,-40.782],[248.574,-50.569],[252.531,-56.816],[269.606,-73.267],[272.313,-88.259],[271.896,-107.625],[278.56,-116.996],[290.221,-119.703],[303.756,-122.618],[318.54,-123.451],[319,-126]],
 [[353.533,-58.374],[426,-42],[581,-18],[789,-89],[986,-54],[1190,32],[1365,-8],[1550,-85],[1750,-64],[1940,8],[2090,14],[2230,-31],[2320,-42],[2400,-42],[2510,-42],[2590,-42]],
 ...[2350,2410,2470,2530,2590].map(x=>[[x,-138],[x,54]]),
 ...[-138,-90,6,54].map(z=>[[2350,z],[2590,z]]),
 [[-181,-219.642],[-169.377,-219.642]],[[-181,-215.207],[-190.503,-215.207]],
 [[250.52,-30.95],[250.52,-28.6]]
 ];
 const width=i=>i===0?7.8:i===1?3.3:i<12?6.16:i<14?4:i===14?9:i<24?7:i===26?4:6;
 const reserve=(x,z)=>plots.some(p=>abs(x-p.x)<p.w/2+3.1&&abs(z-p.z)<p.d/2+3.1);
 function terrain(x,z,value,ramp){
  function pad(u,v,w,d,h,r){
   if(abs(x-u)>w+r||abs(z-v)>d+r)return;
   const f=ramp(0,r,hypot(max(0,abs(x-u)-w),max(0,abs(z-v)-d)));
   value=h+(value-h)*f
  }
  if(x>350){
   const y=6+(.95+sin(x*.013)*.65)*(6+4*sin(x*.009)+2.8*cos(x*.015+z*.011))+sin(z*.037+x*.017)*2.7;
   const rim=ramp(116,268,abs(z+38))*(27+14*cos(x*.023)+13*sin(.04*z+.017*x));
   value+=(y+rim-value)*ramp(350,455,x);
   if(x>2190)value+=(8-value)*ramp(2190,2320,x)
  }
  if(x< -56){
   pad(-181,-217,69,33,9,51);pad(-165,-122,10,10,16,27);
   pad(-193,33,19,28,5,27);pad(-149,-28,7,7,3,19)
  }
  if(x>90&&x<407){
   pad(220,81,44,54,13,54);
   pad(258,-42,7,8,5,21);pad(346,-78,22,14,3,31)
  }
  if(abs(x)<65&&z< -20&&z> -185){
   pad(0,-66,21,14,2.3,21);pad(11,-103,25,15,5.5,24);pad(6,-84,6,6,5.05,14);pad(5,-135,18,14,7,21);pad(0,-38,24,7,0,10)
  }
  if(z< -304&&x>56)pad(85,-329,8,8,.17,14);
  return value
 }
 const photos={};
 async function prepare(){
  await Promise.all(['japura','nsbm','faculty'].map(async n=>{
   try{let pic=new Image();pic.src=n+'.jpg';await pic.decode();photos[n]=pic}catch{}
  }))
 }
 function build({facade,as,MAT,leaf:clump,tile,box,face,rod,ball,label,roof,block,tree,palm,shrub,floorY,road,tint,make,rr,pick,bulb,person,shops,routes,sign,beginBuilding,endBuilding}){
  const chalk=0xf8f4e8,ink=0x243545,leaf=0x287747,clay=0xb84932,steel=0x637785,teal=0x146959;
  function panel(pic,a,b,c,d){
   if(!photos[pic])return;
   const g=make(false,false,65),cv=document.createElement('canvas');cv.width=512;cv.height=288;
   let ctx=cv.getContext('2d');ctx.drawImage(photos[pic],0,0,512,288);cv.pixels=ctx.getImageData(0,0,512,288).data;
   g.texture=cv;face(0xffffff,a,b,c,d)
  }
  function campus({name,x,z,w,d,rotation}){
   // u runs to the viewer's right, v inwards from the gate.
   const J=rotation===180,s=J?1:-1,X=x-s*w/2,Y=floorY(x,z),angle=-s*PI/2;
   const P=(u,h,v)=>[X+s*v,Y+h,z+s*u];
   const B=(c,u,y,v,a,b,e,solid=false)=>{
    const [i,j,k]=P(u,y,v);tile(i,k);box(c,i,j,k,e,b,a);if(solid)block(i,k,e,a,y+b/2)
   };
   const L=(str,u,h,v,a,b,bg,sub='')=>label(str,...P(u,h,v),a,b,angle,bg,'#fffae5',sub);
   const G=(u,v,r=1)=>{const [i,,k]=P(u,0,v);shrub(i,k,r,true)};
   const base=J?'#78372f':'#005243',accent=J?0x9a4632:0x16834c,wall=J?0xe7ded0:0xe6eee9;
   const glass=J?0x425966:0x296275;
   // Perimeter, tall stone piers, railings and two open sliding leaves.
   for(const t of [-1,1]){
    const span=d/2-3.68;
    B(wall,t*d/2,.62,w/2,.18,1.24,w,true);B(wall,t*(3.68+span/2),.34,.12,span,.68,.24,true);
    B(ink,t*(3.68+span/2),1.56,.12,span,.075,.105);
    for(let f=4;f<d/2;f+=.37)B(ink,t*f,1.14,.12,.047,.99,.047);
    for(let f=4;f<d/2;f+=4.4)B(wall,t*f,.94,.12,.31,1.88,.4);
    B(wall,t*3.9,1.98,.18,.74,3.96,.82,true);
    B(accent,t*3.9,2.04,-.255,.35,3.8,.062);
    B(ink,t*5.6,1.15,.64,3.7,2.3,.17,true);
    for(let j=0;j<12;j++)B(steel,t*(3.89+j*.31),1.18,.532,.047,2.13,.06);
    B(0xe6c07a,t*5.6,1.3,.5,3.7,.16,.05);
    B(0xa29784,t*3.51,.095,4.3,.29,.18,8.4);
    for(let j=0;j<7;j++)B(j%2?chalk:ink,t*3.5,.14,.75+j*1.19,.28,.13,1.18);
    for(let j=0;j<4;j++)G(t*(8.5+j*3.45),1.35,.88);
    for(const v of [5,12,w-4]){
     const [i,,k]=P(t*(d/2-2),0,v);palm(i,k,7+(v%3),true)
    }
    bulb(...P(t*3.9,3.18,-.38),.16)
   }
   B(wall,0,.66,w-.11,d,1.32,.2,true);
   B(wall,0,4.21,.22,8.68,1.31,1.22);
   B(accent,0,4.91,.22,8.94,.13,1.36);
   L(J?'JAPURA TECH':'NSBM',0,4.25,-.42,8.36,1.17,base,J?'UNIVERSITY OF SRI JAYEWARDENEPURA  •  FACULTY OF TECHNOLOGY':'GREEN UNIVERSITY');
   B(0x888787,0,.024,6.4,6.74,.048,12.82);
   for(let j=0;j<7;j++)B(chalk,0,.062,.72+j*1.93,.088,.014,.91);
   // Campus directory uses the source aerials, set into a freestanding map board.
   B(ink,6.37,1.42,-.19,3.64,2.49,.2,true);
   L('CAMPUS DIRECTORY',6.37,2.39,-.303,3.37,.39,base);
   panel(J?'japura':'nsbm',P(4.69,2.14,-.308),P(8.05,2.14,-.308),P(8.05,.25,-.308),P(4.69,.25,-.308));
   if(J){
    B(ink,-6.47,1.39,-.19,3.84,2.3,.22,true);L('FACULTY OF TECHNOLOGY',-6.47,2.21,-.315,3.59,.47,base);
    panel('faculty',P(-8.24,1.92,-.32),P(-4.7,1.92,-.32),P(-4.7,.48,-.32),P(-8.24,.48,-.32))
   }
   B(wall,-5.88,1.39,3.83,3.37,2.78,2.76,true);
   B(glass,-5.88,1.72,3.83,3.45,1.22,2.86);B(chalk,-5.88,2.84,3.83,4,.22,3.54);
   L('SECURITY',-5.9,.63,2.42,2.86,.49,base);
   // Terraces, ribbons of blue glazing, stair wells and roof plant.
   function wing(u,v,a,b,n,brick=false){
    const H=2.62*n; B(wall,u,H/2,v,a,H,b,true);
    for(let j=0;j<n;j++){
     const y=1.47+j*2.62;
     for(let t of [-1,1]){
      B(glass,u,y,v+t*(b/2+.015),a-.66,1.41,.06);
      B(glass,u+t*(a/2+.015),y,v,.06,1.41,b-.62);
      for(let k=.91;k<a-.7;k+=1.49)B(chalk,u-a/2+k,y,v+t*(b/2+.06),.19,1.46,.14);
      for(let k=.91;k<b-.7;k+=1.65)B(chalk,u+t*(a/2+.055),y,v-b/2+k,.13,1.51,.14)
     }
     B(chalk,u,y-1.23,v,a+.3,.21,b+.35)
    }
    for(const t of [-1,1]){
     const a1=u+t*(a*.5-.84);
     if(brick)B(clay,a1,H/2,v,1.34,H+.1,b+.39);
     else for(let i=0;i<n;i++)B(leaf,a1,2.58*(i+1),v-b/2-.27,1.4,.58,.44)
    }
    B(chalk,u,H+.14,v,a+.36,.32,b+.37);
    B(J?0x9d9b95:0x80a944,u,H+.34,v,a-.52,.14,b-.57);
    for(let j=-1;j<=1;j++){B(steel,u+j*1.24,H+.61,v,1,.5,1.27);B(chalk,u+j*1.24,H+.92,v,1.08,.12,1.37)}
   }
   // The entrance colonnade leads into a ground-floor concourse with open classrooms.
   const wood=J?0xb27851:0xc89964,slate=0x21394a,trim=J?0xb35132:0x128970;
   const floor=J?0xe1d5c1:0xcddcda;
   B(0xc0b9a7,0,.044,18.7,5.3,.078,12.8);
   for(const t of [-1,1]){
    B(trim,t*2.45,.09,18.7,.12,.014,12.8);
    B(wall,t*9.65,1.85,24,14.7,3.7,.28,true);
    B(glass,t*9.65,1.78,23.84,13.75,2.53,.07);
    for(let j=3;j<17;j+=1.55)B(chalk,t*j,1.78,23.77,.12,2.61,.12);
    B(wall,t*17,1.92,36,.27,3.84,24,true);
    B(trim,t*2.34,1.73,23.88,.23,3.46,.51,true);
    B(chalk,t*2.55,1.65,22.95,.21,3.3,.21,true);
    for(let u of [6,11,15]){G(t*u,22,1.09);G(t*u,20.8,.75)}
   }
   B(wall,0,1.92,48,34,3.84,.27,true);
   B(trim,0,3.29,23.21,9,.62,2.65);
   L(J?'TECHNOLOGY   /   MAIN HALL':'GREEN CAMPUS   /   MAIN HALL',0,3.3,21.86,8.9,.61,base);
   B(floor,0,.05,36,34,.1,24);
   // The east lounge stair connects the atrium to an upper refectory.
   for(const [u,v,a,b] of [[-6.4,36,21.7,24.5],[11.9,36,10.7,24.5],[5.5,30.875,2.1,14.25],[5.5,46.425,2.1,3.65]])B(chalk,u,3.82,v,a,.27,b);
   for(let i=0;i<22;i++){
    let h=.1+(i+1)*.175;
    B(wood,5.5,h/2,38+i*.3+.15,2.1,h,.302);
    B(trim,5.5,h,38+i*.3+.01,2.1,.025,.044)
   }
   L('↑    CANTEEN   /   WC',5.5,2.99,37.86,3.66,.52,base);
   for(const k of [-1,1]){
    B(glass,k*17,5.35,36,.18,2.8,24);B(glass,0,5.35,36+k*12,34,2.8,.18);
    B(wall,k*17,4.44,36,.3,1,24);B(wall,0,4.44,36+k*12,34,1,.3);
    for(let j=0;j<8;j++)B(chalk,k*16.88,5.34,25+j*3,.36,2.82,.22);
    for(let j=0;j<11;j++)B(chalk,-15+j*3,5.34,36+k*11.92,.21,2.82,.29);
    B(steel,5.5+k*1.11,4.84,41.3,.07,.08,6.6);
    for(let j=0;j<6;j++)B(steel,5.5+k*1.11,4.4,38+j*1.3,.057,.95,.057)
   }
   L('CANTEEN    /    RICE    •    ROTI    •    TEA',-7.6,6.13,46.99,13,.86,base);
   B(trim,-7.6,4.48,44.8,13.5,1.04,1.25);
   for(let i=0;i<7;i++){B(steel,-13+i*1.81,5.05,44.8,1.48,.15,1);B(i%2?0xcc6e3a:0xe6b841,-13+i*1.81,5.14,44.8,1.23,.06,.8)}
   for(let u of [-13,-7,-1,10])for(let v of [27,32,37]){
    if(u===10&&v===37)continue;
    B(wood,u,4.73,v,3.32,.12,1.32);
    for(let t of [-1,1]){
     B(steel,u+t*1.44,4.34,v,.09,.78,1.16);B(trim,u,4.43,v+t*1.21,3.27,.13,.48);
     for(let k of [-1,1])B(steel,u+k*1.38,4.18,v+t*1.21,.08,.49,.33)
    }
   }
   B(wall,13,5.34,37,8,2.81,.18);B(wall,9,5.34,40, .18,2.81,6);
   B(wall,9,5.34,47,.18,2.81,2);L('WASHROOMS',13,5.87,36.88,5,.56,base);
   for(let i=0;i<3;i++){B(steel,11+i*2,5.46,37.13,1.7,1.2,.06);B(chalk,11+i*2,4.84,37.61,1.7,.19,.9);B(steel,11+i*2,5,37.31,.12,.35,.1)}

   B(trim,0,.109,36,.19,.014,23.94);
   for(let i=0;i<11;i++)B(0xb6bab4,0,.107,25+2*i,33.6,.01,.018);
   for(let i=-8;i<=8;i++)if(i)B(0xb6bab4,i*2,.107,36,.019,.01,23.6);
   for(let i=1;i<3;i++){
    let y=4.04+i*2.82;
    B(wall,0,y+1.34,36,34,2.72,24);
    for(let t of [-1,1]){
     B(glass,0,y+1.41,36+12.03*t,33.42,1.95,.084);
     B(glass,t*17.04,y+1.41,36,.11,1.95,23);
     for(let u=-16;u<=16;u+=2)B(chalk,u,y+1.42,36+12.08*t,.18,2,.21);
     for(let j=25;j<=47;j+=2)B(chalk,t*17.11,y+1.42,j,.21,2,.16)
    }
    B(chalk,0,y,36,35,.26,24.75)
   }
   B(trim,0,12.46,36,35,.47,24.66);
   const signIn=(txt,u,v,h,w,a=0)=>label(txt,...P(u,h,v),w,.54,angle+a,base,'#fff9df');
   const desk=(u,v,a,b,h=.83)=>{
    B(wood,u,h,v,a,.105,b,true);
    for(let k of [-1,1])B(slate,u+k*(a/2-.15),h/2,v,.09,h,b-.08)
   };
   const seat=(u,v)=>{
    B(trim,u,.56,v,.57,.12,.52,true);B(trim,u,.84,v-.24,.57,.52,.078);
    B(steel,u,.29,v,.1,.51,.1);B(slate,u,.14,v,.46,.05,.41)
   };
   for(let t of [-1,1]){
    B(wood,2.84*t,2.99,36,.22,1.41,23.8);
    for(let [a,b] of [[24,28],[30.6,40],[42.6,48]]){
     const span=b-a;
     B(wall,2.84*t,1.24,(a+b)/2,.2,2.46,span,true);
     B(trim,2.84*t,.34,(a+b)/2,.26,.46,span);
     B(glass,2.84*t,1.69,(a+b)/2,.23,1.15,span-.38)
    }
    B(wall,t*9.91,1.88,36,14.06,3.74,.21,true);
    B(wood,2.84*t,2.97,35.98,.39,1.36,.38);
    for(let n=0;n<6;n++){
     B(chalk,1.8*t,3.57,26+n*4,.19,.07,2.76);
     for(let u of [6,11,15])B(0xfff7c7,t*u,3.59,26+n*4,2.5,.064,.31)
    }
    for(let v of [29.3,41.3]){
     const first=v<36;
     const name=t<0?(first?'LECTURE  01':'LIBRARY'):(first?(J?'CIRCUITS LAB':'COMPUTER LAB'):'LOUNGE / STAIRS');
     signIn(name,2.62*t,v,2.79,2.55,PI/2*t);
     signIn(name,t*9.8,v+5.99,3.13,6);
     B(trim,t*2.84,.113,v,1,.017,2.57);
     for(let a of [-1,1])B(trim,t*2.84,1.25,v+a*1.32,.33,2.5,.1);
     if(first){
      B(slate,t*10,1.91,35.81,6.33,1.87,.14);
      B(0xe2f0e4,t*10,1.96,35.72,6,1.59,.046);
      L(t<0?(J?'MATERIALS   /   101':'BUSINESS   /   101'):(J?'DIGITAL SYSTEMS':'SOFTWARE STUDIO'),t*10,2.11,35.68,5.56,.65,'#216067');
      desk(t*10,34.36,3.8,.78,1.01);
      for(let row=0;row<3;row++)for(let col of [6.25,10.1,13.95]){
       let u=t*col,j=26.75+row*2.38;desk(u,j,2.71,.81);
       for(let k of [-.66,.66]){
        seat(u+k,j-.74);
        if(t>0){
         B(ink,u+k,1.237,j+.175,.89,.59,.081);
         B(k<0?0x5cbacd:0x66caa1,u+k,1.24,j+.126,.81,.48,.025);
         B(steel,u+k,.94,j+.16,.13,.23,.1);B(ink,u+k,.91,j-.17,.62,.055,.23);
         for(let n=0;n<4;n++)B(chalk,u+k-.15,1.39-.075*n,j+.099,.32+n*.03,.027,.017)
        }else B(chalk,u+k,.899,j,.48,.036,.4)
       }
      }
     }else if(t<0){
      for(let j of [-15.5,-12.8,-10.1]){
       B(wood,j,1.36,42,.58,2.58,7.77,true);
       for(let n=0;n<5;n++){
        B(0x704833,j,.29+n*.48,42,.9,.076,7.85);
        for(let k=0;k<22;k++)B([0xca5a48,0xe3b752,0x2a6876,0x528478,0x344758][(n+k)%5],j,.5+n*.48,38.5+k*.33,.73,.34+.069*(k%2),.28)
       }
      }
      for(let i of [39.6,44.1]){desk(-6.6,i,3.4,1.07);seat(-6,i-.91);seat(-7.2,i-.91)}
     }else{
      for(let j of [39,44.5]){
       B(0xca8950,10.7,.13,j,7.7,.045,3.9);
       for(let k of [8,13.3]){
        B(trim,k,.44,j,1.15,.64,3.21,true);
        B(0x17565e,k+(k===8?-.49:.49),.87,j,.26,.74,3.21);
        for(let i of [-1,0,1])B(0xa6d086,k,.75,j+i,.9,.18,.96)
       }
       desk(10.66,j,1.3,2.34,.55)
      }
     }
    }
   }
   for(let j of [26.3,37.9]){
    B(base==='#005243'?0x135146:0x723c36,0,3.11,j,4.35,.69,.11);
    L(j<30?(J?'LECTURE  01     |     CIRCUITS LAB':'LECTURE  01    |    COMPUTER LAB'):'LIBRARY     |     CANTEEN ↑',0,3.11,j-.066,4.34,.62,base);
    for(let t of [-1,1])B(steel,t*1.8,3.51,j,.02,.39,.03)
   }
   signIn('EXIT    /    MAIN GATE',0,24.71,2.98,3.78,PI);
   B(trim,0,1.75,47.76,5.47,3.17,.23);signIn(J?'JAPURA TECH':'NSBM',0,47.57,2,4.85);
   for(let t of [-1,1]){
    const door=t<0?29.3:41.3;
    person([[0,19],[0,door],[t*4.1,door],[0,door],[0,45],[0,door]].map(([u,v],j)=>[X+s*v,z+s*u,j===2?8:1]));
    wing(t*23.27,33,7.35,22,J?3:4,J);
    for(let i=0;i<4;i++)G(t*18.4,26+i*4,.7);
   }
   // Facade strips follow an arc. Each section has a physical slab, not a billboard.
   function arc(rad,start,end,center,segments,stories){
    const A=(a,y,r)=>P(r*sin(a),y,center+(J?1:-1)*(r*cos(a)-rad));
    for(let i=0;i<segments;i++){
     const a=start+(end-start)*i/segments,b=start+(end-start)*(i+1)/segments,m=(a+b)/2;
     const [px,,pz]=A(m,0,rad);tile(px,pz);
     function band(c,y,h,r,k){
      face([c,c,tint(c,.8),tint(c,.8)],A(a,y+h,r),A(b,y+h,r),A(b,y,r),A(a,y,r));
      face(tint(c,1.1),A(a,y+h,r),A(b,y+h,r),A(b,y+h,k),A(a,y+h,k));
      face(tint(c,.73),A(a,y,r),A(b,y,r),A(b,y,k),A(a,y,k));
      if(!i||i===segments-1){
       const l=i?b:a;face(c,A(l,y,r),A(l,y+h,r),A(l,y+h,k),A(l,y,k))
      }
     }
     const side=J?-1:1,opening=abs(rad*sin(m))<3.5;
     for(let j=opening?1:0;j<stories;j++){
      const y=j*2.62;
      band(glass,y,2.63,rad,rad-side*3.2);
      band(chalk,y+1.88,.77,rad+side*.45,rad-side*3.23);
      band(0xd7dfd9,y,.48,rad+side*.09,rad-side*3.1);
      rod(chalk,A(a,y,rad),A(a,y+2.64,rad),.085,.085,5);
      if(J&&j===2&&i>=12&&i<17)band([0x174da7,0xffc72a,0xc6362c,0xffffff,0xf78331][i-12],y+.03,2.31,rad-.56,rad);
      if(!J&&(i%8===1||i%8===2||j===stories-1)){
       band(i%3===0?0x578d31:leaf,y+1.92,.57,rad+.49,rad+.41);
       for(let f=0;f<4;f++){
        let v=a+(b-a)*f/4;rod(f%2?0x5e992e:leaf,A(v,y+2,rad+.5),A(v,y+rr(1.11,1.89),rad+.53),.121,.041,4,false)
       }
      }
     }
     let h=stories*2.62;
     band(chalk,h,.38,rad+side*.54,rad-side*3.36);
     band(J?0x939496:0x8dab49,h+.38,.09,rad,rad-side*3);
     const [cx,,cz]=A(m,0,rad-side*1.46);
     if(!opening)block(cx,cz,3.05+abs(sin(m))*.66,1.75+abs(sin(m))*2.65,h+.46)
    }
   }
   if(J){
    wing(-13.9,18.53,9.5,5.2,4,true);
    wing(-14,10.25,10.8,6.2,2);
    B(chalk,-14,3.5,7.05,11,2.94,.28);
    L('FACULTY OF TECHNOLOGY',-14,3.69,6.89,10.67,1.66,'#80655b','University of Sri Jayewardenepura');
    B(0x80392d,-14,1.17,6.91,5.9,2.32,.18);B(chalk,-14,2.53,6.2,10.93,.36,1.64);
    for(let i=-18;i<=-10;i+=2)B(chalk,i,1.25,5.45,.23,2.5,.23,true);
    arc(16,-.55,.99,17.8,20,3);
    wing(14.82,13.7,3.9,5.1,3,true);
    for(let i=-2;i<=2;i++){
     if(i===0)continue;
     let u=i*2.95;B(0xc8b7b0,u,2.12,11.5,.37,4.24,.46,true);B(chalk,u,4.25,13,.4,.34,3.49)
    }
    B(0xc8b7b0,0,4.34,11.42,12.4,.41,.54);
    B(chalk,0,4.8,13.4,7.48,.49,4.66);
    L('MAIN ENTRANCE',0,4.77,11.04,6.5,.49,base);
    B(0xc8bdb0,0,.055,13.44,13,.09,5);
    for(let t of [-1,1]){
     B(chalk,t*4.95,.31,8.16,2.48,.63,1.46,true);
     for(let i=-1;i<=1;i++)G(4.95*t+i*.69,8.15,.85)
    }
   }else{

    arc(12.9,-1.46,1.46,11.9,32,5);
    for(let t of [-1,1]){
     B(chalk,t*6.44,7.17,14.8,2.04,14.34,4.9,true);
     for(let j=0;j<5;j++)B(0x365c65,t*6.44,2.23+2.62*j,12.3,1.5,.54,.12);
     for(let j=0;j<7;j++)G(t*(9.78+j*1.24),6.84,.73);
     for(let j=0;j<18;j++){
      const a=j*.086,b=a+.086,R=(l,r)=>P(t*r*sin(l),.072,24.8-r*cos(l));
      tile(x,z);face(0x747c81,R(a,15.2),R(b,15.2),R(b,18.33),R(a,18.33));
      for(let r of [15.22,18.27])face(chalk,R(a,r-.07),R(b,r-.07),R(b,r+.07),R(a,r+.07))
     }
    }
    B(chalk,0,3.29,11,9.57,.4,3.56);
    L('NSBM   •   GREEN UNIVERSITY',0,3.37,9.17,9.19,.76,base);
    for(let t of [-1,1])B(steel,t*4.15,1.65,9.66,.2,3.28,.28,true)
   }
   for(let i of [-1,1]){
    let path=[[i*1.7,-5],[i*1.7,2],[i*1.7,7.6],[i*2.35,J?10.3:8.3],[i*1,6],[i*1,2]];
    person(path.map(([u,v],j)=>[X+s*v,z+s*u,j===3?6:1]))
   }
  }
  function temple({x,z,w,d,kind}){
   // Main Road separates the image house and the dagoba in the survey.
   const stupa=kind==='temple',s=stupa?1:-1,y=floorY(x,z),ochre=0x993b2d,brass=0xd69e43,rose=0xe79999,marble=0xfffdf6;
   const P=(u,h,v)=>[x+s*u,y+h,z+s*v],B=(c,u,h,v,a,b,e)=>box(c,...P(u,h,v),a,b,e);
   const wall=(u,v,a,b,h)=>block(x+s*u,z+s*v,a,b,h);
   const C=(col,h,r,k,t,n=36)=>rod(col,P(0,h,0),P(0,k,0),r,t,n);
   tile(x,z);
   B(0xd5b477,0,.014,.92,w+5,.028,d+4.8);
   // Low cloister walls with a scalloped coping.
   for(let t of [-1,1]){
    const m=w/2+1.88;
    B(chalk,m*t,.41,.24,.21,.82,d+3.42);wall(m*t,.24,.2,d+3.42,.95);
    B(ochre,m*t,.083,.24,.23,.16,d+3.5);
    for(let i=-d/2-1.32;i<d/2+1.93;i+=.55){
     ball(chalk,...P(m*t,.83,i),.12,.24,.27,7,4,0);ball(rose,...P((m-.11)*t,.75,i),.044,.072,.081,6,4,0)
    }
    for(let v of [-d/2-1.29,d/2+1.72]){
     B(marble,m*t,.66,v,.47,1.32,.47);
     B(rose,m*t,1.24,v,.53,.091,.53);ball(chalk,...P(m*t,1.42,v),.19,.24,.19,8,5,0)
    }
    const u=(w/2+.84)*t;
    rod(steel,P(u,0,4.52),P(u,4.12,4.52),.039,.026);
    ball(brass,...P(u,4.15,4.52),.067);
    const bands=[0x244ba9,0xffd443,0xc73027,0xffffff,0xf68323];
    const flag=(i,h)=>P(u-t*i*.203,3.97+h-.044*i+.057*sin(i),4.52+.094*sin(i*1.51));
    for(let i=0;i<5;i++)face(bands[i],flag(i,0),flag(i+1,0),flag(i+1,-.7),flag(i,-.7));
    for(let i=0;i<5;i++)face(bands[i],flag(5,-.14*i),flag(6,-.14*i),flag(6,-.14*(i+1)),flag(5,-.14*(i+1)));
    const f=stupa?2.69:2.25;
    rod(0x90642b,P(f*t,.03,4.3),P(f*t,.76,4.3),.105,.047,8);
    rod(brass,P(f*t,.74,4.3),P(f*t,.88,4.3),.061,.229,12);
    bulb(...P(f*t,.948,4.3),.055);tile(x,z)
   }
   if(stupa){
    // A lathed profile gives the dome its bell silhouette and closely stepped base.
    const rings=[[0,3.04],[.12,3.04],[.17,2.97],[.24,2.97],[.29,2.86],[.98,2.86],[1.04,3.04],[1.14,3.04],[1.19,2.78],[1.4,2.78],[1.45,2.93],[1.53,2.93],[1.59,2.55],[1.71,2.47],[1.82,2.59],[1.92,2.42],[2.05,2.4],[2.12,2.5],[2.19,2.48],[2.26,2.22],[2.46,2.28],[2.54,2.36],[2.59,2.22],[2.81,2.21],[2.88,2.29],[2.94,2.15],[3.28,2.08],[3.67,1.94],[4,1.76],[4.34,1.48],[4.62,1.15],[4.83,.69]];
    for(let i=1;i<rings.length;i++){
     const [h,a]=rings[i-1],[k,b]=rings[i];C(i===1?ochre:i%3?marble:0xe4e5ed,h,a,k,b,48)
    }
    for(let j=0;j<36;j++){
     const a=j*PI/18,petal=(r,h)=>P(r*sin(a),h,r*cos(a));
     ball(rose,...petal(2.798,1.293),.09,.094,.09,7,4,0);
     if(j%3===0){
      ball(rose,...petal(2.874,.634),.132,.142,.132,8,5,0);
      ball(chalk,...petal(2.935,.64),.096,.096,.096,8,4,0)
     }
    }
    B(chalk,0,5.03,0,1.17,.72,1.17);
    for(let t of [-1,1])ball(brass,...P(0,5.032,t*.59),.143,.15,.022,9,6,0);
    for(let j=0;j<4;j++)C(marble,5.36+j*.088,.71-j*.04,5.45+j*.088,.73-j*.04);
    for(let j=0;j<15;j++)C(marble,5.712+j*.092,.492-j*.025,5.81+j*.092,.436-j*.025);
    C(brass,7.08,.11,7.81,.018);
    for(let j=0;j<3;j++)ball(brass,...P(0,7.14+j*.204,0),.111-j*.024);
    wall(0,0,5.83,5.83,7.8);
    for(let j of [-1,1]){
     B(chalk,j*.72,.75,3.04,.19,1.5,.25);wall(j*.72,3.04,.19,.25,1.5)
    }
    B(chalk,0,1.58,3.04,1.95,.24,.8);
    B(ochre,0,.41,3.05,1.62,.81,.59);wall(0,3.05,1.62,.59,.82);
    for(let j=-2;j<=2;j++)ball(j%2?rose:chalk,...P(j*.21,.87,3.26),.106,.079,.101);
    label('Temple',x,y+.49,z+3.356,1.46,.4,0,'#9b4533');
   }else{
    // Enter from the road. Steps flank a shallow central threshold.
    const white=0xfff6e6,wood=0x592c25,slate=0x543132;
    B(0xc67953,0,.04,0,w,.08,d);
    for(let t of [-1,1]){
     B(white,t*4.2,1.76,0,.46,3.52,6);wall(t*4.2,0,.46,6,3.52);
     B(white,t*2.83,1.76,2,2.7,3.52,.29);wall(t*2.83,2,2.7,.29,3.52);
     B(white,t*1.43,1.8,2.7,.5,3.6,1.6);wall(t*1.43,2.7,.5,1.6,3.6);
     B(white,t*1.1,1.73,3.35,.44,3.46,.3);wall(t*1.1,3.35,.44,.3,3.46);
     B(ochre,t*3.02,.276,2.22,2.59,.55,.31);
     B(wood,t*.885,1.531,3.51,.139,3.08,.184);
     B(ochre,t*1.29,.21,3.66,.84,.4,.32);
     for(let j=0;j<3;j++)B(ochre,t*1.36,.058+j*.074,4.34-.27*j,1,.1+j*.14,.28);
     B(wood,t*3.03,1.806,2.186,1.17,1.69,.105);B(ink,t*3.03,1.82,2.251,.95,1.41,.05);
     for(let j=-1;j<=1;j++)B(0x997253,t*3.03+.245*j,1.82,2.285,.046,1.42,.049);
     B(wood,t*2.56,1.68,-.36,.22,3.36,.22);wall(t*2.56,-.36,.22,.22,3.36)
    }
    // The back wall has a doorway behind one of its panels (see armoury.js).
    const left=-(w-.35)/2,right=-left;
    for(const [a,c] of [[left,2.05],[3.45,right]]){B(white,(a+c)/2,1.73,-3.22,c-a,3.46,.4);wall((a+c)/2,-3.22,c-a,.4,3.46)}
    B(white,2.75,2.93,-3.22,1.4,1.06,.4);
    B(white,0,3.43,0,8.86,.26,6.63);
    B(white,0,3.127,3.33,3.31,.91,.37);B(wood,0,2.81,3.537,1.93,.41,.087);
    B(ink,0,2.83,3.598,1.69,.239,.051);
    const cap=(u,h,v,rise,a,e,col)=>{
     const edge=(t,f,k)=>P(u+t*a*(1-f)*.5,h+rise*f*f,v+k*e*(1-f)*.5);
     for(let t of [-1,1])for(let i=0;i<15;i++){
      let f=i/15,r=(i+1)/15;
      for(let side of [0,1]){
       const point=(j,n)=>side?edge(j,n,t):edge(t,n,j);
       face(tint(col,.93+.1*sin(i)),point(-1,f),point(1,f),point(1,r),point(-1,r));
       rod(slate,point(-1,f),point(1,f),.03,.03,5,false)
      }
      rod(slate,edge(t,f,1),edge(t,r,1),.06,.06,5,false)
     }
     rod(slate,P(u,h+rise-.04,v),P(u,h+rise+.33,v),.09,.014,8)
    };
    cap(0,3.51,-.35,3.36,9.86,7.25,0x89372a);
    face(white,P(-1.918,3.44,3.594),P(1.918,3.44,3.594),P(0,4.93,3.594));
    for(let t of [-1,1]){
     face(0x763e2b,P(0,5.12,3.91),P(t*2.097,3.486,3.91),P(t*2.097,3.486,.58),P(0,5.12,.58));
     for(let j=0;j<=12;j++){
      let u=j*.174*t,h=5.117-.136*j;rod(slate,P(u,h,3.932),P(u,h,.58),.05,.05,5,false)
     }
     rod(wood,P(0,5.12,3.939),P(t*2.132,3.438,3.939),.094,.094,7)
    }
    ball(brass,...P(0,4.03,3.608),.289,.289,.061,16,9,0);
    ball(chalk,...P(0,4.03,3.653),.211,.211,.062,14,9,0);
    for(let t of [-1,1])for(let j=0;j<6;j++)ball(brass,...P(t*(.278+j*.112),3.91+.112*sin(j),3.632),.077,.055,.049);
    // Recessed shrine with a seated gold figure, lotus altar and lamp row.
    B(0x71262a,0,1.66,-2.988,3.7,3.3,.1);
    ball(0xe8a340,...P(0,2.22,-2.89),.863,.907,.04,27,15,0);
    B(ochre,0,.41,-1.92,3.46,.79,1.82);wall(0,-1.92,3.46,1.82,2.75);
    B(chalk,0,.81,-1.92,3.66,.14,1.99);
    ball(brass,...P(0,1.057,-2.16),.86,.24,.47,18,9,0);
    ball(0xe1962b,...P(0,1.55,-2.18),.51,.63,.362,15,10,0);
    ball(0xffc462,...P(0,2.29,-2.17),.333,.403,.32,19,12,0);
    ball(0x593429,...P(0,2.52,-2.21),.35,.24,.33,16,10,.04);ball(0x593429,...P(0,2.767,-2.23),.146);
    for(let t of [-1,1]){
     ball(0x784423,...P(t*.127,2.305,-1.872),.064,.014,.018);
     rod(brass,P(t*.46,1.86,-2.11),P(t*.54,1.33,-2),.129,.107);
     rod(0xf1ac43,P(t*.54,1.33,-2),P(t*.036,1.226,-1.794),.115,.095);
     bulb(...P(t*1.2,1.18,-1.22),.09);tile(x,z)
    }
    for(let j=-5;j<=5;j++){
     let u=j*.238;ball(j%2?rose:chalk,...P(u,.955,-1.18),.115,.068,.101);
     ball(brass,...P(u,1.018,-1.18),.039)
    }
    bulb(...P(0,3.06,.12),.106)
   }
   for(let t of [-1,1]){
    const [u,,v]=P(t*(w/2+1.04),0,-d/2-.61);palm(u,v,7.8,true);
    const [i,,j]=P(t*(w/2+1.16),0,1.39);shrub(i,j,.81,true)
   }
  }
  const goods={
   eat:['Kottu',380,0xbf4530,'RICE & CURRY   •   KOTTU'],grocer:['Mangoes',100,0x116455,'GROCERIES   •   TEA   •   MILK'],
   books:['Notebook',150,0x275779,'SCHOOL SUPPLIES'],saloon:['Haircut',300,0x28636a,'CUTS & SHAVES'],
   market:['Bananas',80,0x7b6134,'FARM PRODUCE'],cafe:['Milk tea',70,0x995641,'COFFEE   •   MILK TEA'],
   repair:['Tool kit',300,0x375f74,'BIKE SERVICE'],hotel:['Egg roti',130,0xb35141,'SHORT EATS   •   RICE']
  };
  const homes=['bungalow','modern','bungalow','villa'];let home=0;
  function village(p){
   const {kind:k,x,z,w,d,name}=p,y=floorY(x,z),half=w/2,edge=z+d/2;
   const b=(c,i,h,j,a,r,e)=>box(c,x+i,y+h,z+j,a,r,e);
   tile(x,z);
   if(k==='uni')return campus(p);
   if(k==='park'){
    b(0x78aa43,0,.023,0,w,.046,d);
    if(name==='Ground'){
     b(0xcbb07f,0,.065,0,9,.043,1.94);
     for(let s of [-1,1]){
      b(chalk,s*3.42,.089,0,.057,.01,1.91);
      for(let j=-1;j<=1;j++)b(0xdebf8b,s*3.92,.4,j*.105,.043,.7,.046);
      b(0xd8ad79,s*3.92,.75,0,.04,.047,.29)
     }
    }else{
     b(0xeccc99,0,.062,0,w,.038,1.23);
     for(let s of [-1,1]){
      b(0x87432b,s*2.63,.53,2.6,2.41,.19,.62);b(0xa7683e,s*2.63,.9,2.28,2.41,.57,.08);
      for(let j of [-1,1])b(ink,s*2.63+j,.28,2.6,.085,.56,.44);
      block(x+s*2.63,z+2.6,2.43,.7,1.2)
     }
     for(let s of [-1,1]){tree(x+s*5,z+3,6,true);palm(x-s*5,z-3,6)}
    }
    return
   }
   if(k==='bus'){
    b(teal,0,2.44,0,w,.17,d);b(0x9d7451,0,.54,-.43,3.8,.18,.54);
    for(let s of [-1,1])b(ink,s*1.91,1.21,-.53,.11,2.42,.12);
    label('BUS STOP',x,y+2.21,edge+.01,3.97,.53,0,'#1d6054','#fff9e8','PALM VALLEY   •   CITY');
    block(x,z-.47,w-.54,.62,2.4);bulb(x,y+2.24,z,.1);return
   }
   if(k==='stupa'||k==='temple')return temple(p);
   if(!goods[k]){
    const destructible=k==='house'&&plots.includes(p)&&beginBuilding;
    const shell=destructible?beginBuilding(p,plots.indexOf(p),y):make();
    const levels=k==='school'||k==='flat'?2:1,h=levels*3.07,paint=pick([0xefca98,0xd49e73,0xecddbd,0xb8d8b8,0xc0c4dc]);
    b(paint,0,h/2-.35,0,w,h+.7,d);block(x,z,w,d,h+2);
    b(0x826658,0,.18,0,w+.05,.36,d+.06);
    if(k==='flat')facade(shell,'flats',x,y-.1,z,w+.4,17.4,d+.4,paint);
    else if(k==='school')facade(shell,'school',x,y-.05,z,w+.6,7.8,d+1.2,paint);
    else{const look=homes[home++%4];facade(shell,look,x,y-.08,z,...{bungalow:[w+.7,4.75,d+1.2],modern:[w*.8,7.1,d+1],villa:[w*.92,7.3,d+1.3]}[look],paint)}
    roof(x,y+h,z,w+.58,d+.59,1.7,pick([0xb45534,0x9e432f,0x51746e]));
    const n=k==='school'?3:1;
    for(let t of [-1,1])for(let i=-n;i<=n;i++)for(let f=0;f<levels;f++){
     let dx=i*w/(2*n+1),win=i!==0||f!==0;
     b(0x7b4932,dx,3.07*f+(win?1.58:1.19),t*(d/2+.027),1.68,win?1.39:2.42,.087);
     if(win){b(0x4b727a,dx,1.58+f*3.07,t*(d/2+.084),1.5,1.25,.074);b(chalk,dx,1.58+f*3.07,t*(d/2+.134),.05,1.25,.036)}
    }
    if(k==='school'){
     b(chalk,0,2.56,d/2+.39,w,.18,.91);
     for(let t of [-1,1])b(chalk,t*(half-.38),1.31,d/2+.68,.19,2.62,.2);
     label(name,x,y+2.97,edge+.63,5.36,.72,0,'#315664').shift=Object.assign([0,.9,.12],{home:true});
    }
    for(let t of [-1,1])if(!road(x+t*half,edge,1.35))shrub(x+t*(half-.48),edge,.69,true);
    if(destructible)endBuilding();
    // Footings hide any gap where the ground slopes under a modelled house.
    tile(x,z);b(0x8d8174,0,-.45,0,w-.12,1,d-.12);
    return
   }
   let [item,price,col,sub]=goods[k];const grocery=k==='grocer'||k==='market',green=0x205e55;
   if(name==='Kiri Kade'){item='Milk';price=140}
   if(name==='Maamage Kade'){item='Bananas';price=90}
   if(name==='Thattayage Kade'){item='Biscuits';price=90}
   const front=d/2,near=front-1.29;
   shops.push({name,item,price,x,w,z:edge+.79,color:col,facing:1,plot:p});
   // Recessed counter, actual corrugated sides and sloping iron awning.
   if(grocery)as(MAT.shutter,()=>b(green,0,1.17,-.66,w,3.98,d-1.32));else b(0xdda673,0,1.17,-.66,w,3.98,d-1.32);
   block(x,z-.66,w,d-1.32,3.42);
   b(0x302830,0,1.37,near,w-.22,2.67,.132);
   b(0x917868,0,.033,0,w,.106,d+.32);
   for(let t of [-1,1]){
    if(grocery)as(MAT.shutter,()=>b(green,t*(half-.11),1.42,0,.22,2.9,d));else b(col,t*(half-.11),1.42,0,.22,2.9,d);
    block(x+t*(half-.11),z,.22,d,3);
    if(grocery)for(let i=0;i<d-.1;i+=.215)b(0x347369,t*(half+.011),1.44,i-d/2,.064,2.89,.034)
   }
   if(grocery){
    b(green,0,3.15,-.37,w+.34,.21,d-.3);
    for(let i=0;i<=w;i+=.219)rod(0x386159,[x+i-half,y+3.33,edge-1.17],[x+i-half,y+3.1,edge+.68],.03,.03,4,false);
    face(0x283f41,[x-half-.27,y+3.33,edge-1.17],[x+half+.27,y+3.33,edge-1.17],[x+half+.27,y+3.1,edge+.68],[x-half-.27,y+3.1,edge+.68]);
    if(name==='Grocery 01'){
     b(0xb197bf,0,4.09,-1.29,w-.15,2.24,d-2.63);
     roof(x,y+5.17,z-1.29,w+.45,d-2.31,1.13,0x335b4c);
     for(let t of [-1,1]){
      b(chalk,t*1.66,4.48,front-2.56,1.07,1.06,.13);b(ink,t*1.66,4.48,front-2.48,.89,.88,.04);
      for(let j of [-.18,.18])b(chalk,t*1.66+j,4.48,front-2.45,.051,.91,.07);
      b(chalk,t*1.66,4.54,front-2.45,.94,.06,.05);
      roof(x+t*1.66,y+5.01,edge-2.99,2.41,1.65,.87,0x355b48)
     }
    }
   }else{
    // Hotels carry real upper floors over the open counter.
    if(k==='hotel')facade(make(),'inn',x,y+3.02,z-.1,w+.3,10.4,d,0xffffff);
    roof(x,y+3.05,z,w+.59,d+.47,1.36,0x9d4a35);tile(x,z)
   }
   if(k!=='hotel'&&k!=='cafe'){facade(make(false,false,90),'shutter',x,y-.02,z-d/2-.42,min(4.6,w*.68),2.75,.55,0xffffff,PI);tile(x,z)}
   const bg='#'+col.toString(16).padStart(6,'0');
   b(ink,0,2.715,front+.23,w,.746,.13);
   label(name,x,y+2.717,edge+.316,w*(grocery?.54:.985),.723,0,bg,'#fff7e0',sub);
   if(grocery){
    for(let t of [-1,1]){
     label(t>0?'CEYLON':'FRESH',x+t*w*.384,y+2.72,edge+.31,w*.222,.69,0,t>0?'#af2936':'#df8120','#fff6d0',t>0?'TEA':'DAILY');
     b(t>0?0xf6cf38:0x9a2d2d,t*(half-.31),1.2,front+.04,.56,2.32,.1);
     for(let j=0;j<3;j++)label(t>0?'Lemon':'Tea',x+t*(half-.31),y+.475+j*.72,edge+.105,.53,.63,0,t>0?'#ffd832':'#a73036',t>0?'#972828':'#f8e0ba',t>0?'CREAM':'CEYLON')
    }
   }
   tile(x,z,62);
   const pack=[0xd93a2c,0xefa923,0x62a44a,0xedc53c,0x2a97ae,0xe57887,0x237459,0xeadecd];
   if(grocery||k==='books'){
    for(let side of [-1,1]){
     const width=half-1.36,u=side*(half-.68-width/2);
     for(let j=0;j<5;j++){
      const h=.24+.41*j;
      b(0xc0baaa,u,h,front-.39,width,.05,.49);
      for(let i=0,n=Math.floor(width/.205);i<n;i++){
       const v=u+width*((i+.5)/n-.5),a=pick(pack),H=rr(.24,.365);
       b(a,v,h+H/2+.03,front-.325,.184,H,.221);
       if(grocery){b(chalk,v,h+.18,front-.208,.14,.053,.021);if(j===2)b(a,v,h+H+.064,front-.32,.087,.08,.104)}
      }
     }
     block(x+u,edge-.39,width,.48,2.15);
     if(grocery)for(let j=0;j<6;j++){
      b(j%2?0xffb738:0xd52b1b,side*.72,2.19-j*.23,front,.21,.215,.11);
      b(chalk,side*.72,2.2-j*.23,front+.066,.16,.04,.015)
     }
    }
    for(let j=0;j<3;j++){
     b(0x2e5c97,0,.27+j*.32,front-.71,1.15,.18,.64);
     for(let i=-2;i<=2;i++)ball(j===2?0xf3b543:0x86af3f,x+i*.206,y+.391+j*.32,edge-.503,.097,.097,.105,5,3)
    }
    block(x,edge-.71,1.15,.67,1.2)
   }else{
    b(0x805134,0,.51,front-.59,w*.72,1.03,.82);b(0xffce85,0,1.07,front-.59,w*.76,.11,.87);block(x,edge-.59,w*.74,.85,1.1);
    for(let t of [-1,1]){
     b(k==='saloon'?0x8dbdc9:0xa29379,t*w*.29,1.62,near+.164,w*.22,1.24,.1);
     if(k==='saloon')b(0x993d26,t*w*.29,1.26,front-.32,.54,.294,.38);
     else if(k==='repair')rod(ink,[x+t,y+1.59,edge-.74],[x+t,y+1.59,edge-.51],.48,.48,12);
     else for(let i=1;i<=3;i++)rod(i%2?steel:chalk,[x+t*i*.62,y+1.13,edge-.55],[x+t*i*.62,y+1.37,edge-.55],.19,.23,10)
    }
   }
   bulb(x,y+2.26,edge+.15,.088)
  }
  for(const p of plots)village(p);
  for(const shop of shops)if(shop.plot?.kind==='grocer'){
   person([[shop.x,shop.z-1.76,1,0]],shop)
  }
  person([[46,-5.86,3],[49.62,-6.37,3],[49.62,-4.08,4],[49.62,-.23,12],[49.62,-4.71,2],[49.62,-6.45,3]],null,'monk');
  person([[47.85,-16.67,4],[51.52,-17.23,7],[55.13,-16.48,2],[55.43,-20.1,5],[55.47,-16.29,3],[51.43,-16.35,3]],null,'monk');
  // Keep original receipt order for the stalls at Lantern Market and Palm Fair.
  const order=['Restaurant','Grocery 01','Saloon','Book Shop','Spice Cart','Lanka Crafts','Gelato','Sweet House','Paper Moon','Flower Shop','Fairground','Hill Tea'];
  const rank=s=>order.includes(s.name)?order.indexOf(s.name):99;
  shops.sort((a,b)=>rank(a)-rank(b));
  // The west run. Leave open paddy between stands of rubber and coconut.
  const highway=routes[14];
  // Long raised bunds separating paddies, set to the exact ground triangles.
  for(let j=105;j<highway.length-30;j+=34){
   const a=highway[j];if(a.x>2260)continue;
   for(let s of [-1,1]){
    const start=24+6*cos(s*j);
    const field=(i,r)=>[a.x+i,a.z+s*(start+r)];
    const Q=(i,r,h)=>{let [u,v]=field(i,r);return [u,floorY(u,v)+h,v]};
    let clear=true;for(let i=-21;i<=21;i+=3)if(road(...field(i,0),2))clear=false;
    if(!clear)continue;
    tile(a.x,a.z+s*(start+10),130);
    for(let i=-21;i<21;i+=3)for(let r=0;r<18;r+=3){
     const c=(j%3===0?0xbabd46:0x8bb744);
     face(tint(c,1+.063*sin(i)),Q(i,r,.088),Q(i+3,r,.088),Q(i+3,r+3,.088),Q(i,r+3,.088));
     if(i%9===0)rod(0x5f8a3d,Q(i,r,.124),Q(i,r+3,.124),.124,.124,4,false);
     if(r%9===0)rod(0x708b3f,Q(i,r,.126),Q(i+3,r,.126),.13,.13,4,false)
    }
   }
  }
  for(let j=0;j<highway.length;j++){
   let {x,z,tx,tz}=highway[j];if(x<395||x>2310)continue;
   if(j%50===0)sign(x+tx*6.2,z+tz*6.2,-PI/2,'↑  Palm City',((2350-x)/1000).toFixed(1)+' km');
   for(let s of [-1,1]){
    let a=x+s*tx*5.48,b=z+s*tz*5.48;
    if(j%4===1){
     tile(a,b,95);let h=floorY(a,b);box(chalk,a,h+.44,b,.18,1,.18);box(ink,a,h+.69,b,.187,.18,.187)
    }
    if(j%9===0&&sin(x*.014+s)>.12)palm(x+tx*s*8,z+tz*s*8,rr(6,10));
    if(j%3===0&&sin(x*.009+s*1.6)>.1){
     let R=rr(13,24);tree(x+tx*s*R,z+tz*s*R,rr(4,8),j%11===0)
    }
   }
  }
  for(let x=432;x<2330;x+=16)for(let s of [-1,1]){
   for(let i=0;i<4;i++){
    let u=x+rr(-7,7),z=s*rr(107,195)-32,h=rr(7,21);
    if(road(u,z,10))continue;
    tile(u,z);const y=floorY(u,z);as(MAT.bark,()=>rod(0x5f5943,[u,y-1,z],[u,y+h*.7,z],.48,.23,5,false));
    clump(pick([0x3a7659,0x3b8053,0x659344]),u,y+h*.71,z,h*.59,h*.55,h*.55,5,3,.22)
   }
  }
  for(let x of [512,782,1110,1429,1691,1980,2203]){
   const p=highway.find(a=>a.x>x),s=(x%2)?1:-1;
   const u=p.x+s*p.tx*17,v=p.z+s*p.tz*17;
   village({kind:'house',x:u,z:v,w:7,d:5});palm(u+5,v,9,true);
   for(let j=0;j<13;j++)shrub(u+rr(-17,17),v-s*rr(8,13),rr(.62,1.4),j%3===0)
  }
  sign(139,-6.5,-PI/2,'Palm City   ↑','Via Road 1');
  sign(-133,-23.64,PI/2,'Universities   →','Japura  •  NSBM');
  sign(373,-60,-PI/2,'↑  Palm City','2.0 km');
  sign(2315,-48,-PI/2,'PALM CITY','City centre   ↑');
  sign(2330,-35,PI/2,'Palm Valley','Boarding   ↑');
  // Downtown starts at 2.35 km west, with clear sidewalks on both sides.
  const city=[],names=['Palm City Hospital','Studio 24','Metro Books','Civic Theatre','හෝමාගම පොලිසිය','City Arcade','Union Plaza','Central Hotel','Lake Finance','Ruby Cinema','City Hall','Vista Tower','Bluebird','Serendib','Central Library','West End'];
  const fronts=['City Cafe','Pepper Kitchen','Page Turners','Metro Mart','Curry House','Pearl Cafe','West Books','Fresh Market'];
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   const x=2380+60*i,z=-114+48*j,n=i*4+j,c=pick([0xc0b1a5,0xe8d1ad,0x89a3a6,0xb77558,0xe3daca]);
   tile(x,z);box(0xb1a99d,x,8.038,z,51,.076,38);
   for(let t of [-1,1]){
    const u=x+t*12,a=rr(15,20),f=3+Math.floor(rr(0,7)),h=f*3.18;
    tile(u,z);city.push({name:names[n],kind:'tower',x:u,z,w:a,d:21});
    const ratio=h/a,look=f>7?'tower':ratio<.62?'office2':ratio<.9?'office3':ratio<1.25?(n%2?'office1':'hotel'):'office4';
    const high=look==='tower';
    if(high){
     // A glazed lobby under the modelled storeys. It stays inside the plain
     // tower's walls, so Performance graphics never shows it.
     tile(u,z);box(0x9a9184,u,8.25,z,a-.1,.5,20.9);box(0x26343b,u,9.9,z,a-1.1,3.9,19.7);
     for(let q of [-1,1])for(let k=-3;k<=3;k++)box(0xb9b1a3,u+k*(a-.8)/6,9.9,z+q*10.1,.42,3.9,.6);
     for(let q of [-1,1])for(let k=-2;k<=2;k++)box(0xb9b1a3,u+q*(a/2-.35),9.9,z+k*4.6,.5,3.9,.42)
    }
    facade(make(),look,u,high?11.75:7.98,z,high?a*1.02:a+.4,high?h*1.75-3.8:h+2,21.4,0xffffff);
    box(c,u,8+h/2,z,a,h,21);block(u,z,a,21,h+.76);
    box(chalk,u,8+h,z,a+.61,.54,21.8);box(steel,u,8+h+1.1,z,a*.45,2,9);
    const windows=make(false,false,205);windows.swap=2;
    for(let l=0;l<f;l++){
     let y=9.75+l*3.18;
     for(let q of [-1,1]){
      for(let k=-2;k<=2;k++){
       box(0x365c73,u+k*a*.185,y,z+q*10.53,a*.156,1.86,.12);
       box(0x31596c,u+q*(a/2+.06),y,z+3.85*k,.14,1.86,3.18)
      }
     }
    }
    windows.night=Uint8Array.from(windows.colors,(v,k)=>(Math.floor(k/72)*17+n*73)%7<3?[251,184,94][k%3]:v*.39);
    tile(u,z);box(ink,u,11.6,z+10.86,a,.85,1.42);
    if(t===-1&&(n===0||n===4)){
     const cc=n?0x213d6e:0x20848b;
     box(cc,u,11.68,z+11.6,14,1.43,.19);
     label(names[n],u,11.68,z+11.74,14,1.42,0,n?'#193671':'#156969','#ffffff',n?'POLICE   /   HOMAGAMA':'EMERGENCY   /   OPEN 24 HOURS');
     box(cc,u,11,z+12.1,8,.23,3.75);
     for(let k of [-1,1])box(chalk,u+3.7*k,9.5,z+13.6,.22,3,.22);
     if(!n){box(chalk,u,14.54,z+10.84,4.22,4.22,.33);for(let k of [-1,1])box(0xd73845,u,14.54,z+11.09,k>0?1:3.27,k>0?3.27:1,.18)}
    }else if(t===-1)label(names[n],u,11.65,z+11.59,a-.6,1.18,0,'#253f4a');
    const trim=[0x214557,0x995032,0x3b6964,0x916247][(n+(t>0?2:0))%4];
    // The plain tower's own trim; modelled towers have theirs built in.
    make().swap=2;
    for(let q of [-1,1]){
     const side=z+q*10.71;
     box(trim,u,9.65,side,4.8,3.3,.31);
     for(let r of [-1,1]){
      box(0x518197,u+r*.74,9.45,side+q*.198,1.35,2.77,.149);
      box(chalk,u+r*.18,9.47,side+q*.29,.058,.37,.04);
      box(trim,u+r*(a*.5-.47),8+h/2,side,.65,h,.51)
     }
     box(trim,u,11.13,side+q*.62,5.42,.22,1.82)
    }
    if(n%3===0)for(let l=1;l<f;l+=2)box(trim,u,8.12+3.18*l,z,a+.37,.31,21.45);
    if(n%2===0)box(0x4b6c5b,u,8+h+.37,z,a-1,.26,19);
    tile(u,z);
    for(let q of [-1,1]){
     let a=x+t*22.11,b=z+q*16.4;tile(a,b);rod(steel,[a,8,b],[a,13.6,b],.102,.079);
     box(ink,a,13.71,b,.59,.16,.59);bulb(a,13.44,b,.2)
    }
   }
   if(j===1||j===2){
    const idx=i*2+j-1,shop={name:fronts[idx],x,z:z+13.7,w:9,d:5,kind:['cafe','eat','books','market'][idx%4]};
    village(shop);city.push(shop);
    for(let t of [-1,1]){tree(x+t*8,z+14.3,6,n%2===0);palm(x+t*13,z-14.47,8)}
    person([[x-20,z+18,2],[x,z+18,4],[x+20,z+18,1],[x,z+18.2,1]]);
    person([[x+19,z-17,1],[x,z-17,2],[x-19,z-17,1],[x-12,z-17,3]])
   }else for(let t of [-1,1])tree(x+t*14,z+14,6,n%3===0)
  }
  for(const p of plots.filter(p=>p.kind==='uni'))shops.push({name:p.name+' Canteen',x:p.x+(p.rotation?1:-1)*16,z:p.z,w:0,upstairs:true,item:'Egg roti',price:120});
  return city
 }
 return {plots,roads,width,terrain,reserve,build,prepare}
})();
if(typeof module!=='undefined')module.exports=districtV11;
