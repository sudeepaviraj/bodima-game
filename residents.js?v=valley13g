"use strict";
// Local coordinates in metres, with the face looking down +Z.
// Profile widths, jaw, hair, expression and accessories are individual to each resident.
function residents({T,group,shape,ell,cyl,tor,line,rod,rig,skinTint}){
 const {PI:pi,cos,sin,sqrt,abs,min,max,pow,exp}=Math;
 const vec=(...p)=>new T.Vector3(...p), lerp=(a,b,t)=>a+(b-a)*t;
 const sat=t=>max(0,min(1,t)),smooth=t=>sat(t)**2*(3-2*sat(t));
 const profiles=[
  {name:'Thisara',skin:'ce865e',shirt:'1b4466',pants:'182e4b',hair:'171a26',width:.941,height:1.04,jaw:.96,
   brow:.012,arch:.014,tilt:.004,eyes:.94,space:.078,iris:'705337',nose:.038,bridge:.036,mouth:.061,smile:.009,
   beard:.009,edge:.15,chin:.014,stache:.011,frames:'acetate',ear:'silver',line:"Wait, this is the best part."},
  {name:'Geeth',skin:'d48c59',shirt:'ab3c39',pants:'2b384e',hair:'211b22',width:.916,height:1.04,jaw:.975,
   brow:.009,arch:.011,tilt:.007,eyes:.83,space:.078,iris:'58372a',nose:.035,bridge:.042,mouth:.055,smile:.002,
   beard:0,chin:.013,stache:.0065,frames:'wire',ear:'dark',line:'I’m in the middle of a clan attack!'},
  {name:'Yasindu',skin:'b76c46',shirt:'172c58',pants:'222944',hair:'141827',width:.932,height:1.047,jaw:1.04,
   brow:.011,arch:.012,tilt:.003,eyes:.9,space:.078,iris:'4c2e25',nose:.04,bridge:.046,mouth:.06,smile:.003,
   beard:.005,edge:.186,chin:.006,stache:.006,line:'See that light? I got it working.'},
  {name:'Kavindu',skin:'b9754e',shirt:'edac36',pants:'243156',hair:'211924',width:.963,height:1.01,jaw:.94,
   brow:.009,arch:.018,tilt:.007,eyes:1.035,space:.08,iris:'60392a',nose:.038,bridge:.036,mouth:.071,smile:.018,teeth:.018,
   beard:.015,edge:.159,chin:.018,stache:.014,ear:'gold',line:'Have you seen this reel?'},
  {name:'Sudeepa',skin:'a85e40',shirt:'8e354c',pants:'393050',hair:'211922',width:1.016,height:.983,jaw:1.015,
   brow:.011,arch:.017,tilt:.005,eyes:.864,space:.079,iris:'4f2e22',nose:.042,bridge:.037,mouth:.067,smile:.014,teeth:.011,
   beard:.016,edge:.102,chin:.011,stache:.013,line:'Just one more bug to fix.'},
  {name:'Chalo',skin:'ae6840',shirt:'298580',pants:'393260',hair:'211a22',width:1.04,height:1.015,jaw:1.025,
   brow:.016,arch:.013,tilt:.002,eyes:.845,space:.077,iris:'462d27',nose:.043,bridge:.042,mouth:.059,smile:.002,
   beard:.026,edge:.09,chin:.031,stache:.013,line:'One match before bed.'},
  {name:'Lakindu',skin:'ca7f56',shirt:'164666',pants:'413557',hair:'171924',width:.96,height:1.039,jaw:.974,
   brow:.013,arch:.011,tilt:.014,eyes:.877,space:.076,iris:'54382d',nose:.037,bridge:.041,mouth:.063,smile:.007,
   beard:.012,edge:.144,chin:.024,stache:.011,line:"One more video, then I'm sleeping."},
  {name:'Aratu',skin:'955339',shirt:'437e6a',pants:'284359',hair:'211c24',width:1.026,height:.977,jaw:1.075,
   brow:.014,arch:.012,tilt:.007,eyes:.938,space:.081,iris:'4d2c20',nose:.047,bridge:.033,mouth:.075,smile:.018,teeth:.018,
   beard:.021,edge:.095,chin:.019,stache:.012,line:'Rice is almost ready. Grab a plate!'},
  {name:'Panaa',skin:'c47d58',shirt:'8558a3',pants:'21314a',hair:'141c2b',width:.99,height:1.016,jaw:1.029,
   brow:.013,arch:.01,tilt:.004,eyes:.867,space:.078,iris:'523322',nose:.04,bridge:.044,mouth:.063,smile:.005,
   beard:.007,edge:.133,chin:.009,stache:.008,frames:'crystal',line:'Quiz me on this page, machan.'}
 ];
 const people=profiles.map(p=>[p.skin,p.shirt,p.pants,p.name,p,p.hair,p.line]);
 // A smooth grid with joined seams. Rows trace a section of the face, hair or lip.
 function grid(parent,color,n,m,point,mat=0,wrap=false){
  const g=new T.BufferGeometry(),pos=[],faces=[],uv=[];
  let stride=wrap?n:n+1;
  for(let j=0;j<=m;j++)for(let i=0;i<stride;i++){
   pos.push(...point(i/n,j/m));uv.push(i/n,j/m);
   if(j===m||i===n)continue;
   let a=j*stride+i,b=j*stride+(i+1)%stride;
   faces.push(a,b,a+stride,b,b+stride,a+stride)
  }
  g.setIndex(faces);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  return shape(parent,g,color,0,0,0,mat)
 }
 // Tapered oval sweep along a spline. The guide vector fixes the flat side
 // of the sweep so each lock follows the scalp without twisting.
 function sweep(parent,color,points,width,depth=width,guide=[0,0,1],mat=0,segments=10,sides=8,taper=.62){
  const path=new T.CatmullRomCurve3(points.map(p=>vec(...p)));
  let rows=[],normal=vec(...guide),last;
  for(let i=0;i<=segments;i++){
   const t=i/segments,dir=path.getTangent(t),axis=normal.clone().cross(dir);
   if(axis.lengthSq()<.0001)axis.copy(vec(1,0,0)).cross(dir);
   axis.normalize();if(last&&axis.dot(last)<0)axis.negate();last=axis.clone();
   const up=dir.clone().cross(axis).normalize();
   let k=pow(max(.00003,sin(pi*t)),taper);
   rows.push([path.getPoint(t),axis.multiplyScalar(k*width),up.multiplyScalar(k*depth)])
  }
  return grid(parent,color,sides,segments,(u,t)=>{
   let [a,b,c]=rows[Math.round(t*segments)];
   return a.clone().addScaledVector(b,cos(u*2*pi)).addScaledVector(c,sin(u*2*pi)).toArray()
  },mat,true)
 }
 function interpolate(rows,y,k){
  let i=0;
  while(i<rows.length-2&&rows[i+1][0]<y)i++;
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)];
  const length=c[0]-b[0],t=sat((y-b[0])/length);
  const slope1=(c[k]-a[k])/(c[0]-a[0]),slope2=(d[k]-b[k])/(d[0]-b[0]);
  return lerp(b[k],c[k],smooth(t))+t*(1-t)*length*((1-t)*slope1-t*slope2)
 }
 function head(body,x,y,z,id,look=0,pitch=.095){
  const a=profiles[id],sk=a.skin,hc=a.hair,lip=skinTint(sk,.68),ink='241821';
  const neck=group(body,x,y,z),f=group(neck,0,.239,.009);
  f.scale.set(a.width,a.height,1);
  const J=a.jaw;
  const profile=[
   [-.237,.001,.069,.069],[-.231,.055,.12,.012],[-.208,.108*J,.16,-.055],
   [-.174,.147*J,.182,-.103],[-.121,.177*J,.194,-.15],[-.059,.197,.194,-.179],
   [.001,.2,.186,-.19],[.086,.197,.189,-.193],[.157,.174,.159,-.172],
   [.211,.128,.107,-.126],[.244,.068,.048,-.072],[.255,.001,-.009,-.009]
  ];
  function skin(theta,h,offset=0){
   const s=sin(theta),c=cos(theta),w=interpolate(profile,h,1),front=interpolate(profile,h,2),back=interpolate(profile,h,3);
   const cheek=.012*exp(-(((h+.057)/.061)**2+((abs(theta)-.59)/.294)**2));
   const depth=(front+back)*.5+(front-back)*.5*c+(c>0?.038*s*s*c:0);
   return [s*(w+offset),h,depth+offset*c+cheek]
  }
  grid(f,sk,40,34,(u,t)=>skin((u-.5)*2*pi,.009-.246*cos(pi*t)),2,true);
  for(let s of [-1,1]){
   const ear=group(f,s*.202,-.031,-.004,s*.55);
   ell(ear,sk,0,0,0,.041,.066,.028,2,14,9).rotation.z=-s*.27;
   ell(ear,skinTint(sk,.75),.005*s,.003,.022,.023,.04,.008,2);
   sweep(ear,sk,[[-.01*s,-.016,.024],[.01*s,-.018,.029],[.013*s,.018,.026],[-.001*s,.032,.025]],.006,.004);
   if(a.ear&&(s===1||id===3&&s===-1)){
    let metal=a.ear==='gold'?'eab654':a.ear==='silver'?'d6d7e2':'353042';
    if(id===3||id===0){
     tor(ear,metal,-s*.002,-.062,.02,.016,.0046,1,16).rotation.y=s*.34;
     ell(ear,metal,-s*.002,-.049,.019,.007,.007,.006,1)
    }else ell(ear,metal,0,-.048,.02,.009,.009,.007,1)
   }
  }
  // A beard follows the jaw in profile, with separate cheek and chin coverage.
  const beardColor=['32252a','483033','462d2c','291e23','302326','241b22','2d2329','291f25','423034'][id];
  if(a.beard){
   const rise=[.188,.19,.211,.201,.168,.161,.18,.162,.193][id];
   grid(f,beardColor,44,14,(u,t)=>{
    let theta=(u-.5)*3.53,k=abs(theta),mid=smooth((k-.23)/.55);
    let edge=-lerp(rise,a.edge,mid)+(.045+a.edge*.4)*smooth((k-.914)/.51);
    edge+=.038*exp(-(((k-1.396)/.14)**2));
    if(id===0||id===6)edge+=.008*exp(-((k/.168)**2));
    const h=lerp(-.2368,edge,t),offset=.002+a.beard*pow(max(0,sin(t*pi)),.63);
    let p=skin(theta,h,offset);
    p[1]-=a.chin*(1-t)**1.24;
    p[0]*=1-.24*smooth((k-1.43)/.32);
    p[2]+=(.002+.017*(1-t))*cos(theta);
    return p
   });
   ell(f,beardColor,0,-.217-a.chin*.55,.067,.088,.027+a.chin*.48,.092,0,17,9);
   for(let s of [-1,1]){
    sweep(f,beardColor,[[.161*s,-.13,.088],[.193*s,-.058,.057],[.197*s,-.024,.048],[.198*s,.052,.035]],.017,.012,[s,0,0]);
   }
  }else{
   sweep(f,'503434',[[-.117,-.198,.096],[-.058,-.214,.136],[0,-.221,.14],[.061,-.214,.136],[.117,-.198,.102]],.013,.009);
   ell(f,'452e30',0,-.202,.163,.028,.009,.004)
  }
  // Upper and lower eyelids, warm irises, catchlights and articulated brows.
  for(let s of [-1,1]){
   const e=group(f,s*a.space,-.009,.175,s*.285);
   const eye=group(e);eye.scale.y=.871*a.eyes;
   ell(eye,'fff3df',0,0,.002,.05,.045,.024,2,20,12);
   const iris=group(eye,-s*.007,.002,.022);
   ell(iris,'24141d',0,0,0,.031,.035,.009,0,18,10);
   ell(iris,a.iris,0,-.002,.003,.029,.031,.01,1,18,10);
   ell(iris,'15111b',0,.003,.008,.022,.026,.008,0,14,9);
   ell(iris,'fffcf0',-.01,.014,.015,.008,.008,.004,3,8,5);
   ell(iris,'eacdb2',.01,-.011,.016,.003,.003,.002,3,6,4);
   sweep(eye,ink,[[-.053,0,-.004],[-.03,.033,.014],[.002,.042,.013],[.031,.033,.012],[.054,.004,-.004]],.005,.004);
   sweep(eye,skinTint(sk,.88),[[-.044,-.012,-.001],[0,-.043,.012],[.044,-.012,-.008]],.003,.002);
   const brow=group(e,0,.06,-.003);
   sweep(brow,hc,[[-s*.067,-a.tilt,-.008],[-s*.035,.004,.01],[.006*s,a.arch,.01],[.036*s,a.arch-.003,.006],[s*.072,-.007,-.016]],a.brow,.009,[0,0,1],0,12,8,.43);
   rig(brow,t=>{brow.position.y=.058+.008*(body.userData.speaking||0)*(.56+.44*sin(t*6+id))-.008*(body.userData.sleep||0)});
   const shut=t=>max(body.userData.sleep||0,1-abs((t+id*1.18)%4.7-.095)*11);
   rig(eye,t=>{
    const close=shut(t);
    eye.scale.y=.871*a.eyes*(1-.972*close);eye.scale.z=1-.92*close;eye.position.z=.004*close;
    iris.position.x=-s*.007+sin(t*2+id)*.003
   });
   const lid=line(e,ink,[[-.043,0,.008],[0,-.012,.011],[.043,.001,.007]],.0046);
   lid.userData.lid=true;rig(lid,t=>lid.scale.setScalar(max(.001,(shut(t)-.73)/.27)));
   if(a.frames){
    const wire=a.frames==='wire',clear=a.frames==='crystal';
    const color=clear?'c2d1dc':wire?'54413b':'1b1d29',r=wire?.0032:.0065;
    const rim=group(e,0,-.002,.052,-.164*s),pts=[];
    for(let i=0;i<=28;i++){
     let b=pi*2*i/28,c=cos(b),d=sin(b);
     const w=clear?.074:.069,h=clear?.054:.061;
     pts.push([w*Math.sign(c)*pow(abs(c),clear?.53:wire?.85:.91)*(1+.063*d),h*Math.sign(d)*pow(abs(d),clear?.53:wire?.84:.96),.001])
    }
    line(rim,color,pts,r,1,32,7);
    if(clear){
     // A frosted outer edge with a slim bright inner reflection and dark arms.
     line(rim,'f1f8ff',pts.map(([x,y,z])=>[x*.956,y*.948,z+.005]),.00185,1,36,5);
     line(rim,'fcffff',[[s*.014,.054,.008],[s*.055,.053,.008],[s*.074,.038,.008]],.0024,3);
    }
    line(rim,clear?'19192b':color,[[.067*s,.024,0],[.094*s,.023,-.029],[.111*s,.022,-.136],[.12*s,-.017,-.203]],r*.9,1);
    boxJoint(rim,s,wire);
    if(clear)continue;
    sweep(rim,'86a3cc',[[s*.024,.058,.004],[s*.047,.046,.006],[s*.064,.022,.005]],.0016,.0013,[0,0,1],3)
   }
  }
  function boxJoint(rim,s,wire){
   ell(rim,wire?'c5a77d':'323041',.069*s,.023,0,.009,.008,.008,1,10,6)
  }
  if(a.frames==='crystal')line(f,'dfeaf0',[[-.028,.012,.232],[0,.021,.235],[.028,.012,.232]],.006,1);
  else if(a.frames)line(f,id===1?'554039':'1b1c24',[[-.031,.002,.227],[0,.014,.235],[.031,.002,.227]],id===1?.0035:.007,1);
  // Nose bridge and tip with small wings, then a curved lip line.
  ell(f,sk,0,-.034,.191,.029,.062,a.bridge*.87,2,16,12);
  ell(f,skinTint(sk,1.035),0,-.063,.205,a.nose,.029,a.bridge,2,18,11);
  for(let s of [-1,1]){
   ell(f,sk,s*a.nose*.68,-.073,.203,.019,.015,.019,2,12,8);
   ell(f,skinTint(sk,.54),s*a.nose*.59,-.082,.219,.008,.004,.005,2,9,6)
  }
  const mouth=group(f,0,-.133,.197);
  const smile=a.smile,w=a.mouth,open=a.teeth||.003;
  const lipZ=t=>-.018*t*t;
  grid(mouth,'572429',20,4,(u,t)=>{
   let x=u*2-1;return [w*x,smile*x*x+(t-.54)*.018*(1-x*x),lipZ(x)]
  });
  rig(mouth,t=>{mouth.scale.y=1+(body.userData.speaking||0)*(.61+.46*sin(t*22+id)+.28*sin(t*11))});
  if(a.teeth){
   grid(mouth,'fff1df',20,3,(u,t)=>{
    let x=(u*2-1)*.89;
    return [w*x,smile*x*x+open*(1-x*x)*(.81*t-.38),lipZ(x)+.0016]
   },2);
  }
  const lipCurve=(delta)=>Array.from({length:9},(_,i)=>{
   let t=i/4-1;return [w*t,smile*t*t+delta*(1-t*t),lipZ(t)+.001]
  });
  sweep(mouth,skinTint(sk,.85),lipCurve(-open*.56-.003),.005,.004);
  sweep(mouth,lip,lipCurve(open*.51+.001),.0045,.003);
  for(let s of [-1,1]){
   const k=a.stache,tw=id===6||id===5?.022:.009;
   sweep(f,id===1||id===2?'553734':'291c20',[[-s*.007,-.111,.202],[s*.027,-.105,.205],[s*w*.86,-.109,.196],[s*(w+.011),-.113-tw,.179]],k*.87,.008,[0,0,1],0,11,8,.43);
   if(id===6||id===5)sweep(f,beardColor,[[s*(w-.008),-.113,.194],[s*.075,-.146,.178],[s*.079,-.192,.152]],.011,.009)
  }
  hairStyle(f,id,hc,skin);
  neck.userData.moving=true;neck.rotation.set(pitch,look,0);return neck
 }
 function hairStyle(f,id,hc,skin){
  const shine=skinTint(hc,1.51),shadow=skinTint(hc,.81);
  const top=[.146,.161,.16,.137,.163,.153,.154,.169,.143][id];
  const long=id===0||id===6,short=id===7||id===2||id===8;
  const thickness=short?.008:long?.021:.014;
  // Curved hairline wraps behind the ears and extends to the nape.
  grid(f,hc,44,15,(u,t)=>{
   const theta=2*pi*(u-.5),r=abs(theta),s=sin(theta),c=cos(theta);
   let hairline=top-.026*s*s-.127*smooth((r-.67)/.645)-.133*smooth((r-1.48)/.63);
   if(id===8)hairline+=.034*smooth((r-.8)/.4)-.076*smooth((r-1.59)/.7);
   if(id===2||id===1||id===4)hairline+=.024*smooth((r-.86)/.35);
   if(id===0||id===5)hairline+=.008*sin(theta*7);
   const k=smooth(t),h=lerp(hairline-.008,.255,k),w=1-k*k;
   const wave=(thickness+.0015*cos(19*theta+3*t))*w;
   let pt=skin(theta,h,wave);
   pt[1]+=k*(thickness+.012);
   return pt
  },0,true);
  const lock=(pts,width,depth,guide=[0,0,1],c=hc,groove=true)=>{
   sweep(f,c,pts,width,depth,guide,0,12,9,.52);
   if(groove){
    const curve=pts.map((p,i)=>p.map((v,j)=>v+guide[j]*depth*.985*pow(max(.001,sin(i*pi/(pts.length-1))),.6)));
    sweep(f,shine,curve,width*.104,.0026,guide,0,9,5,.8);
   }
  };
  // Soft clumps form the sides and the back of the hairstyle.
  for(let s of [-1,1]){
   sweep(f,hc,[[.156*s,.156,.101],[.189*s,.086,.084],[.194*s,.006,.063],[.188*s,-.043,.055]],
    short?.016:.028,.014,[s,0,0]);
   if(!short)for(let k=0;k<3;k++){
    const d=.053-.068*k;
    lock([[s*(.135-k*.01),.162,d+.049],[s*(.188-k*.009),.121,d],[s*(.214-k*.016),.058,d-.022],[s*(.201-k*.021),.002,d-.058],[s*.173,-.054,d-.065]],.051,.025,[s,0,0],k===1?shade(1.1):hc,false)
   }
  }
  function shade(k){return skinTint(hc,k)}
  function nape(len,width,bend){
   for(let i=-5;i<=5;i++){
    let q=i/5,s=Math.sign(i),x=q*width,z=-.213+.126*q*q;
    lock([[x*.87,.156,z+.056],[x*1.025,.063,z],[x+.01*s+.013*cos(4*i),-.043,z-.009],[x*.96+.01*s,-len*.69,z+.014],[x*.82+s*bend,-len+.068*q*q+.031*sin(5.7*i+id),z-.037]],.046,.033,[0,0,-1],i%2?hc:shade(1.17),false)
   }
  }
  if(id===0){
   // Thisara, long middle part, loose fringe and a flicked-out nape.
   nape(.268,.159,.078);
   for(let s of [-1,1]){
    for(let i=0;i<4;i++){
     const d=i*.039;
     lock([[s*.016,.163,.099-d],[s*(.04+d*.36),.241,.139-d],[s*.132,.237-d*.24,.136-d],[s*(.208+d*.12),.148,.084-d],[s*.228,.052,.01-d],[s*.206,-.013,-.039-d]],.05,.045,[s*.54,.49,.68],i%2?hc:shade(1.19))
    }
    lock([[s*.174,.116,.046],[s*.211,.022,-.038],[s*.195,-.067,-.086],[s*.218,-.156,-.087],[s*.257,-.178,-.09]],.037,.027,[s,0,0]);
    lock([[s*.177,.032,-.025],[s*.204,-.103,-.072],[s*.181,-.17,-.059],[s*.197,-.209,-.019]],.029,.018,[s,0,0],shine);
   }
   lock([[.023,.188,.115],[-.043,.235,.16],[-.124,.183,.178],[-.144,.092,.158],[-.119,.058,.169]],.041,.027,[0,0,1],shade(1.21));
   lock([[.09,.231,.094],[.012,.207,.168],[-.021,.142,.191],[-.007,.094,.212],[.024,.081,.206]],.018,.014,[0,0,1],shine);
   lock([[-.008,.167,.118],[.049,.259,.14],[.15,.213,.154],[.175,.138,.13],[.201,.103,.116]],.039,.034);
  }else if(id===1){
   // Geeth, tapered sides, turned-up pompadour and short curls at the back.
   nape(.193,.128,.019);
   for(let i=0;i<7;i++){
    let q=(i-3)/3,x=q*.144;
    lock([[x*.88,.128,.134-.039*q*q],[x+.019,.207-.033*q*q,.151-.044*q*q],[x+.039,.274-.054*q*q+.026*sin(i*4),.092],[x-.026,.277-.052*q*q+.016*cos(3*i),-.011],[x-.029,.179,-.126]],.046,.043,[.26,.86,.42],i%2?hc:shade(1.18))
   }
   lock([[.157,.14,.09],[.182,.215,.108],[.172,.298,.058],[.12,.3,.037],[.118,.267,.094]],.034,.029,[.75,0,.66],shade(1.44));
   lock([[-.178,.084,.065],[-.19,.172,.086],[-.16,.214,.146],[-.099,.189,.163],[-.089,.143,.166]],.035,.031);
  }else if(id===2){
   // Yasindu, sharp short fade with a single clean, side-swept crest.
   for(let i=0;i<6;i++){
    let d=i*.032;
    lock([[-.141,.119,.082-d],[-.114,.221,.136-d],[.007,.274,.134-d],[.124,.231,.099-d],[.162,.084,.061-d]],.039,.039,[0,.71,.7],i%2?hc:shade(1.11),i<3)
   }
   lock([[-.178,.107,.07],[-.153,.17,.122],[-.072,.192,.154],[.069,.178,.144],[.146,.122,.109]],.029,.031,[0,.56,.83]);
  }else if(id===3){
   // Kavindu, airy high curls with a few waves falling forward.
   ell(f,hc,-.024,.187,-.041,.199,.125,.174,0,19,13);
   for(let j=0;j<7;j++){
    let u=j*.46-.17;
    lock([[-.164*cos(u),.061,-.188*sin(u)],[-.198*cos(u),.147,-.198*sin(u)],[-.184*cos(u),.232,-.176*sin(u)],[-.109*cos(u),.259,-.09*sin(u)]],.048,.044,[0,.84,.54],j%2?hc:shade(1.18),false)
   }
   for(let i=0;i<13;i++){
    const r=i*.924,x=cos(r)*.134,z=sin(r)*.117;
    lock([[x*.6,.154,z*.58],[x,.226,z],[x-.018,.276-.02*cos(r*3),z+.021],[x-.072,.288+.031*sin(r*2),z-.013],[x-.082,.212,z-.048]],.061,.044,[0,.41,.91],i%2?hc:shade(1.28),false)
   }
   lock([[.123,.151,.083],[.095,.254,.14],[-.011,.316,.12],[-.074,.289,.117],[-.055,.259,.135]],.061,.053);
   lock([[-.083,.154,.118],[.024,.237,.159],[.129,.23,.148],[.192,.153,.114],[.168,.114,.113]],.053,.046,[0,0,1],shade(1.21));
   lock([[-.155,.145,.089],[-.13,.186,.137],[-.049,.176,.179],[-.028,.101,.204]],.023,.018);
   lock([[-.152,.153,.03],[-.206,.217,.045],[-.213,.264,.032],[-.15,.295,-.046]],.025,.019);
  }else if(id===4){
   // Sudeepa, combed up and back with two small clips on the temple.
   nape(.128,.14,.019);
   for(let i=0;i<9;i++){
    let q=(i-4)/4,x=.168*q;
    lock([[x*.93,.147-.049*q*q,.142-.052*q*q],[x,.216-.052*q*q,.126-.055*q*q],[x-.015,.284-.079*q*q,.012],[x-.018,.253-.07*q*q,-.1],[x*.81,.093,-.193+.062*q*q]],.036,.036,[0,.87,.49],i%2?hc:shade(1.19))
   }
   for(let i=0;i<2;i++)rod(f,'beb5ad',[-.208,.099+i*.016,.094],[-.168,.116+i*.016,.127],.0033,.0033,1,7);
  }else if(id===5){
   // Chalo, thick lifted quiff, side part and a curved forelock.
   for(let i=0;i<5;i++){
    let d=.043*i;
    lock([[.138,.114,.085-d],[.118,.241,.127-d],[.03,.292,.119-d],[-.095,.267,.111-d],[-.19,.172,.067-d],[-.205,.056,.025-d]],.061,.051,[0,.74,.67],i%2?hc:shade(1.18))
   }
   lock([[.007,.243,.087],[.069,.22,.162],[.14,.177,.155],[.195,.139,.042],[.174,.083,-.011]],.049,.046);
   lock([[-.195,.108,.06],[-.202,.204,.102],[-.158,.253,.091],[-.115,.239,.082]],.024,.023,[0,0,1],shine);
  }else if(id===6){
   // Lakindu, longer brushed-back waves with a full tail at the neck.
   nape(.222,.182,.051);
   for(let i=0;i<8;i++){
    let q=(i-3.5)/3.5,x=.162*q;
    lock([[x,.109-.022*q*q,.118-.044*q*q],[x+.01,.194-.04*q*q,.142-.052*q*q],[x-.022,.25-.042*q*q,.089],[x-.036,.281-.066*q*q,-.05],[x-.03,.15,-.179+.065*q*q],[x*.95,.047,-.193+.066*q*q]],.05,.04,[0,.77,.636],i%2?hc:shade(1.15))
   }
   for(let s of [-1,1]){
    lock([[s*.11,.177,.131],[s*.189,.154,.095],[s*.216,.112,-.022],[s*.218,.036,-.109],[s*.228,-.044,-.102]],.047,.025,[s,0,0]);
    lock([[s*.17,.014,-.038],[s*.196,-.069,-.079],[s*.183,-.151,-.088],[s*.192,-.194,-.051]],.041,.026,[s,0,0])
   }
  }else if(id===8){
   // Panaa has a low temple fade, curls over the forehead and a longer back.
   ell(f,hc,0,.201,-.002,.204,.116,.207,0,22,13);
   for(let i=0;i<42;i++){
    const u=i*2.399963,r=sqrt((i+.32)/42),x=.174*cos(u)*r,z=.166*sin(u)*r;
    const h=.295-.101*r*r+.016*sin(i*7.42),w=.049+.007*cos(i*1.3);
    const tint=shade(1.11+.16*cos(i*2.74));
    ell(f,tint,x,h,z,w,w*.96,w*1.03,0,11,8);
    const tuft=[];
    for(let j=0;j<8;j++){
     let b=j*.747-.85;
     tuft.push([x+w*.83*sin(b),h+w*.93*cos(b),z+w*(.24+.43*sin(b+.5))])
    }
    sweep(f,shade(1.34+.16*sin(i)),tuft,.014,.013,[0,0,1],0,10,6,.38)
   }
   for(let i=-3;i<=3;i++){
    const x=i*.049,h=.201+.013*sin(7*i)-.032*(i/3)**2,z=.196-.056*(i/3)**2;
    lock([[x-.025,h+.041,z-.064],[x+.032,h+.047,z-.018],[x+.036,h+.009,z+.014],
          [x+.01,h-.022,z+.026],[x-.026,h-.012,z+.021],[x-.027,h+.017,z+.015],[x,h+.015,z]],.027,.025,[0,.3,.95],shade(1.1+.17*sin(i*5)))
   }
   for(let j=0;j<5;j++)for(let i=-3;i<=3;i++){
    const q=i/3,y=.157-.07*j+.038*abs(q),z=-.19+.086*q*q+.033*(j-2)**2*.34;
    const x=q*(.163-.008*j)+.009*sin(j*9+i);
    ell(f,(i+j)%2?hc:shade(1.23),x,y,z,.052,.062,.052,0,11,8);
    lock([[x-.027,y+.049,z],[x-.03,y,z-.031],[x+.012,y-.029,z-.044],[x+.042,y+.006,z-.037],[x+.008,y+.031,z]],.022,.018,[0,0,-1],shade(1.23),false)
   }
  }else{
   // Aratu, a close crop with a clean temple line and small tight curls.
   for(let j=0;j<53;j++){
    let u=2.4*j,h=.105+.044*sin(j*4.53),r=.016+.003*cos(u);
    if(abs(Math.atan2(sin(u),cos(u)))<.9)continue;
    const loc=skin(u,h,.008);
    ell(f,j%3?hc:shade(1.37),...loc,r*1.25,r,r*1.25,0,8,6)
   }
   for(let i=0;i<102;i++){
    let u=i*2.399963,r=sqrt((i+.18)/102),e=.16+.84*r;
    let c=cos(u),s=sin(u),h=.024+.005*sin(i*8.17),q=.966*e;
    let y=.282*sqrt(1-.764*q*q)-.001+.007*sin(i*4.3)*q;
    let curl=ell(f,i%3===1?shine:hc,.185*c*q,y,.176*s*q-.018,h*1.21,h,h*.98,0,9,6);
    curl.rotation.y=u
   }
  }
 }
 return {profiles,people,head}
}
if(typeof module!=='undefined')module.exports=residents;
