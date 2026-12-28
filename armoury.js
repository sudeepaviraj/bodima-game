"use strict";
// Weapon models, their finishes, and the hidden storeroom behind the shrine hall.
function valleyArmoury({T,MAT,rules,list,make,tile,box,rod,ball,face,roof,label,block,blocks,as,aside,bulb,person,crowd}){
 const {sin,cos,min,max,abs,floor,hypot,PI}=Math,M=T.Matrix4,V=T.Vector3;
 // ---- Finishes ------------------------------------------------------------
 const hash=(x,y,z=0)=>{const n=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-floor(n)};
 function noise(x,y,z=0){
  const a=floor(x),b=floor(y),u=x-a,v=y-b,s=u*u*(3-2*u),t=v*v*(3-2*v);
  return (hash(a,b,z)*(1-s)+hash(a+1,b,z)*s)*(1-t)+(hash(a,b+1,z)*(1-s)+hash(a+1,b+1,z)*s)*t
 }
 const mix=(a,b,f)=>{f=max(0,min(1,f));let c=0;for(const s of [16,8,0])c|=Math.round((a>>s&255)*(1-f)+(b>>s&255)*f)<<s;return c};
 // Each pattern gets the distance along the weapon and up its side, in metres.
 const finishes=[
  {kind:MAT.smooth,accent:0x3c424c,at:(z,y)=>mix(0x2b2f37,0x363b45,noise(z*90,y*90))},
  {kind:MAT.metal,accent:0xf3d489,at:(z,y,s)=>{
   const swirl=sin(z*95+2.6*sin(y*120+s))+sin(y*170+2.2*sin(z*70));
   return abs(swirl)<.34?0x8a5a17:mix(0xd99b2f,0xf6cd6a,noise(z*40,y*60,s))}},
  {kind:MAT.smooth,accent:0xb4552c,at:(z,y,s)=>{
   const u=z/.05,v=y/.05,a=u-floor(u)-.5,b=v-floor(v)-.5,d=hypot(a,b),petal=.3+.09*cos(6*Math.atan2(b,a));
   return d<.09?0xe8b04a:d<petal&&d>petal-.1?0xf3ead6:d<.17?0xb4552c:hypot(abs(a)-.5,abs(b)-.5)<.12?0xf3ead6:mix(0x1b2f63,0x27468c,noise(z*70,y*70,s))}},
  {kind:MAT.paint,accent:0xffcf33,at:(z,y)=>{
   const band=(z+y*.6)*14;
   return y>.098?(floor(z/.012)+floor(y/.012))%2?0xf7f1dc:0x15181c:band-floor(band)<.16?0xffcf33:0x1d8c4c}},
  {kind:MAT.smooth,accent:0xd9a25f,at:(z,y,s)=>{
   const ring=sin(y*620+7*noise(z*16,y*42,s)+z*14);
   return mix(0x5e2c14,0xa65a2a,.5+.38*ring+.24*(noise(z*160,y*26,s)-.5))}},
  {kind:MAT.smooth,accent:0x55624a,at:(z,y,s)=>{
   const a=noise(z*34,y*46,s),b=noise(z*29+7,y*39+3,s+4);
   return a>.62?0x2c3a2b:b>.6?0x8d9a72:a<.3?0x59503a:0x546a45}},
  {kind:MAT.paint,accent:0xbfe3ff,at:(z,y,s)=>{
   // Cut facets: the nearest of a jittered grid of points.
   const u=z*42,v=y*42;let best=9,next=9,id=0;
   for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){
    const a=floor(u)+i,b=floor(v)+j,d=hypot(a+hash(a,b,s)-u,b+hash(b,a,s+2)-v);
    if(d<best){next=best;best=d;id=hash(a*3,b*5,s)}else next=min(next,d)
   }
   return next-best<.07?0x9fd2ff:mix(0x0c2a86,0x2f7be0,id)}},
  {kind:MAT.paint,accent:0xffc53a,at:(z,y,s)=>{
   const f=(y-.03)*12+.55*sin(z*85+s)+.35*sin(z*190);
   return f<.22?0x16110f:f<.5?0xffc53a:f<.66?0xf3efe2:f<.72?0x16110f:mix(0xb51f1c,0xd83a24,noise(z*60,y*60,s))}}
 ];
 const gunmetal=0x24272d,rubber=0x17191d;
 // ---- Models --------------------------------------------------------------
 // A tube between two outlines, cut into small cells that carry the pattern.
 function shell(finish,z0,z1,from,to,cell,capped=true){
  const nz=max(1,Math.round((z1-z0)/cell)),n=from.length,at=(e,f,k)=>{
   const a=from[e],b=from[(e+1)%n],c=to[e],d=to[(e+1)%n],p=[0,1].map(i=>(a[i]*(1-f)+b[i]*f)*(1-k)+(c[i]*(1-f)+d[i]*f)*k);
   return [p[0],p[1],z0+(z1-z0)*k]
  };
  as(finish.kind,()=>{for(let e=0;e<n;e++){
   const a=from[e],b=from[(e+1)%n],ne=max(1,Math.round(hypot(a[0]-b[0],a[1]-b[1])/cell));
   for(let i=0;i<nz;i++)for(let j=0;j<ne;j++){
    const p=[at(e,j/ne,i/nz),at(e,(j+1)/ne,i/nz),at(e,(j+1)/ne,(i+1)/nz),at(e,j/ne,(i+1)/nz)],s=p[0][0]+p[2][0]<0?1:0;
    // Colours blend across each cell, which keeps small patterns smooth.
    face(p.map(([x,y,z])=>finish.at(z,y+abs(x)*.3,s)),...p)
   }
  }});
  if(capped)as(MAT.metal,()=>{for(const [k,o] of [[0,from],[1,to]])for(let i=1;i<n-1;i++){
   const z=k?z1:z0;face(gunmetal,[...o[0],z],[...o[i],z],[...o[i+1],z])
  }})
 }
 const plate=(w,y0,y1,b=.006)=>[[-w,y0],[-w,y1-b],[-w+b,y1],[w-b,y1],[w,y1-b],[w,y0]];
 const metal=(c,...a)=>as(MAT.metal,()=>box(c,...a)),tube=(c,a,b,r,t=r,n=12)=>as(MAT.metal,()=>rod(c,a,b,r,t,n));
 function grip(look,cell){
  // Sheared so the hand rests at a natural angle. The palm is the origin.
  const rows=Math.round(.126/cell/1.2),wide=Math.round(.05/cell);
  for(let i=0;i<rows;i++){
   const y0=-.062+i*.126/rows,y1=y0+.126/rows,z=y=>.18*y-.002,w=.0145;
   as(MAT.smooth,()=>{
    const p=(x,y,e)=>[x,y,z(y)+e*.025];
    for(const s of [-1,1])for(let k=0;k<wide;k++){
     const a=-1+2*k/wide,b=a+2/wide,c=(y,e)=>look===finishes[0]?(i+k)%2?0x1b1d22:0x25282e:look.at(z(y)+e*.025,y+.05,s>0?0:1);
     face([c(y0,a),c(y0,b),c(y1,b),c(y1,a)],p(s*w,y0,a),p(s*w,y0,b),p(s*w,y1,b),p(s*w,y1,a))
    }
    for(const e of [-1,1])face(rubber,p(-w,y0,e),p(w,y0,e),p(w,y1,e),p(-w,y1,e))
   })
  }
  metal(look.accent,0,-.066,-.014,.033,.009,.056)
 }
 function guard(z){
  const at=[[z,.056],[z+.004,.03],[z+.02,.02],[z+.042,.022],[z+.052,.036],[z+.054,.058]];
  for(let i=1;i<at.length;i++)tube(gunmetal,[0,at[i-1][1],at[i-1][0]],[0,at[i][1],at[i][0]],.0032,.0032,6);
  tube(0x9298a1,[0,.056,z+.028],[0,.03,z+.021],.003,.0025,6)
 }
 function pistol(look,cell){
  grip(look,cell);guard(.026);
  shell(look,-.034,.148,plate(.0155,.086,.122),plate(.0155,.086,.122),cell);
  as(MAT.smooth,()=>box(gunmetal,0,.074,.05,.0275,.024,.166));
  metal(0x15171b,0,.063,.108,.02,.006,.046);
  tube(0x9ba1a9,[0,.106,.147],[0,.106,.156],.0082);tube(0x08090b,[0,.106,.1561],[0,.106,.1565],.0052);
  for(const s of [-1,1]){
   for(let i=0;i<6;i++)metal(0x101216,s*.0158,.102,-.027+i*.0062,.0012,.024,.0024);
   metal(0x0e1013,s*.0159,.106,.052,.001,.011,.034);
   metal(look.accent,s*.0148,.075,.012,.0014,.006,.022)
  }
  metal(0x111317,0,.126,-.024,.017,.008,.008);metal(0x111317,0,.125,.136,.0045,.008,.009);
  for(const s of [-1,1])as(MAT.smooth,()=>ball(0xf2f5ef,s*.0052,.1262,-.0283,.0017,.0017,.0006,6,4,0));
  as(MAT.smooth,()=>ball(0xff8a3d,0,.1262,.1312,.0017,.0017,.0006,6,4,0))
 }
 function rifle(look,cell){
  grip(look,cell);guard(.028);
  shell(look,-.085,.165,plate(.02,.056,.12),plate(.02,.056,.12),cell);
  shell(look,.17,.43,plate(.0215,.062,.116,.012),plate(.018,.07,.112,.01),cell);
  shell(look,-.34,-.11,[[-.017,-.02],[-.017,.092],[-.01,.104],[.01,.104],[.017,.092],[.017,-.02]],[[-.017,.052],[-.017,.092],[-.01,.104],[.01,.104],[.017,.092],[.017,.052]],cell);
  as(MAT.smooth,()=>{box(rubber,0,.042,-.348,.036,.13,.018);box(rubber,0,.083,-.097,.026,.034,.03)});
  // Curved magazine, barrel with a slotted tip, and rail.
  for(let i=0;i<5;i++)as(MAT.metal,()=>box(i%2?0x2a2e35:0x30343c,0,.044-i*.026,.103+.0024*i*i,.025,.028,.056-.001*i));
  metal(look.accent,0,-.076,.143,.029,.009,.056);
  tube(0x34383f,[0,.093,.43],[0,.093,.57],.0088);tube(gunmetal,[0,.093,.562],[0,.093,.622],.0135);
  for(const s of [-1,1])for(let i=0;i<3;i++)metal(0x07080a,s*.0128,.093,.577+i*.014,.003,.008,.007);
  tube(0x050607,[0,.093,.6221],[0,.093,.6226],.0075);
  metal(gunmetal,0,.1225,.14,.017,.006,.56);for(let i=0;i<26;i++)metal(0x15181c,0,.128,-.13+i*.0212,.0185,.006,.0105);
  // Optic, front post, and the strip of solar cells that gives it its name.
  for(const z of [.0,.07])metal(gunmetal,0,.139,z,.022,.02,.014);
  tube(0x1d2025,[0,.165,-.045],[0,.165,.115],.0175,.0175,18);tube(0x1d2025,[0,.165,.1],[0,.165,.135],.0175,.023,18);tube(0x1d2025,[0,.165,-.066],[0,.165,-.045],.021,.0175,18);
  as(MAT.paint,()=>{rod(0x2f7f97,[0,.165,.1352],[0,.165,.1358],.0195,.0195,18);rod(0x2f7f97,[0,.165,-.0666],[0,.165,-.0661],.0165,.0165,18)});
  tube(gunmetal,[0,.184,.035],[0,.196,.035],.009,.009,10);
  metal(gunmetal,0,.137,.405,.006,.026,.01);
  for(const s of [-1,1]){
   metal(0x0e1013,s*.0206,.096,.045,.0014,.02,.062);metal(look.accent,s*.0207,.066,.02,.0014,.007,.026);
   as(MAT.paint,()=>{for(let i=0;i<7;i++)box(i%2?0x18315e:0x1f4079,s*.0208,.094,.205+i*.027,.0025,.016,.024)})
  }
  as(MAT.metal,()=>rod(0x8c929b,[.02,.11,-.02],[.034,.11,-.02],.0045,.0045,8))
 }
 // Forearms seen in first person. Only the wearer's own view uses them.
 function arms(long,skin){
  as(MAT.skin,()=>{
   const hand=(x,y,z,s)=>{
    ball(skin,x+s*.016,y-.006,z-.012,.0155,.041,.031,12,8,0);
    for(let i=0;i<4;i++){
     const h=y+.026-i*.0185;
     rod(skin,[x+s*.024,h,z+.004],[x+s*.012,h-.002,z+.034],.0092,.0088,8);rod(skin,[x+s*.012,h-.002,z+.034],[x-s*.016,h-.003,z+.032],.0088,.0078,8);
     ball(skin,x+s*.012,h-.002,z+.034,.009,.009,.009,8,6,0);ball(skin,x-s*.016,h-.003,z+.032,.0078,.0078,.0078,8,6,0)
    }
   };
   hand(0,.004,.002,1);
   rod(skin,[-.018,.036,-.02],[-.021,.046,.022],.0098,.0082,8);ball(skin,-.021,.046,.022,.0083,.0083,.0083,8,6,0);
   rod(skin,[.014,-.01,-.03],[.05,-.075,-.125],.0265,.031,14,false);rod(skin,[.05,-.075,-.125],[.13,-.21,-.36],.031,.046,14,false);
   if(long){
    for(let i=0;i<4;i++){
     const z=.262+i*.0195;rod(skin,[-.018,.05,z],[-.028,.075,z+.004],.0095,.009,8);rod(skin,[-.028,.075,z+.004],[-.022,.096,z+.007],.009,.0078,8);
     ball(skin,-.028,.075,z+.004,.0092,.0092,.0092,8,6,0);ball(skin,-.022,.096,z+.007,.0078,.0078,.0078,8,6,0)
    }
    ball(skin,0,.044,.288,.029,.0165,.044,12,8,0);rod(skin,[.018,.05,.262],[.028,.082,.27],.0105,.0085,8);
    rod(skin,[-.006,.036,.262],[-.05,-.045,.14],.0265,.031,14,false);rod(skin,[-.05,-.045,.14],[-.17,-.2,-.09],.031,.046,14,false)
   }
  })
 }
 const build=(type,finish,cell,skin)=>aside(()=>{
  (type?rifle:pistol)(finishes[finish]||finishes[0],cell);
  if(skin===undefined)return;
  // Shade skin by its smooth normal, so round limbs show no bands.
  const q=list.at(-1),from=q.colors.length;arms(type===1,skin);
  for(let i=from;i<q.colors.length;i+=3){
   const f=.94+(.1*q.norm[i+1]+.04*q.norm[i])/127;
   for(let k=0;k<3;k++)q.colors[i+k]=min(255,(skin>>(16-8*k)&255)*f)
  }
 });
 // Repaint a model in place. Every finish has exactly the same vertices.
 const coats=new Map();
 function coat(type,finish,cell,skin){
  const key=[type,finish,cell,skin].join();
  if(!coats.has(key)){
   const temp=make(true);build(type,finish,cell,skin);list.splice(list.indexOf(temp),1);
   coats.set(key,{colors:Uint8Array.from(temp.colors),kind:Uint8Array.from(temp.kind)})
  }
  return coats.get(key)
 }
 function dress(prop,finish,skin){
  const key=finish+','+skin;if(prop.coat===key)return;
  prop.coat=key;
  const {colors,kind}=coat(prop.type,finish,prop.cell,skin);
  prop.colors.set(colors);prop.kind.set(kind);prop.lastPaint=-1;
  if(prop.night)for(let i=0;i<colors.length;i+=3){
   prop.night[i]=min(255,colors[i]*.41+3);prop.night[i+1]=min(255,colors[i+1]*.49+5);prop.night[i+2]=min(255,colors[i+2]*.68+15)
  }
  const a=prop.mesh?.geometry.attributes;
  if(a)for(const k of ['color','kind','night'])if(a[k])a[k].needsUpdate=true
 }
 // Nine characters carry the same two shapes, so each is modelled only once.
 const master=[];
 function carried(type){
  const first=master[type];
  if(first){const copy={...first,matrix:new M(),colors:first.colors.slice(),kind:first.kind.slice()};list.push(copy);return copy}
  const prop=master[type]=make(true);prop.type=type;prop.cell=.01;prop.omit=true;build(type,0,prop.cell);return prop
 }
 const own=[0,1].map(type=>{const prop=make(true);prop.type=type;prop.cell=.0036;prop.omit=prop.close=true;build(type,0,prop.cell,0xb07850);return prop});
 const muzzle=new V(),grab=new M(),turn=new M();
 let shown=null;
 // Hold the weapon in front of the eye. It is drawn small and close so that
 // walls never cut through it; the picture is the same as at full size.
 function firstPerson(actor,camera,c){
  shown=null;
  for(const prop of own)prop.omit=true;
  if(!c.weapon||!actor?.hidden||actor.knocked||c.riding||c.action||c.snack>c.time)return;
  const prop=own[c.weapon-1];if(!prop)return;
  dress(prop,c.finish||0,parseInt(actor.skin,16));
  const age=performance.now()/1000-(actor.strike??-9),kick=age>=0&&age<.16?sin(age/.16*PI):0,long=prop.type;
  const step=c.walk?sin((c.step||0)*1)*.006*c.walk:0,s=.3;
  camera.updateMatrixWorld();
  prop.matrix.copy(camera.matrixWorld)
   .multiply(grab.makeTranslation(s*((long?.115:.125)+step),s*((long?-.2:-.185)-abs(step)*.6+kick*.012),s*(-(long?.37:.47)+kick*(long?.035:.05))))
   .multiply(turn.makeRotationFromEuler(new T.Euler(-(.035+kick*(long?.03:.12)),PI+(long?.045:.06),0,'YXZ')))
   .multiply(grab.makeScale(s,s,s));
  prop.omit=false;shown=prop
 }
 const flash=()=>shown?muzzle.set(0,shown.type?.093:.106,shown.type?.64:.17).applyMatrix4(shown.matrix):null;

 // ---- The storeroom -------------------------------------------------------
 // It backs onto the shrine hall. One of two matching panels is loose.
 const L=45.5,R=52.1,F=2.86,B=6.5,H=2.8,DX=46.87,keeper={x:49.8,z:5.95};
 const lime=0xe9dfc9,wood=0x6b3f25,dark=0x43281a,brass=0xc99a45;
 let door,gate,open=0,want=0,left=0,clock=0;
 aside(()=>{
  tile(48.8,4.6);
  const cx=(L+R)/2,cz=(F+B)/2,w=R-L,d=B-F;
  as(MAT.plaster,()=>{
   box(lime,cx,H/2,B+.1,w+.4,H,.2);box(lime,L-.1,H/2,cz,.2,H,d);box(lime,R+.1,H/2,cz,.2,H,d);box(0xd8cdb6,cx,H+.06,cz+.1,w+.5,.12,d+.3)
  });
  block(cx,B+.1,w+.4,.2,H);block(L-.1,cz,.2,d,H);block(R+.1,cz,.2,d,H);
  as(MAT.stone,()=>{box(0x9c8a76,cx,.02,cz,w,.04,d);box(0x7d6c5c,cx,.16,B+.21,w+.46,.32,.03)});
  roof(cx,H+.1,cz+.12,w+.9,d+.8,1.1,0x89372a);
  // From outside it is a plain temple store: a barred shutter and a water jar.
  as(MAT.wood,()=>{box(dark,50.4,1.65,B+.23,1.3,1.05,.07);for(let i=-2;i<3;i++)box(wood,50.4+i*.25,1.65,B+.28,.22,.96,.03)});
  for(let i=-2;i<3;i++)as(MAT.metal,()=>rod(0x3a3532,[50.4+i*.22,1.16,B+.33],[50.4+i*.22,2.14,B+.33],.012,.012,6));
  as(MAT.stone,()=>{ball(0x9a4d2c,47.2,.42,B+.75,.34,.4,.34,16,10,0);rod(0x9a4d2c,[47.2,.76,B+.75],[47.2,.86,B+.75],.17,.21,16)});

  // Beams and lamps.
  as(MAT.beam,()=>{for(let i=0;i<5;i++)box(dark,L+.7+i*1.3,H-.09,cz,.13,.16,d)});
  for(const x of [47.3,50.3]){as(MAT.metal,()=>rod(0x2c2520,[x,H-.16,4.6],[x,2.27,4.6],.008,.008,6));bulb(x,2.2,4.6,.075);tile(48.8,4.6)}
  // Counter with a saffron cloth.
  as(MAT.wood,()=>{box(wood,49.8,.47,5.12,3.3,.94,.5);box(0x7f4d2d,49.8,.96,5.12,3.46,.06,.6);for(let i=-1;i<2;i++)box(dark,49.8+i*1.05,.47,4.86,.94,.7,.03)});
  block(49.8,5.12,3.4,.55,1.1);
  as(MAT.cloth,()=>box(0xdf8420,49.8,.994,5.12,2.5,.01,.44));
  // Ammunition tins and crates.
  for(const [x,z,y] of [[51.72,3.3,0],[51.72,3.85,0],[51.7,3.55,.42],[51.72,4.4,0]]){
   as(MAT.wood,()=>{box(0x8d6a3f,x,y+.21,z,.6,.41,.5);for(const k of [-.17,.17])box(0x6d4f2d,x,y+.21+k*.9,z,.63,.05,.53)});
   as(MAT.metal,()=>box(brass,x-.32,y+.21,z,.012,.09,.16))
  }
  block(51.72,3.85,.66,1.65,.9);
  for(let i=0;i<4;i++)as(MAT.metal,()=>{box(0x46553a,48.42+i*.2,1.06,5.24,.15,.13,.1);box(0x2e3827,48.42+i*.2,1.13,5.24,.16,.016,.11)});
  // Racks: a dark board behind the monk and another on the side wall.
  as(MAT.wood,()=>{
   box(0x8a6242,49.8,1.72,B-.02,3.9,1.5,.04);for(const y of [1.02,2.43])box(wood,49.8,y,B-.05,4,.07,.1);
   box(0x8a6242,L+.02,1.6,5.0,.04,1.4,2.3);for(const y of [.94,2.26])box(wood,L+.05,y,5.0,.1,.07,2.4)
  });
  const put=(type,finish,m)=>{
   const to=make(false,false,60),e=new V(),k=new V();build(type,finish,.0065);
   for(let i=0;i<to.xyz.length;i+=3){
    e.set(to.xyz[i],to.xyz[i+1],to.xyz[i+2]).applyMatrix4(m);to.xyz[i]=e.x;to.xyz[i+1]=e.y;to.xyz[i+2]=e.z;
    k.set(to.norm[i],to.norm[i+1],to.norm[i+2]).transformDirection(m).multiplyScalar(hypot(to.norm[i],to.norm[i+1],to.norm[i+2]));to.norm[i]=k.x;to.norm[i+1]=k.y;to.norm[i+2]=k.z
   }
   tile(48.8,4.6)
  };
  const hang=(type,finish,x,y,z,yaw,size=1.18)=>{
   put(type,finish,new M().makeRotationY(yaw).multiply(new M().makeScale(size,size,size)).setPosition(x,y,z))
  };
  for(let i=0;i<6;i++)hang(1,[1,2,6,7,4,5][i],i%2?50.55:48.75,2.12-floor(i/2)*.42,B-.09,PI/2);
  for(let i=0;i<8;i++)hang(0,i,L+.09,1.98-floor(i/4)*.5,4.2+(i%4)*.5,0,1.35);
  // Two pistols lie on the cloth.
  for(const [x,f] of [[49.55,1],[50.35,6]])put(0,f,new M().makeRotationY(.5).multiply(new M().makeRotationZ(PI/2)).multiply(new M().makeScale(1.2,1.2,1.2)).setPosition(x,1.022,5.05));
  label('නොමිලේ',49.8,2.6,B-.02,1.5,.27,PI,'#4a2414','#f6cf7e','FREE  •  TAKE ONLY WHAT YOU NEED');

  // The matching panels inside the hall. The left one, seen from the door, slides.
  const panel=(x,z)=>{
   as(MAT.wood,()=>{
    box(0x5f3220,x,1.2,z,1.44,2.4,.07);
    for(const s of [-1,1]){box(dark,x+s*.66,1.2,z-.045,.1,2.36,.05);box(dark,x,1.2+s*1.12,z-.045,1.4,.1,.05)}
    box(dark,x,1.2,z-.04,1.24,.07,.04);
    for(const h of [.63,1.77])box(0x7a4329,x,h,z-.042,1.06,.88,.03)
   });
   as(MAT.metal,()=>{for(const h of [.63,1.77]){
    for(let k=0;k<8;k++){const a=k*PI/4;ball(brass,x+.17*cos(a),h+.17*sin(a),z-.062,.06+.05*abs(cos(a)),.06+.05*abs(sin(a)),.012,8,5,0)}
    ball(brass,x,h,z-.068,.07,.07,.02,12,6,0)
   }})
  };
  tile(49.6,0);panel(52.37,2.42);
  door=make(true);panel(0,0);door.matrix.setPosition(DX,0,2.49);
  block(DX,2.66,1.4,.4,3.46);gate=blocks.at(-1);
  person([[keeper.x,keeper.z,1,PI]],true,'monk')
 });
 const monk=crowd.at(-1);monk.name='Loku Hamuduruwo';monk.line='Take only what you need.';
 const inside=(x,z)=>x>L&&x<R&&z>F-.1&&z<B,doorway=(x,z)=>abs(x-DX)<.78&&z>2.3&&z<3.35;
 function update(t,actor,camera,c){
  const dt=min(.1,max(0,t-clock));clock=t;
  const people=[c,...(c.peers?.values()||[])].filter(a=>a&&Number.isFinite(a.x)&&!a.riding);
  // A friend stepping through holds it open for everyone who can see it.
  if(people.some(a=>doorway(a.x,a.z))){want=1;left=2.5}
  else if(want&&(left-=dt)<=0)want=0;
  open+=max(-dt*1.5,min(dt*1.5,want-open));gate.open=open>.72;
  const back=min(1,open/.3),slide=max(0,(open-.3)/.7);
  door.matrix.makeTranslation(DX+1.4*slide*slide*(3-2*slide),0,2.49+.44*back);
  c.time=t;firstPerson(actor,camera,c)
 }
 return {carried,dress,update,flash,finishes,monk,keeper,inside,
  atDoor:(x,z)=>abs(x-DX)<.8&&(z>.2&&z<2.5||z>=2.8&&z<4.4),
  get closed(){return !want},push(){want=1;left=6}}
}
if(typeof module!=='undefined')module.exports=valleyArmoury;
