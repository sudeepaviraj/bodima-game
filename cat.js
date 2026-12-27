"use strict";
// A separate clock lets the cat stop for a scratch without delaying the house.
function houseCat({T,cat,catHead,eyes,catTarget,group,ell,rod,fur,obstacles}){
 const {sin,cos,atan2,PI,abs,max,min,hypot}=Math;
 const clip=x=>min(1,max(0,x)),ease=x=>clip(x)**2*(3-2*clip(x)),lerp=(a,b,u)=>a+(b-a)*u;
 const angle=(a,b)=>atan2(sin(b-a),cos(b-a));
 const bone=(p,...args)=>{let b=group(p,...args);b.userData.moving=true;return b};
 const torso=bone(cat),legs=[],tail=[];
 ell(torso,fur,0,0,0,.134,.131,.259,2,22,14);
 ell(torso,fur,0,.015,.112,.118,.136,.155,2,16,11);
 for(const s of [-1,1])for(const end of [-1,1]){
  const leg=bone(cat),paw=bone(cat);
  ell(leg,fur,0,-.012,0,end<0?.063:.044,.099,end<0?.081:.047,2,12,9);
  rod(leg,fur,[0,-.016,0],[0,-.171,.003],.041,.029,2,10);
  ell(paw,fur,0,0,.019,.042,.033,.064,2,12,8);
  legs.push({leg,paw,s,end})
 }
 for(let i=0;i<9;i++){
  const part=bone(i?tail[i-1]:cat,0,0,i?-.052:0);tail.push(part);
  ell(part,fur,0,0,-.024,.036-.0008*i,.036-.0008*i,.052,2,10,8);
 }
 // All edges run along clear floor, with a node on each side of every door.
 const nodes={
  rug:[1.108,2.608],aisle:[.78,3.98],study:[.157,4.83],gate:[1.99,5.53],
  corner:[-.65,5.71],hall:[-1.488,6.232],turn:[-1.61,6.574],entry:[-2.205,6.85],
  b1:[-2.23,7.59],door1:[-.56,7.61],bed1:[-.153,8.86],
  b2:[-2.23,11.49],door2:[-.56,11.49],bed2:[-.133,12.83],
  k:[-2.23,15.6],doorK:[-.67,15.60],kitchen:[.119,15.32],
  front:[.58,1.52],porch:[.48,-.466],bikes:[1.56,-.55],books:[-.551,5.043]
 };
 const links={};for(const k in nodes)links[k]=[];
 for(const row of ['rug aisle study corner hall turn entry b1 b2 k doorK kitchen','b1 door1 bed1','b2 door2 bed2','rug front porch bikes','aisle gate','study books']){
  const seq=row.split(' ');
  seq.slice(1).forEach((k,i)=>{links[k].push(seq[i]);links[seq[i]].push(k)})
 }
 function path(a,b){
  let q=[[a]],seen=new Set([a]);
  for(const route of q){
   let at=route.at(-1);if(at===b)return route.slice(1);
   for(const n of links[at])if(!seen.has(n)){seen.add(n);q.push([...route,n])}
  }
 }
 const home=[2.09,2.54],facing=-.876;
 let node='rug',queue=[],mode='perch',since=0,clock=0,previous=0,stride=0,wait=0,walk=0,loop=0;
 let visit={id:0,start:4,feed:true},next=8,bag=[],jumpYaw=0;
 const pet={root:cat,zone:0,pose:{bed:0,stand:0,yaw:facing},target:catTarget,name:'White cat',action:'On the cushion'};
 cat.userData.actor=pet;
 const pick=()=>Math.random();
 function choose(){
  // A shuffled bag prevents repeated trips to the same room.
  if(!bag.length){
   bag=['bed1','bed2','kitchen','bikes','gate'];
   for(let i=bag.length-1;i;i--){const j=Math.floor(pick()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
  }
  const dest=loop++===0?'books':bag.pop();
  queue=path('rug',dest);
  if(dest==='kitchen'&&pick()<.55)queue.push(...path(dest,'bed2'));
 }
 function change(name){mode=name;since=clock}
 // Keep the planned path separate from a short sidestep around a pair of feet.
 const pos=cat.position.clone(),offset=new T.Vector3();
 function giveSpace(actors,dt,held){
  if(!held){
   const around=actors.filter(a=>a.pose?.stand>.75&&hypot(a.pose.x-pos.x,a.pose.z-pos.z)<.77);
   let right=0,forward=0,best=-Infinity;
   if(around.length&&mode==='walk'&&pos.y===0){
    const yaw=cat.rotation.y;
    for(const side of [0,.19,-.19,.34,-.34,.43,-.43])for(const ahead of [0,-.10,.10]){
     const dx=side*cos(yaw)+ahead*sin(yaw),dz=-side*sin(yaw)+ahead*cos(yaw);
     const x=pos.x+dx,z=pos.z+dz;
     if(obstacles.some(([a,b,c,d])=>x>a-.182&&x<c+.182&&z>b-.182&&z<d+.182))continue;
     let gap=.44;
     for(const {pose:q} of around)gap=min(gap,hypot(x-q.x,z-q.z));
     const score=gap-.26*hypot(dx,dz)-.21*hypot(dx-offset.x,dz-offset.z);
     if(score>best){best=score;right=dx;forward=dz}
    }
   }
   const mix=min(1,dt*8);
   offset.x=lerp(offset.x,right,mix);offset.z=lerp(offset.z,forward,mix);
   if(obstacles.some(([a,b,c,d])=>pos.x+offset.x>a-.181&&pos.x+offset.x<c+.181&&pos.z+offset.z>b-.181&&pos.z+offset.z<d+.181))offset.set(0,0,0)
  }
  cat.position.copy(pos).add(offset)
 }
 function update(t,player,stroke,actors,local,control){
  const dt=min(2,max(0,t-previous));previous=t;
  if(t===0)cat.rotation.y=facing;
  const held=stroke>0&&(mode==='walk'||mode==='rest');
  clock+=held?0:dt;
  const age=clock-since;
  let spring=0,move=0,eating=0,scratch=0,lie=0,nose=0;
  if(mode==='perch'){
   // The player takes the cushion slot until the interaction ends.
   if(visit&&control.action==='pet'){next=visit.id;visit=null}
   if(visit&&control.actor?.id===visit.id){
    if(t<=visit.start){visit={id:visit.id===0?8:0,start:visit.start,feed:visit.feed}}
    else {visit=null;next=control.actor.id===0?8:0}
   }
   cat.rotation.y+=angle(cat.rotation.y,facing)*min(1,dt*6);
   if(!visit){
    // Keep the crossing clear for a housemate leaving for the kitchen or bed.
    const clear=(local<3||local>=30&&local<32||local>=44&&local<65||local>=97&&local<134);
    if(next===control.actor?.id)next=next===0?8:0;
    if(age>1&&clear&&!(control.onBreak&&next===0)&&control.action!=='pet'&&stroke<=0)visit={id:next,start:t,feed:loop%4===0};
   }
   if(visit){
    const tm=t-visit.start-(visit.id===8&&visit.feed?2:0),F=visit.feed;
    eating=F?ease((tm-5.1)/.68)*(1-ease((tm-7.5)/.7)):0;
    const petAt=F?8.4:4.32;
    scratch=ease((tm-petAt)/.68)*(1-ease((tm-petAt-3.33)/.64));
    const leave=petAt+4.45;
    if(tm>leave+(visit.id===0?2.44:4.4)&&stroke<=0){
     next=visit.id===0?8:0;visit=null;choose();change('launch')
    }
   }
   lie=.85-.58*scratch-.27*eating
  }else if(mode==='launch'||mode==='gather'){
   const up=mode==='gather',dir=atan2(home[0]-nodes.rug[0],home[1]-nodes.rug[1])+(up?0:PI);
   if(age<.68){
    cat.rotation.y+=angle(cat.rotation.y,dir)*min(1,dt*9);lie=.68*ease(age/.46)
   }else{
    jumpYaw=dir;change(up?'up':'down')
   }
  }else if(mode==='up'||mode==='down'){
   const up=mode==='up',f=clip(age/.59),u=up?f:1-f;
   pos.set(lerp(nodes.rug[0],home[0],u),.91*u+1.69*f*(1-f),lerp(nodes.rug[1],home[1],u));
   cat.rotation.y=jumpYaw;spring=sin(PI*f);
   torso.rotation.x=(up?-.62:.62)*spring;
   if(f===1){node='rug';change(up?'perch':'walk')}
  }else if(mode==='walk'){
   if(!held){
    let remaining=dt;
    while(queue.length&&remaining>.00001){
     const n=queue[0],[x,z]=nodes[n],dx=x-pos.x,dz=z-pos.z,d=hypot(dx,dz);
     const yaw=atan2(dx,dz),diff=angle(cat.rotation.y,yaw);
     const rate=1.153+.184*sin(clock*1.56);
     if(abs(diff)>1.03){cat.rotation.y+=Math.sign(diff)*min(abs(diff),remaining*6.1);break}
     const step=min(d,remaining*rate);
     cat.rotation.y+=diff*min(1,remaining*12);
     if(d>0){pos.x+=dx/d*step;pos.z+=dz/d*step}
     stride+=step*16.8;move=1;remaining-=step/rate;
     if(step>=d){node=queue.shift();}
    }
    if(!queue.length){
     if(node==='rug')change('gather');
     else{change('rest');wait=3.3+pick()*4.4}
    }
   }
  }else if(mode==='rest'){
   nose=ease(age/.53)*(1-ease((age-2)/.6));
   lie=.68*ease((age-2.25)/.62)*(1-ease((age-wait+.65)/.61));
   if(age>wait&&!held){
    if(!queue.length)queue=path(node,'rug');
    change('walk')
   }
  }
  giveSpace(actors,dt,held);
  // The lowest occupied slot steers the cat. A change of leader keeps the last visible position.
  if(control.catSample){
   const [x,y,z,yaw,step,gait,rest,rub,eat,visitor,start,feed]=control.catSample;
   const u=cat.position.distanceTo(new T.Vector3(x,y,z))>1.7?1:1-Math.exp(-dt*11);
   pos.lerp(new T.Vector3(x,y,z),u);cat.position.copy(pos);
   cat.rotation.y+=angle(cat.rotation.y,yaw)*u;stride=step;move=gait;lie=rest;scratch=rub;eating=eat;
   visit=Number.isInteger(visitor)&&visitor>=0&&visitor<actors.length?{id:visitor,start,feed:!!feed}:null;
   mode=y>.78?'perch':move>.1?'walk':'rest'
  }
  if(stroke>0){scratch=1;eating=nose=0}
  pet.sample=[pos.x,pos.y,pos.z,cat.rotation.y,stride,move,lie,scratch,eating,visit?.id??-1,visit?.start||0,+!!visit?.feed];
  const rest=clip(lie),height=.207-.092*rest+.008*move*sin(2*stride)+.003*sin(t*2.8);
  walk=lerp(walk,move,min(1,dt*15));
  if(!spring)torso.rotation.x=0;
  torso.position.y=height;torso.rotation.z=.044*walk*cos(stride);
  for(let {leg,paw,s,end} of legs){
   const phase=stride+(s<0?PI:0)+(end<0?PI*.69:0);
   const dx=.081*s,dz=end*.148,reach=walk*.097*sin(phase);
   paw.position.set(dx,.034+max(0,cos(phase))*.071*walk+spring*.077,dz+reach+.073*rest*end+.064*end*spring);
   leg.position.set(dx,height,dz);
   const axis=paw.position.clone().sub(leg.position);
   leg.scale.y=axis.length()/.171;leg.quaternion.setFromUnitVectors(new T.Vector3(0,-1,0),axis.normalize())
  }
  const tailLift=1-rest;
  tail[0].position.set(0,height+.035,-.183);
  tail.forEach((b,i)=>{
   b.rotation.x=i===0?.18+tailLift*.79:i<5?.12*tailLift:-.25*tailLift;
   b.rotation.y=i===0?.56*cos(2*t)+rest*.7:.099*sin(3*t-.44*i)+.256*rest;
   b.rotation.z=.03*sin(3*t+.5*i)
  });
  let glance=sin(.92*t)*.24;
  const distance=hypot(player.x-pos.x,player.z-pos.z);
  if(distance<2.65&&!walk)glance=.81*max(-1,min(1,angle(cat.rotation.y,atan2(player.x-pos.x,player.z-pos.z))));
  catHead.position.set(0,height+.134+.015*scratch,.178+.011*walk*sin(stride));
  catHead.rotation.set(.039+.04*sin(t*3)-.262*scratch+.63*nose,glance*(1-eating),.069*sin(t*1.5)+scratch*.134);
  catHead.position.y-=nose*.141;
  if(eating){
   catHead.position.lerp(cat.worldToLocal(new T.Vector3(1.914,1.015+.008*sin(t*9),2.77)),eating);catHead.rotation.x+=.86*eating
  }
  for(const eye of eyes)eye.scale.y=.06+.94*clip(abs((t%3.76)-.21)*11)*(1-scratch*.96);
  catTarget.at.copy(catHead.localToWorld(new T.Vector3()));
  pet.zone=pos.z<0?1:pos.z<6.45?0:pos.x< -1.21?2:pos.z<10.36?3:pos.z<14.27?5:4;
  pet.pose.yaw=cat.rotation.y;pet.pose.stand=1-clip(pos.y*2);pet.pose.walk=walk;
  pet.action=scratch>.5?'Purring':eating>.1?'Eating':mode==='perch'?'On the cushion':mode==='rest'?(nose>.1?'Sniffing around':'Resting'):spring?'Jumping':'Exploring';
  catTarget.name='Pet the cat · '+pet.action;
  pet.visit=visit;pet.mode=mode;pet.node=node;pet.scratch=scratch;
 }
 return Object.assign(pet,{update})
}
if(typeof module!=='undefined')module.exports=houseCat;
