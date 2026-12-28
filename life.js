"use strict";
// All coordinates in metres. Routes are traversed in both directions and use
// door and aisle waypoints, independent of frame rate and the player's room.
function houseLife({loft,T,scene,people,group,rig,ell,rod,cyl,box,tor,torso,head,mug,pic,hit,targets,beds,petLife,gate}){
 const pi=Math.PI,{sin,cos,abs,min,max,sqrt,hypot}=Math,V=T.Vector3;
 const v=(...a)=>new V(...a), cl=x=>min(1,max(0,x)),mix=(a,b,u)=>a+(b-a)*u;
 const ease=x=>cl(x)**2*(3-2*cl(x)),ramp=(t,a,b)=>ease((t-a)/(b-a));
 const windowed=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
 const delta=(a,b)=>Math.atan2(sin(b-a),cos(b-a)),angleMix=(a,b,u)=>a+delta(a,b)*u;
 const actors=[],down=v(0,-1,0);
 const part=(g,...args)=>{let b=group(g,...args);b.userData.moving=true;return b};
 const room=(x,z)=>x>2.65?7:z<0?1:z<6.45?0:z>17.71?6:x< -1.21?2:z<10.36?3:z<14.27?5:4;
 const task=(a,title,text)=>{a.target.name=title;a.target.line=text};
 const period=154;
 let round=0,town;
 function link(b,c,bone,length){
  const dir=c.clone().sub(b);bone.position.copy(b);bone.scale.y=max(.001,dir.length()/length);
  bone.quaternion.setFromUnitVectors(down,dir.normalize())
 }
 function bend(anchor,end,pole,len){
  let ray=end.clone().sub(anchor),distance=ray.length();ray.normalize();
  pole.addScaledVector(ray,-pole.dot(ray)).normalize();
  return anchor.clone().lerp(end,.5).addScaledVector(pole,sqrt(max(.00008,len*len-.25*distance*distance)))
 }
 // The same head, torso and joint chain are used at the desk, in transit and in bed.
 function actor(id){
  const [skin,shirt,short]=people[id],root=part(scene),body=torso(root,id,0);
  body.userData.moving=true;
  const neck=head(body,0,.554,.018,id,0,.15),sides=[];
  loft(root,short,[[-.115,.05,.05],[-.1,.12,.085],[-.03,.162,.109],[.04,.15,.098],[.075,.14,.09]],0,22,.002);
  for(let s of [-1,1]){
   const thigh=part(root),shin=part(root),foot=part(root),sleeve=part(root),fore=part(root),hand=part(root);
loft(thigh,short,[[-.31,.082,.086],[-.3,.092,.096],[-.15,.087,.093],[-.06,.081,.086],[0,.068,.07],[.04,.04,.045],[.055,.001,.001]],0,18,.003);
   loft(thigh,skin,[[-.425,.045,.047],[-.38,.053,.055],[-.3,.06,.064],[-.25,.062,.066]],2,16);
   loft(shin,skin,[[-.415,.03,.034],[-.35,.031,.036],[-.25,.041,.048,-.006],[-.14,.049,.057,-.01],[-.05,.047,.05,-.002],[0,.049,.051,.003],[.035,.034,.036,.002],[.05,.001,.001]],2,16);
   // Bare foot: heel, arch, ball and separate toes.
   ell(foot,skin,0,-.004,0,.034,.042,.036,2,14,10);
   ell(foot,skin,0,-.041,-.018,.032,.028,.036,2,14,9);
   ell(foot,skin,0,-.032,.045,.037,.031,.078,2,16,10);
   ell(foot,skin,s*.003,-.047,.093,.044,.021,.042,2,14,8);
   for(let j=0;j<5;j++)ell(foot,skin,-s*(.029-j*.0155),-.053+.001*j,.143-.0035*j*j*.55-.003*j,j?.0085:.0125,j?.0095:.0125,j?.016:.021,2,9,7);
   let cloth=id===2?'158fda':shirt;
   const sleeveRows=[[-.178,.056,.058],[-.17,.063,.066],[-.08,.06,.063],[-.01,.058,.064],[.022,.045,.054],[.04,.022,.03],[.046,.001,.001]];
   loft(sleeve,cloth,sleeveRows,0,18,.0025);
   if(id===4||id===6||id===8)loft(sleeve,'f5e6d2',[[-.13,.0635,.0665],[-.105,.063,.066],[-.08,.0625,.0655]],0,18,.0025);
   loft(sleeve,skin,[[-.295,.033,.034],[-.26,.037,.038],[-.19,.043,.044],[-.13,.044,.045]],2,16);
   loft(fore,skin,[[-.29,.026,.018],[-.25,.0265,.0205],[-.17,.034,.031],[-.07,.0395,.038],[0,.036,.036],[.025,.026,.027],[.038,.001,.001]],2,16);
   if(id===3||id===4)rod(fore,'edb752',[0,-.24,0],[0,-.25,0],.0295,.0295,1,16);
   // Palm, four jointed fingers and a thumb, relaxed into a slight curl.
   ell(hand,skin,0,0,.012,.037,.0165,.046,2,14,9);
   ell(hand,skin,-s*.021,-.003,.004,.019,.0165,.03,2,12,8);
   for(let k=0;k<4;k++){
    const x=s*(k-1.5)*.0182,l=[.9,1.06,1,.8][k],z=.05-.004*abs(k-1.2);
    const p=[[x,.001,z],[x*1.07,-.003,z+.035*l],[x*1.05,-.016,z+.06*l],[x*.98,-.033,z+.074*l]];
    for(let j=0;j<3;j++){rod(hand,skin,p[j],p[j+1],.0088-.0009*j,.0081-.0009*j,2,8);ell(hand,skin,...p[j+1],.0081-.0008*j,.0081-.0008*j,.0081-.0008*j,2,8,6)}
   }
   const th=[[-s*.026,-.003,.004],[-s*.047,-.009,.03],[-s*.049,-.015,.057]];
   for(let j=0;j<2;j++){rod(hand,skin,th[j],th[j+1],.0125-.002*j,.0108-.002*j,2,9);ell(hand,skin,...th[j+1],.0108-.002*j,.0108-.002*j,.0112-.002*j,2,9,6)}
   sides.push({s,thigh,shin,foot,sleeve,fore,hand})
  }
  hit(root,0,1,0,.442,'Studying',people[id][6]);
  const target=targets[targets.length-1],a={id,root,body,neck,sides,target,shirt,short,skin,zone:0};
  target.actor=a;root.userData.actor=a;actors.push(a);
  return a
 }
 for(let i=0;i<people.length;i++)actor(i);
 const names=people.map(p=>p[3]),kits=[];
 function phone(a,texture,landscape=false){
  const obj=part(a.root),w=landscape?.213:.108,h=landscape?.108:.213;
  box(obj,'1b162a',0,0,0,w,h,.019,.009);
  pic(obj,texture,0,0,-.0105,w-.012,h-.012,pi,0,4);
  ell(obj,'777588',w*.5-.024,h*.5-.025,.011,.013,.013,.004);
  return obj
 }
 for(let a of actors){
  const book=part(a.root),wrench=part(a.root),spoon=part(a.root),paper=part(a.root),smoke=part(a.root);
  const kit={book,wrench,spoon,paper,smoke,phone:phone(a,a.id===6?'feed':'reels'),game:phone(a,a.id===5?'rally':'village',true)};
  for(const s of [-1,1]){
   const page=group(book,s*.091,0,.018,-s*.22);
   box(page,'304268',0,0,0,.195,.251,.033,.007);
   box(page,'f1e2be',0,0,-.01,.183,.24,.031,.006);
   pic(page,'paper',0,0,-.027,.175,.229,pi);
   box(page,'e3ae54',0,.055,.019,.148,.017,.004);
   box(page,'efe8dc',0,.027,.019,.096,.008,.004)
  }
  rod(wrench,'b7c6d0',[0,0,-.043],[0,0,.199],.016,.019,1);
  tor(wrench,'cdd1db',0,0,.21,.036,.011,1).rotation.y=pi/2;
  rod(spoon,'ae6a31',[-.085,.132,-.062],[.126,-.204,.109],.012,.019);
  ell(spoon,'965425',.124,-.196,.105,.037,.046,.026);
  box(paper,'fff3df',0,0,0,.139,.009,.064,.004);
  rod(paper,'b9a476',[-.065,.009,.01],[.065,.009,.012],.012,.009);
  rod(smoke,'fff2d6',[0,0,0],[0,0,.128],.009,.007);
  rod(smoke,'e2ae67',[0,0,-.018],[0,0,.022],.009,.009);
  const ember=ell(smoke,'ff6537',0,0,.13,.009,.009,.006,3);
  a.tip=ember;kits.push(kit)
 }
 const probe=part(actors[2].root);
 rod(probe,'253353',[-.022,-.033,.051],[.06,.133,-.014],.011,.018);
 rod(probe,'b7bcc6',[-.047,-.084,.076],[-.022,-.033,.051],.002,.008,1);
 const pen=part(actors[7].root);rod(pen,'305eaa',[0,-.047,.081],[.044,.117,.021],.006);
 const tea=part(scene);mug(tea,0,0,0,'e98531',-.4);
 const water=part(scene);mug(water,0,0,0,'129991',-.15);
 const food=part(scene);
 cyl(food,'da5a36',0,0,0,.068,.172,.065,0,20);
 for(let h of [-.087,.087])cyl(food,'ffe0a4',0,h,0,.071,.014,.071,1,20);
 cyl(food,'91432c',0,.095,0,.058,.003,.058);
 for(let k of [0,pi*.5,pi,pi*1.5]){
  let stamp=group(food,0,0,0,k);
  ell(stamp,'fff1c9',0,-.008,.066,.023,.016,.005);
  for(let j=-1;j<=1;j++)ell(stamp,'fff1c9',.018*j,.015-.007*abs(j),.066,.007,.009,.004)
 }
 const bowl=group(scene,1.872,.776,2.829);
 cyl(bowl,'32aaa4',0,.037,0,.118,.074,.089,1,24);
 tor(bowl,'ffe4b9',0,.078,0,.113,.008,1,24).rotation.x=pi/2;
 cyl(bowl,'80442a',0,.077,0,.104,.002,.102);
 const mound=part(bowl,0,.079,0),crumbs=[];
 for(let j=0;j<32;j++){
  let a=2.4*j,r=.092*sqrt(j/32);
  ell(mound,['f89642','9e4823','c86b2b'][j%3],r*cos(a),.036-.34*r,r*sin(a),.019,.016,.019,0,8,5)
 }
 for(let j=0;j<8;j++){
  const crumb=part(scene,1.87,.9,2.83);ell(crumb,'dd793a',0,0,0,.015,.015,.014,0,7,5);crumbs.push(crumb)
 }
 function prop(o,pos,rx=0,rz=0,ry=0,size=1){
  o.position.copy(pos);o.rotation.set(rx,ry,rz);o.scale.setScalar(max(.0001,size))
 }
 const defaults=[
  [1.464,1.561,pi/2+.354],[-2.026,1.994,pi/2-.067],[-2.017,3.292,pi/2+.04],
  [2.023,9.488,-pi/2],[-.012,3.343,-pi/2+.126],[2.023,8.352,-pi/2],
  [2.023,13.398,-pi/2],[-.709,.928,-.265],[-1.183,4.457,1.385]
 ];
 const cross=[[-.382,5.368],[-1.416,5.782],[-1.467,6.241],[-1.625,6.658],[-1.78,7.48]];
 const toHall=[[.009,4.002],[.236,4.637],...cross];
 const routes={
  nap:[...toHall,[-.632,7.547],[.093,7.408]],
  nap2:[...toHall,[-1.776,11.412],[-.632,11.457],[.093,11.318]],
  cooking:[[-.147,.787],[.345,1.239],[.461,2.29],[.737,3.386],[.644,4.56],...cross,[-1.759,15.51],[-.615,15.551],[.331,15.805],[.695,16.544]],
  spices:[[.695,16.544],[.83,16.105],[1.39,16.027]],
  film:[[1.277,2.072],[1.336,2.52]],
  scratch:[[-.548,4.582],[.262,4.322],[.625,3.415],[1.057,2.865],[1.336,2.52]],
  bikes:[[-2.073,1.446],[-2.021,.846],[-1.909,.016],[-1.597,-.706]],
  water:[[.093,9.488],[-.31,8.78],[-.485,7.553],...[...cross].reverse(),[.758,5.248],[1.422,4.655],[1.451,3.717]]
 };
 routes.air=[...routes.water.slice(0,-2),[1.593,5.611],[2.685,5.681],[3.44,5.711],[4.445,5.915],[4.6,6.93]];
 function route(points,ratio,reverse=false){
  let route=reverse?[...points].reverse():points,lens=[],total=0;
  for(let i=1;i<route.length;i++){let [x,z]=route[i-1],[xx,zz]=route[i];let len=hypot(xx-x,zz-z);lens.push([len,Math.atan2(xx-x,zz-z)]);total+=len}
  let dist=cl(ratio)*total,left=dist;
  for(let i=0;i<lens.length;i++){
   let [len,yaw]=lens[i];
   if(left<=len||i===lens.length-1){
    let f=cl(left/len),[x,z]=route[i],[xx,zz]=route[i+1];
    if(i&&left<.22)yaw=angleMix(lens[i-1][1],yaw,.5+.5*ease(left/.22));
    if(i+1<lens.length&&len-left<.22)yaw=angleMix(yaw,lens[i+1][1],.5*ease(1-(len-left)/.22));
    return {x:mix(x,xx,f),z:mix(z,zz,f),yaw,dist}
   }left-=len
  }
 }
 // Blend between planted feet and gait in distance space, including turns.
 function travel(p,points,t,a,b,from,to,reverse=false){
  let r=route(points,(t-a)/(b-a),reverse);
  p.x=r.x;p.z=r.z;p.yaw=angleMix(angleMix(from,r.yaw,ramp(t,a,a+.61)),to,ramp(t,b-.61,b));
  p.step=r.dist*6.11;p.walk=windowed(t,a,a+.23,b-.27,b);
  p.stand=1
 }
 function leave(p,path,u){
  let [x,z]=path[0],dx=x-p.x,dz=z-p.z,yaw=Math.atan2(dx,dz);
  p.stand=ramp(u,.2,.86);p.yaw=angleMix(p.yaw,yaw,ramp(u,0,.47));
  let k=ramp(u,.19,1);p.x+=k*dx;p.z+=k*dz;
  p.lean=.31*sin(pi*cl(u));p.walk=.48*sin(pi*cl(u));p.step=pi*2*u
 }
 function trip(p,t,routeName,times,yaw){
  let [start,out,arrive,leaveAt,back,sit]=times,points=routes[routeName];
  const startYaw=Math.atan2(points[0][0]-p.x,points[0][1]-p.z);
  if(t<start||t>=sit)return false;
  if(t<out||t>=back)leave(p,points,t<out?(t-start)/(out-start):(sit-t)/(sit-back));
  else if(t<leaveAt)travel(p,points,t,out,arrive,startYaw,yaw);
  else travel(p,points,t,leaveAt,back,yaw,startYaw+pi,true);
  // Pick the turning direction once. Recomputing it each frame at exactly
  // half a revolution can reverse the turn halfway back into the chair.
  if(t>=back-.67&&t<back){
   const approach=route(points,1-.67/(back-leaveAt),true).yaw;
   if(routeName==='film')p.yaw=angleMix(yaw,startYaw,ramp(t,leaveAt,back));
   else p.yaw=angleMix(approach,startYaw,ramp(t,back-.67,back))
  }
  return true
 }
 // Get up from the pillow, sit, swing forward, plant both feet and stand.
 // For lying down, the same transition is traversed in reverse.
 function bedPose(p,u,bedIndex){
  let sitUp=ramp(u,.04,.32),edge=ramp(u,.31,.69),rise=ramp(u,.65,.976);
  let offset=bedIndex>2?3.91:0;
  const z=7.216+(bedIndex%3)*1.136+offset;
  p.x=1.381-.746*edge-.542*rise;
  p.z=mix(z,[7.408,8.352,9.488][bedIndex%3]+offset,edge);
  p.yaw=-pi/2;p.stand=rise;p.bed=1-rise;p.straight=1-edge;
  p.lie=1-sitUp;p.sleep=1-ramp(u,0,.135);
  p.lean=.316*sin(pi*rise);p.bedIndex=bedIndex;p.cover=1-ramp(u,.205,.39);
  p.stretch=windowed(u,.25,.378,.463,.59)
 }
 let earlySleep=-Infinity,outing=-1,goOut=false;
 const baseActions=['Watching a movie','Clash of Clans','Building a circuit','Scrolling in bed','Coding','Gaming in bed','Scrolling in bed','Studying','Studying'];
 function blank([x,z,yaw]){
  return {x,z,yaw,stand:0,lean:0,walk:0,step:0,bed:0,straight:0,lie:0,sleep:0,cover:0,stretch:0,phone:0,drink:0,carry:0,pour:0,reach:0,read:0,stir:0,taste:0,pet:0,adjust:0,play:0,test:0,write:0,squat:0,repair:0,roll:0,smoke:0,drag:0,book:0}
 }
 function bedPhone(p,t,index,nap=999,wake=1032){
  p.bed=1;p.straight=1;p.bedIndex=index;
  const k=windowed(t,nap,nap+3.7,wake,wake+3.6);
  p.lie=p.cover=k;p.sleep=windowed(t,nap+3.25,nap+3.7,wake-.24,wake);
  p.x=mix(2.023,1.381,k);
  p.phone=1-windowed(t,nap-1.7,nap-.045,wake+6.92,wake+8);
  p.stretch=windowed(t,wake+3.61,wake+4.73,wake+5.68,wake+6.9);
  p.lean=(.047*sin(t*.43+index)+.042)*(1-k);
 }
 // The cat requests attention when she reaches her cushion.
 function care(p,a,now){
  const v=petLife.visit;
  if(!v||v.id!==a.id)return;
  const t=now-v.start,F=v.feed,R=a.id===8;
  const extra=F&&R?2:0,petAt=F?8.4+extra:4.32,turn=petAt+4.45,back=turn+(R?3.03:1.01);
  const arrive=R?4.32:2.34;
  if(t<0||t>=back+1.34)return;
  const active=windowed(t,0,1.21,back+.18,back+1.34);
  p.book*=1-active;p.stretch*=1-active;p.adjust*=1-active;p.lean*=1-active;p.visiting=true;
  const beforeTurn=Math.atan2(routes.film[0][0]-p.x,routes.film[0][1]-p.z);
  trip(p,t,R?'scratch':'film',[0,1.33,arrive,turn,back,back+1.34],1.235);
  if(!R&&t>=1.33&&t<back)p.yaw=angleMix(beforeTurn,1.235,windowed(t,1.33,arrive,turn,back));
  p.pet=windowed(t,petAt,petAt+.68,petAt+3.33,petAt+3.97);
  if(F){p.carry=windowed(t,.01,.83,7.41+extra,8.28+extra);p.pour=windowed(t-extra,2.5,3.28,4.76,5.41)}
  p.lean+=.33*p.pour+.186*p.pet;
  if(t<arrive)task(a,'Going to the cat',F?'Dinner time, little one.':'She’s asking for a scratch.');
  else if(t<petAt)task(a,t<5.4+extra?'Feeding the cat':'Watching her eat','Those are her favourite.');
  else if(t<turn)task(a,'Petting the cat',R?'She fell asleep on my textbook yesterday.':'She likes the film too.');
  else task(a,R?'Back to the books':'Back to the movie',R?'Where was I?':'I hope I paused it.');
 }
 const nonSmokers=new Set([2,6]),jointGroup=new Set([0,1,3,4,8]);
 function breakTime(p,a,k,kind,duration){
  if(k<0||k>=duration||nonSmokers.has(a.id))return;
  const rolling=kind==='roll',joint=kind!=='cigarette';
  const weight=windowed(k,0,.64,duration-.64,duration);
  p.phone*=1-weight;p.book*=1-weight;p.stretch*=1-weight;p.write*=1-weight;p.read*=1-weight;p.adjust*=1-weight;
  p.roll=rolling?weight*(1-ramp(k,4.43,5.09)):0;
  p.joint=joint;p.smoke=weight-p.roll;
  p.drag=p.smoke*windowed((k+(rolling?1.5:0))%6.2,.25,1.29,2.46,3.55);
  p.exhale=p.smoke*windowed((k+(rolling?1.5:0))%6.2,2.15,2.77,4.42,5.86);
  if(p.roll>.2)task(a,'Rolling a joint','I’ll be with you in a minute.');
  else task(a,joint?'Smoking a joint':'Smoking a cigarette','Just taking a break.');
 }
 // Outings share the same metre-based routes as movement inside.
 const threshold=[[1.04,5.59],[1.98,5.67],[2.72,5.67],[4.4,5.67]];
 const junction=[...threshold,[6.84,5.72],[6.84,-6.49],[6.84,-16.22]];
 routes.parts=[[-2.118,2.71],[-2.465,2.38],[-2.47,1.53],[-2.043,.788],[-1.072,.301],[-.29,.314],...routes.cooking.slice(1,5),...junction,[-10,-15.96],[-17.21,-16.34],[-17.21,-18.09]];
 routes.market=[...routes.cooking.slice(0,5),...junction,[7.57,-17.22]];
 routes.dinner=[...routes.cooking.slice(0,5),...junction,[12.75,-16.1],[14.4,-14.63],[17,-14.63],[18.65,-16.28],[19,-17.21]];
 routes.smoke=[...toHall.slice(0,2),...threshold,[4.97,6.186],[4.89,8.68]];
 routes.fresh=[[1.356,2.59],[1.33,3.49],[1.29,4.66],...threshold,[4.34,7.23]];
 function errand(a,p,t,n,say){
  const stop=(name,start,dur,stay,doing,line,smoke=false)=>{
   const arrive=start+1.3+dur,turn=arrive+stay,back=turn+dur;
   if(!trip(p,t,name,[start,start+1.3,arrive,turn,back,back+1.3],smoke?1.856:pi))return false;
   if(t<arrive)say(smoke?'Stepping outside':'Walking to the shops',line);
   else if(t>=turn){say('Walking home',smoke?'Back to it.':'I got everything we needed.');p.bag=!smoke&&t<back}
   else{
    say(doing,line);
    if(smoke)breakTime(p,a,t-arrive,a.id===4?'roll':'cigarette',stay);
    else {p.reach=windowed(t,arrive,arrive+1,arrive+2,arrive+3);p.phone=windowed(t,arrive+3,arrive+4,turn-1,turn)}
   }
   return true
  };
  if(a.id===2)return stop('parts',3,36,7,'Picking up fruit','I’m grabbing a mango on the way back.');
  if(a.id===7)return n===1?stop('dinner',89,26.4,7,'Ordering kottu','Want anything from the restaurant?'):stop('market',89,20.4,8,'Buying groceries','We ran out of onions again.');
  if(a.id===4)return stop('smoke',8,6.2,10,'Taking a break','Time for some air.',true);
  if(a.id===0&&n!==1){
   return stop('fresh',102,6.2,10,'Taking a break','It’s so quiet out here.',true)
  }
  return false
 }
 function poseFor(a,t,now){
  const [x,z,yaw]=defaults[a.id],p=blank(defaults[a.id]),n=round%3;
  const say=(title,line)=>task(a,title,line);
  say(baseActions[a.id],people[a.id][6]);
  if(town&&errand(a,p,t,n,say))return p;
  switch(a.id){
   case 0:{
    const k=(now+2)%43.42;p.lean=-.098+.061*sin(now*.6);
    p.stretch=windowed(k,25,26.5,28.7,30.2);
    say('Watching a movie',['I’ll pause it. Come sit down.','That ending makes no sense.','Wait, I’ve seen this actor before.'][Math.floor(now/15)%3]);
    if(p.stretch>.08)say('Stretching','How long has this film been on?');
    care(p,a,now);
    if(!p.visiting){breakTime(p,a,t-19.8,'roll',14.1);breakTime(p,a,t-75,'roll',16.6);breakTime(p,a,t-137,'cigarette',8)}
    break
   }
   case 1:{
    const k=(now+1.9)%39.54;
    const u=t-n*1.44;
    if(trip(p,u,'bikes',[40,41.42,44.31,60.41,63.29,64.71],-2.81)){
     p.repair=windowed(u,44.31,45.34,59.41,60.41);p.lean=.39*p.repair;p.squat=.51*p.repair;
     say(u<44.31?'Going to the bikes':u<60.41?'Repairing a bike':'Heading back','There’s a rattle every time I brake.');
    }else{
     p.play=1;p.phone=(1-windowed(k,29.85,31,35.02,36.23))*(1-windowed(u,38.96,40,64.71,65.7));
     p.stretch=windowed(k,31.23,32.36,33.41,34.78);
     p.lean=.031+.037*sin(now*1.53);
     if(k>=9&&k<19)say('Clash of Clans','Their last tower is still standing!');
     if(k>=19&&k<30)say('Planning a raid','I’m waiting for the clan to donate troops.');
     if(p.phone<.65)say('Taking a break','Three stars. Finally!');
     breakTime(p,a,t-26,'joint',9);breakTime(p,a,t-87-n,'cigarette',10)
    }
    break
   }
   case 2:{
    const k=(now+1)%23.64;p.circuit=true;
    p.test=windowed(k,7.7,8.52,14.25,15.19);p.lean=.075+.082*p.test+.034*cos(2.4*now);
    p.adjust=windowed(k,17.39,18.16,19.91,20.67);
    if(p.test>.3)say('Testing LEDs','Look, the lights alternate now!');
    if(p.adjust>.2)say('Checking the wiring','That jumper was one row off.');
    break
   }
   case 3:{
    const begin=99.6+n*1.35;
    if(t>=begin&&outing!==round){outing=round;goOut=gate.open&&gate.amount>.84&&n!==1}
    const u=t-begin,r=goOut?routes.air:routes.water,dur=goOut?12.6:9.3,stay=goOut?6.6:5.9;
    const end=4.8+2*dur+stay;
    bedPhone(p,t,2);
    if(u< -1.7||u>end+6.3){
     const f=now%41.7;
     p.phone=1-windowed(f,27,28.3,32,33.74);p.stretch=windowed(f,28.3,29.5,30.6,32);
     if(p.phone<.7)say('Stretching','I’ve been scrolling for an hour.');
     else if(f<8)say('Sharing a reel','Chalo needs to see this.');
     breakTime(p,a,t-34-n,'cigarette',10);breakTime(p,a,t-79.4,'joint',10.2)
    }else{
     p.phone=1-windowed(u,-1.7,0,end+4.8,end+6.3);
     if(u<0||u>end+4.8)break;
     p.bed=p.straight=p.lean=0;
     if(u<4.8||u>=end){
      const phase=u<4.8?u:end+4.8-u;
      bedPose(p,.33+.67*phase/4.8,2);p.x+=.642*(1-ramp(phase,0,1.98));
      say(u<4.8?'Getting up':'Settling in','Let me put my feet up.')
     }else{
      const turn=4.8+dur+stay,face=goOut?1.46:pi/2;
      if(u<turn)travel(p,r,u,4.8,4.8+dur,-pi/2,face);
      else travel(p,r,u,turn,end,face,-pi/2,true);
      if(u<4.8+dur)say(goOut?'Stepping outside':'Getting water',goOut?'I need a bit of air.':'I’m thirsty.');
      else if(u>=turn)say('Heading back','Time to get comfortable.');
      else if(goOut){say('Getting some air','It’s cooler out here.');p.stretch=windowed(u,17.6,18.8,20.6,22)}
      else{p.drink=windowed(u,14.22,15.69,18.15,19.75);say('Drinking water','Want some water?')}
      if(goOut&&p.z<6.38&&p.z>5){
       const gap=abs(p.x-2.65);gate.busy||=gap<.84;
       if(gap<1.55){gate.open=true;gate.amount=max(gate.amount,1-ramp(gap,.58,1.55))}
      }
     }
    }
    break
   }
   case 4:{
    const long=round%2===1,r=long?routes.nap2:routes.nap;
    const start=34.4+n*.83,depart=start+1.43,arrive=depart+(long?11:7.25);
    const wake=long?76.52:81.25,leaveAt=wake+4.6,back=leaveAt+(long?11:7.25);
    const heading=Math.atan2(r[0][0]-x,r[0][1]-z);
    if(t<start||t>back+1.43){
     p.code=true;p.stretch=windowed(t,start-4.9,start-3.83,start-2.5,start-1.05);
     p.drink=windowed(t,109,110.57,113.31,114.62);
     p.lean=.039*sin(now*1.41);
     if(p.drink>.1)say('Tea break','The code runs. No idea why.');
     else if(p.stretch>.1)say('Yawning','I’ll run the tests after a nap.');
     else if((now+1)%17>13)say('Running tests','Fingers crossed this time.');
     breakTime(p,a,t-13.3,'roll',15.1);breakTime(p,a,t-98,'cigarette',9);breakTime(p,a,t-121,'roll',15)
    }else{
     if(t<depart)leave(p,r,(t-start)/1.43);
     else if(t<arrive)travel(p,r,t,depart,arrive,heading,-pi/2);
     else if(t<leaveAt)bedPose(p,t<60?1-cl((t-arrive)/4.6):cl((t-wake)/4.6),long?3:0);
     else if(t<back)travel(p,r,t,leaveAt,back,-pi/2,heading,true);
     else leave(p,r,(back+1.43-t)/1.43);
     if(t<arrive)say('Going to bed','I’m seeing code when I close my eyes.');
     else if(t<arrive+4.6)say('Settling in','Just a short nap.');
     else if(t<wake)say('Sleeping','Fast asleep.');
     else if(t<leaveAt)say('Waking up','Is my laptop still on?');
     else say('Back to coding','I know how to fix that bug now.')
    }break
   }
   case 5:case 6:{
    const chalo=a.id===5,d=now-earlySleep;
    let nap=chalo?(n===2?198:117+n*3):46+n*2.43,wake=nap+(chalo?13.88:19.21),k=t;
    if(!chalo&&d>=0&&d<33&&t<nap-2){nap=1.8;wake=24.7;k=d}
    bedPhone(p,k,chalo?1:5,nap,wake);
    if(k>=nap-1.7&&k<wake+8){
     if(k<nap+3.7)say('Putting the phone away','Okay, I really am putting it down now.');
     else if(k<wake)say('Sleeping','Fast asleep.');
     else say('Waking up','Did I miss anything?')
    }else if(chalo){
     p.play=windowed((now+9)%58.37,3.9,4.55,32.72,33.45);
     if(p.play>.45)say('Gaming in bed','Last lap, machan. I’m right behind him!');
     else say('Scrolling in bed','Look what Kavindu sent me.');
     breakTime(p,a,t-64-n*3,'cigarette',11.32)
    }else if(now%37.29>26)say('Watching reels','I’ve seen this one three times already.');
    break
   }
   case 7:{
    const start=18.6+n*1.02,out=start+1.43,arrive=out+18.7,turn=65.64+n*.93,back=turn+18.7;
    const r=routes.cooking,dir=Math.atan2(r[0][0]-x,r[0][1]-z);
    if(t<start||t>back+1.43){
     const k=(now+6)%30.58;p.read=windowed(k,16,17,22,23.3);
     p.write=1-p.read;
     if(p.read>.25)say('Reading notes','I can never read my own handwriting.');
     else if(k>23)say('Revising','Can you test me on this chapter?');
     breakTime(p,a,t-115-n*2,'cigarette',10.43);
    }else if(t<arrive||t>=turn){
     if(t<out)leave(p,r,(t-start)/1.43);
     else if(t<arrive)travel(p,r,t,out,arrive,dir,-.273);
     else if(t<back)travel(p,r,t,turn,back,-.273,dir,true);
     else leave(p,r,(back+1.43-t)/1.43);
     if(t<arrive)say('Going to cook','I’ll check on the rice.');
     else say('Back to studying','Dinner’s ready. Save me a plate.')
    }else{
     const k=t-arrive;travel(p,r,t,out,arrive,dir,-.273);
     p.stir=windowed(k,0,1,8.6,9.7)+windowed(k,17.5,18.34,turn-arrive-1,turn-arrive);
     p.taste=windowed(k,20,21.1,22.78,23.81);
     say('Cooking dinner','The dhal needs another minute.');
     if(k>=9.7&&k<17.5){
      if(k<15.7)travel(p,routes.spices,k,9.7,11.5,-.273,pi/2);
      else travel(p,routes.spices,k,15.7,17.5,pi/2,-.273,true);
      p.reach=windowed(k,11.6,12.45,14.6,15.55);
      say('Choosing spices','Do we still have chilli powder?')
     }
     if(p.taste>.05)say('Tasting dinner','Maybe a little more salt.')
    }break
   }
   case 8:{
    const k=now%36.55;p.book=1-.45*windowed(k,22.73,23.8,27.53,28.62);
    p.adjust=windowed(k,23.97,24.54,25.5,26.18);
    if(p.adjust>.1)say('Adjusting glasses','These keep sliding down.');
    else if(k>12&&k<21)say('Reviewing notes','Have you got the past papers?');
    care(p,a,now);
    if(!p.visiting){breakTime(p,a,t-23,'joint',9);breakTime(p,a,t-87-n*2,'cigarette',9.5)}
    break
   }
  }
  return p
 }
 const lines=[
  [1.02,8,4,[['Is that my charger?', 'Yours is under the notebook.'],['How’s the code going?', 'It worked until I tried to show you.']]],
  [11,1,2,[['Was that a spark?', 'It’s the LED, machan. Relax.'],['Don’t unplug my charger.', 'I’ve got a battery.']]],
  [23.3,3,5,[['Did you watch the one I sent you?', 'You sent me twenty.', 'The one with the cat.'],['One more round?', 'Only if you stop sending me videos.']]],
  [33.65,1,2,[['Can you make my phone charge faster?', 'I can make it blink.'],['Three stars!', 'Good. Now hold this wire.']]],
  [50.4,3,5,[['Volume down a bit?', 'Sorry. Last lap!'],['Do you smell curry?', 'I’m waiting for Aratu to call us.']]],
  [67.13,2,1,[['Green means it works.', 'What did the red one mean?', 'That it didn’t.'],['Pass the blue wire?', 'Give me ten seconds. I’m attacking.']]],
  [78.6,8,2,[['Did you finish the lab sheet?', 'I got the circuit working. Does that count?'],['Can I borrow your notes?', 'Sure. Ignore everything in red.']]],
  [92.4,5,3,[['Want to race?', 'Send me the link.'],['Still awake?', 'Unfortunately.']]],
  [103.56,1,7,[['Did you leave me some rice?', 'Yes. Wash your plate this time.'],['We need one more for the clan.', 'I’ve got an exam tomorrow!']]],
  [119.76,2,8,[['Can the cat reach these wires?', 'I’ll keep her busy.'],['Did you see it light up?', 'Do it again, I blinked.']]],
  [139.14,7,1,[['Just one chapter left.', 'Just one attack left.'],['Tea?', 'Give me a minute. Clan war.']]],
  [147.36,0,4,[['Want to watch the ending?', 'I’ve missed the whole film!'],['How was the nap?', 'I dreamed about that same error.']]]
 ];
 // An activity takes over the same skeleton and interaction target as the NPC.
 const control={actor:null,action:null,since:0,x:1.49,z:5.66,yaw:-2.73,walk:0,step:0,pitch:0};
 function options(id){
  const list=[
   ['study','Study','Read your textbook'],['cook','Cook dinner','Portable stove'],
   ['pet','Pet the cat','Find her in the house'],['movie','Watch a movie','Laptop here'],
   ['code','Write code','Laptop here'],['repair','Repair a bike','Near a bike'],
   ['scroll','Scroll on phone','Here'],['game',id===1?'Clash of Clans':'Play a game','Phone'],
   ['sleep','Go to sleep','Lay out a mat'],['stretch','Stretch','Here']
  ];
  if(!nonSmokers.has(id))list.push(['cigarette','Light a cigarette','Here']);
  if(jointGroup.has(id))list.push(['roll','Roll a joint','Here'],['joint','Smoke a joint','Here']);
  if(id===2)list.unshift(['circuit','Build a circuit','Circuit kit']);
  return list
 }
 const occupied=a=>a.dead||a===control.actor||control.peers?.has(a.id);
 function controlled(a,now,c=control){
  const p=blank([c.x,c.z,c.yaw]),u=max(0,now-c.since),k=c.action;
  p.stand=1;p.player=true;p.jump=c.jump||0;p.weapon=!k&&c.weapon;p.eat=!k&&c.snack>now?(c.snack-now)/1.55:0;p.passenger=c.passenger;p.seat=c.seat;p.vehicle=c.vehicle;p.looking=c.action?null:c.pitch;p.lean=.02*sin(now*1.3);

  const label=options(a.id).find(r=>r[0]===k);
  task(a,label?label[1]:c.walk?'Walking':'Free time','');
  if(c.outside){
   p.altitude=c.altitude;p.bike=c.riding;p.slope=c.slope;p.bank=c.bank;p.walk=c.walk;p.step=c.step;
   if(p.bike){p.lean=.22;task(a,c.passenger?'Passenger':'Riding','')}
   if(p.bike)return p
  }
  if(c.crashed||a.knocked){p.stand=0;p.straight=p.lie=1;task(a,'Knocked down','');return p}
  if(p.eat)task(a,'Eating','');
  if(!label){p.walk=c.walk;p.step=c.step;return p}
  if(k==='study')p.book=1;
  if(k==='game'){p.phone=1;p.play=1}
  if(k==='repair'){p.repair=1;p.lean=.43;p.squat=.48}
  if(k==='cook'){p.stir=1;p.taste=windowed(u%11,6.32,7.39,8.28,9.34)}
  if(k==='code'||k==='movie'){p.code=k==='code';p.lean=p.code?.046:-.122}
  if(k==='circuit'){p.circuit=true;p.test=windowed(u%8,1,2,5.65,6.63);p.lean=.114}
  if(k==='pet'){
   const high=petLife.root.position.y>.52;
   p.pet=1;p.lean=high?.215:.61;p.squat=high?0:.97;p.stand=high?1:.19;
  }
  if(k==='sleep'){p.nap=true;p.stand=0;p.straight=p.sleep=p.bed=p.lie=1}
  if(k==='scroll')p.phone=1;
  if(k==='stretch')p.stretch=windowed(u%5.8,0,1.19,3.11,4.52);
  if(k==='roll'||k==='joint'||k==='cigarette'){
   breakTime(p,a,u,k,1e9);
   if(k==='cigarette'&&u<1.76){a.target.name='Lighting a cigarette';p.light=windowed(u,0,.48,1.35,1.76)}
  }
  return p
 }

 let reply=null,speech=null,conversation=null;
 function react(a,t,line,lookAtPlayer){
  if(!a||a.pose.sleep>.5)return;
  reply={actor:a,at:t,text:line,player:lookAtPlayer}
 }
 function lightsChanged(zone,on,t,player){
  if(zone===5&&!on&&actors[6].pose.phone>.95&&t-earlySleep>33)earlySleep=t;
  const asleep=actors.find(a=>!occupied(a)&&a.zone===zone&&a.target.name==='Sleeping');
  if(on&&asleep){asleep.woke=t;return}
  const nearby=actors.filter(a=>!occupied(a)&&a.zone===zone&&a.pose.sleep<.2&&a.pose.lie<.1&&!a.pose.walk);
  if(!nearby.length)return;
  nearby.sort((a,b)=>a.target.at.distanceTo(player)-b.target.at.distanceTo(player));
  let a=nearby[0];
  const answer=on?['Ah, that’s better.','Thanks, machan.']:(
   zone===4?['Hey, I’m cooking in here!']:zone===3||zone===5?['Good night, then.']:['Who turned the light off?','Hey, I can’t see my notes.']);
  react(a,t,answer[Math.floor(Math.random()*answer.length)],true)
 }
 function exchange(t,local,poses,player){
  speech=conversation=null;
  for(const a of actors){a.talking=false;a.listening=false}
  const face=(id,point,amount,say,text)=>{
   const a=actors[id],p=poses[id];
   if(p.lie>.1)return;
   p.focus=amount;p.look=delta(p.yaw,Math.atan2(point.x-p.x,point.z-p.z));
   p.headTilt=point.y!==undefined?Math.atan2(1.25+.33*p.stand-point.y,max(.65,hypot(point.x-p.x,point.z-p.z))):0;
   p.speak=say;
   a.talking=say>.03;a.listening=!a.talking&&amount>.2;
   if(text)speech={actor:a,text,strength:min(1,2.4*say)};
  };
  if(reply){
   let age=t-reply.at,a=reply.actor;
   if(!occupied(a)&&age>=0&&age<3.12&&poses[a.id].sleep<.4){
    let k=windowed(age,0,.32,2.69,3.12);
    face(a.id,player,reply.player?k:0,k,reply.text);return
   }
   reply=null
  }
  for(let entry of lines){
   const [start,i,j,topics]=entry;
   let pair=topics[(round+Math.floor(start))%topics.length],age=local-start;
   const dur=i===0?2.49:2.8;
   if(age<-.38||age>dur*pair.length+.32)continue;
   const one=poses[i],two=poses[j];
   if(occupied(actors[i])||occupied(actors[j])||one.pet||two.pet||one.lie>.1||two.lie>.1||one.sleep||two.sleep||one.walk||two.walk||room(one.x,one.z)!==room(two.x,two.z)||hypot(one.x-two.x,one.z-two.z)>3.2)continue;
   let turn=Math.floor(age/dur),phase=age-turn*dur;
   const focus=windowed(age,-.38,.18,pair.length*dur-.18,pair.length*dur+.32);
   const k=windowed(phase,0,.23,dur-.41,dur-.09);
   const speaker=turn%2===0?i:j;
   conversation=[i,j];
   for(const q of [one,two]){
    q.stretch*=1-focus;q.phone*=1-.4*focus;q.read*=1-.42*focus;
   }
   for(let id of [i,j]){
    const q=id===i?two:one;
    const talking=speaker===id&&turn>=0&&turn<pair.length;
    face(id,{x:q.x,z:q.z,y:1.27+.33*q.stand},focus,talking?k:0,talking?pair[turn]:null)
   }
   break
  }
 }
 // A floor-level foot follows a planted arc while the opposite knee swings.
 function animate(a,p,t,player){
  const {root,body,id,neck,target}=a,S=p.stand,B=p.bed,L=p.lie;
  const gait=p.walk,phase=p.step,tilt=mix(.13,.027,S)+p.lean-.15*p.stretch-1.646*L-.214*B*(1-L)+.25*p.squat+.06*p.stir;
  const hip=p.nap?.237:.551-.32*p.squat+.326*S-.222*B+.013*gait*cos(2*phase)+.004*sin(1.7*t+id);
  root.position.set(p.x,hip+(p.altitude||0)+(p.jump||0),p.z);root.rotation.set(p.slope||0,p.yaw,p.bank||0,'YXZ');
  if(p.bike){
   const tuk=p.vehicle>=8&&p.vehicle<=10,car=p.vehicle>=16;
   const lateral=car?(p.passenger?-.37:.37):tuk&&p.passenger?[0,-.42,.42][p.seat||0]:0;
   const depth=car?.22:tuk?(p.passenger?-.57:.32):p.passenger?-.635:-.104;
   root.position.add(v(lateral,hip-(car?.34:tuk?.065:0),depth).applyEuler(root.rotation)).y-=hip
  }
  body.rotation.set(tilt+.018*sin(t*1.57+id),-.063*gait*sin(phase),.037*gait*cos(phase));
  const elapsed=(control.animTime??0)-(a.strike??-1000);
  const jab=elapsed>=0&&elapsed<.42?sin(Math.PI*Math.pow(elapsed/.42,.7)):0;
  const since=(control.animTime??0)-(a.recoil??-1000);
  const flinch=!p.player&&since>=0&&since<.61?sin(Math.PI*Math.pow(since/.61,.6)):0;
  body.rotation.x+=jab*.13-flinch*.27;body.rotation.y+=jab*.37+flinch*.17;
  body.rotation.z-=flinch*.16;
  if(a.falling&&!p.player){
   const age=min(1,max(0,(control.animTime-a.falling)*1.9));
   root.rotation.z=age*1.49;root.position.y-=age*(hip-.18)
  }
  body.userData.sleep=p.sleep;
  const social=p.focus||0,voice=p.speak||0;
  body.userData.speaking=voice;
  body.rotation.y+=social*max(-.44,min(.44,(p.look||0)*.4))*(1-p.walk);
  body.rotation.z+=.025*voice*sin(3.8*t+id);
  a.zone=p.altitude!=null?7:room(p.x,p.z);a.pose=p;
  let glance=.046*sin(t*.98+id),pitch=.136+.036*sin(1.47*t+id);
  if(p.player&&p.looking!=null)pitch=-p.looking*.52;
  if(p.walk>0)pitch*=1-p.walk;
  if(p.visiting&&S>.85&&!p.walk)pitch=.46;
  pitch+=p.phone*(B?.65:.33)+p.stir*.24+p.repair*.41+p.book*.278-p.drink*.33-p.stretch*.46+p.roll*.355;
  if(p.circuit)pitch+=.319;
  if(p.pet)pitch=.41;
  if(p.code)pitch+=.1;
  if(B&&!L)pitch+=.08;
  if(p.play)glance+=.09*sin(t*4.5)*p.phone;
  if(p.smoke)pitch-=.145*p.drag;
  if(p.book)glance+=.051*sin(t*2.38);
  if(!p.player&&!p.walk&&!B&&petLife.zone===a.zone&&hypot(p.x-petLife.root.position.x,p.z-petLife.root.position.z)<1.16&&!p.pet){
   const dir=Math.atan2(petLife.root.position.x-p.x,petLife.root.position.z-p.z);
   glance+=.52*max(-1,min(1,delta(p.yaw,dir)));
  }
  const local=root.worldToLocal(player.clone());
  if(!occupied(a)&&local.z>0&&local.length()<1.57&&S<.12&&B<.12){
   const focus=cl((1.57-local.length())*1.5);
   glance+=max(-.76,min(.76,Math.atan2(local.x,local.z)))*focus;pitch=mix(pitch,-.16,focus)
  }
  if(social){
   const attention=social*(1-.63*gait);
   glance=mix(glance,max(-1,min(1,p.look-body.rotation.y)),attention);
   pitch=mix(pitch,p.headTilt-tilt+.056*sin(5.4*t+id)+.051*voice*cos(9.8*t),attention)
  }
  neck.rotation.set(mix(pitch,.695,L),mix(glance,.29,L),.024*cos(t*1.07+id));
  target.at.copy(body.localToWorld(v(0,.698,.018)));
  for(let q of a.sides){
   const {s,thigh,shin,foot,sleeve,fore,hand}=q;
   const left=s<0,swing=sin(phase)*s*gait,lift=max(0,cos(phase)*s)*gait;
   const hipPt=v(s*.093,0,0),ankle=v(s*mix(.148,.102,S),.07-hip+lift*.128,.412+.042*sin(id+s));
   ankle.z=mix(ankle.z,.033+.241*swing,S);
   ankle.lerp(v(s*.145,-.081,.798),p.straight);
   let knee=bend(hipPt,ankle,v(s*.098,.26,1),.419);
   knee.lerp(v(s*.142,-.048,.39),1-S-B);
   knee.lerp(v(s*.16,.012,.396),p.straight);
   if(p.jump){ankle.y+=.23*p.jump;ankle.z+=s*.16*p.jump}
   if(p.bike){ankle.set(s*.217,-.515,.167);knee.set(s*.249,-.145,.375)}
   link(hipPt,knee,thigh,.408);link(knee,ankle,shin,.408);
   foot.position.copy(ankle);foot.rotation.set(-p.straight*1.088+lift*.312,s*.12,0);
   const sh=v(s*.176,.4,-.004).applyQuaternion(body.quaternion);
   const bob=.011*sin(t*8+id+s)+.006*sin(t*15+s);
   let work=v(s*.117,.281+bob,.47);
   const rest=v(s*.265,-.131+.016*cos(t*2+s),.079-.23*swing);
   if(p.code){work.y+=.008*sin(17*t+s);work.x+=.045*cos(4.2*t+s)}
   if(p.write&&left){work.x+=.068*sin(t*2.8)+.016*sin(t*17);work.z+=.025*sin(t*1.3);work.y=.282+.009*abs(sin(t*12))}
   if(p.circuit){
    work.set(left?-.09+.051*sin(t*3.5)+.068*p.test:.12,.36+.025*abs(sin(3.21*t+s)),.486+.042*cos(t*1.9+s));
    if(!left)work.lerp(v(.175,.477,.32),p.adjust)
   }
   let handPos=work.clone().lerp(rest,S);if(p.player&&(p.code||p.circuit))handPos.copy(work);
   handPos.lerp(v(s*.145,.125,.32),B);handPos.lerp(v(s*.226,.055,-.002),L);
   if(p.read)handPos.lerp(left?v(-.096,.302,.397):v(.074,.585,.203),p.read);
   const flick=left?0:.042*max(0,sin(t*4.5+id))**4;
   handPos.lerp(v(s*(.069+.032*p.play),.447+(p.play?.014*sin(12*t+s):flick),.338),p.phone);
   if(p.book){
    handPos.lerp(v(s*.163,.335+.02*cos(t*1.7+s),.368),p.book);
    if(!left)handPos.lerp(v(.098,.735,.13),p.adjust)
   }
   if(p.carry&&left){
    handPos.lerp(v(-.124,.228,.309),p.carry);
    handPos.lerp(v(-.056,.181+.021*sin(t*9),.507),p.pour)
   }
   if(p.pet){
    const paw=root.worldToLocal(petLife.target.at.clone().add(v(.047*sin(t*4.5),.14+.014*sin(t*9),-.03+.059*cos(t*4.5))));
    if(left)handPos.lerp(paw,p.pet);
    else if(p.squat)handPos.set(.21,-.031,.22)
   }
   if(p.stir){
    const stir=left?v(-.127+.081*cos(3*t),.482+.015*sin(4*t),.441+.065*sin(3*t)):v(.17,.327,.532);
    if(left)stir.lerp(v(-.075,.6,.245),p.taste);
    handPos.lerp(stir,p.stir)
   }
   if(p.reach&&!left)handPos.lerp(v(.122,.216+.122*sin(t*3),.44),p.reach)
   if(p.repair)handPos.lerp(v(s*.145,.304+.071*sin(t*4.41+s),.466+.041*cos(t*4)),p.repair);
   if(p.drink&&!left){handPos.lerp(v(.08,.585,.215),p.drink);handPos.z+=.123*sin(p.drink*pi)}
   handPos.lerp(v(s*.39,.916,-.075),p.stretch);
   if(p.roll)handPos.lerp(v(s*.061,.321+s*.013*cos(12*t),.359+.01*sin(12*t+s)),p.roll);
   if(p.smoke&&!left){
    handPos.lerp(v(.205,.222,.372),p.smoke);
    const lips=root.worldToLocal(neck.localToWorld(v(.014,.056,.167)));
    handPos.lerp(lips,p.drag)
   }
   if(p.light&&left)handPos.lerp(v(-.015,.6,.29),p.light);
   const gesture=(!left&&!p.circuit&&!p.repair&&!p.stir)?voice*(1-p.drink)*(1-p.phone)*(1-p.stretch)*(1-gait)*(1-p.carry)*(1-p.reach)*(1-p.roll)*(1-p.smoke)*(1-p.adjust):0;
   handPos.lerp(v(.241+.053*sin(5*t),.356+.069*sin(7.25*t+id),.331),gesture);
   if(p.bike)handPos.set(s*.258,.238,p.passenger?.358:.509);
   else if(p.eat&&left)handPos.set(-.05,.251+.345*sin(pi*p.eat),.299-.09*sin(pi*p.eat));
   else if(p.weapon&&(left||p.weapon===2))handPos.set(s*.095,.466+.43*sin(p.looking||0),.535*cos(p.looking||0)+(left?0:.08));
   else if(p.jump)handPos.y+=p.jump*.29;
   if(jab)handPos.lerp(left?v(-.072,.49,.708):v(.164,.505,.29),jab);
   if(flinch)handPos.lerp(v(s*.18,.58,.26),flinch*.78);
   hand.position.copy(handPos);
   hand.rotation.set(mix(.035,1.144,S)*(1-p.carry)*(1-p.drink)*(1-p.stir)*(1-p.reach)*(1-p.stretch)*(1-p.pet)*(1-p.roll)*(1-p.phone)*(1-p.smoke)*(1-p.repair)*(1-p.book)-1.26*p.stretch-.686*p.phone,-s*.132,.3*s*p.phone+.82*s*p.book);
   hand.rotation.z-=1.57*gesture;hand.rotation.x-=jab*1.07;hand.rotation.x-=.34*gesture;
   let elbow=bend(sh,handPos,v(s*.48,-1,-.633),.285);
   elbow.lerp(v(s*.249,.233,.229),(1-S-B)*(1-p.stretch)*(1-p.phone)*(1-p.drink)*(1-p.carry)*(1-p.read)*(1-gesture)*(1-p.adjust)*(1-p.smoke)*(1-p.roll)*(1-p.book));
   elbow.lerp(v(s*.27,.053,-.222),L);
   link(sh,elbow,sleeve,.283);link(elbow,handPos,fore,.282)
  }
  const left=a.sides[0].hand.position,right=a.sides[1].hand.position;
  const kit=kits[id];
  // Held in the hand, so it lowers with the arm during a chat.
  const dest=right.clone().add(v(-.069-.032*p.play,.039+.004*sin(2*t),.052)),shown=min(1,p.phone*2.2);
  prop(kit.phone,dest,-.34-.5*(1-p.phone),0,0,p.play>.48?0:shown);
  prop(kit.game,dest,-.294+.042*cos(3*t),.047*sin(5*t),0,p.play>.48?shown:0);
  prop(kit.book,v(0,.392+.017*sin(t*1.8),.402),-.34,.023*sin(t*1.33),0,p.book);
  prop(kit.spoon,left,1.74*p.taste,0,0,p.stir);
  prop(kit.wrench,left,.318+.41*sin(t*4.4),0,0,p.repair);
  prop(kit.paper,left.clone().lerp(right,.5),.44*sin(12*t),0,0,p.roll);
  prop(kit.smoke,right.clone().add(v(-.013,.014,-.018)),.18*p.drag,0,.07,p.smoke);
  kit.smoke.scale.z*=p.joint?.76:1;
  if(id===2)prop(probe,left,0,0,0,p.circuit?1:0);
  if(id===7)prop(pen,left,0,0,0,p.write);
  if(id===(petLife.visit?.feed?petLife.visit.id:0)){
   const lift=root.localToWorld(left.clone().add(v(.011,.008,.044)));
   prop(food,v(1.994,.864,2.136).lerp(lift,p.carry),2.21*p.pour,.15*p.pour*sin(9*t),p.yaw)
  }
  if(id===4||id===3){
   const pickup=root.localToWorld(right.clone().add(v(-.038,-.06,-.032)));
   const pos=id===4?v(-.408,.77,3.636):v(2.031,.77,3.604);
   prop(id===4?tea:water,pos.lerp(pickup,ramp(p.drink,0,.32)),-.455*p.drink,0,p.yaw)
  }
 }

 function update(t,lights,player,pet=0){
  const local=t%period;round=Math.floor(t/period);
  control.onBreak=!!town&&round%3!==1&&local>84&&local<127;
  const touching=control.action==='pet'||(control.peers&&[...control.peers.values()].some(c=>c.action==='pet'));
  petLife.update(t,player,touching?1:pet,actors,local,control);gate.busy=false;
  const poses=[];
  for(let a of actors){
   const driver=a===control.actor?control:control.peers?.get(a.id);
   const pose=driver?controlled(a,t,driver):poseFor(a,local,t);
   if(a.knocked){
    if(!driver&&Number.isFinite(a.knockX)){pose.x=a.knockX;pose.z=a.knockZ}
    pose.stand=0;pose.straight=pose.lie=1;pose.walk=0;pose.sleep=0;pose.cover=0;
    task(a,'Knocked down','')
   }
   if(town&&!driver){
    if(abs(pose.z-5.67)<.73&&abs(pose.x-2.65)<1.6&&pose.walk){
     gate.open=true;gate.busy=true;
     gate.amount=max(gate.amount,1-ramp(abs(pose.x-2.65),.58,1.6))
    }
    if(pose.x>2.65||pose.z< -3.35||pose.x< -2.65)pose.altitude=town.surfaceAt(pose.x,pose.z)
   }
   if(!occupied(a)&&a.woke!==undefined){
    const age=t-a.woke;
    if(age>14||age<0||pose.lie<.02)delete a.woke;
    else{
     const awake=windowed(age,0,1.62,11.8,14);
     pose.sleep*=1-ramp(age,0,.27);pose.lie*=1-awake;pose.cover*=1-awake;
     pose.stretch=max(pose.stretch,windowed(age,1.24,2.4,3.6,4.8));
     pose.x=mix(pose.x,2.023,awake);
     if(age<11.8)task(a,'Awake','Okay, I’m up. What did I miss?');
     else {pose.sleep=ramp(age,13.4,14);task(a,'Dozing off','I’m going back to sleep…')}
    }
   }
   poses.push(pose);
  }
  exchange(t,local,poses,player);
  for(let a of actors)animate(a,poses[a.id],t,player);
  const cover=beds.map(()=>0);
  for(let a of actors)if(a.pose.cover)cover[a.pose.bedIndex]=a.pose.cover;
  for(let j=0;j<beds.length;j++){
   let bed=beds[j],amount=cover[j];
   bed.scale.z=.205+.795*amount+amount*.018*sin(1.95*t+j);
   bed.position.y=.166+.051*bed.scale.z;
   bed.scale.y=mix(.58,1,amount);bed.position.z=-1.065+.817*bed.scale.y
  }
  const event=petLife.visit;
  const feeding=event&&event.feed&&!occupied(actors[event.id]);
  const age=feeding?t-event.start-(event.id===8?2:0):-1,full=windowed(age,3.06,4.52,5.85,7.99);
  mound.scale.set(max(.001,sqrt(full)),max(.001,full),max(.001,sqrt(full)));
  const spout=food.localToWorld(v(0,.098,0));
  for(let j=0;j<crumbs.length;j++){
   const u=(t*3.46+j/crumbs.length)%1;
   const landing=v(1.872+.05*cos(j*4),.869,2.829+.054*sin(j*4));
   prop(crumbs[j],spout.clone().lerp(landing,u*u),0,0,0,age>3.04&&age<4.82?1:0)
  }
 }
 update(0,[],v(10,2,2));
 // Export full-size prop meshes even if the prop starts out stowed.
 for(const o of [water,mound,probe,pen,food,...kits.flatMap(k=>Object.values(k)),...crumbs,...beds])o.scale.setScalar(1);
 for(const bed of beds)bed.position.set(0,.217,-.248);
 mound.userData.portable=true;
 for(const crumb of crumbs){crumb.position.set(1.83,.99,2.82);crumb.userData.portable=true}

 rig(mound,update);
 for(let a of actors)a.name=names[a.id];
 return {connect(land){town=land;control.buyers=actors},actors,petLife,control,options,period,update,food,mound,crumbs,react,lightsChanged,get speech(){return speech},get conversation(){return conversation},wake(a,t){
  if(!a||occupied(a)||a.target.name!=='Sleeping')return false;
  a.woke=t;return true
 }}
}
if(typeof module!=='undefined')module.exports=houseLife;
