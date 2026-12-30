"use strict";
function townLife({surfaceAt,facade,sheet,aside,loft,as,MAT,leaf,can,plan,routes,sign,bay,T,list,make,face,rod,box,ball,label,tile,roof,block,shade,tree,shrub,palm,road,blocks,trunks,surface,floorY,stores,animations,frame,bike,fleet,rr,rand,pick,tint,art,beginBuilding,endBuilding}){
 const {PI,sin,cos,abs,hypot,min,max,floor,atan2}=Math, tau=PI*2, M=T.Matrix4, V=T.Vector3;
 const ink=0x313043,cream=0xffefc3,wood=0x9b583b,red=0xdf5146,gold=0xffb835,green=0x18937c,blue=0x3085b3;
 const paints=[red,gold,green,blue,0xe07594,0x795294,0xef762e];
 const lamps=[[3.2,2.22,5.67]],crowd=[],shops=[];
 // Heads for everyone in town. Four face shapes are sculpted once and shared.
 const faces=typeof module!=='undefined'?require('./faces.js'):valleyFaces,HS=.435,HEAD=.5;
 function cast(point,n,m,wrap){
  const points=[],normals=[],index=[],w=wrap?n:n+1;
  for(let j=0;j<=m;j++)for(let i=0;i<w;i++)points.push(point(i/n,j/m));
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*w+i,b=j*w+(i+1)%w;index.push(a,b,a+w,b,b+w,a+w)}
  const sum=points.map(()=>new V()),e=new V(),f=new V(),scaled=points.map(p=>new V(p[0]*HS,p[1]*HEAD,p[2]*HEAD));
  for(let i=0;i<index.length;i+=3){const [a,b,c]=index.slice(i,i+3);e.subVectors(scaled[b],scaled[a]).cross(f.subVectors(scaled[c],scaled[a]));for(const k of [a,b,c])sum[k].add(e)}
  for(const s of sum)normals.push(s.normalize().toArray());
  return {points,normals,index}
 }
 const shapesOf=[[1.03,.042,.041],[.95,.038,.044],[.9,.034,.036],[.86,.036,.039]].map(([jaw,nose,bridge],k)=>{
  const woman=k>1,{skin,on}=faces.sculpt({jaw,nose,bridge}),{smooth}=faces,mixed=(a,b,t)=>a+(b-a)*t;
  const face=cast((u,t)=>skin(...faces.column(u,t)),30,32,true);
  const cap=cast((u,t)=>{
   const a=(u*2-1)*PI,r=abs(a),line=.152-.026*sin(a)**2-.127*smooth((r-.67)/.645)-(woman?.2:.133)*smooth((r-1.48)/.63);
   const q=smooth(t),p=skin(a,mixed(line-.008,.255,q),(woman?.021:.013)*(1-q*q)+.0015*cos(17*a));p[1]+=q*.024;return p
  },26,6,true);
  const beard=cast((u,t)=>{
   const a=(u-.5)*3.5,r=abs(a),edge=-mixed(.186,.13,smooth((r-.23)/.55))+.1*smooth((r-.914)/.51)+.03*exp2((r-1.396)/.14);
   const p=skin(a,mixed(-.2365,edge,t),.002+.012*max(0,sin(t*PI))**.63);p[1]-=.012*(1-t);return p
  },18,5,false);
  return {on,face,cap,beard}
 });
 function exp2(v){return Math.exp(-v*v)}
 function headOf(cy,skin,hair,{shape=0,bald=false,beard=false,tache=beard}={}){
  const F=shapesOf[shape],P=p=>[p[0]*HS,cy+p[1]*HEAD,p[2]*HEAD];
  const dot=(kind,c,x,h,lift,w,t,d,n=9,k=6)=>as(kind,()=>ball(c,...P(F.on(x,h,lift)),w*HS,t*HEAD,d*HEAD,n,k,0));
  const stroke=(kind,c,pts,r)=>as(kind,()=>{const v=pts.map(p=>P(F.on(...p)));for(let i=1;i<v.length;i++)rod(c,v[i-1],v[i],r[i-1],r[i],5,i===1||i===v.length-1)});
  sheet(skin,F.face,P,MAT.skin);
  if(!bald)sheet(hair,F.cap,P,MAT.hair);
  if(beard)sheet(tint(hair,1.12),F.beard,P,MAT.hair);
  for(const s of [-1,1]){
   dot(MAT.smooth,0xe6dccf,s*.07,-.003,-.0035,.034,.0148,.013);
   dot(MAT.smooth,0x2b1a16,s*.069,-.002,.0045,.0152,.0136,.0065,8,5);
   dot(MAT.smooth,0xfffaf0,s*.065,.003,.0108,.003,.0026,.0014,5,3);
   stroke(MAT.hair,0x1d1516,[[s*.036,-.002,.004],[s*.054,.0125,.007],[s*.077,.0135,.006],[s*.103,.001,.002]],[.0007,.0014,.0014,.0007]);
   stroke(MAT.skin,tint(skin,.95),[[s*.034,.006,.003],[s*.054,.0205,.004],[s*.08,.021,.003],[s*.108,.006,.001]],[.0012,.0028,.0028,.0012]);
   stroke(MAT.hair,hair,[[s*.03,.036,.003],[s*.055,.045,.004],[s*.083,.046,.003],[s*.118,.033,.001]],shape>1?[.0014,.0021,.002,.0008]:[.0021,.0032,.0029,.0012]);
   dot(MAT.skin,tint(skin,.4),s*.0175,-.099,-.001,.0078,.0034,.008,6,4);
   as(MAT.skin,()=>ball(skin,s*.202*HS,cy-.0155,-.002,.0085,.032,.0175,9,6,0));
   if(tache)stroke(MAT.hair,hair,[[s*.003,-.117,.003],[s*.028,-.117,.004],[s*.056,-.13,.003]],[.0026,.0034,.0012])
  }
  // Lips part around a dark centre line.
  const lip=blendTint(skin,0x8e3f3c,shape>1?.5:.36);
  stroke(MAT.skin,tint(lip,.88),[[-.05,-.142,.001],[-.022,-.1355,.0035],[0,-.1375,.0035],[.022,-.1355,.0035],[.05,-.142,.001]],[.0006,.0027,.0024,.0027,.0006]);
  stroke(MAT.skin,lip,[[-.046,-.1445,.001],[-.02,-.151,.003],[.02,-.151,.003],[.046,-.1445,.001]],[.0006,.0034,.0034,.0006]);
  stroke(MAT.smooth,0x3c1a1d,[[-.05,-.1425,.002],[0,-.1435,.0075],[.05,-.1425,.002]],[.0004,.0008,.0004]);
  return P
 }
 function blendTint(a,b,k){return [16,8,0].reduce((v,n)=>v|Math.round((a>>n&255)*(1-k)+(b>>n&255)*k)<<n,0)}
 const bulb=(x,y,z,r=.13)=>{lamps.push([x,y,z]);const q=make(false,false,118);q.glow=true;ball(0xffedac,x,y,z,r,r*1.24,r,7,4,0)};

 // Open-front stalls. Each side has its own shelves and a gap to walk into.
 function stall(x,z,name,item,price,c,s=1,kind=0){
  const y=floorY(x,z),w=6.8;
  shops.push({x,z:z+s*1.42,w,name,item,price,color:c,extra:true,facing:s});
  tile(x,z);
  const part=(color,u,h,v,a,b,d,solid=false)=>{
   box(color,x+u,y+h,z+v*s,a,b,d);
   if(solid)block(x+u,z+v*s,a,d,h+b/2)
  };
  part(0xe2b984,0,-.05,0,w,.18,6.2);
  part(0xe8c095,0,1.73,-2.77,w,3.47,.22,true);
  part(tint(c,.64),0,1.35,-2.61,6.2,2.4,.08);
  for(let side of [-1,1]){
   part(cream,3.28*side,1.67,-.54,.24,3.34,4.65,true);
   part(c,3.22*side,1.51,2.69,.18,3.02,.18,true);
   part(wood,1.98*side,.49,1.12,2.2,.9,.77,true);
   part(cream,1.98*side,.97,1.12,2.3,.12,.83);
  }
  if(kind%2){part(0xfbd59a,0,4.41,-.38,6.59,2.22,4.4);
   for(let i=-1;i<=1;i++){
    part(wood,i*2,4.41,1.86,1.46,1.68,.15);part(0x547576,i*2,4.42,1.96,1.26,1.44,.08);
    part(cream,i*2,4.41,2,.074,1.52,.04)
   }
   roof(x,y+5.54,z-.38*s,7.4,5.4,1.2,0xb15141)
  }else roof(x,y+3.34,z,7.3,6.37,1.3,0xbb5636);
  part(ink,0,3.06,2.66,6.88,.84,.14);
  label(name,x,y+3.06,z+2.744*s,6.79,.8,s>0?0:PI,'#'+tint(c,.66).toString(16).padStart(6,'0'),'#fff4cf',item.toUpperCase()+'   •   RS '+price);
  tile(x,z,82);
  for(let j=0;j<16;j++){
   let u=(j-7.5)*.423,a=j%2?c:cream;
   face(a,[x+u-.212,y+2.71,z+2.57*s],[x+u+.212,y+2.71,z+2.57*s],[x+u+.212,y+2.35,z+3.56*s],[x+u-.212,y+2.35,z+3.56*s]);
   part(a,u,2.26,3.54,.42,.19,.07)
  }
  for(let j=0;j<3;j++){
   part(wood,0,.61+j*.54,-2.28,5.8,.1,.57);
   for(let i=-6;i<=6;i++)part(pick(paints),i*.432,.81+j*.54,-2.24,.34,rr(.28,.46),.36)
  }
  for(let k of [-1,1])for(let j=0;j<6;j++){
   let u=k*1.98+(j-2.5)*.334,a=pick(paints);
   if(item==='Milk tea'||item==='Lime soda'||item==='Ice cream'||item==='Tea leaves'){
    rod(k===1?cream:c,[x+u,y+1.04,z+1.2*s],[x+u,y+1.29,z+1.2*s],.086,.116,10);
    rod(item==='Milk tea'?wood:item==='Lime soda'?0xb2cd53:0xfcb9ab,[x+u,y+1.29,z+1.2*s],[x+u,y+1.303,z+1.2*s],.101,.101,10);
    if(item==='Milk tea')rod(cream,[x+u+.065,y+1.214,z+1.2*s],[x+u+.172,y+1.171,z+1.2*s],.029);
    else if(item==='Lime soda')rod(red,[x+u,y+1.27,z+1.22*s],[x+u+.066,y+1.47,z+1.22*s],.013);
    else ball(0xffcaba,x+u,y+1.312,z+1.2*s,.096)
   }else if(item==='Fish bun'||item==='Egg roti'){
    for(let h=0;h<3;h++)ball(h%2?0xe68533:0xe8ab5c,x+u,y+1.088+h*.079,z+1.226*s,.158,.055,.112)
   }else if(item==='King coconut')ball(0xed952b,x+u,y+1.227,z+1.226*s,.137,.196,.153);
   else if(kind%3===0)ball(a,x+u,y+1.16,z+1.23*s,.17,.15,.159);
   else if(kind%3===1){part(ink,u,1.16,1.23,.23,.27,.18);part(a,u,1.16,1.33,.19,.215,.03)}
   else rod(a,[x+u,y+1.03,z+1.2*s],[x+u,y+1.37,z+1.2*s],.127,.089)
  }
  bulb(x,y+2.39,z+s*1.94);
  shrub(x+3.25,z+s*3.25,.48,true)
 }
 [['Spice Cart','Cinnamon',150,red],['Lanka Crafts','Wooden bird',250,green],['Gelato','Ice cream',120,0xb34d73],['Sweet House','Jaggery',110,0xde7e36],['Paper Moon','Lantern',160,blue],['Flower Shop','Lotus',80,0xad5487]].forEach((a,i)=>stall((i-2.5)*7.64+5,348,...a,-1,i));
 stall(366,-3,'Fairground','Popcorn',190,red,-1,2);
 stall(-359,-1,'Hill Tea','Tea leaves',100,green,-1,5);
 for(let row of [333,342]){
  tile(5,row);
  for(let x=-20;x<32;x+=10)rod(wood,[x,0,row],[x,5,row],.087);
  for(let i=-20;i<30;i++){
   let h=4.89-sin((i+20)*PI/10)**2*.74;
   rod(ink,[i,h,row],[i+1,4.89-sin((i+21)*PI/10)**2*.74,row],.019);
   if(i%2===0){tile(i,row);ball(i%4?red:gold,i,h-.39,row,.31,.37,.31);bulb(i,h-.72,row,.11)}
  }
 }
 // West fairground, rotating wheel with upright gondolas.
 const wheel=make(true),gondolas=[];
 for(let i=0;i<14;i++){
  let a=i*tau/14,b=a+tau/14;
  for(let d of [-.78,.78]){
   const rim=k=>[7*cos(k),7*sin(k),d];
   rod(cream,[0,0,d],rim(a),.054);rod(i%2?red:blue,rim(a),rim(b),.154)
  }
 }
 for(let i=0;i<14;i++){
  gondolas.push(make(true));box(paints[i%7],0,-.55,0,1.43,.91,1.54);box(cream,0,.72,0,1.62,.17,1.7);
  for(let d of [-.6,.6])box(ink,d,.26,0,.054,1.06,.08)
 }
 tile(367,-21);block(367,-21,15,4,16);
 for(let i of [-1,1])for(let j of [-1,1])rod(blue,[367+j*3.5,0,-21+1.88*i],[367,8.6,-21+1.88*i],.34,.17);
 animations.push(t=>{
  wheel.matrix.makeRotationZ(t*.158).setPosition(367,8.6,-21);
  gondolas.forEach((g,i)=>{let a=t*.158+i*tau/14;g.matrix.makeTranslation(367+7*cos(a),8.6+7*sin(a),-21)})
 });
 // A stepped shrine and a small lily lake with a wooden jetty.
 tile(-361,-21);block(-361,-21,11,11,16);
 for(let j=0;j<4;j++)box(cream,-361,.24+j*.51,-21,12-j,.5,12-j);
 ball(0xfff5dd,-361,2.11,-21,4.34,5.47,4.34,24,14,0);
 for(let j=0;j<11;j++)rod(j%2?gold:cream,[-361,7+j*.58,-21],[-361,7.58+j*.58,-21],(11-j)*.153,(10-j)*.153,14);
 for(let j=0;j<12;j++){
  let x=-361+cos(j*tau/12)*9,z=-21+sin(j*tau/12)*9;
  tile(x,z);box(cream,x,.79,z,.48,1.58,.48);bulb(x,1.75,z,.21)
 }
 tile(-9,-361);rod(0x4bbab9,[-9,0,-361],[-9,.075,-361],12,12,40);
 for(let i=0;i<42;i++){
  let a=rr(0,tau),r=rr(7,11.7),x=-9+r*cos(a),z=-361+r*sin(a);
  ball(0x5b993f,x,.09,z,.46,.023,.46);if(i%2)ball(0xffb4ce,x,.17,z,.18,.13,.18)
 }
 for(let j=0;j<28;j++)box(j%2?wood:0xc58551,-9,.119,-348-j*.41,2,.15,.391);
 for(let j=0;j<4;j++)for(let d of [-1,1])rod(wood,[-9+d,0,-348-j*3.6],[-9+d,.65,-348-j*3.6],.093);
 const boat=make(true);ball(red,0,0,0,.95,.39,2.2);ball(cream,0,.24,0,.93,.22,2.1);box(wood,0,.4,0,1.62,.064,.38);
 animations.push(t=>boat.matrix.makeRotationY(.22*sin(t*.46)).setPosition(-6,.18+.054*sin(t*1.5),-358));
 tile(-95,-354);let by=floorY(-95,-354);
 rod(cream,[-95,by,-354],[-95,by+15,-354],2.9,1.6,16);
 for(let i=1;i<4;i++)rod(red,[-95,by+i*4,-354],[-95,by+i*4+1.6,-354],2.97-i*.344,2.85-i*.344,16);
 bulb(-95,by+15,-354,1.32);block(-95,-354,4,4,16);
 // Forest on the extended roads, leaving room to ride along the verges.
 for(let i=0;i<1330;i++){
  let x=rr(-416,416),z=rr(-416,416);
  if(plan.reserve(x,z)||bay.bay(x,z)||max(abs(x),abs(z))<275||road(x,z,5)||floorY(x,z)<.28||min(hypot(x-352,z+12),hypot(x+345,z+12),hypot(x-5,z-338),hypot(x,z+342))<38)continue;
  tile(x,z,174);let y=floorY(x,z),h=rr(3,9);
  as(MAT.bark,()=>rod(wood,[x,y-.45,z],[x,y+h*.72,z],.19,.118,4,false));leaf(pick([0x47885a,0x518c42,0x649352,0x3e7857,0xd67c61]),x,y+.81*h,z,h*.35,h*.5,h*.37,6,4,.18,174)
 }

 // Street crowds use local coordinates so feet follow the road grade.
 const names=['Nilu','Dilan','Ravi','Anu','Hansi','Shan','Thilini','Milan','Savi','Gayan','Amali','Dinuka','Uma','Ruwan','Shani','Akila'];
 const greetings=['The market lights come on at dusk.','The milk tea here is worth a stop.','Take the west road to see the big wheel.','Lake Gardens is south of the junction.','Your cat was watching me through the window!','Can you smell that kottu?','I’m waiting for the bus.','Up early for a ride?','The falls are just past the bridge.','The sunset looks great from the roof.'];
 const shadow=()=>{let q=make(true);q.shadow=true;q.fog=false;face(0x929292,[-.52,0,-.41],[-.52,0,.41],[.52,0,.41],[.52,0,-.41]);return q};
 function person(path,vendor=null,role=null){
  const monk=role==='monk';
  const i=crowd.length,c=vendor==='supplier'?0x19927e:pick(paints),skin=pick([0xc17447,0x945038,0xb56542,0xdf9865,0xaa6041]),hair=pick([0x282231,0x40272a,0x28222b]),trousers=pick([ink,0x344663,0x675768]),woman=monk||vendor==='supplier'?false:vendor==='customer'?i%2===0:i%4<2,scale=vendor==='supplier'?1.08:rr(.88,1.05);
  const body=make(true);
  const variant=(i*31+1)%7;
  const trim=paints[(i+3)%paints.length];
  // Each shape uses up the same random numbers as before, so that new
  // figures never change where trees, shops or people are placed.
  const orb=(c,x,y,z,w,h=w,d=w,n=max(w,h,d)<.025?7:max(w,h,d)<.07?9:12,k=n<8?4:n<10?6:8)=>aside(()=>ball(c,x,y,z,w,h,d,n,k,0),126);
  // Head details are laid out around the old, larger head and scaled to life.
  const HY=y=>1.487+(y-1.501)*.5,HX=.415,HZ=.5;
  const face1=(c,x,y,z,w,h=w,d=w,n,k)=>orb(c,x*HX,HY(y),z*HZ,w*HX,h*.5,d*HZ,n,k);
  const hairy=(...a)=>as(MAT.hair,()=>face1(...a));
  if(monk){
   // Long draped robe across the left shoulder, satchel tucked under the arm.
   const cloth=i%2?0xf85b16:0xe56818;
   const robe=(a,j)=>{
    const r=[.244,.252,.244,.216,.231,.244][j]+.013*sin(9*a+.47*j)+.011*cos(5*a-.46*j);
    return [r*sin(a),[.139,.35,.64,.932,1.14,1.238][j]+(j===5?.092*sin(a):.014*cos(5*a+j)),r*.92*cos(a)]
   };
   for(let j=0;j<5;j++)for(let k=0;k<36;k++){
    const a=k*tau/36,b=(k+1)*tau/36,f=.925+.092*sin(9*a+.47*j)+.037*sin(4*a-j);
    face(tint(cloth,f),robe(a,j),robe(b,j),robe(b,j+1),robe(a,j+1))
   }
   orb(skin,-.126,1.227,-.018,.133,.098,.133);
   orb(cloth,.147,1.242,.015,.137,.095,.157);
   for(let j=0;j<5;j++){
    rod(tint(cloth,.91+j*.018),[-.196,.914+j*.061,.145],[.184,1.125+j*.049,.161],.023,.028,6)
   }
   box(0xc64b15,.277,.802,.157,.256,.339,.149);box(0xe8771e,.277,.903,.243,.249,.128,.042);
   rod(0xff9330,[.165,1.303,.116],[.249,.906,.242],.033,.033,6);
   rod(cloth,[.227,1.2,0],[.302,.936,.113],.106,.087,8);
   rod(skin,[.296,.959,.119],[.095,1.17,.238],.068,.056,8);
   orb(skin,.08,1.192,.243,.063,.079,.057)
  }else{
const cut=woman?[[.73,.158,.118],[.83,.135,.1],[.95,.128,.096],[1.06,.15,.112],[1.15,.158,.108],[1.22,.15,.09],[1.27,.1,.072],[1.305,.058,.056]]
    :[[.73,.156,.112],[.85,.152,.106],[.98,.158,.108],[1.1,.178,.116],[1.18,.182,.106],[1.235,.16,.088],[1.275,.105,.074],[1.305,.06,.058]];
   const around=y=>{let j=1;while(j<cut.length-1&&cut[j][0]<y)j++;const a=cut[j-1],b=cut[j],t=(y-a[0])/(b[0]-a[0]);return [y,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]};
   const stripe=(c,y,h)=>loft(c,[y,...cut.map(q=>q[0]).filter(v=>v>y&&v<y+h),y+h].map(v=>{const q=around(v);return [v,q[1]+.0025,q[2]+.0025]}),16);
   as(MAT.cloth,()=>{
    loft(c,cut,16);aside(()=>{},126);
    if(variant===1||variant===4)for(let j=0;j<4;j++)stripe(cream,.85+j*.09,.034);
    else if(variant===3){box(0xf0f1cd,.06,1.129,.112,.075,.066,.012);box(trim,.06,1.146,.119,.066,.01,.006)}
    else if(variant===6)for(let j=0;j<3;j++)orb(cream,0,1.185-j*.075,.112,.008);
    if(i%3===0)for(let d of [-1,1])rod(0x754437,[.11*d,1.268,.055],[.128*d,.955,.112],.014);
    stripe(tint(c,.7),1.283,.02);
    if(woman)loft(tint(c,.7),[[.4,.215,.2],[.5,.2,.18],[.64,.176,.145],[.76,.15,.108]],16);
    else loft(trousers,[[.66,.1,.085],[.7,.15,.106],[.78,.152,.106]],14)
   })
  }
const bearded=!monk&&!woman&&(variant%3===0||vendor==='supplier'),curls=variant===2||variant===5?8:variant===0?2:0;
  as(MAT.skin,()=>loft(skin,[[1.27,.062,.06,-.006],[1.34,.051,.053,-.006],[1.42,.053,.058,-.004]],14));
  // The old head used this many shapes; keep the number stream in step.
  aside(()=>{
   headOf(1.487,skin,hair,{shape:(woman?2:0)+i%2,bald:monk,beard:bearded});
   if(monk)return;
   if(curls===8)for(let j=0;j<11;j++)hairy(hair,.15*cos(j*2.4),1.712+.03*cos(j*1.43),.14*sin(j*2.4)-.01,.075,.06,.075);
   else if(!woman)for(let j=-2;j<=2;j++)hairy(hair,j*.05-.012,1.71-.01*j*j,.075-.012*j*j,.055,.045,.09);
   if(woman){hairy(hair,0,1.44,-.125,.185,.25,.095,12,9);hairy(hair,.02,1.66,-.215,.1,.095,.08)}
  },126*(monk?13:15+curls+(!woman&&variant%3===0?3:0)+(woman?2:0)));
  for(let d of [-1,1]){
   if(!monk&&(i%7===3||i%7===6)){
    const at=shapesOf[(woman?2:0)+i%2].on(.07,-.005)[2]+.026,rim=a=>[(.07*d+.055*cos(a))*HS,HY(1.494+.041*sin(a)),at*HEAD];
    for(let j=0;j<12;j++)rod(ink,rim(j*tau/12),rim((j+1)*tau/12),.0016,.0016,4,false);
    rod(ink,[.125*d*HS,HY(1.507),at*HEAD],[.206*d*HS,HY(1.5),0],.0018,.0018,4,false);
    rod(ink,[0,HY(1.508),at*HEAD+.004],[.017*d*HS,HY(1.502),at*HEAD],.0018)
   }
   if(woman)orb(gold,d*.21*HS,HY(1.418),.004,.0055,.0085,.0055)
  }
  if(vendor==='supplier'){
   loft(0x123c43,[[HY(1.655),.104,.118],[HY(1.7),.106,.12],[HY(1.8),.098,.11],[HY(1.86),.07,.08],[HY(1.88),.001,.001]],16);
   face1(0xff9c39,0,1.686,.196,.226,.02,.199);
   aside(()=>{},126);
   for(let d of [-1,1]){
    rod(gold,[.075*d,1.265,.076],[0,1.075,.122],.0045);
    as(MAT.glass,()=>face1(0x233040,d*.084,1.514,.214,.064,.045,.014))
   }
   rod(ink,[-.15*HX,HY(1.53),.222*HZ],[.15*HX,HY(1.53),.222*HZ],.004);
   orb(gold,0,1.065,.124,.02,.026,.007)
  }else if(!monk&&i%5===2){face1(gold,0,1.7,-.013,.236,.125,.224,14,10);face1(gold,0,1.672,.19,.19,.016,.17)}
  if(!monk&&i%3===0){box(wood,0,1.03,-.185,.29,.4,.145);box(0xbb7751,0,.96,-.268,.22,.16,.05)}
  if(vendor==='music'){
   orb(0xb6632d,-.13,.985,.175,.2,.19,.05);orb(0xbf7928,.072,1.034,.172,.14,.155,.046);
   orb(ink,0,1.02,.222,.048,.048,.006);
   rod(wood,[.103,1.041,.185],[.57,1.266,.185],.026,.032,6);
   for(let i=-1;i<=1;i++)rod(cream,[-.18,1+i*.011,.229],[.546,1.265+i*.011,.212],.0015)
  }else if(vendor==='artist')rod(wood,[.196,.91,.32],[.293,1.13,.63],.014);
  const parts=[body],limbs=[];
  for(let d of [-1,1])for(let arm of [true,false]){
   if(monk&&arm&&d>0)continue;
   const q=make(true);parts.push(q);limbs.push({d,arm,q});
   if(arm){
    if(!monk)as(MAT.cloth,()=>loft(c,[[-.225,.052,.055],[-.21,.056,.06],[-.08,.055,.059],[-.012,.053,.06],[.02,.04,.049],[.036,.019,.026],[.042,.001,.001]],12));
    as(MAT.skin,()=>{
     loft(skin,[[-.52,.021,.017,.05],[-.44,.025,.022,.04],[-.33,.034,.034,.014],[-.25,.036,.037,0],[-.12,.042,.043],[0,.045,.047],[.035,.001,.001]],12);
     orb(skin,0,-.556,.054,.015,.046,.034);
     aside(()=>{for(let k=0;k<4;k++)rod(skin,[0,-.585+.004*abs(k-1.4),.03+k*.0155],[-.012*d,-.652+.011*abs(k-1.3),.034+k*.0135],.0088,.0068,6);
      rod(skin,[-.006*d,-.54,.078],[-.018*d,-.592,.099],.0108,.0085,6)})
    });
    if(!monk&&d>0&&i%3===1){box(gold,0,-.79,.053,.15,.27,.27);box(wood,0,-.635,.048,.018,.1,.018)}
   }else if(monk){as(MAT.skin,()=>{rod(skin,[0,-.491,0],[0,-.66,0],.046,.034,10);orb(skin,0,-.684,.037,.04,.03,.1)});box(wood,0,-.716,.038,.09,.02,.22)}
   else{
    if(woman)as(MAT.skin,()=>loft(skin,[[-.66,.03,.034],[-.5,.042,.047,-.006],[-.36,.046,.048],[-.2,.058,.06],[0,.066,.07]],12));
    else as(MAT.cloth,()=>loft(trousers,[[-.655,.052,.058],[-.5,.056,.062,-.003],[-.34,.062,.068],[-.15,.078,.084],[0,.08,.092],[.04,.05,.06]],12));
    orb(ink,0,-.672,.035,.042,.04,.112);box(cream,0,-.713,.034,.082,.022,.232)
   }
  }
  const sh=shadow();parts.push(sh);
  const speed=monk?.7:rr(.83,1.4),offset=rr(0,90)+(i*17.361)%38;
  const npc={role,name:names[i%names.length],line:pick(greetings),x:path[0][0],z:path[0][1],hidden:false,vendor};
  // Vendors stay at their stall. Everyone else strolls around their part of town.
  if(!vendor)npc.path=path;
  let trip=[],at=null,pause=offset%7,bx=path[0][0],bz=path[0][1],facing=0,gait=0,held=0;
  if(monk){npc.name='Monk';npc.role=role;npc.line='May your journey be peaceful.'}
  if(vendor==='music'){npc.name='Kasun';npc.line='This one’s for the night bus.'}
  if(vendor==='artist'){npc.name='Mali';npc.line='At sunset the lake turns pink for just a minute.'}
  if(vendor==='booth'){npc.name='Janith';npc.line='You can see the lights all the way from the ridge.'}
  npc.id=i;npc.target={at:new V()};
  let last=-1,wait=0,heading,sideX=0,sideZ=0,words=0;
  npc.talk=(time,clock)=>{
   wait=time+3.65;
   if(monk)return [npc.line,'The shrine hall is open. You’re welcome to sit quietly.','We light the lamps at sunset.','Loku Hamuduruwo looks after the storeroom. Nobody else goes behind the panels.'][words++%4];
   const area=npc.x>2300?['You can get back to Palm Valley on the east road.','I’m grabbing lunch before the matinee.']:
    abs(npc.x+181)<40&&abs(npc.z+217)<40?['My lecture starts in ten minutes.','Both campuses have a directory by the gate.']:
    abs(npc.z-338)<25?['I’m taking jaggery home for my mum.','The flower stall is at the end of this row.']:
    abs(npc.x-352)<25?['My brother’s on the wheel. I can see his red shirt!','Popcorn first. Then another ride.']:
    abs(npc.x+345)<25?['Try ringing the bell by the steps.','I came up here for tea and the view.']:
    npc.z< -300?['Go out on the jetty. The water’s so clear.','You can see the beacon from the lake.']:
    npc.z>0?['Is that your red bike by the door?','I saw a little white cat in your window.']:
    ['Try the kottu at the restaurant.','They need help delivering parcels at the shops.'];
   const light=clock>=1130||clock<340?'The lanterns are on. Have you been up to the market?':
    clock<665?'I’m off for a cup of milk tea.':'I might head to the falls before it gets dark.';
   return [vendor?npc.line:area[i%2],light,area[1-i%2],npc.line][words++%4]
  };
  // Walk the current trip. Returns 1 while moving.
  function stroll(dt){
   if(!walkNet)return 0;
   if(!at){at=walkNet.nearest(bx,bz,npc.upper?1:0);trip=[];if(at)trip=[{to:at}]}
   if(!at)return 0;
   if(pause>0){pause-=dt;npc.crossing=false;return 0}
   if(!trip.length){
    const range=monk?26:npc.student?36:path[0][0]>1800?170:125;
    trip=walkNet.trip(at,{x:path[0][0],z:path[0][1]},range)||[];
    if(!trip.length){pause=4+4*chance();return 0}
   }
   let left=speed*dt;
   while(left>0&&trip.length){
    const {to,cross}=trip[0],dx=to.x-bx,dz=to.z-bz,d=hypot(dx,dz);
    if(cross&&!npc.crossing){
     // Look both ways before stepping off the kerb.
     const mx=(bx+to.x)/2,mz=(bz+to.z)/2;
     if(held<14&&trafficVehicles.some(c=>{const v=hypot(c.vx,c.vz),q=hypot(c.x-mx,c.z-mz);return v>.7&&q<d/2+c.length/2+2+v*1.9&&(q<d/2+4||(mx-c.x)*c.vx+(mz-c.z)*c.vz>0)})){held+=dt;facing=atan2(dx,dz);return 0}
     held=0;npc.crossing=true
    }
    if(!cross)npc.crossing=false;
    if(d>1e-3)facing=atan2(dx,dz);
    if(d>left){bx+=dx/d*left;bz+=dz/d*left;left=0}
    else{bx=to.x;bz=to.z;left-=d;at=to;trip.shift();if(!trip.length){npc.crossing=false;pause=to.spot!==undefined?max(to.spot,1.5)+4*chance():.5}}
   }
   return 1
  }
  crowd.push(npc);
  npc.tick=(t,eye,night,player)=>{
   const dt=last<0||last>t?0:min(.35,t-last),talking=t<wait;last=t;
   if(npc.post){bx=npc.post[0];bz=npc.post[1]}
   const shared=!npc.post&&player.trafficMaster===false?player.sharedCrowd?.[npc.id]:null;
   let going=0;
   if(shared)at=null;
   else if(!vendor&&!talking&&!npc.knocked)going=stroll(dt);
   let x=bx,z=bz,yaw=npc.post?npc.post[2]:vendor?path[0][3]:facing;
   // Look ahead along the pavement and step around others. Offset only
   // the display position, keeping the underlying errand on its route.
   let vx=0,vz=0;
   if(!vendor&&!talking&&!shared&&abs(x-eye.x)<50&&abs(z-eye.z)<50){
    const horizontal=abs(sin(facing))>abs(cos(facing));
    const pass=(px,pz,r)=>{
     const dx=x-px,dz=z-pz;
     if(abs(dx)>1.4||abs(dz)>1.4)return;
     let along=abs(horizontal?dx:dz),gap=horizontal?dz:dx;
     const amount=max(0,r-abs(gap))*min(1,max(0,(1.38-along)/.87));
     const sign=abs(gap)>.025?Math.sign(gap):i%2?1:-1;
     if(horizontal)vz+=sign*amount;else vx+=sign*amount
    };
    for(let other of crowd)if(other.id<i&&!other.hidden)pass(other.x,other.z,.72);
    if(player?.outside&&player.altitude<1)pass(player.x,player.z,.87);
    for(const peer of player?.peers?.values()||[])if(peer.outside&&peer.altitude<1)pass(peer.x,peer.z,.87)
   }
   const approach=1-Math.exp(-dt*7.1);
   if(!talking){
    sideX+=(max(-.76,min(.76,vx))-sideX)*approach;
    sideZ+=(max(-.76,min(.76,vz))-sideZ)*approach
   }
   if(sideX||sideZ){if(can(x+sideX,z+sideZ,.2,npc.student&&npc.upper?12.955:surface(x,z))){x+=sideX;z+=sideZ}else sideX=sideZ=0}
   if(shared){const f=dt>0&&hypot(npc.x-shared[0],npc.z-shared[1])<6?1-Math.exp(-dt*7):1;x=npc.x+(shared[0]-npc.x)*f;z=npc.z+(shared[1]-npc.z)*f;yaw=shared[2];going=dt>0&&hypot(x-npc.x,z-npc.z)/dt>.25&&!vendor?1:0;bx=x;bz=z;facing=yaw}
   if(npc.knocked&&Number.isFinite(npc.knockX)){x=npc.knockX;z=npc.knockZ}
   npc.x=x;npc.z=z;npc.heading=yaw;
   const dist=hypot(eye.x-x,eye.z-z),hidden=!!npc.away||dist>(npc.student?65:92);
   if(parts[0].omit!==hidden)for(let q of parts)q.omit=hidden;
   npc.hidden=hidden;if(hidden)return;
   gait+=(((vendor||npc.knocked)?npc.going||0:going)-gait)*min(1,dt*6);
   let phase=(t+offset)*speed*5.88,r=gait,h=npc.student?(npc.upper?12.955:9.1):surface(x,z)+(vendor?.041:0);
   if(talking){r=0;yaw=Math.atan2((player?.x??eye.x)-x,(player?.z??eye.z)-z)}
   if(heading===undefined||dt>.5)heading=yaw;
   heading+=Math.atan2(sin(yaw-heading),cos(yaw-heading))*approach;
   npc.target.at.set(x,h+scale*1.49,z);
   const impact=(player?.animTime??0)-(npc.recoil??-1000);
   const flinch=impact>=0&&impact<.62?sin(PI*Math.pow(impact/.62,.58)):0;
   body.matrix.makeRotationY(heading+.056*sin(t+i));
   if(flinch)body.matrix.multiply(new M().makeRotationX(-.21*flinch)).multiply(new M().makeRotationZ(.09*flinch));
   if(npc.falling)body.matrix.multiply(new M().makeRotationZ(1.49*min(1,max(0,(player.animTime-npc.falling)*1.9))));
   body.matrix.scale(new V(scale,scale,scale)).setPosition(x,h+abs(sin(phase))*.039*r,z);
   for(let {d,arm,q} of limbs){
    let a=(arm?1:-1)*sin(phase)*d*r*(monk?.185:.39);
    if(arm&&d===1&&r<.1)a=-.55-.4*sin(2*t+i);
    if(arm&&talking&&d>0)a=-1.32-.39*sin(t*5);
    if(arm&&vendor==='music')a=d===1?-1.34:-.53+.17*sin(9*t);
    if(arm&&vendor==='artist'&&d===1)a=-.88+.143*cos(4*t);
    if(arm&&flinch)a+=(-1.79-a)*flinch;
    q.matrix.copy(body.matrix).multiply(new M().makeTranslation((arm?.176:.079)*d,arm?1.203:.733,0)).multiply(new M().makeRotationX(a))
   }
   sh.matrix.makeTranslation(x,h+.045,z)
  };return npc
 }
 for(let s of shops)if(s.extra)person([[s.x+1.73,s.z-s.facing*1.11,1,s.facing===1?0:PI]],s);
 for(let j=0;j<1;j++)person([[5.08+j*.68,-5,2],[5.12+j*.79,10,1],[6.28+j*.84,25,3],[7.93,4,2]]);
 for(let i=0;i<3;i++){
  const x=rr(-45,24),b=x+rr(11,26),z=-16.13+rr(-.4,.29);
  person([[x,z,rr(.1,3)],[b,z],[b,-16.94,rr(3,9)],[b,z],[x,z-.24,1]])
 }
 for(let i=0;i<1;i++)person([[-22+i*3,-6.37,2],[6.4,-6.36],[6.4,-16.25],[19,-16.44,6],[6.96,-16.4],[6.96,-6.59],[15,-6.4,3]]);
 for(let [x,z,vertical] of [[5,343,0],[347,-12,1],[357,-12,1],[-350,-12,1],[0,-345.56,0],[0,332,0]]){
  for(let i=0;i<3;i++){
   let j=rr(-1,1)*(z< -300?.21:1),k=rr(8,15);person(vertical?[[x+j,z-k,2],[x-j,z+k,4]]:[[x-k,z+j,2],[x+k,z-j,4]])
  }
 }
 // A few quieter places to discover between counters.
 // The brick paving follows the orientation of each shopfront.
 for(let s of shops){
  const d=s.facing||1;
  tile(s.x,s.z,86);
  const w=s.w/8;
  for(let i=0;i<8;i++)for(let j=0;j<4;j++){
   let x=s.x+w*(i-3.5),z=s.z+d*(s.extra?1.73+j*.52:.97+j*.181);
   box((i+j)%3===0?0xc39d82:0xd6af8a,x,floorY(x,z)+.018,z,w-.012,.036,s.extra?.516:.18)
  }
 }
 function canopy(x,z,c,r){
  tile(x,z);
  rod(wood,[x,0,z],[x,2.32,z],.049);
  const rim=a=>[x+r*cos(a),2.13,z+r*sin(a)];
  for(let k=0;k<12;k++){
   let u=rim(k*tau/12),v=rim((k+1)*tau/12),f=k%2?cream:c;
   face(f,u,v,[x,2.66,z]);face(f,u,v,[v[0],2,v[2]],[u[0],2,u[2]])
  }
  rod(wood,[x,.77,z],[x,.84,z],.793,.79,12);block(x,z,1.32,1.32,.84);
  for(let a=0;a<tau;a+=tau/3){
   let xx=x+1.09*cos(a),zz=z+1.09*sin(a);
   rod(ink,[xx,0,zz],[xx,.45,zz],.1,.08);
   rod(c,[xx,.44,zz],[xx,.51,zz],.29,.29,10);
   rod(cream,[x+.54*cos(a),.84,z+.54*sin(a)],[x+.54*cos(a),1.064,z+.54*sin(a)],.068,.088)
  }
  bulb(x,1.94,z,.087)
 }
 for(const [x,z,c] of [[361,-10,red],[368,-11,blue],[374,-8,green],[2,-351,red],[6,-354,green],[-25,345,gold],[33,344,blue]])canopy(x,z,c,1.72);
 // Ticket booth, balloons and ropes with pennants in the fair plaza.
 tile(367,-21);
 for(let i=0;i<16;i++)for(let j=0;j<5;j++)box((i+j)%2?0xb78976:0xd1a588,357+i*1.4,.008,-16.4-j*1.4,1.39,.04,1.39);
 for(let x of [358,376]){
  for(let z of [-24,-16]){
   rod(wood,[x,0,z],[x,4.16,z],.093);
   bulb(x,4.28,z,.183);
   tile(x,z);
   for(let j=0;j<6;j++){
    let a=tau*j/6,u=x+cos(a)*.61,v=z+sin(a)*.59,h=2.22+rr(-.44,.45);
    rod(cream,[x,.86,z],[u,h,v],.014);
    ball(paints[j],u,h,v,.218,.31,.216)
   }
  }
 }
 for(let z of [-24,-16]){
  tile(367,z);
  const knot=k=>[358+k,4.11-.84*sin(PI*k/18),z];
  for(let k=0;k<18;k++){
   rod(wood,knot(k),knot(k+1),.018);
   let v=knot(k+.5);v[1]-=.67;
   face(paints[k%7],knot(k+.19),knot(k+.81),v)
  }
 }
 for(let i=0;i<14;i++){
  let a=tau*i/14;
  const light=make(true);light.glow=true;
  ball(i%2?gold:cream,7*cos(a),7*sin(a),.963,.15);
  animations.push(()=>light.matrix.copy(wheel.matrix))
 }
 tile(361,-19);block(361,-19,2,1.61,2.7);
 box(red,361,.53,-19,2,1.06,1.61);roof(361,2.49,-19,2.79,2.48,.76,red);
 for(let s of [-1,1])for(let k of [-1,1])rod(cream,[361+.94*s,0,-19+k*.72],[361+.94*s,2.51,-19+k*.72],.073);
 label('PALM FAIR',361,2.31,-18.13,2.16,.51,0,'#9f3839');
 box(gold,361,1.067,-19,2.19,.09,1.82);bulb(361,1.96,-19);
 // Flowering trees and reeds along the water, and a bell by the shrine.
 for(let i=0;i<32;i++){
  let a=i*tau/32,x=-9+14.38*cos(a),z=-361+14.38*sin(a);
  if(abs(x+9)<2.2&&z>-362)continue;
  if(i%4===1)tree(x,z,rr(4.75,7.9),true);else shrub(x,z,rr(.48,1.19),i%3===2);
  tile(x,z,85);
  for(let j=0;j<8;j++){
   let u=-9+12.11*cos(a+j*.014),v=-361+12.11*sin(a+j*.014);
   face(j%2?0x839e38:0x52944d,[u-.064,0,v],[u+.064,0,v],[u+rr(-.29,.29),rr(.23,.75),v+.13])
  }
 }
 for(let [x,z] of [[378,-15],[378,-2],[364,-30],[358,-27],[373,4],[-365,-10],[-355,-29],[-358,-32],[-349,-27],[27,348],[-21,347],[17,-358]]){
  if(!road(x,z,2.7)){palm(x,z,rr(7,11),true);shrub(x,z,.97,true)}
 }
 tile(-354,-18);
 for(let d of [-1,1])rod(wood,[-354+d*.86,0,-18],[-354+d*.86,2.84,-18],.094);
 box(wood,-354,2.77,-18,2.18,.19,.21);
 rod(gold,[-354,1.63,-18],[-354,2.37,-18],.465,.213,12);
 rod(wood,[-354,1.47,-18],[-354,2.74,-18],.058);
 ball(gold,-354,1.458,-18,.092);
 // A painter on the bank and a street musician near the stop.
 tile(-5,-347);
 for(let d of [-1,1])rod(wood,[-5+d*.537,0,-347],[-5,1.89,-347.13],.049);
 box(wood,-5,1.29,-347,1.46,1.01,.085);box(0x8bc4d9,-5,1.29,-346.952,1.39,.941,.017);
 ball(gold,-4.72,1.51,-346.928,.134,.134,.018);
 face(0x487869,[-5.68,.88,-346.917],[-5.46,1.362,-346.917],[-5.09,1.476,-346.917],[-4.49,.88,-346.917]);
 box(0x3898a1,-5,.985,-346.885,1.38,.286,.046);
 block(-5,-347,1.4,.11,1.8);
 person([[-5.59,-346.18,1,PI-.49]],'artist');
 person([[-9.82,-4.82,1,PI]],'music');
 person([[361, -19,1,0]],'booth');
 tile(-9.82,-4.82);box(ink,-10.4,.24,-4.8,.43,.481,.31);
 rod(0x64505a,[-10.4,.24,-4.87],[-10.4,.24,-4.97],.17,.17,12);

 // Three-wheelers on opposite sides of Main Road.
 // Distances are measured along the actual smoothed road centre lines.
 const traffic=[],trafficVehicles=[];
 // High graphics draws a modelled vehicle in place of these simple shapes.
 const looks=['sedan','hatch','wagon','suv','compact','coupe'];let nextCar=0,nextVan=0;
 function automobile(kind,paint,look){
  const body=make(true);body.gloss=true;body.swap=true;body.tint=paint;body.spin=0;
  body.look=look||(kind===0?looks[nextCar++%6]:kind===3?['minivan','pickup'][nextVan++%2]:{1:'bus',2:'truck',4:'tuk',5:'sedan'}[kind]);
  const bus=kind===1,truck=kind===2,van=kind===3,police=kind===5,tuk=kind===4;
  const w=tuk?1.34:bus||truck?2.21:1.86,d=tuk?2.5:bus?8.1:truck?6.22:police?4.35:4.12,h=tuk?1.93:bus?3.02:truck?2.6:van?2.27:police?1.97:1.55;
  const glass=0x365064,tyre=0x252439,trim=0xd1d6d6;
  box(tyre,0,.36,0,w-.2,.21,d-.13);
  box(paint,0,.74,0,w,.75,d);
  const top=truck?1.86:bus||van||tuk?d-.16:police?d-1.03:2.34,center=(truck?d/2-top/2-.07:police?-.42:-.13);
  box(tuk?tyre:paint,0,h-.066,center,w,.139,top);
  if(!tuk)box(glass,0,(1+h)/2,center,w-.072,h-1,top-.073);
  else{box(tyre,0,1.37,-1.135,w,.92,.22);box(glass,0,1.41,.99,w,.61,.05)}
  for(const sign of [-1,1]){
   for(let k=0,n=bus?9:truck||tuk?1:3;k<=n;k++)box(tuk?tyre:paint,sign*(w/2-.04),(1+h)/2,center+(k/n-.5)*(top-.08),.114,h-1,.104);
   box(bus?gold:trim,sign*w*.502,.95,0,.031,.046,d-.19);
   box(cream,sign*w*.34,.77,d/2+.018,.311,.154,.06);box(red,sign*w*.33,.759,-d/2-.018,.32,.21,.05);
   box(tyre,sign*(w/2+.095),1.38,center+top*.38,.18,.18,.13);
   for(let j of [-1,1]){
    if(tuk&&j>0)continue;
    const z=j*d*.32,r=bus||truck?.47:.344;
    rod(tyre,[sign*(w/2-.25),r,z],[sign*(w/2+.04),r,z],r,r,12);
    rod(trim,[sign*(w/2+.041),r,z],[sign*(w/2+.054),r,z],r*.51,r*.51,10)
   }
  }
  if(tuk)rod(tyre,[-.12,.32,1.14],[.12,.32,1.14],.32,.32,11);
  if(truck){
   as(MAT.shutter,()=>box(0xe6dfcc,0,1.84,-1.03,w,1.96,4.12));
   for(let i=0;i<11;i++)box(trim,0,1.86,-2.96+.37*i,w+.056,1.86,.077)
  }
  if(bus)box(0x192331,0,2.66,d*.5-.19,w*.82,.38,.26);
  box(ink,0,.732,d/2+.036,w*.412,.267,.042);
  for(let i=-2;i<=2;i++)box(trim,i*w*.067,.746,d/2+.071,.028,.227,.03);
  for(let k of [-1,1])box(k>0?cream:gold,0,.51,k*(d*.5+.041),.49,.14,.048);
  const parts=[body];
  if(police){
   // The light bar sits lower on the modelled car.
   const bar=make(true);bar.gloss=true;bar.shift=[0,1.29-.7*(h-.01),-.12,.7];parts.push(bar);
   box(ink,0,h+.041,0,1.26,.1,.33);
   for(const k of [-1,1]){
    box(k>0?red:blue,k*.41,h+.166,0,.48,.156,.26);
    label('හෝමාගම පොලිසිය',k*(w/2+.026),.786,.16,1.84,.316,k*PI/2,'#142946','#ffffff');
    const tag=list.at(-1);tag.dynamic=true;tag.shift=[k*.125,.05,-.3,.8];parts.push(tag)
   }
   label('POLICE',0,h-.205,center+top/2+.012,1.21,.224,0,'#102745','#ffffff');
   list.at(-1).dynamic=true;list.at(-1).swap=true;parts.push(list.at(-1))
  }
  const sh=shadow();
  return Object.assign(function(draw,x,z,yaw,damage=0){
   for(const o of parts)o.omit=!draw;
   sh.omit=!draw;if(!draw)return;
   const gone=(x-(body.wasX??x))*sin(yaw)+(z-(body.wasZ??z))*cos(yaw);body.wasX=x;body.wasZ=z;if(abs(gone)<3)body.spin+=gone/(bus?.45:truck?.385:.3);
   const y=surface(x,z),slope=Math.atan2(y-surface(x+sin(yaw),z+cos(yaw)),1);
   body.matrix.makeRotationY(yaw).multiply(new M().makeRotationX(slope)).multiply(new M().makeRotationZ(damage*.0015)).setPosition(x,y,z);
   for(let k=1;k<parts.length;k++)parts[k].matrix.copy(body.matrix);
   sh.matrix.makeRotationY(yaw).scale(new V(w*1.61,1,d*1.37)).setPosition(x,y+.042,z)
  },{body})
 }
 // Every car makes its own trips across the road network. See journeys.js.
 const journeys=typeof module!=='undefined'?require('./journeys.js'):valleyJourneys,chance=typeof module!=='undefined'?journeys.seeded(7):Math.random;
 const smooth=typeof module!=='undefined'?require('./motion.js'):motionTrack;
 const net=journeys.roads(routes,plan.width),drivers=[];
 for(let [idx,line] of routes.entries()){
  let len=0;for(let k=1;k<line.length;k++)len+=hypot(line[k].x-line[k-1].x,line[k].z-line[k-1].z);
  if(len<30)continue;
  for(let j=0,count=Math.max(1,Math.ceil(len/174));j<count;j++){
   const kind=plan.width(idx)<5?4:(idx+j*3)%5,draw=automobile(kind,[0xc65042,0x268b76,0xfac159,0xf3eee3,0x578db7,0x8a5784][(2*idx+j)%6]);
   const vehicle={x:0,z:0,yaw:0,vx:0,vz:0,ready:false,condition:100,stoppedUntil:0,phaseDelay:0,lastTime:null,width:kind===4?1.34:kind===1||kind===2?2.21:1.86,length:kind===4?2.5:kind===1?8.1:kind===2?6.22:4.12};
   const playback=smooth();let heard=null;
   const vehicleId=trafficVehicles.length,driver=journeys.driver(net,vehicle,kind,drivers,{road,can,surface,random:chance});
   trafficVehicles.push(vehicle);
   const from=line[Math.floor((j+.3)*line.length/count)],way=atan2(line[1].x-line[0].x,line[1].z-line[0].z)+(j%2?PI:0);
   function begin(){
    // Start on this road, a little apart from anyone already there.
    driver.place(from.x,from.z,way);
    for(let n=0;n<9;n++){
     const p=net.along(driver.segs[0],driver.s);
     if(!drivers.some(d=>d!==driver&&d.vehicle.ready&&hypot(d.vehicle.x-p.x,d.vehicle.z-p.z)<11)){Object.assign(vehicle,{x:p.x,z:p.z,yaw:p.h});return}
     driver.place(p.x+12*sin(p.h),p.z+12*cos(p.h),p.h)
    }
   }
   traffic.push((t,eye,control,obstacles)=>{
    if(control.trafficMaster===false){
     driver.forget();
     const shared=control.sharedTraffic?.[vehicleId];
     if(!shared){draw(vehicle.ready,vehicle.x,vehicle.z,vehicle.yaw);return}
     const dt=vehicle.lastTime===null?0:max(0,min(.2,t-vehicle.lastTime));vehicle.lastTime=t;
     // Play the other computer's cars back evenly, a moment late.
     const now=performance.now();if(shared!==heard){heard=shared;playback.push(control.sharedTrafficOf,shared,now)}
     const even=playback.at(now);
     const age=min(.6,max(0,(performance.now()-(control.sharedTrafficAt||performance.now()))/1000));
     const x=even?even.x:shared.x+shared.vx*age,z=even?even.z:shared.z+shared.vz*age,way=even?even.yaw:shared.yaw,u=1-Math.exp(-dt*(even?22:10));
     if(!vehicle.ready||hypot(vehicle.x-x,vehicle.z-z)>12&&hypot(vehicle.x-eye.x,vehicle.z-eye.z)>200){vehicle.x=x;vehicle.z=z;vehicle.yaw=way}
     else{vehicle.x+=(x-vehicle.x)*u;vehicle.z+=(z-vehicle.z)*u;vehicle.yaw+=Math.atan2(sin(way-vehicle.yaw),cos(way-vehicle.yaw))*u}
     vehicle.vx=shared.vx;vehicle.vz=shared.vz;vehicle.condition=shared.condition;vehicle.stoppedUntil=shared.stoppedUntil;vehicle.phaseDelay=shared.phaseDelay;vehicle.ready=true;
     draw(hypot(vehicle.x-eye.x,vehicle.z-eye.z)<235,vehicle.x,vehicle.z,vehicle.yaw,100-vehicle.condition);return
    }
    const dt=vehicle.lastTime===null?0:max(0,min(.35,t-vehicle.lastTime));vehicle.lastTime=t;
    if(!vehicle.ready)begin();
    if(vehicle.condition<=0&&t>=vehicle.stoppedUntil)vehicle.condition=100;
    // Short steps keep turns and stops smooth on slow computers.
    let pose;const steps=max(1,Math.ceil(dt/.1)),x0=vehicle.x,z0=vehicle.z;
    for(let i=0;i<steps;i++){pose=driver.step(dt/steps,obstacles,t<vehicle.stoppedUntil,t);vehicle.x=pose.x;vehicle.z=pose.z;vehicle.yaw=pose.h;vehicle.ready=true}
    vehicle.vx=dt?(vehicle.x-x0)/dt:0;vehicle.vz=dt?(vehicle.z-z0)/dt:0;
    draw(hypot(vehicle.x-eye.x,vehicle.z-eye.z)<235,vehicle.x,vehicle.z,vehicle.yaw,100-vehicle.condition)
   })
  }
 }
 const police=automobile(5,0x162945),units=Array.from({length:7},()=>automobile(5,0x162945)),chases=Array.from({length:8},()=>automobile(5,0x162945));
 // The pursuing officer is a separate animated figure, not the police vehicle.
 // Every officer shares the first one's model and only moves separately.
 const officerModel=[];
 function officerPart(k,draw,used=0){
  const part=make(true),model=officerModel[k];
  if(!model){draw();officerModel[k]=part}
  else{for(const f of ['xyz','idx','uv','colors','norm','kind'])part[f]=model[f];aside(()=>{},used)}
  return part
 }
 function makeOfficer(){
 const uniform=0x253c66,skin=0xb8734d;
 const officerBody=officerPart(0,()=>{
 as(MAT.cloth,()=>loft(uniform,[[.7,.158,.112],[.84,.155,.11],[.98,.165,.114],[1.12,.188,.122],[1.2,.19,.11],[1.255,.165,.09],[1.3,.1,.074],[1.325,.062,.06]],16));
 as(MAT.rubber,()=>loft(0x151d30,[[.765,.162,.117],[.81,.161,.116]],16));
  as(MAT.skin,()=>{
  loft(skin,[[1.29,.062,.06,-.006],[1.36,.053,.055,-.006],[1.44,.055,.059,-.004]],14)});
 aside(()=>headOf(1.507,skin,0x1c1518,{shape:0,tache:true}),180);
 // Peaked cap.
 as(MAT.cloth,()=>loft(0x172941,[[1.571,.094,.108,-.003],[1.6,.095,.11,-.003],[1.622,.116,.132],[1.642,.112,.128],[1.654,.001,.001]],18));
 as(MAT.rubber,()=>loft(0x10151f,[[1.566,.072,.05,.09],[1.572,.076,.054,.092]],14));
 box(0xe6bc55,0,1.6,.109,.022,.026,.006);box(0xe6bc55,.085,1.17,.113,.036,.046,.008);
 },180);
 const officerLimbs=[];
 for(const side of [-1,1])for(const arm of [true,false]){
  const part=officerPart(officerLimbs.length+1,()=>{
  if(arm){as(MAT.cloth,()=>loft(uniform,[[-.47,.036,.036],[-.3,.044,.044],[-.1,.053,.056],[0,.054,.06],[.03,.036,.044],[.043,.001,.001]],12));
   as(MAT.skin,()=>aside(()=>{ball(skin,0,-.51,.004,.016,.045,.034,10,7,0);for(let k=0;k<4;k++)rod(skin,[0,-.54,-.02+k*.0155],[-.01*side,-.6+.01*abs(k-1.3),-.016+k*.0135],.0088,.0068,6)},112))}
  else{as(MAT.cloth,()=>loft(0x1a2944,[[-.6,.054,.06],[-.34,.064,.07],[-.12,.08,.086],[0,.082,.094],[.04,.05,.06]],12));aside(()=>ball(0x171d28,0,-.63,.035,.044,.042,.115,12,8,0));box(0x171d28,0,-.67,.035,.088,.022,.24)}
  },arm?112:0);officerLimbs.push({part,side,arm});
 }
 return function drawOfficer(foot,time){
  const visible=!!foot;
  officerBody.omit=!visible;for(const limb of officerLimbs)limb.part.omit=!visible;
  if(!visible)return;
  const y=surface(foot.x,foot.z);
  officerBody.matrix.makeRotationY(foot.yaw);
  if(foot.defeated)officerBody.matrix.multiply(new M().makeRotationZ(1.5));
  else if(foot.recoil&&performance.now()-foot.recoil<300)officerBody.matrix.multiply(new M().makeRotationX(-.2));
  officerBody.matrix.setPosition(foot.x,y,foot.z);
  for(const {part,side,arm} of officerLimbs){
   const attacking=!foot.defeated&&(foot.striking||foot.strike&&performance.now()-foot.strike<500);
   const swing=foot.signalling&&arm&&side===1?-2.1+.27*sin(time*4):foot.defeated?0:attacking&&arm&&side>0?-1.5:sin(foot.walk||0)*side*(arm?.45:-.55);
   part.matrix.copy(officerBody.matrix).multiply(new M().makeTranslation(side*(arm?.192:.082),arm?1.235:.69,0)).multiply(new M().makeRotationX(swing))
  }
 }}
 const drawOfficer=makeOfficer(),remoteOfficers=Array.from({length:8},()=>makeOfficer());
 // Two cars and three officers for a search of the workshop: up from Main Road,
 // through the door, and away again.
 const raiders=(()=>{let made;aside(()=>made={cars:[automobile(5,0x162945),automobile(5,0x162945)],feet:Array.from({length:3},()=>makeOfficer())});return made})();
 const parked=[[40.8,5.6],[40.8,-1.5]],doorway=[[37.6,8.9],[37.8,10.2],[37.4,9.7]],posts=[[33.9,10.8],[33.9,8.2],[38.6,8.2]];
 function raid(control,t,eye){
  const r=control.crew?.heat?.raid,s=r?((control.now||0)-r.at)/1000:-99,shown=s>-15&&s<29&&hypot(eye.x-38,eye.z-8)<150,smooth=k=>{k=max(0,min(1,k));return k*k*(3-2*k)};
  raiders.cars.forEach((draw,i)=>{
   if(!shown)return draw(false);
   const [x,z]=parked[i],come=smooth((s+15-i*.8)/8),go=smooth((s-19-(1-i)*1.2)/8);draw(true,x,-12.5+(z+12.5)*come-(z+12.5)*go,0)
  });
  raiders.feet.forEach((draw,i)=>{
   const a=s+5-i*.7,b=s-10-i*.6;if(!shown||a<0||b>7)return draw(null);
   const car=[parked[i>1?1:0][0]-1.4,parked[i>1?1:0][1]],path=[car,doorway[i],posts[i]],long=[hypot(path[1][0]-car[0],path[1][1]-car[1]),hypot(path[2][0]-path[1][0],path[2][1]-path[1][1])];
   let d=max(0,min(1,b>0?1-b/7:a/7))*(long[0]+long[1]);const k=d>long[0]?1:0,f=k?(d-long[0])/(long[1]||1):d/(long[0]||1),u=path[k],v=path[k+1],moving=a<7||b>0;
   const way=Math.atan2(v[0]-u[0],v[1]-u[1])+(b>0?PI:0);draw({x:u[0]+(v[0]-u[0])*f,z:u[1]+(v[1]-u[1])*f,yaw:moving?way:way+.9*sin(t*.8+i),walk:moving?t*7:0,signalling:!moving&&i===2},t)
  })
 }
 const threeWheelers=[0x31a266,0xdd4336,0xf7af38].map(c=>automobile(4,c));
 const cars=[automobile(0,0xc33e37,'coupe'),automobile(3,0x99cacc,'wagon')];
 const checks=Array.from({length:8},()=>[makeOfficer(),makeOfficer()]);
 const fares=threeWheelers.map(()=>[0,-.42,.42].map((x,i)=>{
  const q=make(true);q.shift=[0,-.15,0];const skin=[0xa55f38,0xd79056,0x8c492d][i],cloth=[0xffbf41,0x4a94c1,0xe6786c][i];
  ball(cloth,x,1.19,-.55,.165,.3,.115);
  ball(skin,x,1.5,-.55,.05,.08,.05);
  as(MAT.hair,()=>ball(ink,x,1.66,-.575,.07,.05,.07));
  aside(()=>{const at=q.xyz.length;headOf(1.61,skin,ink,{shape:i%2,beard:i===1});for(let k=at;k<q.xyz.length;k+=3){q.xyz[k]+=x;q.xyz[k+2]-=.545}});
  for(const d of [-1,1]){
   ball(ink,x+d*.05,1.6,-.56,.008);
   rod(skin,[x+d*.15,1.31,-.52],[x+d*.13,1.08,-.26],.038,.03,8);
   rod(ink,[x+d*.08,.94,-.52],[x+d*.08,.92,-.22],.07,.06,8)
  }
  return q
 }));
 const sun=make(true,true);ball(0xffed9e,0,0,0,16,16,16,16,10,0);sun.glow=true;sun.orb=true;
 const moon=make(true,true);ball(0xfff1cb,0,0,0,10,10,10,14,10,0);moon.night=Uint8Array.from(moon.colors);
 const stars=make(true,true);
 for(let i=0;i<456;i++){
  let a=rr(0,tau),v=rr(.084,1.55),x=330*cos(a)*cos(v),y=330*sin(v),z=330*sin(a)*cos(v);
  let d=rr(.14,.62);face(0xfff6d3,[x-d,y,z-d],[x+d,y,z+d],[x,y+d*2,z])
 }
 stars.night=Uint8Array.from(stars.colors);
 const gear={};
 function bench(h){
  box(wood,0,h,.51,.69,.045,.412);
  for(let d of [-1,1])for(let s of [-1,1])rod(ink,[d*.282,0,.51+s*.156],[d*.282,h,.51+s*.156],.02)
 }
 gear.cook=make(true);bench(.89);box(ink,0,.945,.51,.45,.08,.34);
 rod(0x72959a,[-.047,.98,.48],[-.047,1.18,.48],.143,.178,16);rod(0xe2832e,[-.047,1.181,.48],[-.047,1.187,.48],.155,.155,16);
 for(let i=0;i<7;i++)ball(i%2?green:red,-.046+.081*sin(i),1.194,.48+.072*cos(i),.023);
 gear.circuit=make(true);bench(1.135);box(green,0,1.18,.51,.38,.038,.234);
 for(let k=-3;k<=3;k++){box(ink,k*.044,1.205,.51,.03,.05,.041);ball(k%2?gold:red,k*.043,1.209,.459,.014)}
 for(let k of ['code','movie']){
  gear[k]=make(true);bench(1.106);box(ink,0,1.15,.511,.464,.033,.286);box(ink,0,1.295,.652,.466,.317,.032);
  box(k==='code'?0x123046:blue,0,1.302,.63,.422,.266,.016);
  if(k==='code')for(let i=0;i<11;i++){let l=rr(.043,.324);box(pick(paints),.187-l*.5,1.405-i*.019,.619,l,.01,.006)}
  else{ball(gold,-.104,1.367,.617,.038,.038,.01);box(green,0,1.239,.619,.414,.113,.008)}
 }
 gear.sleep=make(true);box(blue,0,.054,0,.84,.105,2.17);ball(cream,0,.156,-.762,.356,.128,.201);
 const bags=[make(true)];box(0xe5ab53,0,-.177,0,.18,.28,.22);box(wood,0,-.019,0,.022,.08,.044);
 const city=plan.build({facade,as,MAT,leaf,tile,box,face,rod,ball,label,roof,block,tree,palm,shrub,floorY,road,tint,make,rr,pick,bulb,person,shops,routes,sign,beginBuilding,endBuilding});
 bay.build({tile,make,box,rod,face,ball,label,tint,roof,palm,tree,shrub,block,lamps,animations,person,rr,surface});
 // A separate holding cell keeps the player's jail time away from traffic.
 {
  const x=2580,z=-185,y=surface(x,z);tile(x,z);
  box(0x777c7d,x,y-.07,z,6,.14,6);box(0x59636a,x,y+3.1,z,6.2,.18,6.2);
  for(let i=-3;i<=3;i++){
   for(const side of [-1,1]){
    rod(0x424d58,[x+i,y,z+3*side],[x+i,y+3,z+3*side],.055);
    rod(0x424d58,[x+3*side,y,z+i],[x+3*side,y+3,z+i],.055)
   }
  }
  for(const side of [-1,1])for(const height of [1,2.8]){
   rod(0x424d58,[x-3,y+height,z+3*side],[x+3,y+height,z+3*side],.045);
   rod(0x424d58,[x+3*side,y+height,z-3],[x+3*side,y+height,z+3],.045)
  }
  label('HOLDING CELL',x,y+2.8,z+3.05,3.8,.38,0,'#172c42','#ffffff')
 }
 stall(2339,-54,'Gunarathna Stores','Biscuits',150,0x38704e,1);
 person([[2340.7,-53.75,1,0]],shops.at(-1));
 // Append new NPCs after the existing cast to preserve saved recipient IDs.
 for(const [x,z,s] of [[-169.377,-219.642,1],[-190.503,-215.207,-1]]){
  function student(path,upper=false){
   const n=person(path.map(([u,v,wait])=>[x+s*v,z+s*u,wait||0]));
   n.student=true;n.upper=upper
  }
  for(const d of [-1,1]){
   student([[d*.9,25,2],[d*.9,43,3],[d*.9,32,5]]);
   student([[d*4,29.3,4],[d*4,33],[d*8,33,6],[d*4,33]]);
   student([[d*8.16,25,3],[d*8.16,32.9,9]]);
   student([[d*12,33,4],[d*12,26,5]]);
   student([[d*7.3,34.5,7],[d*5.2,34.5,4]]);
   student([[d*4,41.3,3],[d*4,45.4,8]]);
   student([[d*3.8,29.5,5],[d*3.8,39.7,6]],true);
   student([[d*1,40,4],[d*1,42.9,6]],true)
  }
  for(const u of [-14.2,-11.5,-8.9])student([[u,39,4],[u,44.7,8]]);
  student([[11.7,38,6],[11.7,45,3]]);
  for(const u of [-15.4,-10,-4])student([[u,39.4,5],[u,42.5,8]],true)
 }
 let walkNet=null,surveying=null,lastSlice=performance.now();
 function update(t,a,camera,clock,day,control){
  // Survey the pavements on first use, once everything solid is in place.
  if(!walkNet){
   surveying??=journeys.walks(net,crowd.filter(n=>n.path).map(n=>({path:n.path,level:n.upper?1:0})),{can,surfaceAt,random:typeof module!=='undefined'?journeys.seeded(11):Math.random});
   // Slow computers draw fewer frames, so do more in each.
   const from=performance.now(),slice=max(5,min(60,(from-lastSlice)*.25));lastSlice=from;let step;
   do step=surveying.next();while(!step.done&&(typeof module!=='undefined'||performance.now()-from<slice));
   if(step.done)walkNet=step.value
  }
  const eye=camera.position,ang=(clock-360)*PI/720;
  for(let s of [sun,moon]){
   let r=s===sun?298:-298;
   s.matrix.makeTranslation(eye.x-r*cos(ang),eye.y+r*sin(ang),eye.z+.26*r*cos(ang))
  }
  stars.omit=day>.17;stars.matrix.makeTranslation(eye.x,eye.y,eye.z);
  // Keep parked vehicles in the collision set even when their driver is indoors.
  const obstacles=[control,...(control.peers?.values()||[])].filter(p=>p.outside);
  obstacles.push(...fleet);
  // Cars give way to people crossing the road.
  for(const n of crowd)if(n.crossing)obstacles.push(n);
  for(let f of traffic)f(t,eye,control,obstacles);
  for(const [i,pair] of checks.entries()){
   const q=control.checks?.[i];
   pair.forEach((draw,j)=>{
    if(!q||hypot(eye.x-q.x,eye.z-q.z)>150)return draw(null,t);
    const offset=j?1.7:-1.7;
    draw({x:q.x+q.tx*(q.edge-.35)-q.tz*offset,z:q.z+q.tz*(q.edge-.35)+q.tx*offset,yaw:q.yaw,signalling:j===0},t)
   })
  }
  const guests=[...(control.peers?.values()||[])].filter(p=>p.pursuit);
  for(const [i,draw] of chases.entries()){
   const a=guests[i]?.pursuit;
   if(a)draw(hypot(a[0]-eye.x,a[1]-eye.z)<150,...a);else draw(false)
  }
  for(const [i,draw] of units.entries()){
   const a=control.patrols?.[i];
   if(a)draw(hypot(a.x-eye.x,a.z-eye.z)<150,a.x,a.z,a.yaw);else draw(false)
  }
  const officer=control.officer;
  if(officer)police(true,officer.x,officer.z,officer.yaw);else police(false);
  drawOfficer(control.officerFoot,t);raid(control,t,eye);
  for(const [i,draw] of remoteOfficers.entries())draw(guests[i]?.policeFoot,t);
  for(let n of crowd)n.tick(t,eye,clock<300||clock>1380,control);
  for(let [k,b] of Object.entries(gear)){
   b.omit=control.action!==k;
   if(!b.omit)b.matrix.makeRotationY(control.yaw).setPosition(control.x,control.altitude||0,control.z)
  }
  const buyer=control.buyers?.find(a=>a.pose.bag);
  bags[0].omit=!buyer;
  if(buyer){let p=buyer.pose;bags[0].matrix.makeRotationY(p.yaw).setPosition(p.x+.344*cos(p.yaw),.846+(p.altitude||0),p.z-.344*sin(p.yaw))}
 }
 return {person,data:{threeWheelers,cars,fares,trafficVehicles,roadNet:net,walks:()=>walkNet,shops,crowd,lamps,city,gear},update}
}
if(typeof module!=='undefined')module.exports=townLife;
