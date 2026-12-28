"use strict";
// Measurements in metres. Each articulated group has its own local coordinates.
function boarding(T){
const scene=new T.Scene(), V=T.Vector3, pi=Math.PI, {cos,sin,sqrt,abs,max,min,pow}=Math, v=(...p)=>new V(...p);
let seed=20659;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296, pick=a=>a[Math.floor(rnd()*a.length)];
const moving=[],targets=[],bulbs=[],walls=[],blocks=[],props=[], lamps=[], zones=['Study room','Bike porch','Hallway','Bedroom 1','Kitchen','Bedroom 2','Washroom','Outside'];
const group=(p,x=0,y=0,z=0,yaw=0)=>{const g=new T.Object3D();g.position.set(x,y,z);g.rotation.y=yaw;p.add(g);return g};
function rig(g,f){g.userData.moving=true;moving.push(f);return g}
function block(x,z,w,d,wall=false){(wall?walls:blocks).push([x-w/2,z-d/2,x+w/2,z+d/2])}
function hit(g,x,y,z,r,name,line,type='talk'){targets.push({at:g.localToWorld(v(x,y,z)),r,name,line,type})}
const cache=new Map(), geo=(key,fn)=>{if(!cache.has(key))cache.set(key,fn());return cache.get(key)};
function shape(g,h,c,x,y,z,mat=0,tex=''){
 const o=new T.Object3D();o.geo=h;o.paint=[parseInt(c,16),mat,tex];o.position.set(x,y,z);g.add(o);return o
}
function box(g,c,x,y,z,w,h,d,r=0,mat=0,step=0){
 const b=geo([w,h,d,r,step].join('/'),()=>{
 const a=step?Math.ceil(w/step):1,k=step?Math.ceil(h/step):1,l=step?Math.ceil(d/step):1;
 const b=new T.BoxGeometry(w,h,d,a+(r?2:0),k+(r?2:0),l+(r?2:0));
 if(r){let A=b.attributes.position,N=b.attributes.normal;r=Math.min(r,w*.48,h*.48,d*.48);const fit=(t,s,n)=>{let f=Math.round((t/s+.5)*(n+2));return f==0?-s*.5:f==n+2?s*.5:((f-1)/n-.5)*(s-2*r)};
 for(let i=0;i<A.count;i++){let q=v(fit(A.getX(i),w,a),fit(A.getY(i),h,k),fit(A.getZ(i),d,l)),u=q.clone().clamp(v(-w/2+r,-h/2+r,-d/2+r),v(w/2-r,h/2-r,d/2-r));let n=q.clone().sub(u).normalize();q.copy(u).addScaledVector(n,r);A.setXYZ(i,q.x,q.y,q.z);N.setXYZ(i,n.x,n.y,n.z)}}
 return b});return shape(g,b,c,x,y,z,mat)
}
function ell(g,c,x,y,z,w,h,d,mat=0,n=12,k=8){let obj=shape(g,geo('s'+n+','+k,()=>new T.SphereGeometry(1,n,k)),c,x,y,z,mat);obj.scale.set(w,h,d);return obj}
function cyl(g,c,x,y,z,r,h,r2=r,mat=0,n=14){
 const o=shape(g,geo('c'+n+','+r2/r,()=>new T.CylinderGeometry(1,r2/r,1,n)),c,x,y,z,mat);o.scale.set(r,h,r);return o
}
function rod(g,c,a,b,r,r2=r,mat=0,n=9){a=v(...a);b=v(...b);let delta=b.clone().sub(a),o=cyl(g,c,...a.add(b).multiplyScalar(.5).toArray(),r2,delta.length(),r,mat,n);o.quaternion.setFromUnitVectors(v(0,1,0),delta.normalize());return o}
function tor(g,c,x,y,z,r,s,mat=0,n=18,m=6){return shape(g,geo('t'+[r,s,m,n],()=>new T.TorusGeometry(r,s,m,n)),c,x,y,z,mat)}
function line(g,c,pts,r,mat=0,n=10,m=5){let a=pts.map(p=>v(...p));return shape(g,new T.TubeGeometry(new T.CatmullRomCurve3(a),n,r,m,false),c,0,0,0,mat)}
function pic(g,tex,x,y,z,w,h,ry=0,rx=0,mat=0,step=.15,col='ffffff'){
 let o=shape(g,geo('p'+[w,h,step],()=>new T.PlaneGeometry(w,h,Math.ceil(w/step),Math.ceil(h/step))),col,x,y,z,mat,tex);
 o.rotation.set(rx,ry,0,'YXZ');return o
}
function warp(o,f){let b=o.geo=o.geo.clone(),a=b.attributes.position;
for(let i=0;i<a.count;i++)a.setXYZ(i,...f(a.getX(i),a.getY(i),a.getZ(i)));
b.computeVertexNormals();return o}
const dark='302233',iron='363443',metal='a6adb8',wood='8a4730',trim='60352e',white='fff5df',teal='109c98',blue='245a89',ochre='f8b641',red='d44040',black='19182a';
const H=3.15;
function room(x,z,w,d,fl='oxide',ceiling=H){
 pic(scene,fl,x,0,z,w,d,0,-pi/2,0,.105);
 pic(scene,'lime',x,ceiling,z,w,d,0,pi/2,0,.19,'f6e6d7')
}
function wall(x,z,len,rot=0,y=0,top=H,solid=true){
 const p=group(scene,x,0,z,rot);
 if(y<1.5&&solid)block(x,z,abs(cos(rot))*len+abs(sin(rot))*.115,abs(sin(rot))*len+abs(cos(rot))*.115,true);
 for(let side of [-1,1]){
  pic(p,'lime',0,(top+y)/2,.058*side,len,top-y,side>0?0:pi,0,0,.105);
  if(y==0)box(p,'783e36',0,.048,.067*side,len,.096,.022,0,0,.22)
 }
 for(let k of [-1,1])pic(p,'lime',len*.5*k,(top+y)/2,0,.116,top-y,k*pi/2);
 if(y)pic(p,'lime',0,y,0,len,.116,0,pi/2)
}
const side=(x,z1,z2,y=0,t=H)=>wall(x,(z1+z2)/2,z2-z1,pi/2,y,t);
room(0,3.225,5.30,6.45);room(0,-1.675,5.30,3.35,'oxide',2.88);
room(-1.93,12.08,1.44,11.26);
room(.72,8.405,3.86,3.91);room(.72,12.315,3.86,3.91);room(.72,15.99,3.86,3.44,'tile');
side(-2.65,-3.35,20.85);
// Real openings in the east elevation. The sill is solid for walking.
function windowWall(start,end,openings){
 const cut=(a,b,lo,hi)=>wall(2.65,(a+b)/2,b-a,pi/2,lo,hi,false);
 block(2.65,(start+end)/2,.115,end-start,true);
 for(let [z,width] of openings){
  let a=z-width/2+.037,b=z+width/2-.037;
  cut(start,a,0,H);cut(a,b,0,.868);cut(a,b,2.464,H);start=b
 }
 cut(start,end,0,H)
}
windowWall(-3.35,4.978,[[3.72,1.5]]);
side(2.65,4.978,6.368,2.64);
windowWall(6.368,17.71,[[8.3,1.81],[12.21,1.7],[16.18,1.5]]);

wall(0,-3.35,4.84,0,2.48);
for(const t of [-1,1])wall(2.535*t,-3.35,.23);
wall(.72,6.45,3.86);wall(-1.93,6.45,1.44,0,2.38);
for(let z of [10.36,14.27,17.71])wall(.72,z,3.86);
side(-1.21,6.45,6.89);side(-1.21,8.06,10.80);side(-1.21,11.97,14.92);side(-1.21,16.09,17.71);
function door(z,dir){
 side(-1.21,z-.585,z+.585,2.27);
 const p=group(scene,-1.21,0,z,pi/2);
 for(let s of [-1,1])box(p,trim,.578*s,1.14,0,.078,2.28,.17,.009,0,.21);
 box(p,trim,0,2.265,0,1.235,.095,.17,.013);
 const leaf=group(p,-.532*dir,0,.05,-dir*1.51);
 box(leaf,wood,.521*dir,1.115,0,1.042,2.2,.05,.01,0,.18);
 for(let s of [-1,1]){
  for(let j of [.55,1.62]){box(leaf,trim,.52*dir,j,.027*s,.83,.86,.024,.01);box(leaf,'844432',.52*dir,j,.043*s,.77,.8,.019,.009,0,.21)}
  ell(leaf,'daa151',.94*dir,1,.095*s,.052,.052,.058,1)
 }
 block(-.65,z+.52*dir,1.05,.13)
}
door(7.475,-1);door(11.385,-1);door(15.505,-1);
// The washroom faces down the passage, past the kitchen.
room(-.98,19.28,3.34,3.14);
wall(-.98,20.85,3.34);side(.69,17.71,20.85);
wall(-1.93,17.71,1.44,0,2.25);
for(let s of [-1,1]){
 box(scene,trim,-1.93+s*.623,1.14,17.71,.195,2.28,.15,.016);block(-1.93+s*.623,17.71,.195,.15,true)
}
for(let i=0;i<6;i++)box(scene,wood,-1.93,2.27+i*.072,17.63,1.21,.046,.12).rotation.x=.36;
box(scene,'9a6048',-1.424,1.1,18.26,.07,2.2,1.04,.015,0,.15);
pic(scene,'poster0',-1.464,1.26,18.26,.76,.91,-pi/2);
block(-1.424,18.26,.07,1.04);
ell(scene,'db9953',-1.5,1.07,18.695,.054,.054,.067,1);
for(const [x,z,size,rot] of [[-.98,20.776,3.23,pi],[-2.573,19.28,3.01,pi/2],[.615,19.28,3.01,-pi/2],[-.26,17.783,1.78,0]])
 pic(scene,'lime',x,.949,z,size,1.897,rot,0,0,.103,'a53b33');
// Cold water pipes, shower head, brushes and pails
for(const [x,h] of [[-2.1,2.32],[-.48,2.52]]){
 rod(scene,'487495',[x,.48,20.721],[x,h,20.721],.023,.023,1);
 for(let y of [.57,1.38,1.76,2.18])cyl(scene,'274163',x,y,20.721,.034,.066);
 line(scene,metal,[[x,h-.13,20.72],[x,h,20.69],[x,h+.01,20.32],[x,h-.03,20.25]],.019,1);
 cyl(scene,metal,x,h-.066,20.25,.038,.077,.092,1);cyl(scene,iron,x,h-.11,20.25,.081,.01);
 rod(scene,metal,[x,1.12,20.721],[x,1.12,20.6],.034,.03,1);
 box(scene,blue,x,1.142,20.61,.154,.023,.041,.01)
}
rod(scene,'487495',[-2.1,.48,20.72],[-.48,.48,20.72],.021);
box(scene,'78ac51',-1.416,1.34,20.668,.4,.05,.18,.014);
for(let i=0;i<4;i++){
 let x=-1.49+.054*i;
 cyl(scene,[white,red,teal,blue][i],x,1.281,20.604,.013,.195);
 box(scene,white,x,1.378,20.602,.022,.064,.032,.01)
}
pic(scene,'night',-1.48,2.76,20.756,1.14,.47,pi,0,3);
for(let y of [2.51,2.76,3.01])box(scene,wood,-1.48,y,20.737,1.2,.045,.063);
for(let x of [-2.055,-.905])box(scene,wood,x,2.76,20.737,.047,.55,.063);
function bucket(x,z,c,r,h,inside='354b60'){
 cyl(scene,c,x,h/2,z,r,h,r*.81,1,20);
 cyl(scene,inside,x,h+.001,z,r*.956,.006,r*.956,1,20);
 tor(scene,c,x,h,z,r,.014,1,22).rotation.x=pi/2;
}
bucket(-1.34,20.16,white,.184,.366);bucket(-.863,20.38,'d98150',.215,.123);
bucket(-.28,20.18,'0b9183',.219,.155);bucket(-2.344,19.89,'914357',.19,.134);
bucket(-2.35,18.214,blue,.136,.083);block(-1.06,20.389,2.86,.785);
const sink=group(scene,-2.57,0,18.987,pi/2);
block(-2.313,18.987,.588,.686);
cyl(sink,'dbc9b2',0,.38,.265,.116,.76,.134);
box(sink,'fff4dc',0,.799,.235,.634,.184,.48,.082,1);
ell(sink,'adbbaf',0,.886,.267,.251,.023,.166,1);
line(sink,metal,[[0,.88,.066],[0,1.021,.073],[0,1.04,.219],[0,.99,.225]],.019,1);
box(sink,'355574',0,1.441,.047,.47,.728,.042,.021);
pic(sink,'lime',0,1.441,.074,.43,.69,0,0,0,.08,'90bdd3');
const wc=group(scene,.553,0,18.51,-pi/2);
block(.143,18.51,.942,.665);
box(wc,'f0e2bf',0,.684,.105,.471,.408,.208,.054,1);box(wc,white,0,.897,.105,.49,.04,.233,.016);
cyl(wc,metal,0,.918,.105,.034,.012);
ell(wc,'f4e2c8',0,.186,.351,.183,.229,.23);ell(wc,'fbeecf',0,.346,.434,.229,.147,.324);
ell(wc,'665951',0,.471,.45,.176,.029,.241);let seat=tor(wc,white,0,.486,.457,.19,.036,1,22);seat.rotation.x=pi/2;seat.scale.y=1.326;
box(scene,'ecdcca',-1.93,3,14.27,1.42,.285,.18,.009);
for(let z of [0,4.38,6.45])box(scene,'ecdece',0,3.021,z,5.3,.257,.195,.012,0,.185);
box(scene,'eadbcc',-1.93,3,10.36,1.42,.285,.18,.009);
for(let s of [-1,1]){box(scene,'f4e9d6',s*2.48,1.52,0,.31,3.04,.33,.012,0,.18);block(s*2.48,0,.31,.33,true)}
// A separate full-width roll-up gate, opening directly onto Main Road.
const track=[-2.42,-3.39,2.42,-3.28];walls.push(track);
const curtain=group(scene,0,0,-3.35),ribs=[];
for(let t of [-1,1]){
 box(curtain,'264750',2.424*t,1.28,0,.14,2.56,.25,.015,1);
 box(curtain,'e2af47',2.412*t,1.06,.14,.106,.35,.085,.02,1)
}
box(curtain,'274451',0,2.571,0,5.07,.325,.36,.042,1);
for(let n=0;n<20;n++){
 const rib=box(curtain,n===0?'d7a04a':n%2?'58757c':'597c85',0,.064+n*.124,0,4.77,.122,.086,.014,1,.22);
 rib.userData.moving=true;ribs.push(rib)
}
const yard={open:false,amount:0,update(dt,p){
 if(abs(p.z+3.35)<.52&&abs(p.x)<2.5)this.open=true;
 this.amount=min(1,max(0,this.amount+dt*(this.open?1:-1)*.95));
 const y=this.amount**2*(3-2*this.amount)*2.47;
 for(let i=0;i<ribs.length;i++)ribs[i].position.y=min(2.569,y+.064+i*.124);
 track[1]=track[3]=this.amount>.91&&this.open?-80:-3.35;
},get clear(){return this.open&&this.amount>.91}};

function windowFrame(x,z,w,y=1.67,h=1.67){
 const p=group(scene,x,y,z,-pi/2);

 for(let i=-1;i<=1;i++)box(p,trim,i*w/2,0,.04,.093,h,.092,.009,0,.23);
 for(let i of [-h*.5,h*.5,h*.5-.34])box(p,wood,0,i,.042,w+.08,.089,.106,.008,0,.25);
 for(let i=1;i<12;i++){let a=w*(i/12-.5);box(p,trim,a,h/2-.17,.04,.036,.34,.06);if(i%2)box(p,'968886',a,-.16,.038,.027,h-.34,.04,0,1,.3)}
 box(p,trim,0,h/2-.17,.048,w,.03,.035);
 box(p,'d9bb94',0,-h/2-.064,.025,w+.19,.068,.23,.012,0,.15)
}
windowFrame(2.575,3.72,1.5);windowFrame(2.575,8.3,1.81);windowFrame(2.575,12.21,1.7);windowFrame(2.575,16.18,1.5);
const front=group(scene,2.563,0,5.673,-pi/2);
// The slats roll up into the casing. Keep a collision plane while the gap
// is too low to walk through and reverse if the player is on the threshold.
for(let s of [-1,1])box(front,'255052',.69*s,1.312,-.069,.095,2.624,.224,.009);
box(front,'2a4245',0,2.631,-.064,1.464,.129,.297,.021,1);
const slot=[30,5.012,30,6.334];walls.push(slot);
const slats=[],pull=group(front,0,.046,-.078);
for(let i=0;i<24;i++){
 const bar=box(front,i%3?'5e7075':'59676f',0,.056+.107*i,-.078,1.302,.106,.062,.009,1,.16);
 bar.userData.moving=true;slats.push(bar)
}
pull.userData.moving=true;
box(pull,'38474a',0,0,0,1.31,.092,.091,.01,1);
for(let s of [1,-1])line(pull,metal,[[-.117,.03,0],[-.112,.094,.086*s],[.112,.094,.086*s],[.117,.03,0]],.016,1);
hit(front,0,1.33,-.078,.705,'Close shutter',null,'door');
const gate={open:true,amount:1,item:targets.at(-1),
 near(p){return abs(p.x-2.65)<.316&&abs(p.z-5.673)<.88},
 toggle(p){
  if(this.open&&(this.near(p)||this.busy))return false;
  this.open=!this.open;return true
 },
 update(dt,p){
  if(!this.open&&this.near(p))this.open=true;
  this.item.name=this.open?'Close shutter':'Open shutter';
  this.amount=max(0,min(1,this.amount+dt*(this.open?1:-1)*.98));
  const rise=2.075*this.amount*this.amount*(3-2*this.amount);
  for(let i=0;i<24;i++){
   const pos=.056+.107*i+rise;
   slats[i].position.y=min(2.573,pos);
   slats[i].scale.y=pos>2.626?.0001:1;
   if(pos>2.626)slats[i].position.y=2.637
  }
  pull.position.y=.046+rise;
  const pass=rise>1.87&&this.open;
  slot[0]=pass?30:2.602;slot[2]=pass?30:2.694;
  this.item.at.x=p.x>2.65?2.728:2.556;
 }
};
pic(front,'mat',0,.009,.6,.85,.55,0,-pi/2);
pic(scene,'rug',.85,.006,4.77,.86,.53,pi,-pi/2);
for(let i=0;i<6;i++)box(scene,'696271',0,2.495+.084*i,.122,4.74,.08,.15,.009,1,.25);
for(let i=0;i<14;i++)box(scene,'463f53',-2.46+.38*i,2.828,-1.675,.08,.095,3.35,0,0,.35);
for(let i of [-1.35,-2.73])box(scene,'322b3b',0,2.76,i,5.21,.1,.116,0,0,.35)
function lamp(x,z,y,zone){
 let p=group(scene,x,0,z);lamps.push([x,y,z,zone]);
 cyl(p,'e2c9a4',0,H-.025,0,.09,.05,.08);
 cyl(p,iron,0,(H+y+.14)*.5,0,.009,H-y-.14,.009,0,7);
 cyl(p,'83513b',0,y+.137,0,.045,.112,.052,1);
 cyl(p,'ffc173',0,y+.073,0,.048,.055,.066,1);
 ell(p,'fff5c7',0,y,0,.087,.107,.087,6,16,10);
 bulbs.push({at:v(x,y,z),zone})
}
lamp(-.94,2.13,2.65,0);lamp(1.2,4.92,2.58,0);lamp(.48,-.64,2.465,1);lamp(-1.95,9.74,2.51,2);lamp(.1,8.15,2.62,3);lamp(.04,15.85,2.54,4);lamp(-1.95,15.67,2.54,2);lamp(.28,12.14,2.6,5);lamp(-1.55,19.16,2.68,6);
lamp(3.054,5.68,2.77,7);
function socket(x,z,rot,zone,y=1.26){
 const a=group(scene,x,y,z,rot);
 box(a,white,0,0,0,.122,.158,.025,.01);
 box(a,'a59480',0,0,.016,.056,.097,.011,.004);
 let toggle=box(a,'fff9da',0,0,.028,.049,.091,.024,.006);rig(toggle,(_,lights)=>{toggle.rotation.x=lights[zone]?-.24:.24});
 ell(a,'ffae4c',0,.062,.017,.009,.006,.006,3);
 hit(a,0,0,0,.17,zones[zone]+' light',zone,'switch')
}
socket(2.57,4.702,-pi/2,0);socket(-1.29,8.28,-pi/2,2);socket(-1.13,6.68,pi/2,3);socket(-1.13,14.64,pi/2,4);socket(-1.13,10.574,pi/2,5);socket(-2.563,17.985,pi/2,6);socket(2.756,6.637,pi/2,7);socket(2.29,-.023,-pi/2,1);
pic(scene,'notes',-.35,1.63,6.369,1.18,.72,pi);
for(let d of [-1,1]){box(scene,metal,-.35+.611*d,1.63,6.36,.042,.78,.047,.007,1);box(scene,metal,-.35,1.63+.369*d,6.36,1.2,.027,.046,.004,1)}
box(scene,white,1.7,1.92,6.34,.36,.215,.117,.015);box(scene,'57717a',1.7,1.92,6.271,.27,.115,.027,.01);
rod(scene,'ac7243',[1.34,.12,6.19],[1.66,1.49,6.33],.015);
cyl(scene,'ce975d',1.307,.11,6.19,.046,.22,.117);
for(let i=0;i<14;i++){
 const x=-2.578+.005*i,y=1.58+.41*Math.floor(i/5)+rnd()*.205,z=2.5+(i%5-2)*.326+rnd()*.116;
 let o=pic(scene,'poster'+i,x,y,z,.306+rnd()*.065,.42+rnd()*.082,pi/2,0,0,.145);
 o.rotation.z=(rnd()-.5)*.59;
 box(scene,'efdcb6',x+.003,y+.208,z,.006,.058,.116).rotation.x=(rnd()-.5)*.4
}
for(let i=0;i<3;i++)pic(scene,'poster'+[5,7,12][i],-2.58,2.035+.04*sin(i*4),4.77+.24*i,.207,.27,pi/2).rotation.z=.1*i-.14;
let charm=group(scene,2.52,1.96,1.98,-pi/2);
tor(charm,'c43830',0,0,0,.124,.023);tor(charm,'ffbd54',0,0,0,.088,.012,1);
for(let i=0;i<8;i++)ell(charm,red,.066*sin(i*pi/4),.066*cos(i*pi/4),0,.022,.042,.018).rotation.z=-i*pi/4;
ell(charm,ochre,0,0,0,.031,.031,.027,1);rod(charm,red,[0,-.15,0],[0,-.48,0],.011,.035);
ell(charm,'ee8c38',0,-.18,0,.027,.027,.027);line(charm,'bc3628',[[0,.133,0],[.02,.22,0],[0,.29,0],[-.02,.22,0],[0,.133,0]],.008);
function chair(x,z,a,color,arm=false){
 let p=group(scene,x,0,z,a);
 block(x,z,.515,.51);
 box(p,color,0,.434,0,.508,.066,.476,.029,1,.108);
 for(let s of [-1,1]){
  for(let t of [-1,1])rod(p,color,[s*.234,.013,t*.229],[s*.196,.424,t*.176],.021,.037,1,7);
  line(p,color,[[s*.21,.429,-.173],[s*.232,.67,-.209],[s*.242,.95,-.263],[s*.18,1.008,-.269],[0,1.038,-.269]],.033,1,9);
  if(arm)line(p,color,[[s*.22,.45,.16],[s*.258,.64,.166],[s*.258,.675,-.125],[s*.225,.66,-.225]],.025,1)
 }
 if(arm){
 for(let i=-3;i<=3;i++)rod(p,color,[i*.036,.448,-.218],[i*.054,.982-abs(i)*.01,-.272],.012,.022,1);
 }else{for(let j=0;j<6;j++)box(p,color,0,.626+.065*j,-.223-.008*j,.458,.05,.039,.012,1).rotation.x=-.139}
 return p
}
function desk(x,z,w,d,c,ht=.77,cloth=false){
 let p=group(scene,x,0,z);block(x,z,w,d);
 box(p,cloth?'ac693e':c,0,ht-.039,0,w,.074,d,.017,0,.095);
 pic(p,cloth?'cloth':'grain',0,ht,z-z,w-.022,d-.022,0,-pi/2,0,.055,c);
 for(let s of [-1,1])for(let t of [-1,1])box(p,cloth?metal:trim,s*(w/2-.076),(ht-.072)/2,t*(d/2-.082),.064,ht-.072,.064,.008,0,.19);
 if(cloth){
  let f=pic(p,'cloth',w/2,.5,0,d,.517,pi/2,0,0,.065,'dca266');
  warp(f,(x,y,z)=>[x,y+.035*cos(4*x)*(y-.26),.015+.013*cos(30*x)+.006*sin(x*57)]);
  for(let i=0;i<48;i++)rod(p,'e5bf89',[w/2,.247-.019*cos(4*d*(i/48-.5)),d*(i/48-.5)],[w/2+.012,.175-.019*cos(4*d*(i/48-.5)),d*((i+.4)/48-.5)],.006,.004,0,4)
 }return p
}
const deskH=.77;
desk(-1.025,2.57,1.36,2.58,'ebb66a');
for(let s of [-1,1]){
 box(scene,'ab6033',-1.025,.369,2.57+1.136*s,1.12,.682,.169,.018,0,.14);
 box(scene,'8e4b33',-1.025,.515,2.57+1.261*s,.907,.21,.09,.009,0,.12);
 box(scene,'cb8550',-1.025,.302,2.57+1.27*s,.907,.18,.08,.008);
 box(scene,'403340',-1.025,.315,2.57+1.34*s,.188,.026,.053,.009)
}
desk(-2.155,5.026,.795,2.39,'edb672',.77,true);
desk(2.192,1.952,.815,2.016,'41303b');
box(scene,'453444',2.19,.351,1.214,.77,.691,.524,.02,0,.12);
for(let j=0;j<3;j++){box(scene,'584458',1.8,.15+j*.212,1.214,.05,.196,.456,.013);box(scene,metal,1.76,.168+j*.212,1.214,.056,.021,.154,.006,1)}
desk(2.255,3.949,.618,1.715,'bd9c79');
chair(-2.017,3.292,pi/2+.04,'754033');chair(-2.026,1.994,pi/2-.067,'bf7844');chair(-.709,.928,-.265,'c37637');chair(-.012,3.343,-pi/2+.126,'bc7042');
chair(1.464,1.561,pi/2+.354,'8d5036');chair(-1.183,4.457,1.385,teal,true);
function laptop(x,z,yaw,id,y=.77){
 let p=group(scene,x,y,z,yaw);
 box(p,'2a2635',0,.013,0,.433,.024,.279,.01,1,.09);
 pic(p,'keys',0,.026,0,.412,.25,0,-pi/2,0,.078);
 let lid=group(p,0,.019,-.134);lid.rotation.x=-.242;
 box(lid,'302b41',0,.134,0,.436,.274,.019,.008,1,.08);
 const panel=pic(lid,'screen'+id,0,.137,.011,.406,.234,0,0,4);
 if(id===3||id==='Desk')panel.userData.moving=true;
 ell(lid,'e8dece',0,.142,-.012,.031,.028,.005,1);
 ell(lid,'e8dece',.014,.176,-.012,.013,.006,.004,1).rotation.z=.47;
 ell(p,'63ffce',.181,.013,.141,.009,.002,.002,3,6,4);
 line(p,'211f32',[[-.22,.015,-.104],[-.303,.01,-.195],[-.274,.007,-.305],[-.109,.009,-.241],[.041,.008,-.368]],.004,0,14,4);
 ell(p,'39364b',.278,.028,.01,.039,.026,.061,1)
}
// Yasindu's bench, a breadboard, insulated jumpers, a chip and two test LEDs.
const bench=group(scene,-1.483,.77,3.27,pi/2);
box(bench,'146c65',0,.014,0,.461,.026,.302,.009);
box(bench,'ebe8d4',-.024,.035,0,.323,.019,.201,.008);
for(let s of [-1,1]){
 for(let k of [0,1])box(bench,k?'ea6542':'2386b5',-.024,.046,s*(.087-k*.013),.303,.002,.005);
 for(let j=0;j<16;j++)for(let n=0;n<3;n++)box(bench,'545663',-.164+j*.019,.046,s*(.016+n*.017),.007,.002,.006);
}
box(bench,'252539',-.025,.064,0,.091,.028,.048,.005,1);
for(let k=0;k<6;k++)for(let s of [-1,1])box(bench,'c4c9ca',-.062+.015*k,.054,s*.026,.006,.019,.017,.001,1);
for(let [j,c] of ['dc493c','2979c6','fbb536','4d3288','47a854'].entries()){
 let x=-.154+.067*j,z=j%2?.073:-.075;
 line(bench,c,[[x,.047,z],[x,.096,z],[x+.037,.127+.012*sin(j),0],[x+.045,.08,-z*.58],[x+.045,.046,-z*.58]],.005,1,16)
}
for(let i of [0,1]){
 const z=.046-i*.104;
 cyl(bench,'343349',.183,.038,z,.027,.024);
 ell(bench,'455162',.183,.063,z,.023,.028,.023);
 let led=ell(bench,i?'53ff96':'ff683c',.183,.066,z,.024,.029,.024,3);
 rig(led,t=>led.scale.setScalar((i?sin(t*3.8)>-.22:sin(t*3.8)<-.18)?.025:.001))
}
box(bench,'303148',-.201,.049,0,.045,.058,.185,.006);
for(let i=0;i<3;i++)rod(bench,'b9783a',[-.091+i*.087,.04,.124],[-.063+i*.087,.04,.124],.011,.011,0,10);
laptop(-1.545,1.896,-pi/2+.055,2);laptop(-.57,3.28,pi/2+.126,0);
laptop(2.093,1.438,-pi/2+.243,3);laptop(-2.035,5.057,pi/2,'Desk');
cyl(scene,'a95834',-1.491,.43,5.057,.219,.077,.21);
for(let s of [-1,1])for(let t of [-1,1])rod(scene,'714435',[-1.491+.116*s,.42,5.057+.116*t],[-1.491+.148*s,.012,5.057+.148*t],.027,.022);
block(-1.491,5.057,.403,.401);
box(scene,'292436',2.248,.791,3.739,.324,.039,.434,.013).rotation.y=-.182;
function books(x,y,z,count){
 for(let i=0;i<count;i++){
 const p=group(scene,x+rnd()*.048,y+i*.048,z+rnd()*.039,(rnd()-.5)*.53),co=pick([teal,'b34937',blue,'ecd05e','5a8d85','ed8e44','6d4963']);
 box(p,'fff1c9',0,.023,0,.208,.038,.28);
 for(let s of [0,.043])box(p,co,0,s+.002,0,.227,.005,.287);
 box(p,co,-.107,.023,0,.016,.042,.286);
 if(i==count-1){box(p,white,.012,.049,.06,.125,.002,.041);box(p,trim,.012,.051,.06,.093,.001,.009)}
 }
}
function exercise(x,z,a){
 const p=group(scene,x,.77,z,a);
 box(p,'4d5075',0,.01,0,.374,.018,.267,.006);
 pic(p,'paper',0,.021,0,.364,.253,0,-pi/2);
 rod(p,blue,[.107,.029,.11],[.077,.029,-.045],.0055);
 rod(p,ochre,[-.144,.029,.081],[-.012,.029,.027],.006)
}
function mug(g,x,y,z,c,rot=0){
 let p=group(g,x,y,z,rot);
 cyl(p,c,0,.067,0,.059,.134,.051,1,18);tor(p,c,0,.134,0,.056,.004,1).rotation.x=pi/2;
 cyl(p,'492521',0,.135,0,.051,.001,.051,1);
 tor(p,c,.057,.076,0,.036,.009,1,13);
 cyl(p,'fff5da',0,.036,0,.056,.012,.054,1)
}
function bottle(x,z,c,h=.77,cap=blue){
 const p=group(scene,x,h,z);
 cyl(p,c,0,.122,0,.049,.242,.046,1);
 cyl(p,c,0,.266,0,.021,.051,.049,1);cyl(p,cap,0,.302,0,.024,.03,.024,1);
 cyl(p,'f3eade',0,.115,0,.05,.088,.05);
 cyl(p,cap,0,.109,0,.051,.054,.051,1);
 for(let i of [.021,.04,.196,.221])tor(p,c,0,i,0,.047,.003,1).rotation.x=pi/2
}
books(-.61,.77,2.39,3);books(-2.16,.77,4.171,6);books(-2.26,.77,5.385,2);books(2.219,.77,4.44,4);books(2.375,.77,2.041,3);
exercise(-.956,1.544,-.11);exercise(-1.439,2.624,-1.416);
mug(scene,-.526,.77,1.971,'e98836',.323);mug(scene,-1.379,.77,3.685,'f7ebd0',pi/2);mug(scene,1.939,.77,1.092,'cb4747');mug(scene,-1.955,.77,5.678,white);
bottle(-1,2.272,'79bdc2');bottle(-.941,3.306,'437d93');bottle(2.389,4.047,'9acfd3',.77,teal);bottle(-2.001,4.397,'7bac9c',.77,teal);
box(scene,white,-1.028,.8,2.934,.121,.053,.356,.01);
for(let i of [0,1,2]){
 box(scene,iron,-1.022,.849,2.804+.116*i,.082,.053,.081,.007);
 line(scene,dark,[[-1.022,.87,2.8+.116*i],[-.86,.925,2.93+.12*i],[-.834,.78,2.76+.12*i],[-.96,.78,2.5+.15*i]],.005)
}
for(let i=0;i<3;i++)line(scene,'262436',[[-.564,.788,3.005+i*.034],[-.32,.765,2.904+i*.034],[-.29,.3+.05*i,2.868+i*.032],[-.341,.086+.052*i,2.641],[-.45,.55,2.414]],.006,0,16);
function shoes(x,z,yaw,c){
 for(let i of [-1,1]){let p=group(scene,x+.072*i,0,z+.033*i,yaw+.124*i);
 box(p,'e9e0cf',0,.025,0,.124,.043,.273,.019);
 ell(p,c,0,.063,0,.062,.056,.132);
 ell(p,c,0,.096,-.072,.064,.059,.073);ell(p,'554655',0,.142,-.075,.044,.015,.044);
 for(let j=0;j<4;j++)rod(p,'fffcdd',[-.036,.117-j*.002,.02*j],[.036,.122-j*.002,.02*j+.012],.004)
 }}
shoes(.597,6.178,pi,'efecdc');shoes(2.218,3.653,-pi/2,'767e91');shoes(2.209,4.265,-pi/2,'9da0a6');shoes(-1.94,5.015,.76,'42405a')
cyl(scene,white,.17,.051,6.093,.102,.086,.13);cyl(scene,'a0653d',.17,.096,6.093,.087,.012);
for(let i of [-1,1]){let p=group(scene,-1.557+.101*i,.021,7.918+.101*i,1.2+i*.2);
ell(p,'cd9456',0,0,0,.062,.016,.142);line(p,black,[[-.056,0,-.021],[0,.042,.077],[.056,0,-.021]],.01)}
function bag(x,y,z,a,c){
 const b=group(scene,x,y,z,a);
 box(b,c,0,.206,0,.339,.442,.232,.082,0,.114);
 box(b,c,0,.121,.121,.298,.186,.11,.053,0,.082);
 box(b,wood,0,.155,.177,.093,.047,.012,.005);
 line(b,black,[[-.058,.401,0],[0,.484,0],[.058,.401,0]],.018);
 for(let k of [-1,1])line(b,'282438',[[k*.091,.4,-.034],[k*.174,.29,-.166],[k*.124,.04,-.136]],.023)
}
bag(-2.254,0,3.886,.85,'215575');bag(-2.208,.77,5.781,1.34,'383549');bag(2.308,0,.585,-.81,'ab453f');
// Character rigs. Local +Z is forward.
const {profiles,people,head}=(typeof module!=='undefined'?require('./residents.js'):residents)({
 T,group,shape,ell,cyl,tor,line,rod,rig,skinTint
});
function skinTint(c,k){return [0,2,4].map(i=>Math.min(255,Math.round(parseInt(c.slice(i,i+2),16)*k)).toString(16).padStart(2,'0')).join('')}
// Smooth body shapes: rows of [height, half width, half depth, forward shift].
const loftRow=(rows,y)=>{
 let i=0;while(i<rows.length-2&&rows[i+1][0]<y)i++;
 const at=(j,k)=>rows[max(0,min(rows.length-1,j))][k]??0,t=max(0,min(1,(y-rows[i][0])/(rows[i+1][0]-rows[i][0])));
 return [y,...[1,2,3].map(k=>{
  const a=at(i-1,k),b=at(i,k),c=at(i+1,k),d=at(i+2,k);
  const v=b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  return k===3?v:max(.0004,v)
 })]
};
function loft(g,c,rows,mat=0,n=18,folds=0,steps=3){
 const pos=[],uv=[],idx=[],levels=[];
 rows.forEach((q,i)=>{if(i)for(let j=1;j<=steps;j++){const a=rows[i-1][0];levels.push(loftRow(rows,a+(q[0]-a)*j/steps))}else levels.push(loftRow(rows,q[0]))});
 levels.forEach(([y,w,d,z],j)=>{
  for(let i=0;i<n;i++){
   const a=i*2*pi/n,fold=folds*sin(a*5+y*19+2*sin(a*2))*min(1,w*9)*(.4+.6*min(1,max(0,(.36-y)*4)));
   pos.push(sin(a)*(w+fold),y,z+cos(a)*(d+fold));uv.push(i/n,j/levels.length);
   if(j<levels.length-1){const b=j*n+i,e=j*n+(i+1)%n;idx.push(b,e,b+n,e,e+n,b+n)}
  }
 });
 const b=new T.BufferGeometry();b.setIndex(idx);b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));b.computeVertexNormals();
 return shape(g,b,c,0,0,0,mat)
}
const SHIRT=[[-.057,.175,.118,.003],[-.05,.195,.145,.003],[.02,.184,.133,.001],[.09,.166,.112,0],[.16,.161,.107,0],[.26,.178,.115,.002],[.35,.194,.118,.002],[.415,.186,.104,-.004],[.455,.15,.086,-.01],[.487,.105,.076,-.012],[.507,.074,.069,-.011],[.51,.05,.05,-.011]];
function torso(p,id,y,tilt=0){
 const [sk,shirt]=people[id],body=group(p,0,y,0);body.rotation.x=tilt;
loft(body,shirt,SHIRT,0,28,.0045);
 cyl(body,sk,0,.52,-.01,.056,.13,.062,2,20);
 // Anything printed on the shirt sits on its surface.
 const at=(x,y,lift=.002)=>{const [,w,d,z]=loftRow(SHIRT,y);return [x,y,z+d*Math.pow(max(0,1-(x/w)**2),.5)+lift]};
 const drawn=pts=>pts.map(p=>at(...p));
 const badge=(c,x,y,r,lift=.002,mat=0)=>{const p=at(x,y,lift);return ell(body,c,p[0],p[1],p[2],r,r,.004,mat,18,8)};
 const band=(c,y,w)=>loft(body,c,[-.5,0,.5].map(k=>{const q=loftRow(SHIRT,y+k*w);return [q[0],q[1]+.0022,q[2]+.0022,q[3]]}),0,28,.0045);
 tor(body,skinTint(shirt,.7),0,.505,-.011,.069,.0078,0,24,8).rotation.x=pi/2;
 // Clothing accents from the portraits. The casual outfits suit a night at home.
 if(id===0){
  line(body,'d2d7de',[[-.056,.484,.03],...drawn([[-.043,.445],[0,.386],[.043,.445]]),[.056,.484,.03]],.0018,1,20,6);
  for(let [c,r,d] of [['d5d6d5',.0155,.003],['22629a',.013,.005],['badbd3',.0075,.007],['263749',.004,.009]])badge(c,0,.374,r,d,1)
 }else if(id===2){
  for(let side of [-1,1]){
   line(body,'2095d6',drawn([[0,.425],[side*.06,.452],[side*.11,.448]]),.0055);
   line(body,'3fb4e1',drawn([[side*.142,.385],[side*.128,.3],[side*.148,.2]]),.0045)
  }
  const p=at(-.072,.36);tor(body,white,...p,.021,.0026,0,16).rotation.y=-.3;
  badge('4cbeea',-.072,.36,.01)
 }else if(id===4||id===6){
  for(const [c,y,w] of id===4?[['eee1d5',.36,.05],['eee1d5',.255,.05],['eee1d5',.15,.05],['eee1d5',.045,.05]]:[['fff4de',.335,.1],['fff4de',.212,.035],['dc3b39',.137,.06]])band(c,y,w)
 }else if(id===8){
  // A little crescent and two stars on Panaa's T-shirt.
  badge('f9d78f',-.07,.35,.023);badge(shirt,-.078,.357,.02,.0045);
  for(let [x,y] of [[-.096,.375],[-.066,.386]])badge(white,x,y,.0045)
 }else if(id===7){
  band(white,.35,.017);band(white,.312,.017)
 }else{
  badge(skinTint(shirt,.77),-.07,.37,.024);badge('ffdc91',-.07,.373,.0125,.005)
 }
 return body
}
// On a striped pillow beside the computer
// The cushion stays put when the cat jumps down.
const perch=group(scene,2.095,.77,2.58,-.53);
box(perch,'f1cb8b',0,.063,0,.618,.13,.475,.065,0,.081);
warp(pic(perch,'pillow',0,.14,0,.562,.427,0,-pi/2,0,.041),(x,y)=>[x,y,-.009*(x*x*11+y*y*17)]);
const fur='fff9ef',pink='f7958c',cat=group(scene,2.09,.91,2.54,-.88);
cat.userData.moving=true;
const catHead=group(cat,0,.29,.193);
catHead.userData.moving=true;
const eyes=[];
ell(catHead,fur,0,0,0,.175,.148,.149,2,36,24);
for(let s of [-1,1]){
 let ear=group(catHead,s*.101,.102,-.007);ear.rotation.z=-s*.446;
 cyl(ear,fur,0,.026,0,.011,.148,.084,2,15).scale.z*=.67;
 let inner=cyl(ear,pink,0,.035,.026,.004,.114,.051,2);inner.scale.z*=.44;inner.rotation.x=-.27;
 let eye=group(catHead,s*.066,.009,.139,s*.308);
 ell(eye,'493036',0,0,0,.034,.041,.019,1,16,10);
 ell(eye,'50a4a0',0,-.002,.006,.03,.036,.017,1);
 ell(eye,'181426',0,.002,.015,.021,.034,.011,1);
 ell(eye,'fffaff',-.009,.016,.026,.008,.008,.004,3,8,5);
 eye.userData.moving=true;eyes.push(eye);
 ell(catHead,'fffaea',s*.028,-.039,.139,.046,.032,.018,2);
 line(catHead,'7a4440',[[0,-.044,.159],[s*.019,-.055,.159],[s*.031,-.049,.157]],.0024,0,6);
 for(let i=0;i<3;i++)rod(catHead,'eadcc5',[s*.066,-.04-i*.01,.138],[s*.214,-.024-i*.035,.135],.0017,.001,0,4)
}
ell(catHead,'e27473',0,-.033,.16,.018,.012,.009,2);
tor(catHead,'d84133',0,-.109,-.007,.103,.016).rotation.x=pi/2;
ell(catHead,'ffc341',0,-.125,.099,.026,.026,.025,1);
hit(cat,0,.297,.065,.35,'Pet the cat','Purrrrr…','cat');
const catTarget=targets.at(-1),beds=[];
for(let j=0;j<6;j++){
 const z=7.216+(j%3)*1.136+(j>2?3.91:0),p=group(scene,1.432,0,z,pi/2);
 block(1.432,z,2.118,1.104);
 box(p,['5d607d','7d4355','515672'][(j+(j>2?2:0))%3],0,.081,0,1.111,.159,2.137,.059,0,.126);
 pic(p,'pillow',0,.166,0,1.021,2.035,0,-pi/2,0,.093,['e8bc80','ade5c9','d7e4ff'][(j+(j>2?2:0))%3]);
 box(p,['e89c64','6696bf','eae3bb'][(j+(j>2?2:0))%3],0,.229,.761,.752,.164,.462,.08,0,.096);
 let duvet=warp(pic(p,'duvet'+((j+(j>2?1:0))%3),0,.217,-.248,1.108,1.634,0,-pi/2,0,.038),(x,y)=>{
  let drape=.021*cos(x*4)+.017*sin(y*5+x*8)+.011*cos(51*x+8*y);
  drape+=(.274+.024*cos(6*y)) * Math.exp(-Math.pow(x/.358,4));
  let edge=min(1,max(0,(.817-y)*11.3),max(0,(.554-abs(x))*11.4));
  return [x,y+.021*sin(x*11),-.051+edge*(drape+.089)]});
 duvet.userData.moving=true;beds.push(duvet);
}
bag(-.804,0,9.799,.71,blue);books(-.532,0,9.966,5);bottle(-.799,9.416,teal,0);
bag(-.806,0,13.62,-.13,'873b45');bag(-.48,0,13.74,.44,'26475d');books(.03,0,13.86,4);bottle(.306,13.83,blue,0);
for(let i=0;i<3;i++)pic(scene,'poster'+[3,0,7][i],.006+.436*i,1.782-.1*sin(i*2),14.193,.381,.491,pi).rotation.z=.057*(i-1);
for(let i=0;i<3;i++){
 const q=group(scene,-.96,0,12.7+i*.314,.15);
 box(q,trim,0,.049,0,.289,.076,.248,.014);
 box(q,['4a85ac','e1b153','31938a'][i],0,.127,0,.256,.093,.214,.022);
 box(q,['e9b898','83abc8','eeeedd'][i],0,.215,0,.262,.088,.248,.021);
}
function counter(x,z,w,d){
 let p=group(scene,x,0,z);
 block(x,z,w,d);
 box(p,'32303b',0,.814,0,w,.085,d,.019,1,.11);
 for(let s of [-1,1])for(let t of [-1,1])box(p,metal,s*(w/2-.044),.386,t*(d/2-.044),.041,.772,.041);
 return p
}
counter(.723,17.217,3.626,.785);counter(2.16,15.588,.716,2.39);
pic(scene,'backsplash',.723,1.126,17.618,3.624,.549,pi);
for(let j=0;j<4;j++){
 let a=-.627+j*.873;
 box(scene,wood,a,2.134,17.458,.87,.879,.371,.026,0,.168);
 box(scene,'a55b39',a,2.128,17.248,.807,.818,.069,.021,0,.12);
 box(scene,'bb754a',a,2.131,17.204,.691,.686,.031,.015,0,.115);
 box(scene,'fcba50',a-.315,2.019,17.155,.02,.165,.067,.009,1)
}
cyl(scene,'d8647b',-.52,1.01,17.19,.208,.327,.179,1,26);
cyl(scene,'ffdf97',-.52,1.175,17.19,.199,.016,.199,1,26);
tor(scene,'ffb8ae',-.52,1.181,17.19,.208,.013,1,26).rotation.x=pi/2;
for(let j=0;j<8;j++)ell(scene,j%2?'eb732b':'61a564',-.52+.14*cos(j*2.385),1.183,17.19+.126*sin(j*2.385),.024,.011,.029,1);
for(const sign of [-1,1])box(scene,'703146',-.52+sign*.228,1.114,17.19,.084,.056,.112,.014);
ell(scene,'ed8994',.012,.894,17.12,.204,.054,.204,1,20,10);box(scene,'703146',.012,.96,17.12,.136,.067,.029,.014);
box(scene,'ffdeb1',-.52,.99,16.987,.154,.092,.013,.005);ell(scene,'ff3a06',-.52,.997,16.975,.015,.015,.011,3);
for(let i=0;i<8;i++)cyl(scene,i%2?white:'7cc6ca',2.026,.875+i*.026,15.284,.159,.04,.107,1,20);
for(let j=0;j<9;j++){let x=1.893+.222*(j%3),z=16.689-.248*Math.floor(j/3);
 cyl(scene,pick(['e2aa47','97b97c','ab583a','eee1b3']),x,.978,z,.074,.243,.078,1);
 cyl(scene,pick([red,teal,iron]),x,1.105,z,.077,.03,.077,1);
 cyl(scene,'ffefd2',x,.993,z,.078,.092,.078)
}
let potX=.548;
box(scene,'9698a0',potX,.905,17.114,.795,.095,.534,.022,1);
cyl(scene,black,potX,.969,17.114,.234,.068,.254,1,24);
cyl(scene,'7196ab',potX,1.099,17.114,.216,.229,.174,1,24);
cyl(scene,'eb8734',potX,1.213,17.114,.209,.005,.199,1,22);
tor(scene,'e2e1d7',potX,1.216,17.114,.215,.012,1,24).rotation.x=pi/2;
for(let s of [-1,1])box(scene,black,potX+.239*s,1.143,17.114,.122,.046,.099,.021);
for(let k=0;k<5;k++)ell(scene,'f6c059',potX+.128*cos(k*1.256),1.214,17.114+.122*sin(k*1.256),.033,.011,.042,1);
for(let i of [0,1]){
 cyl(scene,i?blue:'168f9a',-.744+i*.512,.239,17.22,.224,.474,.182,1,19);
 tor(scene,metal,-.744+i*.512,.477,17.22,.22,.014,1).rotation.x=pi/2
}
cyl(scene,'889eae',2.103,.981,14.843,.174,.233,.136,1,19);ell(scene,metal,2.103,1.103,14.843,.174,.042,.174,1);tor(scene,iron,2.103,1.137,14.843,.136,.019);
rod(scene,metal,[2,1,14.843],[1.78,1.132,14.843],.073,.034,1)
for(let n=0;n<2;n++){
 const colors=n?['cd914c','54849a','88313c','269190','e66141','42475d']:['4c777d','dec098','97344d','284873','eb7860','ffc166'];
 let z=-1.164-n*.986;
 line(scene,'dbbe85',[[-2.644,2.7,z],[0,2.426,z+.153],[2.644,2.672,z]],.011);
 for(let k=0;k<6;k++){
 const x=-2.18+k*.873+.126*n, y=2.43+x*x*.037,w=.632+rnd()*.21,h=.38+rnd()*.19;
 let cloth=pic(scene,k%3===1?'towel':'cotton',x,y-h/2,z+.14-x*x*.016,w,h,0,0,0,.053,colors[k]);
 warp(cloth,(a,b)=>[a+.043*sin(3*b+k),b+.051*sin(a*6+k)-.063*cos(a*9)*(b/h-.5),.046*cos(a*25+k)+.019*sin(15*a+b*4)+.151*a]);
 for(let s of [-1,1])box(scene,wood,x+s*w*.35,y,z+.169-x*x*.016,.032,.117,.027,.007).rotation.z=s*.123;
 if(k===2||k===4){
 for(let s of [-1,1])box(scene,colors[k],x+s*w*.501,y-.203,z+.141,.195,.285,.093,.036,0,.101).rotation.z=s*.497
 }
 }
}
for(let j=0;j<3;j++)bag(-2.411,.896,-.549-j*.622,pi/2,['304542','252038','334665'][j])

const petLife=(typeof module!=='undefined'?require('./cat.js'):houseCat)({T,cat,catHead,eyes,catTarget,group,ell,rod,fur,obstacles:[...walls,...blocks]});
const life=(typeof module!=='undefined'?require('./life.js'):houseLife)({loft,T,scene,people,group,rig,ell,rod,cyl,box,tor,torso,head,mug,pic,hit,targets,beds,petLife,gate});
scene.updateMatrixWorld(true);
// Collapse the props into spatial batches, leaving animated parts articulated.
const chunks=new Map(),items=[];let total=0;
function gather(o,base,actor=null){
 actor=o.userData.actor||actor;
 if(o.userData.moving)base=o;
 if(o.geo){
 let [c,m,tex]=o.paint,{position:a,normal:n,uv}=o.geo.attributes,I=o.geo.index.array;
 let pt=v().setFromMatrixPosition(o.matrixWorld);
 let key=base===scene?[Math.floor(pt.x/1.8),Math.floor(pt.z/2.6),tex].join(':'):'m'+base.id+':'+tex;
 let q=chunks.get(key);
 if(!q){q={base,tex,actor,xyz:[],norm:[],uv:[],codes:[],idx:[]};chunks.set(key,q);items.push(q)}
 let start=q.codes.length;
 for(let i of I)q.idx.push(i+start);
 const mat=o.matrixWorld,normMat=new T.Matrix3().getNormalMatrix(mat);
 for(let i=0;i<a.count;i++){
 let b=v().fromBufferAttribute(a,i).applyMatrix4(mat),u=v().fromBufferAttribute(n,i).applyMatrix3(normMat).normalize();
 q.xyz.push(b.x,b.y,b.z);q.norm.push(u.x,u.y,u.z);q.codes.push(c+m*16777216);q.uv.push(uv.getX(i),1-uv.getY(i));total++
 }
 }
 for(let ch of o.children)gather(ch,base,actor)
}
gather(scene,scene);
for(let q of items){
 q.inverse=q.base.matrixWorld.clone().invert();q.dynamic=q.base!==scene;
 q.xyz=new Float32Array(q.xyz);q.idx=new Uint32Array(q.idx);q.uv=new Float32Array(q.uv);
 q.sphere=new T.Sphere().setFromPoints([v(),v(1,1,1)]);
 let b=new T.Box3().setFromArray(q.xyz);b.getBoundingSphere(q.sphere);
}
scene.traverse(o=>{o.geo=null});
return {items,moving,life,gate,yard,targets,bulbs,zones,blocks,walls,lamps,total,scene}
}
if(typeof module!=='undefined')module.exports=boarding
