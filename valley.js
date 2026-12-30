"use strict";
// A continuous ride through the hills. North is +Z, west is +X, in house metres.
function valley(T){
 const plan=typeof module!=='undefined'?require('./district.js'):districtV11;
 const bay=typeof module!=='undefined'?require('./bay.js'):Firefly;
 const {cos,sin,PI,abs,hypot,max,min,sqrt,floor,exp,atan2}=Math,tau=PI*2,V=T.Vector3,M=T.Matrix4;
 let seed=8726;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,
   rr=(l,h)=>l+rand()*(h-l),pick=a=>a[floor(a.length*rand())],cl=x=>min(1,max(x,0)),mix=(a,b,u)=>a+(b-a)*u,
   ramp=(a,b,x)=>{const f=cl((x-a)/(b-a));return f*f*(3-2*f)};
 const rgb=(r,g,b)=>min(255,max(r,0))<<16|min(255,max(g,0))<<8|min(255,max(b,0))|0;
 const tint=(c,f)=>rgb((c>>16)*f,(c>>8&255)*f,(c&255)*f+max(0,1-f)*19);
 const blend=(a,b,f)=>rgb(mix(a>>16,b>>16,f),mix(a>>8&255,b>>8&255,f),mix(a&255,b&255,f));
 const list=[],batches=new Map(),blocks=[],trunks=[],routes=[],animations=[],destructibleBuildings=[];
 let construction=null;
 let q;
 // Each vertex records a surface type and, on curved parts, a smooth normal.
 // Only the High renderer reads them. Colours still drive Performance mode.
 const surfaces=typeof module!=='undefined'?require('./surfaces.js'):valleySurfaces,MAT=surfaces.id;
 const greenery={leaves:[],palms:[],tufts:[]};
 let matter=-1,nx=0,ny=0,nz=0;
 const as=(kind,draw)=>{const old=matter;matter=kind;draw();matter=old};
 // Plant shapes used by Performance mode live in batches of their own.
 function plain(x,z,range,draw){
  const old=q,site=construction;construction=null;
  const k='plant'+floor(x/60)+','+floor(z/60)+','+(range<70?70:range<180?140:range);
  if(!batches.has(k)){batches.set(k,make(false,false,range<70?70:range<180?140:range));q.simple=true;q.tiled=[x,z]}
  q=batches.get(k);as(MAT.leaf,draw);q=old;construction=site
 }
 // A rounded clump of foliage. High mode replaces it with individual leaves.
 function leaf(c,x,y,z,w,h=w,d=w,n=7,k=4,rough=.09,range=Infinity){
  // Bushes and tea rows use a broader leaf than the trees.
  greenery.leaves.push([x,y,z,w,h,d,c,range===103||range===135?1:0]);
  plain(x,z,range,()=>ball(c,x,y,z,w,h,d,n,k,rough))
 }
 function make(dynamic=false,sky=false,range=Infinity){
  q={xyz:[],idx:[],uv:[],colors:[],norm:[],kind:[],matrix:new M(),both:true,dynamic,sky,range,fog:!sky};list.push(q);return q
 }
 function tile(x,z,range=Infinity){
  if(construction){q=construction.batch;return}
  const k=floor(x/30)+','+floor(z/30)+','+range;
  if(!batches.has(k)){batches.set(k,make(false,false,range));q.tiled=[x,z]}
  q=batches.get(k)
 }
 // Name the modelled building that High graphics shows in place of a batch.
 // Its front faces +Z before turning; size is the plot's width, height, depth.
 function facade(batch,look,x,y,z,w,h,d,paint,turn=0){
  batch.swap=2;batch.look=look;batch.tint=paint;
  batch.frame=new M().makeRotationY(turn).multiply(new M().makeScale(w,h,d)).setPosition(x,y,z);return batch
 }
 function vert([x,y,z],color,u=0,v=0){
  q.xyz.push(x,y,z);q.colors.push(color>>16,color>>8&255,color&255);q.uv.push(u,v);
  q.norm.push(nx,ny,nz);q.kind.push(matter<0?surfaces.guess(color,q.dynamic&&!construction,q.gloss):matter)
 }
 function face(c,a,b,d,e){
  const i=q.xyz.length/3,one=typeof c==='number';
  vert(a,one?c:c[0],0,0);vert(b,one?c:c[1],1,0);vert(d,one?c:c[2],1,1);q.idx.push(i,i+1,i+2);
  if(e){vert(e,one?c:c[3],0,1);q.idx.push(i+2,i+3,i)}
 }
 function box(c,x,y,z,w,h,d){
  if(matter<0){as(surfaces.guess(c,q.dynamic&&!construction,q.gloss,w,h,d),()=>box(c,x,y,z,w,h,d));return}
  let a=x-w/2,b=x+w/2,l=y-h/2,u=y+h/2,g=z-d/2,k=z+d/2;
  const side=(i,j,m,n,f)=>face([tint(c,f),tint(c,f),tint(c,f*.8),tint(c,f*.8)],[i,u,j],[m,u,n],[m,l,n],[i,l,j]);
  side(a,k,b,k,.88);side(b,g,a,g,1.02);side(a,g,a,k,.75);side(b,k,b,g,.95);
  face(tint(c,1.13),[a,u,g],[b,u,g],[b,u,k],[a,u,k]);
  face(tint(c,.6),[a,l,g],[b,l,g],[b,l,k],[a,l,k])
 }
 function rod(c,a,b,r,t=r,N=6,caps=true){
  if(matter<0){
   const kind=surfaces.guess(c,q.dynamic&&!construction,q.gloss),flat=hypot(b[0]-a[0],b[2]-a[2])>abs(b[1]-a[1]);
   as(kind===MAT.wood&&flat?MAT.beam:kind,()=>rod(c,a,b,r,t,N,caps));return
  }
  let n=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
  let s=new V(0,1,0);if(abs(n.y)>.92)s.set(0,0,1);
  s.cross(n).normalize();let v=s.clone().cross(n),p,o,n0,n1;
  for(let i=0;i<=N;i++){
   let d=cos(i*tau/N),f=sin(i*tau/N),l=s.x*d+v.x*f,m=s.y*d+v.y*f,k=s.z*d+v.z*f;
   let u=[a[0]+l*r,a[1]+m*r,a[2]+k*r],w=[b[0]+l*t,b[1]+m*t,b[2]+k*t];
   n1=[l*127,m*127,k*127];
   if(i){face(tint(c,.84+.22*l+.24*m-.14*k),p,o,w,u);
    if(N>4)q.norm.splice(q.norm.length-12,12,...n0,...n0,...n1,...n1);
    if(caps){face(tint(c,.74),a,p,u);face(tint(c,1.07),b,o,w)}}
   p=u;o=w;n0=n1
  }
 }
 // Smooth lofted shape for bodies: rows of [height, half width, half depth, shift].
 function loft(c,rows,N=14){
  const old=[nx,ny,nz];
  // Average the slope of neighbouring rows so that no bands show.
  const lean=rows.map((r,j)=>{const a=rows[max(0,j-1)],b=rows[min(rows.length-1,j+1)],h=(b[0]-a[0])||.001;return [(b[1]-a[1])/h,(b[2]-a[2])/h]});
  for(let j=1;j<rows.length;j++){
   const [y0,w0,d0,z0=0]=rows[j-1],[y1,w1,d1,z1=0]=rows[j],[u0,v0]=lean[j-1],[u1,v1]=lean[j];
   for(let i=0;i<N;i++){
    const at=q=>{const a=q*tau/N,s=sin(a),k=cos(a);return {lo:[s*w0,y0,z0+k*d0],hi:[s*w1,y1,z1+k*d1],n:[s,-(s*s*u0+k*k*v0),k],m:[s,-(s*s*u1+k*k*v1),k],f:.94+.13*s-.1*k}};
    const p=at(i),o=at(i+1);
    const l=tint(c,p.f),r=tint(c,o.f);face([l,r,r,l],p.lo,o.lo,o.hi,p.hi);
    const push=v=>{const l=127/(hypot(...v)||1);return v.map(k=>k*l)},a=push(p.n),b=push(o.n),e=push(o.m),g=push(p.m);
    q.norm.splice(q.norm.length-12,12,...a,...b,...e,...g)
   }
  }
  [nx,ny,nz]=old
 }
 // Smooth sheet from a ready-made grid of points and normals.
 function sheet(c,g,place,kind){
  const start=q.xyz.length/3,old=[nx,ny,nz];
  as(kind,()=>{for(let i=0;i<g.points.length;i++){
   const n=g.normals[i];nx=n[0]*127;ny=n[1]*127;nz=n[2]*127;
   vert(place(g.points[i]),tint(c,.92+.12*n[0]+.13*n[1]-.03*n[2]))
  }});
  for(const i of g.index)q.idx.push(start+i);[nx,ny,nz]=old
 }
 // Draw extra detail without disturbing the numbers that place the world.
 function aside(draw,used=0){
  const keep=seed;draw();seed=keep;for(let i=0;i<used;i++)rand()
 }
 const shapes={};
 function ball(c,x,y,z,w,h=w,d=w,n=7,k=4,rough=.09){
  const key=n*20+k;
  let shape=shapes[key];
  if(!shape){
   shape=shapes[key]=[];
   for(let j=0;j<=k;j++)for(let i=0;i<n;i++){
    let u=j*PI/k,a=(i+j*.41)*tau/n;
    shape.push([cos(a)*sin(u),cos(u),sin(a)*sin(u)])
   }
  }
  if(matter<0){
   const kind=surfaces.guess(c,q.dynamic&&!construction,q.gloss);
   as(kind===MAT.metal&&!q.dynamic&&max(w,h,d)>.4?MAT.rock:kind===MAT.stone&&max(w,h,d)>.4?MAT.rock:kind,()=>ball(c,x,y,z,w,h,d,n,k,rough));return
  }
  let start=q.xyz.length/3;
  for(const [a,b,f] of shape){
   const u=a/w,s=b/h,t=f/d,l=127/(hypot(u,s,t)||1);nx=u*l;ny=s*l;nz=t*l;
   const v=1+rough*(rand()-.5)*2*(1-b*b);
   vert([x+w*v*a,y+h*v*b,z+d*v*f],tint(c,.918+.134*a+.249*b-.142*f+rough*(rand()-.5)))
  }
  nx=ny=nz=0;
  for(let j=0;j<k;j++)for(let i=0;i<n;i++){
   let a=start+j*n+i,b=start+j*n+(i+1)%n;
   if(j)q.idx.push(a,b,a+n);if(j<k-1)q.idx.push(b,a+n,b+n)
  }
 }
 function block(x,z,w,d,h=20){const entry=[x-w/2,z-d/2,x+w/2,z+d/2,h];if(construction)entry.building=construction;blocks.push(entry)}
 function beginBuilding(plot,id,y){
  const batch=make(true,false,234);construction={id,x:plot.x,z:plot.z,y,batch,collapsedAt:null};destructibleBuildings.push(construction);return batch
 }
 function endBuilding(){construction=null}
 function label(text,x,y,z,w,h,angle,bg,fg='#fff2cb',sub=''){
  let old=q;make();let c=document.createElement('canvas');c.width=512;c.height=max(68,Math.round(512*h/w));
  let g=c.getContext('2d'),H=c.height;
  g.fillStyle=bg;g.fillRect(0,0,512,H);g.strokeStyle=fg;g.lineWidth=2;g.strokeRect(6,6,500,H-12);
  g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';g.font='bold '+min(.67*H,790/(text.length*.98))+'px Trebuchet MS, Arial';
  g.fillText(text,256,H*(sub?.38:.535),472);
  if(sub){g.font='bold '+.19*H+'px Arial';g.fillText(sub,256,H*.789,450)}
  c.pixels=g.getImageData(0,0,512,H).data;q.texture=c;
  let a=w/2*cos(angle),b=w/2*sin(angle);
  face(0xffffff,[x-a,y+h/2,z+b],[x+a,y+h/2,z-b],[x+a,y-h/2,z-b],[x-a,y-h/2,z+b]);const made=q;q=old;return made
 }
 // Cast the local roofs and foliage onto the road. Split the paving only
 // in town, retaining the original terrain mesh across the distant hills.
 const projected=[];
 function footprint(x,z,w,d,alpha){
  if(abs(x)<35&&abs(z)<38)projected.push([x,z,w,d,alpha])
 }
 function daylight(x,z,c){
  if(abs(x)>30||abs(z)>33)return c;
  let v=0;
  for(const [u,k,w,d,a] of projected){
   if(abs(x-u)>w||abs(z-k)>d)continue;
   v=max(v,a*ramp(1,.32,((x-u)/w)**2+((z-k)/d)**2))
  }
  const f=.043*sin(x*16+cos(z*6))*.5+.028*cos(z*25+sin(18*x))+.013*cos(x*15+z*8);
  if(abs(x-6.5)<1.95&&z>-8)v+=.095*ramp(.91,1.75,abs(x-6.5));
  return blend(tint(c,1.049+f),0x463650,cl(v+f*.5))
 }
 function townShade(){
  footprint(9.47,1.84,2.05,3.12,.33);footprint(7.25,7.4,3.24,4.21,.28);
  footprint(6.26,11.13,4.3,3.35,.31);footprint(5.86,-3.33,3.46,1.78,.18);
  footprint(8.51,-1.93,1.88,2.52,.25);footprint(8.27,-5.81,.77,.49,.52);
  for(let i=-8;i<20;i++){
   footprint(8.73,i,rr(.65,1.8),1.75,rr(.3,.62));footprint(4.04,i,rr(.36,.92),1.21,.31)
  }
  for(let u of buildings)footprint(u,-16.98,5.31,2.44,.49);
  for(let i=0;i<groundLimit;i++){
   let batch=list[i];if(!batch||batch.texture)continue;
   const X=batch.xyz,C=batch.colors;
   for(let n=0;n<X.length;n+=3){
    if(X[n+1]>.14||X[n+1]<-.04)continue;
    const v=daylight(X[n],X[n+2],C[n]<<16|C[n+1]<<8|C[n+2]);
    C[n]=v>>16;C[n+1]=v>>8&255;C[n+2]=v&255
   }
  }
 }


 // Two meandering rivers. Each has a flat floodplain where the road becomes a bridge.
 const east=z=>-87+12*sin(.033*z)+8*sin(.061*z+1),
 west=z=>110+14*sin(.023*z+2)+6*cos(.068*z),river=(x,z)=>min(abs(x-east(z)),abs(x-west(z)));
 function hill(x,z,c,k,r){return exp(-((x-c)**2+(z-k)**2)/(r*r))}
 function land(x,z){
  const h=5.4+2.25*sin(.042*x+.014*z)+1.35*cos(.054*z-.016*x)+1.08*sin(.039*x-.056*z);
  const relief=.862*(h+29*hill(x,z,208,94,73)+22*hill(x,z,-177,-130,82)+16*hill(x,z,4,-210,70)
    +31*hill(x,z,-222,161,86)+19*hill(x,z,34,234,67)+27*ramp(360,445,max(abs(x),abs(z))))
    *ramp(34,98,hypot(x,z))*ramp(18,104,mix(river(x,z),min(abs(x+87),abs(x-110)),.63));
  const town=Math.min(hypot(x-334,z-245)*.72,hypot(x/1.72,z),hypot((x-5)/1.5,z-338),hypot(x-352,z+12),hypot(x+345,z+12),hypot(x,z+342));
  const natural=relief*ramp(36,75,town);
  return mix(natural,plan.terrain(x,z,natural,ramp),ramp(8,x<0&&z< -140?35:22,river(x,z)))
 }
 const heights=new Map();
 function height(x,z){
  const k=x*2048+z;
  if(heights.has(k))return heights.get(k);
  const h=land(x,z)-3.45*(1-ramp(6,13,river(x,z)));
  heights.set(k,h);return h
 }
 const gColor=(x,z,y)=>{
  const f=.5+.21*cos(.086*x+.023*z)+.15*sin(.28*z)+.125*sin(x*.34-z*.085)+.09*sin(z*1.3+x*.91);
  let c=blend(0x559a60,0xc4cf5b,cl(f));
  c=blend(c,0x468e74,ramp(12,48,y)*.6);
  c=blend(0xeacc8c,c,ramp(9,16,river(x,z)));
  if(hypot(x,z)<38)c=blend(0xd8b586,c,ramp(2.1,4.25,min(abs(z+12)-2,abs(x-6.5)+.72,x<3&&x>-3?abs(x)+.2:30)));
  return c
 };
 matter=MAT.turf;
 for(let x=-459;x<459;x+=3)for(let z=-459;z<459;z+=3){
  tile(x,z);
  const a=[x,height(x,z),z],b=[x+3,height(x+3,z),z],d=[x+3,height(x+3,z+3),z+3],e=[x,height(x,z+3),z+3];
  let light=1-.12*(b[1]-a[1])+.097*(e[1]-a[1]);
  if(x>=-27&&x<27&&z>=-27&&z<30){
   const point=(u,v)=>{
    const px=x+u*.5,pz=z+v*.5;
    return [px,abs(px)<3&&pz>=-3.5&&pz<21?-.044:0,pz]
   };
   for(let u=0;u<6;u++)for(let v=0;v<6;v++){
    let pts=[point(u,v),point(u+1,v),point(u+1,v+1),point(u,v+1)];
    face(pts.map(([x,y,z])=>gColor(x,z,y)),...pts)
   }
  }else face([a,b,d,e].map(([x,y,z])=>tint(gColor(x,z,y),light)),a,b,d,e)
 }
 // Through-country mesh shares the valley edge at 459 m.
 for(let x=459;x<2740;x+=6)for(let z=-330;z<300;z+=6){
  tile(x,z);
  const a=[x,height(x,z),z],b=[x+6,height(x+6,z),z],c=[x+6,height(x+6,z+6),z+6],d=[x,height(x,z+6),z+6];
  const grade=1-.043*(b[1]-a[1])+.036*(d[1]-a[1]);
  const color=([i,y,j])=>tint(gColor(i,j,y),grade);
  face([a,b,c,d].map(color),a,b,c,d);
  if(x===459){const m=[x,height(x,z+3),z+3];face(color(m),a,m,d)}
 }
 // Ground batches get a subtle procedural surface in the high graphics mode.
 for(const batch of list)batch.ground=true;
 matter=-1;
 // Sample the actual ground triangles for feet, tyres and small plants.
 function floorY(x,z){
  const h=x>=459?6:3,o=x>=459?459:0,i=floor((x-o)/h)*h+o,j=floor(z/h)*h,u=(x-i)/h,v=(z-j)/h;
  return height(i,j)*(1-max(u,v))+height(i+h,j+h)*min(u,v)+(u>v?height(i+h,j)*(u-v):height(i,j+h)*(v-u))
 }
 const water=-1.13;
 matter=MAT.water;
 for(const riverX of [east,west]){
  for(let z=-459;z<459;z+=4){
   let x=riverX(z),xx=riverX(z+4);tile(x,z);
   const colors=[0x7ad3be,0x46b9ae,0x227ea0,0x2996ac,0x53c8c0,0x9de2b6];
   for(let i=-3;i<3;i++){
    let c=tint(colors[i+3],rr(.95,1.04)),l=4*i;
    face([c,colors[i+3],colors[min(i+4,5)],colors[min(i+4,5)]],[x+l,water,z],[xx+l,water,z+4],[xx+l+4,water,z+4],[x+l+4,water,z])
   }
   for(let i=0;i<12;i++){
    const s=x+rr(-8.5,8.5),k=z+rand()*4,w=rr(.1,1.18);
    face(i%3?0x76d5d2:0xe3ffef,[s,water+.021,k],[s+w,water+.021,k+.04],[s+w*.59,water+.021,k+.1])
   }
  }
 }
 matter=-1;
 const network=[
  // The two smaller junctions remain offset, as on the sketch.
  [[214,93],[175,42],[147,1],[111,-11],[50,-12],[25,-12],[0,-12],[-34,-12],[-88,-12],[-137,-18],[-197,11],[-219,61]],
  [[6.5,-12],[6.5,2],[6.5,25],[6.5,45],[20,80],[-6,132],[0,174]],
  [[0,-12],[0,-35],[0,-58],[17,-82],[18,-93],[3,-135],[0,-184]],
  [[214,93],[205,152],[143,179],[75,171],[0,174],[-83,175],[-146,196],[-206,176],[-229,116],[-219,61]],
  [[147,1],[178,-60],[223,-105],[205,-165],[138,-185],[76,-183],[0,-184],[-90,-181],[-138,-175],[-181,-126],[-148,-71],[-137,-18]],
  [[214,93],[270,105],[351,62],[352,-12],[352,-65],[319,-126],[265,-172],[205,-165]],
  [[-219,61],[-287,84],[-345,46],[-345,-12],[-345,-66],[-309,-118],[-235,-151],[-181,-126]],
  [[205,152],[251,243],[186,325],[110,338],[47,338],[5,338],[-46,338],[-120,338],[-203,307],[-242,212],[-229,116]],
  [[205,-165],[237,-261],[182,-337],[92,-342],[36,-342],[0,-342],[-62,-342],[-134,-340],[-192,-295],[-181,-220],[-181,-126]],
  [[75,171],[55,219],[5,285],[5,338]],
  [[-138,-175],[-114,-178],[-96,-197],[-84,-236],[-45,-289],[0,-342]],
  [[251,243],[289,236],[314,234],[337,234],[359,234],[375,216],[374,168],[351,110],[351,62]]
 ];
 network.push(...plan.roads);
 const points=new Map(),cell=(x,z)=>floor(x/8)*1000+floor(z/8);
 function routeHeight(x,z,index){
  return land(x,z)+.052+(index===0?.024:index===1?.008:0)+.109*ramp(34,70,hypot(x,z))
 }
 function road(x,z,extra=0){
  let b=points.get(cell(x,z));if(!b)return null;
  let best=null,dist=1e4;
  for(let c of b){
   const f=cl(((x-c.x)*c.dx+(z-c.z)*c.dz)/c.d2);
   const d=(x-c.x-f*c.dx)**2+(z-c.z-f*c.dz)**2;
   if(d<dist&&d<(c.w+extra)**2){best=c;dist=d}
  }return best
 }
 const surface=(x,z)=>{let r=road(x,z);return r?routeHeight(x,z,r.index):floorY(x,z)};
 for(let j=0;j<network.length;j++){
  let spline=new T.CatmullRomCurve3(network[j].map(([x,z])=>new V(x,0,z)));
  spline.arcLengthDivisions=1000;
  const pts=spline.getSpacedPoints(Math.ceil(spline.getLength()/(j===14?3.6:1.35))),w=plan.width(j)/2;
  const path=pts.map((p,i)=>{
   const a=pts[max(0,i-1)],b=pts[min(pts.length-1,i+1)],u=b.x-a.x,v=b.z-a.z,n=hypot(u,v);
   return {x:p.x,z:p.z,tx:v/n,tz:-u/n}
  });routes.push(path);
  function cross(p,l,y=0){let x=p.x+p.tx*l,z=p.z+p.tz*l;return [x,routeHeight(x,z,j)+y,z]}
  for(let i=1;i<path.length;i++){
   let a=path[i-1],b=path[i],{x,z}=a,dx=b.x-x,dz=b.z-z;
   tile(x,z);
   let c={x,z,dx,dz,w,d2:dx*dx+dz*dz,index:j};
   for(let s=-2;s<=2;s++)for(let t=-2;t<=2;t++){
    let k=cell(x,z)+1000*s+t;if(!points.has(k))points.set(k,[]);points.get(k).push(c)
   }
   function strip(l,r,col,y=0,kind=j===1?MAT.soil:MAT.asphalt){as(kind,()=>face(col,cross(a,l,y),cross(a,r,y),cross(b,r,y),cross(b,l,y)))}
   const bridge=river(x,z)<15;
   const town=abs(z+12)<5&&x>-5&&x<11||abs(x-147)<6&&abs(z-1)<5||abs(x+137)<7&&abs(z+18)<6||abs(x)<5&&abs(z)>165;
   let base=j===1?0xd6b788:bridge?0x977567:0x595d65;
   if(hypot(x,z)<30){
    const width=j===1?9:7,N=j===1?4:2;
    for(let n=-width;n<width;n++){
     let c=base;for(let k=0;k<N;k++){
      const step=f=>({x:x+dx*f/N,z:z+dz*f/N,tx:mix(a.tx,b.tx,f/N),tz:mix(a.tz,b.tz,f/N)});
      let u=step(k),v=step(k+1),l=n*w/width,r=(n+1)*w/width;
      as(j===1?MAT.soil:MAT.asphalt,()=>face(c,cross(u,l),cross(u,r),cross(v,r),cross(v,l)))
     }
    }
    for(let n=0;n<4;n++)rand()
   }else for(let n=-2;n<2;n++)strip(n*w/2,(n+1)*w/2,tint(base,rr(.987,1.014)));
   for(const sign of [-1,1]){
    const l=w*sign;
    if(!town&&!bridge){
     strip(l,l+sign*.41,j===1?0xc69d72:0xb09575,-.024,MAT.soil);
     if(j!==1)strip(l-sign*.16,l-sign*.235,0xf3dfb5,.016)
    }
    face(0x7b6455,cross(a,l),cross(b,l),cross(b,l,bridge?-.46:-.49),cross(a,l,bridge?-.46:-.49));
    if(bridge){
     const v=l-sign*.12;
     if(i%2===0)rod(0x763a30,cross(a,v,-.18),cross(a,v,1.1),.103,.1,5);
     for(let h of [.36,.94])rod(h>.8?0xe76b39:0x9b4938,cross(a,v,h),cross(b,v,h),.07,.07,5,false);
     if(i%5===0)rod(0x8a7667,cross(a,v,-.32),cross(a,v,-3.9),.24);
     {let [sx,,sz]=cross(a,l);block(sx,sz,1.1,1.1,1.05)}
    }
   }
   if(bridge)strip(-w,w,0xc2906e,.009);
   else if(!town&&j!==1&&j!==12&&j!==13&&j<24&&i%(j===14?2:6)<(j===14?1:3))strip(-.057,.057,0xffe8a7,.019)
  }
 }
 const groundLimit=list.length;batches.clear();
 // Triplanar grit on the main roads and worn earth on the side streets.
 for(let q of list)if(q.xyz.length&&abs(q.xyz[0])<110&&abs(q.xyz[2])<110){
  q.paving=true;
  for(let i=0,j=0;i<q.xyz.length;i+=3){
   q.uv[j++]=q.xyz[i]/5.7;q.uv[j++]=(q.xyz[i+2]+q.xyz[i+1]*.26)/5.7
  }
 }
 // Painted sky and cloud banks follow camera translation, never the viewing angle.
 const sky=make(false,true);
 matter=MAT.sky;
 const polar=(a,h,r)=>[sin(a)*r,h,cos(a)*r];
 const bands=[[-500,0xf8caae],[-7,0xffe6c5],[64,0xffd3a3],[146,0x95d1e5],[300,0x57afd8],[609,0x386eb0]];
 for(let i=0;i<72;i++){
  const a=tau*i/72,b=a+tau/72;
  for(let k=1;k<bands.length;k++){
   const [l,c]=bands[k-1],[h,d]=bands[k];
   face([c,c,d,d],polar(a,l,535),polar(b,l,535),polar(b,h,535),polar(a,h,535))
  }
  face(0x4688cd,polar(a,609,535),polar(b,609,535),[0,609,0])
 }
 matter=MAT.cloud;
 for(let i=0;i<40;i++){
  let a=rand()*tau,[x,y,z]=polar(a,rr(69,230),437),s=rr(13,41);
  for(let m=0;m<6;m++){
   let r=rr(.58,1.26)*s;
   const bump=1-Math.abs(m-2.4)*.253;
   const w=(r*.72+s*.39)*(.72+.48*bump);
   ball(0xfff5e7,x+cos(a)*(m-2.5)*s*.91,y+r*.35*bump,z-sin(a)*(m-2.5)*s*.91,w,r*.59*bump,w*.84,8,5,.037)
  }
 }
 // Layered ridges in the distance
 matter=MAT.ridge;
 for(let n=0;n<3;n++){
  const radius=397-33*n,colors=[0x9cabc6,0x748faa,0x507e8b],c=colors[n];
  let last;
  for(let i=0;i<=164;i++){
   const a=i*tau/164,h=101-27*n+19*cos(a*9+2*n)+11*sin(17*a+n)+8*sin(4*a+4*n)+5*cos(31*a);
   let top=polar(a,h,radius),foot=polar(a,-25,radius-93);
   if(i)face([c,c,0xc6d4bf,0xc6d4bf],last[0],top,foot,last[1]);
   last=[top,foot]
  }
 }
 matter=-1;
 function shade(x,z,w,d,c=0x648043){
  if(matter<0){as(MAT.turf,()=>shade(x,z,w,d,c));return}
  const y=floorY(x,z),u=(floorY(x+w,z)-floorY(x-w,z))*.5,v=(floorY(x,z+d)-floorY(x,z-d))*.5;
  let last;
  for(let i=0;i<=10;i++){
   let a=i*tau/10,l=cos(a),k=sin(a);
   let b=[x+w*l,y+.031+u*l+v*k,z+d*k];if(i)face(c,[x,y+.03,z],last,b);last=b
  }
 }
 // Leave a low meadow in front of the ridge for a clear view of the rotors.
 const meadow=(x,z)=>z< -187&&z> -224&&abs(x)<43;
 function palm(x,z,h,close=false){
  if(meadow(x,z))h*=.14;
  const y=floorY(x,z),l=rr(-.23,.23)*h,r=rr(-.11,.11)*h;
  footprint(x-h*.34,z+h*.42,3.19,2.13,.34);tile(x,z);shade(x-.47,z+.41,1.72,1.2);trunks.push([x,z,.23]);
  let p=[x,y-.42,z];
  for(let i=1;i<=6;i++){
   let f=i/6,v=[x+l*sin(f*1.46),y+h*f,z+r*f];as(MAT.palmbark,()=>rod(i%2?0x9c7750:0x866346,p,v,.23-.02*i,.211-.02*i,6,false));p=v
  }
  const [X,Y,Z]=p;
  greenery.palms.push([X,Y,Z,3.35*min(1,h*.153),close?1:0]);
  plain(x,z,Infinity,()=>{
  for(let i=0;i<(close?14:10);i++){
   const a=i*2.4,L=rr(2.5,4.2)*min(1,h*.153),s=sin(a),c=cos(a),f=rr(.43,1.48),
     base=pick([0x408447,0x34805a,0x86b539,0x528f36,0x629e32]),K=close?7:4;
   const tip=(u,v)=>[X+L*(u*s+v*c),Y+L*(u*f-u*u*1.18-abs(v)*.86),Z+L*(u*c-v*s)];
   for(let j=0;j<K;j++)for(let side of [-1,1]){
    const u=j/K,v=(j+1)/K,w=side*rr(.09,.154)*sin(.2+2.9*(u+v)*.5);
    face(tint(base,side>0?.81+u*.21:1.08+u*.15),tip(u,0),tip(v,0),tip(min(1.02,v+.09),w*.7),tip(u+.103,w))
   }
  }
  });
  if(close)for(let i=0;i<6;i++)ball(i%2?0xb48728:0x8f9a31,X+.25*cos(i),Y-.19-.2*rand(),Z+.22*sin(i),.16,.21,.16,5,3)
 }
 function tree(x,z,h,pink=false){
  if(meadow(x,z))h*=.11;
  let y=floorY(x,z),w=h*.42,c=pink?pick([0xf98e88,0xfa7169,0xffb078]):pick([0x499461,0x69a341,0x438859,0x79af4a,0x5d9036]);
  footprint(x-h*.36,z+h*.44,w*1.38,w*1.16,.46);tile(x,z);trunks.push([x,z,.27]);shade(x-w*.3,z+w*.42,w,w*.72);
  as(MAT.bark,()=>rod(0x6a5140,[x,y-.48,z],[x,y+h*.67,z],h*.052,h*.025,5,false));
  leaf(c,x,y+h*.75,z,w,w*.98,w,7,5,.18);
  tile(x,z,95);
  for(let i=0;i<3;i++){
   let a=i*2.11+z;
   leaf(tint(c,rr(.85,1.15)),x+cos(a)*w*.78,y+h*rr(.55,.83),z+sin(a)*w*.77,w*.67,w*.61,w*.7,6,4,.16,95)
  }
 }
 function shrub(x,z,w,flowers=false){
  footprint(x-.27*w,z+.3*w,w*1.44,w*1.29,.61);tile(x,z,103);let y=floorY(x,z);
  leaf(pick([0x558b38,0x377455,0x689539]),x,y+w*.32,z,w,w*.77,w*.91,7,4,.21,103);
  if(flowers)for(let i=0;i<7;i++){
   let a=i*2.37;
   ball(i%2?0xff9e43:0xef5269,x+cos(a)*w*.71,y+w*rr(.6,1.11),z+sin(a)*w*.71,.085,.074,.095,4,2)
  }
 }
 // Boarding entrance, stair flight and rooftop from the video.
 tile(0,6);
 const cream=0xffe6c2,teal=0x50ae9f,iron=0x414350;
 // The house itself is drawn by model.js. Only add exterior trim here.
 box(0xe6cfad,2.65,1.575,19.3,.115,3.15,3.18);
 box(0xe6cfad,1.65,1.575,20.85,2.06,3.15,.115);
 for(let [a,b] of [[-3.35,4.978],[6.368,20.85]])box(teal,2.722,.39,(a+b)/2,.028,.78,b-a);
 box(teal,-2.722,.39,8.72,.028,.78,24.22);
 for(const t of [-1,1])box(teal,2.565*t,.39,-3.43,.28,.78,.033);
 label('BIKE YARD',0,2.899,-3.495,3.19,.43,PI,'#17414b');
 box(0xb99979,0,-.034,-5.65,4.82,.078,4.56);
 for(const t of [-1,1])box(0xf2cf84,t*2.28,.017,-5.55,.086,.018,4.37);
 box(0xd6bea0,0,-.196,8.72,5.39,.39,24.2);
 box(0xad9783,0,3.207,8.72,5.67,.094,24.36);
 box(0xbfa895,3.32,3.145,4.82,1.41,.2,1.52);
 block(0,2.407,5.32,5.13,3.25);
 for(const t of [-1,1])block(2.52*t,-1.75,.32,3.22,3.25);
 block(0,13.61,5.32,14.48,3.25);
 block(-.51,5.67,4.3,1.4,3.25);
 for(let i=0;i<18;i++)box(i%2?0xb6aca0:0xbdaea1,3.36,(i+1)*.09,-1.18+i*.302,1.36,(i+1)*.18,.306);
 box(0x68b7a3,2.734,1.7,.164,.042,3.4,5.38);
 box(0xd7c4a2,3.26,.036,5.67,1.22,.072,1.55);box(0xa9744b,3.07,.077,5.67,.65,.019,1.13);
 label('BOARDING',2.78,2.766,5.67,1.86,.36,PI/2,'#1b595b');
 for(let z of [3.72,8.3,12.21,16.18])box(0xd9c097,2.79,.812,z,.34,.1,1.91);
 for(let z of [7,19]){
  rod(iron,[-1.6,3.23,z],[-1.6,4.94,z],.77,.77,14);
  for(let h=3.56;h<5;h+=.33)rod(0x343945,[-1.6,h,z],[-1.6,h+.08,z],.8,.8,14);
 }
 for(let z of [-1,1.94,10.32,14.52]){
  for(let x of [-2.32,2.29])rod(iron,[x,3.23,z],[x,5.24,z],.034);
  rod(iron,[-2.32,5.18,z],[2.29,5.18,z],.014);
  for(let j=0;j<5;j++){
   let x=-1.76+j*.88,c=pick([0xffefcc,0xf45054,0x2b699c,0xffb626,0x375773]);
   let l=rr(.6,1.23);
   box(c,x,5.18-l*.5,z,.68,l,.055);box(tint(c,.78),x,5.28-l,z,.68,.047,.06)
  }
 }
 function roof(x,y,z,w,d,h,c){
  if(matter<0){as(MAT.roof,()=>roof(x,y,z,w,d,h,c));return}
  let a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],e=[x-w/2,y,z+d/2],f=[x+w/2,y,z+d/2],
   u=[x-w*.31,y+h,z],v=[x+w*.31,y+h,z];
  face(c,a,b,v,u);face(tint(c,.85),e,f,v,u);face(tint(c,.73),a,e,u);face(tint(c,1.14),b,f,v);
  for(let k=0;k<8;k++){
   let t=k/8;rod(tint(c,.72),[x-w*(.5-.19*t),y+t*h,z+(1-t)*d*.5],[x+w*(.5-.19*t),y+t*h,z+(1-t)*d*.5],.035,.035,4,false)
  }
  rod(tint(c,1.1),u,v,.091)
 }
 // The opposite compound, its block wall and gate
 facade(make(),'bungalow',17,-.05,5,15.4,5.9,11,0xe2c9a0,-PI/2);box(cream,17,1.71,5,9.8,3.42,14.4);roof(17,3.42,5,11,15.71,2.51,0x98483a);block(17,5,9.8,14.4,5);
 for(let z of [.1,4.61,9.4]){
  box(0x774739,12.05,1.48,z,.12,1.65,1.82);box(0x59747b,11.97,1.48,z,.05,1.49,1.67)
 }
 for(let [a,b] of [[-6,-2],[1.3,32]]){
  block(9.61,(a+b)*.5,.24,b-a,1.8);
  for(let z=a;z<b;z+=1.8){
   let l=min(1.8,b-z);
   for(let j=0;j<4;j++)box(tint(0xaaa89b,rr(.88,1.03)),9.61,.2+.4*j,z+l/2,.23,.394,l-.012);
   box(0xc4b7a1,9.61,1.675,z+l/2,.34,.14,l);
   shrub(9.25,z,rr(.23,.68),rand()<.32);shrub(10.07,z,rr(.8,1.95))
  }
 }
 tile(10,0);box(0x477770,9.61,.77,-.35,.147,1.54,3.25);block(9.61,-.35,.13,3.25,1.6);
 for(let i=-1.89;i<1.3;i+=.19)box(0x36635a,9.517,.77,i,.06,1.53,.04);
 for(let j=0;j<38;j++){
  let z=rr(7.8,33);shrub(rr(3,4.13),z,rr(.36,.88),j%4===1)
 }
 for(let [x,z,h] of [[11,9,10],[11,-4,10.2],[10.3,19,11.21],[3.5,16,9],[4,24,10],[-5,-3,9.4],[-7,6,11],[22,-7,12],[3.98,-21,11],[-11,-23,10],[-23,-22,11]])palm(x,z,h,true);
 for(let [x,z,h] of [[11.1,13.1,7.5],[11,23,6],[13,-5,6.8],[-6,16,8.4],[-8,-1,7.6],[20,-6,7.7],[3.6,30,6.1]])tree(x,z,h);
 for(let z of [2,8.8,15])tree(-5.48,z,6.1,true);

 const stores=plan.plots.filter(p=>[16,17,19,20,25].includes(p.id)).map(p=>[p.x,p.w,p.name]);
 // Utility wires and concrete poles along the lane and the junction.
 function cable(a,b,drop){
  let last=a;
  for(let i=1;i<=9;i++){
   let f=i/9,p=a.map((k,n)=>mix(k,b[n],f)-(n===1?4*f*(1-f)*drop:0));
   rod(0x3f3842,last,p,.019,.019,3,false);last=p
  }
 }
 for(let row of [[[4.33,35],[4.33,13.93],[4.29,-6.92]],[[39,-7.08],[25,-7.08],[4.29,-6.92],[-19,-6.92],[-44,-6.92]]]){
  for(let i=0;i<row.length;i++){
   const [x,z]=row[i],h=6.87+land(x,z);
   tile(x,z);rod(0xa49686,[x,-.3,z],[x,h,z],.17,.086,7);trunks.push([x,z,.175]);
   let dx=row.length>3?0:1,dz=1-dx;
   box(0x584138,x,h-.31,z,.1+dx*1.62,.114,.1+dz*1.62);
   for(let j=-1;j<=1;j++){
    let a=x+dx*j*.67,b=z+dz*j*.67;box(iron,a,h-.15,b,.102,.251,.102);
    if(i){let [xx,zz]=row[i-1];cable([a,h-.04,b],[xx+dx*j*.67,6.83+land(xx,zz),zz+dz*j*.67],.63)}
   }
  }
 }
 const dogs=[];
 for(const [x,z,phase] of [[8,-6,0],[-174,-210,2],[336,230,4],[5,330,6],[-23,-6,8],[2440,-48,10],[211,96,12]]){
  const actor={x,z};dogs.push(actor);
  const dog=make(true),coat=[0xc78245,0x734231,0xdac49a,0x4c413c][phase/2%4];
  ball(coat,0,.43,0,.43,.22,.23);ball(coat,-.34,.58,0,.19,.19,.18);
  ball(0xffe4c2,-.47,.51,0,.13,.1,.12);ball(iron,-.58,.53,0,.045);
  const legs=[];
  for(const s of [-1,1]){ball(0x764331,-.33,.58,s*.15,.07,.13,.07);ball(iron,-.48,.62,s*.084,.028)}
  for(const s of [-1,1])for(const a of [-1,1]){legs.push([make(true),a,s]);ball(coat,0,-.14,0,.066,.18,.067);ball(0xffe4c2,-.03,-.29,0,.085,.052,.063)}
  const tail=make(true);rod(coat,[0,0,0],[.28,.24,0],.05,.025);
  animations.push(t=>{
   const u=t*.38+phase,x1=x+1.18*sin(u),z1=z+.79*cos(u),h=surface(x1,z1),stride=sin(t*7+phase);
   actor.x=x1;actor.z=z1;
   dog.matrix.makeRotationY(atan2(-.79*sin(u),-1.18*cos(u))).setPosition(x1,h+.014*abs(stride),z1);
   for(const [q,a,s] of legs)q.matrix.copy(dog.matrix).multiply(new M().makeTranslation(a*.24,.34,s*.13)).multiply(new M().makeRotationZ(a*s*.4*stride));
   tail.matrix.copy(dog.matrix).multiply(new M().makeTranslation(.35,.46,0)).multiply(new M().makeRotationY(.56*sin(t*9)))
  })
 }
 // A pair of directions at the offset intersection.
 function sign(x,z,angle,title,alt){
  let y=floorY(x,z);tile(x,z);rod(0x674938,[x,y-.2,z],[x,y+2.62,z],.072);
  for(let i=0;i<2;i++){
   let Y=y+2.27-i*.456;
   box(0x315955,x,Y,z,abs(cos(angle))*2.66+.136,.43,abs(sin(angle))*2.66+.136);
   label(i?alt:title,x+.123*sin(angle),Y,z+.123*cos(angle),2.65,.421,angle,i?'#246354':'#125658')
  }
 }
 sign(9.61,-6.84,0,'←   River falls','Hill road   →');
 sign(-4.66,-16.99,0,'↑   Wind ridge','Tea country   →');
 sign(29,-6.88,-PI/2,'↑   Palm City','2.46 km   •   west');
 sign(-41,-6.93,PI/2,'↑   River falls','Universities  →');
 // A waterfall right across from the eastern bridge. Continuous ribbons of spray.
 const FZ=4,FX=east(FZ);
 tile(FX,FZ);
 for(let i=-5;i<=5;i++){
  let x=FX+i*2.35,z=FZ+rr(1.8,4.7),h=rr(10,16);
  as(MAT.rock,()=>ball(i%2?0x536569:0x596971,x,h*.34,z,3.71,h*.68,4.12,7,5,.15));
  leaf(0x579055,x,h*.92,z,3.44,2.33,3.1);block(x,z,5.2,6.11,17);
 }
 for(let i=-6;i<6;i++){
  let x=FX+i*.63,h=10.6+.43*cos(i),z=FZ-1.9+rr(-.53,.57),c=pick([0x8cdedd,0xb3edef,0xe1fff4,0x69c6d4]);
  face([0xf6ffef,c,tint(c,.92),0xbef7f0],[x,h,z+1],[x+.88,h,z+1],[x+.88,-1.11,z-1.5],[x,-1.11,z-1.5]);
  ball(0xecfff1,x,-.85,z-1.51,1.19,.61,1.05)
 }
 const spray=make(true);for(let i=0;i<38;i++){
  let x=rr(-3.87,3.74),y=rr(0,8.87);
  face(0xebfffd,[x,y,0],[x+.118,y,0],[x+.023,y-rr(.34,1.57),-.29])
 }
 animations.push(t=>spray.matrix.makeTranslation(FX,1.6-(t*6.7%2.9),FZ-3.78));
 function tower(x,z){
  let y=floorY(x,z);tile(x,z);block(x,z,1.55,1.55,16);
  rod(0xfff2d5,[x,y-1,z],[x,y+15,z],.94,.37,9);box(cream,x,y+15,z,1.33,1.29,2.01);
  let blade=make(true);ball(0xe76b49,0,0,.32,.52);
  for(let i=0;i<3;i++){
   const p=(w,r)=>[cos(i*tau/3)*w+sin(i*tau/3)*r,cos(i*tau/3)*r-sin(i*tau/3)*w,.14];
   face(0xfff6d8,p(-.17,.24),p(.29,1.65),p(.09,6.81),p(-.49,2.23));
   face(0xf67545,p(.09,6.8),p(.06,7.56),p(-.044,6.34))
  }
  animations.push(t=>blade.matrix.makeRotationZ(-t*.66+x).setPosition(x,y+15,z+1.08))
 }
 for(let [x,z] of [[-25,-215],[0,-223],[26,-221],[51,-202],[-49,-205]])tower(x,z);
 const gazebo=(x,z)=>{
  let y=surface(x,z);tile(x,z);
  box(0x965134,x,y-.62,z,6.4,1.69,5.36);roof(x,y+3.56,z,7.24,6,1.95,0xd55632);
  for(let s of [-1,1])for(let f of [-1,1]){
   const i=x+s*2.69,k=z+f*2.18;
   rod(0x89392e,[i,y-1,k],[i,y+3.55,k],.14);block(i,k,.28,.28,4);
   ball(0xf9b44c,i-s*.31,y+2.96,k,.25,.38,.25)
  }
 };
 gazebo(197,105);gazebo(-199,162);
 // Hillside tea rows and paddy edges
 for(const [cx,cz] of [[43,93],[-36,133],[-165,-95],[192,47],[155,122],[52,-99]]){
  for(let i=-8;i<=8;i++)for(let j=-10;j<=10;j++){
   let x=cx+i*2.49+2.15*cos(j*.3),z=cz+j*1.68;
   if(plan.reserve(x,z)||road(x,z,1.2)||river(x,z)<15)continue;
   tile(x,z,135);
   leaf(i%2?0x6b9f34:0x88b63a,x,floorY(x,z)+.23,z,1,.83,1.18,5,3,.12,135)
  }
 }
 for(let i=0;i<2260;i++){
  let x=rr(-297,297),z=rr(-297,297);
  if(plan.reserve(x,z)||abs(x)<70&&abs(z)<34)continue;
  if(abs(x)<29&&abs(z)<32||road(x,z,2.76)||river(x,z)<12||blocks.some(b=>x>b[0]-2&&x<b[2]+2&&z>b[1]-2&&z<b[3]+2))continue;
  if(rand()<.115)palm(x,z,rr(5.51,11.8));
  else if(i%5===0){tile(x,z);let w=rr(1.3,3.44)*(meadow(x,z)?.2:1);ball(0x818881,x,floorY(x,z)-.1,z,w,w*.88,w*.9,7,4,.22);trunks.push([x,z,w*.72])}
  else tree(x,z,rr(4,10),rand()<.111)
 }
 for(let i=0;i<25;i++){
  const s=i%2?1:-1,x=6.5+s*rr(3.5,7),z=rr(32,53);if(!plan.reserve(x,z)&&!road(x,z,1.18))tree(x,z,rr(4.3,8.3),i%6===0)
 }
 for(let path of routes)for(let i=0;i<path.length;i++){
  let a=path[i],s=i%2?1:-1;
  const r=rr(4.9,7.71),x=a.x+a.tx*s*r,z=a.z+a.tz*s*r;
  if(x>385||plan.reserve(x,z)||bay.bay(x,z)||abs(x)<65&&abs(z)<29||hypot(x-5,z-338)<33||hypot(x,z+342)<35||hypot(x-352,z+12)<34||hypot(x+345,z+12)<34)continue;
  if(road(x,z,1)||river(x,z)<11||hypot(x,z)<31||hypot(x-197,z-105)<5||hypot(x+199,z-162)<5)continue;
  if(i%3===0)shrub(x,z,rr(.53,1.86),i%2===1);
  tile(x,z,64);
  for(let j=0;j<4;j++){
   let u=rr(x-1,x+1),k=rr(z-1,z+1),y=floorY(u,k);
   greenery.tufts.push([u,y,k,.5]);
   plain(x,z,64,()=>{for(let m=0;m<3;m++)face(m%2?0x729a36:0x99bc3f,[u-.12,y,k],[u+.1,y,k],[u+rr(-.28,.28),y+rr(.25,.62),k+rr(-.18,.18)])})
  }
 }
 for(let i=0;i<23;i++){
  let x=rr(-4,-3.3),z=rr(-6.41,20);shrub(x,z,rr(.41,.79),true)
 }

 // A parked three-wheeler on the restaurant forecourt.
 tile(16,-16.6);
 {
  const green=0x0c9c79;
  const x=15.8,z=-16.37;
  block(x,z,1.52,2.32,1.92);
  box(green,x,.547,z,1.39,.562,1.88);
  box(0x342e35,x,1.077,z-.7,1.39,1.12,.38);
  box(0x39353b,x,1.707,z,1.49,.164,1.95);
  box(0x485259,x,1.325,z+.848,1.24,.496,.057);
  box(green,x,.912,z+.93,1.34,.41,.178);
  box(0xffd859,x,.858,z+1.036,.469,.17,.047);
  box(0x2a2e39,x,.778,z,1.33,.18,.57);
  for(let s of [-1,1]){
   rod(green,[x+s*.653,.71,z+.95],[x+s*.653,1.706,z+.77],.046);
   rod(0x29232c,[x+s*.61,.306,z-.605],[x+s*.774,.306,z-.605],.31,.31,13);
   ball(0xffe7b1,x+s*.482,.921,z+1.035,.129,.113,.074)
  }
  rod(0x35313f,[x-.082,.295,z+1.079],[x+.082,.295,z+1.079],.27,.27,13);
  ball(green,x,.583,z+1.08,.24,.09,.36)
 }
 // Broad leaves and small, bright flowers tucked along the walls.
 for(let i=0;i<117;i++){
  let x=i%3?rr(8.53,9.35):rr(3.94,4.59),z=rr(-6.3,18);
  if(x<5&&z>2.86&&z<7||x>8&&z<1.21&&z>-2.5)continue;
  tile(x,z,65);
  greenery.leaves.push([x,.2,z,.42,.36,.42,i%2?0x5c8f36:0x4b7f3c,1]);greenery.tufts.push([x,0,z,.75]);
  plain(x,z,65,()=>{for(let j=0;j<7;j++){
   let a=j*.918,h=rr(.18,.79),u=sin(a),v=cos(a),c=pick([0x91b436,0xaac72d,0x42923b,0x37784a]);
   face([0x254a32,c,tint(c,1.41),c],[x,0,z],[x+.24*u-.11*v,h*.83,z+.24*v+.11*u],[x+.531*u,h,z+.531*v],[x+.24*u+.113*v,h*.67,z+.24*v-.113*u])
  }});
  if(i%3===0)ball(0xff7355,x,.79,z,.091,.081,.093,5,3)
 }
 for(let j=0;j<390;j++){
  const x=6.5+(j%2?1:-1)*rr(.86,1.69),z=rr(-8,14),w=rr(.018,.084);tile(x,z,40);
  as(MAT.soil,()=>face(pick([0xa8876f,0xc19b77,0xe2bd80]),[x,.063,z],[x+w,.063,z+.033],[x+.04,.063,z+.061]))
 }
 // Rocks, ferns and reflected light around the base of the falls.
 tile(FX,FZ);
 for(let i=0;i<45;i++){
  const side=i%2?1:-1,x=FX+side*rr(4,10.85),z=rr(-3.81,3.11),r=rr(.52,1.75);
  as(MAT.rock,()=>ball(pick([0x6c797a,0x4b6266,0x727b73]),x,-.91,z,r*1.18,r*1.37,r,7,5,.15));
  if(i%3===1)leaf(0x629e47,x,-.75+r,z,r,.52,r,7,4,.13)
 }
 for(let i=0;i<52;i++){
  let x=FX+rr(-3.73,3.73),z=rr(-1.88,.7),w=rr(.36,1.29);
  ball(i%2?0x7cdacf:0xb9f2e9,x,-1.081,z,w,.16,w*.45,8,3,.14)
 }
 for(let f of [east,west])for(let k=-250;k<270;k+=62){
  let ripple=make(true,false,110);
  for(let i=0;i<80;i++){
   let z=rr(k,k+62),x=f(z)+rr(-7.1,7.1),l=rr(.08,.73),c=pick([0x8de7d7,0xd6fff0,0x61caca]);
   face(c,[x,water+.036,z],[x+l,water+.036,z],[x+.21,water+.036,z+.072])
  }
  animations.push(t=>ripple.matrix.makeTranslation(.13*sin(1.8*t),0,-(1.44*t%3.5)))
 }
 const buildings=stores.map(a=>a[0]);
 townShade();


 // Flocks circle above the town, river bends, and passes.
 for(let [cx,cz,base] of [[7,-14,10],[-88,-11,9],[144,25,23],[-200,146,54],[4,-187,36],[22,77,15],[122,155,20],[-172,-118,42]]){
  for(let j=0;j<6;j++){
   let parts=[];
   for(let s of [-1,1]){
    parts.push(make(true));face(0x303343,[0,0,.2],[s*.35,.1,.012],[s*.76,-.07,-.23],[s*.26,0,-.205]);
    face(0x181e33,[0,0,.22],[s*.104,0,-.37],[0,0,-.24])
   }
   animations.push(t=>{
    let a=t*.173+j*.202+cx*.083,r=18+j*.86;
    let pos=[cx+sin(a)*r,base+j*.44+sin(a*3),cz+cos(a)*r];
    for(let i=0;i<2;i++){
     parts[i].matrix.makeRotationY(PI/2+a).multiply(new M().makeRotationZ((i?1:-1)*(.31+.61*sin(t*6+j)*max(0,cos(t*1.4+j))))).setPosition(...pos)
    }
   })
  }
 }
 // Roadster. Axles, spokes, handlebars, mirrors, gauges and twin rear shocks.
 const rules=typeof module!=='undefined'?require('./rules.js'):valleyRules;
 const fleet=rules.bikes.map(([name,x,z,yaw,color],num)=>({name,x,z,yaw,color,num,kind:rules.kind(num),lights:false,passengers:[],fares:0,fuel:100,condition:100,driver:null,passenger:null,spin:0,lean:0,speed:0}));
 const bike=fleet[0];
 const metal=0xbcc5c8,rubber=0x282839,red=0xe33829,brass=0xffb637;
 const frame=make(true);q.gloss=q.swap=true;q.look='bike';
 const axial=(color,x,y,z,r,length,N=16)=>rod(color,[x-length/2,y,z],[x+length/2,y,z],r,r,N);
 for(let s of [-1,1]){
  rod(iron,[s*.134,.351,-.687],[s*.123,.43,.02],.036);
  rod(metal,[s*.143,.346,-.654],[s*.14,.728,-.41],.029);
  for(let j=0;j<6;j++){
   let l=j*.034;rod(iron,[s*.143,.413+l,-.614+l*.62],[s*.143,.432+l,-.6+l*.62],.047)
  }
  rod(iron,[s*.105,.401,.072],[s*.108,.842,.35],.041);
  rod(metal,[s*.103,.342,.751],[s*.103,1.076,.459],.034);
  rod(iron,[s*.103,.341,.751],[s*.103,.6,.646],.052);
  rod(iron,[0,1.025,.444],[s*.288,1.091,.391],.024);
  rod(rubber,[s*.219,1.091,.391],[s*.36,1.091,.39],.03);
  rod(metal,[s*.241,1.091,.398],[s*.354,1.309,.446],.012);
  ball(iron,s*.37,1.33,.442,.117,.074,.031);
  ball(0x9dd0e2,s*.37,1.33,.415,.093,.057,.015);
  rod(iron,[s*.11,.316,.02],[s*.272,.316,.02],.021);
  for(let j of [-.81,.644])ball(0xff9921,s*.191,j<0?.677:.881,j,.047,.047,.065);
  ball(red,s*.118,.638,-.328,.074,.112,.27);
 }
 axial(0x36333c,0,.487,.066,.21,.311);axial(metal,0,.444,.023,.133,.36);
 for(let j=0;j<6;j++)box(j%2?0x484751:metal,0,.542+.031*j,.171,.315,.027,.207);
 rod(metal,[.149,.394,.205],[.19,.231,-.174],.041);
 rod(metal,[.19,.231,-.174],[.22,.394,-.817],.073,.09,10);
 rod(iron,[.22,.394,-.817],[.224,.403,-.854],.06);
 ball(red,0,.806,.193,.212,.183,.296,17,8,0);
 ball(0xffb441,0,.794,.216,.215,.054,.265,15,7,0);
 ball(rubber,0,.762,-.333,.205,.09,.433,14,7,0);
 ball(rubber,0,.79,-.571,.21,.098,.259,12,6,0);
 box(0x651e22,0,.663,-.788,.266,.152,.127);box(0xff4536,0,.687,-.856,.233,.09,.021);
 box(0xffc448,0,.525,-.823,.234,.127,.03);
 for(let z of [-.703,.75])ball(red,0,.664,z,.114,.049,.231,10,6,0);
 rod(iron,[0,.914,.439],[0,.914,.656],.154,.15,18);
 rod(metal,[0,.914,.64],[0,.914,.694],.149,.146,18);
 ball(0xfff5bf,0,.914,.69,.118,.118,.047,14,7,0);
 for(let s of [-1,1]){
  rod(iron,[s*.07,1.046,.53],[s*.071,1.117,.488],.066,.068,12);
  rod(0x7ec7c9,[s*.071,1.12,.486],[s*.071,1.123,.484],.051,.051,12)
 }
 const wheels=[];
 for(let z of [-.703,.75]){
  wheels.push(make(true));q.gloss=q.swap=true;axial(rubber,0,0,0,.334,.137,26);axial(metal,0,0,0,.247,.142,25);
  axial(0x3f4050,0,0,0,.217,.15,22);axial(0xadb4b9,0,0,0,.082,.174,12);
  for(let s of [-1,1])for(let j=0;j<9;j++){
   rod(0x84848d,[s*.076,0,0],[s*.076,.226*cos(j*tau/9),.226*sin(j*tau/9)],.013,.015,4,false)
  }
 }
 const extras=(typeof module!=='undefined'?require('./town.js'):townLife)({surfaceAt,facade,sheet,aside,loft,as,MAT,leaf,can,plan,routes,sign,bay,T,list,make,face,rod,box,ball,label,tile,roof,block,shade,tree,shrub,palm,road,blocks,trunks,surface,floorY,stores,animations,frame,bike,fleet,rr,rand,pick,tint,art:typeof artwork==='function'?artwork:null,beginBuilding,endBuilding});
 (typeof module!=='undefined'?require('./street-art.js'):streetArt)({plan,make,tile,box,face,ball,rod,roof,label,rr,pick,rand,block,tree,palm,shrub,floorY,road,tint,shops:extras.data.shops,lamps:extras.data.lamps,animations});
 // A snack in the hand.
 function snack(x,y,z,dir=1){
  const B=(c,a,b,d,w,h,l)=>box(c,x+a,y+b,z+dir*d,w,h,l);
  B(0xe5a64d,0,.055,0,.15,.08,.135);B(0x9f412c,0,.067,0,.157,.022,.141);
  B(0x72ad42,0,.082,0,.16,.011,.142)
 }
 const vault=(typeof module!=='undefined'?require('./armoury.js'):valleyArmoury)({T,MAT,rules,list,make,tile,box,rod,ball,face,roof,label,block,blocks,as,aside,bulb:(...a)=>{const old=q;extras.data.lamps.push(a.slice(0,3));make(false,false,60);q.glow=true;ball(0xffedac,...a,a[3]*1.24,a[3],10,6,0);q=old},person:extras.person,crowd:extras.data.crowd});
 const showroom=(typeof module!=='undefined'?require('./supercars.js'):valleySupercars)({T,MAT,rules,list,make,tile,box,rod,ball,face,label,block,as,aside,tint,surface,leaves:greenery.leaves,bulb:(...a)=>{const old=q;extras.data.lamps.push(a.slice(0,3));make(false,false,60);q.glow=true;ball(0xffedac,...a,a[3]*1.24,a[3],10,6,0);q=old},person:extras.person,crowd:extras.data.crowd});
 extras.data.cars.push(...showroom.cars);
 const premises=(typeof module!=='undefined'?require('./premises.js'):valleyPremises)({T,MAT,rules,make,box,rod,ball,face,label,block,blocks,as,aside,tile,tint,surface,net:extras.data.roadNet});
 const customers=(typeof module!=='undefined'?require('./customers.js'):valleyCustomers)({rules,make,ball,face,tint,aside,person:extras.person,crowd:extras.data.crowd,surface,road,M});
 const helpers=(typeof module!=='undefined'?require('./helpers.js'):valleyHelpers)({rules,make,aside,person:extras.person,road,premises});
 const empire=(typeof module!=='undefined'?require('./empire.js'):valleyEmpire)({M,MAT,rules,make,box,rod,ball,face,label,block,as,aside,tile,surface,road,person:extras.person});extras.data.cars.push(empire.van);
 const scenery=(typeof module!=='undefined'?require('./scenery.js'):valleyScenery)({M,box,rod,ball,block,surface,road,plain,aside,lamps:extras.data.lamps});
 const settle=new M().makeTranslation(0,-.075,.02);
 const held=Array.from({length:9},()=>[0,1,2].map(i=>{if(i<2)return vault.carried(i);const obj=make(true);snack(0,0,0);obj.omit=true;return obj}));
 const dealer=rules.dealer;
 {
  const {x,z}=dealer,y=surface(x,z);tile(x,z);
  box(0x2b4356,x,y+1.6,z+1.7,5,3.2,.28);block(x,z+1.7,5,.28,3.2);
  box(0x16716d,x,y+3.25,z+.48,5.8,.21,3.25);
  box(0xffae49,x,y+.49,z+.5,3.3,.98,.49);block(x,z+.5,3.3,.49,1);
  label('VALLEY MOTORS',x,y+2.72,z-1.18,5.76,.94,PI,'#184454','#ffedb3','MOTORCYCLES    •    CARS')
 }
 for(const stop of rules.stops){
  const vertical=[0,4,5,8].includes(stop.id),x=stop.x+(vertical?3.9:0),z=stop.z+(vertical?0:4.2),y=surface(x,z);
  tile(x,z);rod(0x335052,[x,y,z],[x,y+2.64,z],.044);
  for(const angle of [0,PI])label('TAXI',x,y+2.23,z+.06*cos(angle),1.49,.71,angle,'#ffbe37','#24393a',stop.name.toUpperCase())
 }
 for(const [x,z] of rules.pumps){
  const y=surface(x,z);tile(x,z);
  box(0xe34838,x,y+3.91,z,6,.38,3.5);box(0xffe6b1,x,y+3.68,z,6,.16,3.5);
  for(let k of [-1,1]){
   box(0xf1e5d9,x+k*2,y+1.85,z,.33,3.7,.36);box(0xdb4333,x+k*2,y+.8,z,1.15,1.6,.84);
   box(0x253847,x+k*2,y+1.24,z,.85,.48,.9);
   block(x+k*2,z,1.17,.9,3.7)
  }
  label('FUEL   +   SERVICE',x,y+3.92,z+1.78,5.95,.72,0,'#9e352b')
 }
 const shadows=[];
 for(let i=0;i<1;i++){
  shadows.push(make(true));q.shadow=true;q.fog=false;face(0x919191,[-1,0,-1],[-1,0,1],[1,0,1],[1,0,-1])
 }
 const tilt=(x,z,yaw)=>atan2(surface(x+.64*sin(yaw),z+.64*cos(yaw))-surface(x-.64*sin(yaw),z-.64*cos(yaw)),1.28);
 function update(t,actor,camera,clock=990,day=1,control={}){
  control.checks=this.checks;
  this.peers=control.peers;this.police=[...(control.patrols||[]),control.officer].filter(Boolean);
  for(const building of destructibleBuildings)if(building.collapsedAt!==null){
   const amount=Math.min(1,Math.max(0,(t-building.collapsedAt)/1.4));
   const scale=1-.82*(amount*amount*(3-2*amount));
   building.batch.matrix.makeTranslation(0,building.y,0).multiply(new M().makeScale(1,scale,1)).multiply(new M().makeTranslation(0,-building.y,0))
  }
  extras.update(t,actor,camera,clock,day,control);
  for(const [i,parts] of policeBikes.entries()){
   const pt=this.checks?.[i];
   for(const q of parts)q.omit=!pt;
   if(!pt)continue;
   const x=pt.x+pt.tx*(pt.edge+.4),z=pt.z+pt.tz*(pt.edge+.4),yaw=pt.yaw+PI/2;
   parts[0].matrix.makeRotationY(yaw).setPosition(x,surface(x,z),z);
   for(const j of [1,2])parts[j].matrix.copy(parts[0].matrix).multiply(new M().makeTranslation(0,.337,j===1?-.703:.75));
   parts[3].matrix.copy(parts[0].matrix)
  }
  for(let f of animations)f(t);
  sky.matrix.makeTranslation(...camera.position.toArray());
  if(control)control.now=(this.epoch||0)+t*1000;
  premises.carry(fleet,t);premises.update(t,control,(this.epoch||0)+t*1000);customers.update(t,control,(this.epoch||0)+t*1000);helpers.update(t,control,(this.epoch||0)+t*1000);empire.update(t,control,(this.epoch||0)+t*1000);
  for(const v of fleet){
   const driver=v.driver!=null&&control.peers?.get(v.driver);
   const follow=driver?.riding&&driver.vehicle===v.num;
   let {x,z,yaw,spin,lean}=v;
   if(follow){x=driver.x;z=driver.z;yaw=driver.yaw-PI;lean=driver.bank;spin=driver.spin}
   // On the tow truck a vehicle rides at the height of the bed.
   const up=v.riding;if(up)({x,z,yaw}=up);
   const [shell,w1,w2,shadow]=vehicles[v.num],angle=up?0:tilt(x,z,yaw),y=up?up.y:surfaceAt(x,z);
   const lamp=vehicleLights[v.num];lamp.omit=!v.lights;lamp.matrix.makeRotationY(yaw+PI).setPosition(x,y,z);
   v.renderX=x;v.renderZ=z;v.renderYaw=yaw;
   if(v.kind!=='bike'){
    shell.omit=w1.omit=w2.omit=shadow.omit=true;
    (v.kind==='car'?extras.data.cars[v.num-16]:extras.data.threeWheelers[v.num-8]).body.lit=v.lights;
    if(v.kind==='car'){extras.data.cars[v.num-16].skin?.(v.preview??v.skin??0);extras.data.cars[v.num-16](true,x,z,yaw+PI);if(up)extras.data.cars[v.num-16].body.matrix.elements[13]=y}
    else{
     extras.data.threeWheelers[v.num-8](true,x,z,yaw+PI);if(up)extras.data.threeWheelers[v.num-8].body.matrix.elements[13]=y;
     extras.data.fares[v.num-8].forEach((q,j)=>{
      q.omit=j< v.passengers.length||j>=v.passengers.length+v.fares;
      if(!q.omit)q.matrix.makeRotationY(yaw+PI).multiply(new M().makeRotationX(angle)).setPosition(x,y,z)
     })
    }
    continue
   }
   shell.spin=spin;shell.lit=v.lights;
   shell.matrix.makeRotationFromEuler(new T.Euler(angle,yaw+PI,lean,'YXZ')).setPosition(x,y+.007,z);
   for(const [i,wheel] of [w1,w2].entries())wheel.matrix.copy(shell.matrix).multiply(new M().makeTranslation(0,.337,i?.75:-.703)).multiply(new M().makeRotationX(spin));
   shadow.matrix.makeRotationY(yaw).multiply(new M().makeRotationX(angle)).scale(new V(.81,1,1.81)).setPosition(x,y+.042,z)
  }
  vault.update(t,actor,camera,control);
  for(let i=0;i<9;i++){
   const actor=control.buyers?.[i],c=i===control.actor?.id?control:control.peers?.get(i);
   for(let j=0;j<3;j++){
    let prop=held[i][j];
    prop.omit=!actor||actor.hidden||!c||c.riding||c.action||(c.snack>t?j!==2:j===2||c.weapon!==j+1);
    if(!prop.omit){
     let point=actor.sides[0].hand.getWorldPosition(new V());
     if(j<2)vault.dress(prop,c===control?c.finish||0:rules.skins[c.finish]?c.finish:0);
     prop.matrix.makeRotationFromEuler(new T.Euler(j===2?0:-c.pitch,c.yaw,0,'YXZ')).setPosition(point);
     // The palm sits below the wrist joint, so bring the grip down to it.
     if(j<2)prop.matrix.multiply(settle)
    }
   }
  }

 }
 const roofed=(x,z)=>x>=-2.61&&x<2.68&&z>-3.24&&z<20.76||x>2.61&&x<4.02&&z>4.02&&z<5.48;
 function campusPoint(x,z){
  if(x> -115||x< -245||z> -195||z< -240)return null;
  const u=x> -180?z+219.642:-215.207-z,v=x> -180?x+169.377:-190.503-x;
  return abs(u)<17&&v>24&&v<48?{u,v}:null
 }
 function surfaceAt(x,z,level=0){
  const site=campusPoint(x,z);
  if(site){
   const {u,v}=site;
   if(abs(u-5.5)<1.06&&v>=38&&v<44.6)return 9.1+.175*(1+floor((v-38)/.3));
   if(level>12.4)return 12.955;
   return 9.1
  }
  if(bay.dock(x,z))return .194;
  if(x>2.676&&x<4.04&&z>=-1.34&&z<4.255)return min(3.25,.18*(floor((z+1.34)/.302)+1));
  if(level>2.9&&roofed(x,z))return 3.25;
  if(abs(x+9)<1&&z< -347.8&&z> -359.35)return .192;
  if((x+9)**2+(z+361)**2<144)return .076;
  if(abs(x-3.26)<.58&&abs(z-5.67)<.77)return .077;
  if(abs(x-197)<3.2&&abs(z-105)<2.68)return surface(197,105)+.225;
  if(abs(x+199)<3.2&&abs(z-162)<2.68)return surface(-199,162)+.225;
  return surface(x,z)
 }
 const outsideBounds=(x,z)=>x>414?x>2630||z< -215||z>145:abs(x)>414||abs(z)>414;
 // The world is built once. Index its static colliders so movement and camera
 // probes only visit nearby geometry, including objects crossing cell edges.
 const collisionCell=32, collisionGrid=new Map();
 function indexCollider(item,left,top,right,bottom,kind){
  for(let x=floor(left/collisionCell);x<=floor(right/collisionCell);x++)
   for(let z=floor(top/collisionCell);z<=floor(bottom/collisionCell);z++){
    const key=x+','+z;let cell=collisionGrid.get(key);
    if(!cell)collisionGrid.set(key,cell={blocks:[],trunks:[]});
    cell[kind].push(item)
   }
 }
 for(const b of blocks)indexCollider(b,b[0],b[1],b[2],b[3],'blocks');
 for(const a of trunks)indexCollider(a,a[0]-a[2],a[1]-a[2],a[0]+a[2],a[1]+a[2],'trunks');
 function can(x,z,r,oldY,cam=false){
  if(!cam&&bay.lagoon(x,z)<1.056&&!bay.dock(x,z))return false;
  if(!cam&&outsideBounds(x,z))return false;
  let y=surfaceAt(x,z,oldY);
  if(!cam&&((x+9)**2+(z+361)**2<11.78**2&&(abs(x+9)>.9||z< -359.24)))return false;
  if(!cam&&(y<water+.22||abs(y-oldY)>.482||r>.28&&(x<4.14&&x>2.64&&z>-1.54&&z<5.42||abs(x)<2.65+r&&z>0-r&&z<20.85+r)))return false;
  const pt=campusPoint(x,z);
  if(pt&&y>12.4){
   const {u,v}=pt;
   if(abs(u)>16.74||v<24.3||v>47.74||u>8.8&&abs(v-37)<.3||abs(u-9)<.28&&v>37&&(v<43||v>46))return false;
   if(abs(u+7.6)<6.93&&abs(v-44.8)<.84)return false;
   for(let col of [-13,-7,-1,10])for(let row of [27,32,37])if((row!==37||col!==10)&&abs(u-col)<1.81&&abs(v-row)<1.6)return false;
   return true
  }
  if(oldY>2.9&&roofed(x,z)&&!cam){
   if((x+1.6)**2+min((z-7)**2,(z-19)**2)<.95**2)return false;
   return true
  }
  for(let cx=floor((x-r)/collisionCell);cx<=floor((x+r)/collisionCell);cx++)for(let cz=floor((z-r)/collisionCell);cz<=floor((z+r)/collisionCell);cz++){
  const cell=collisionGrid.get(cx+','+cz);if(!cell)continue;
  for(let entry of cell.blocks){
   if(entry.open||entry.building&&entry.building.collapsedAt!==null)continue;
   const [l,a,h,b,H]=entry;
   if(x<l-r||x>h+r||z<a-r||z>b+r||cam&&oldY>H+surface(x,z)+.19)continue;
   if(hypot(x-min(h,max(l,x)),z-min(b,max(a,z)))<r)return false
  }
  for(let a of cell.trunks)if(abs(a[0]-x)<a[2]+r&&abs(a[1]-z)<a[2]+r&&hypot(x-a[0],z-a[1])<a[2]+r)return false;
  }
  return true
 }
 function district(x,z,level){
  if(vault.inside(x,z))return 'Temple · Storeroom';
  if(abs(x-49.62)<6.5&&z> -11.65&&z<5)return 'Temple · Shrine hall';
  if(abs(x-51.5)<5.84&&z< -11.65&&z> -26.5)return 'Temple · Stupa';
  if(hypot(x-2368,z+98)<11)return 'Palm City Hospital';
  if(hypot(x-2428,z+98)<11)return 'හෝමාගම පොලිසිය';
  if(hypot(x-2339,z+49.8)<5)return 'Palm City · Back lane';if(x>2330)return 'Palm City';
  if(x>=145&&x<354){
   const r=road(x,z);if(r?.index===12||r?.index===13)return r.index===12?'Road 1':'Road 2'
  }
  if(x>395)return 'West Road';
  for(let p of plan.plots)if(p.kind==='uni'&&abs(x-p.x)<p.w/2+7&&abs(z-p.z)<p.d/2){
   const t=p.rotation?1:-1,u=(z-p.z)*t,v=(x-p.x)*t+p.w/2;
   if(v>=24&&v<48&&abs(u)<17&&level>12.6)return u>9&&v>37?'Washrooms':p.name+' · Canteen';
   if(v>=24&&v<48&&abs(u)<17)return abs(u)<2.84?p.name+' · Main hall':v<36?u<0?'Lecture hall':t>0?'Circuits lab':'Computer lab':u<0?'Library':'Student lounge';
   return p.name
  }
  if(x< -175&&x> -187&&z< -185&&z> -247)return 'University Road';
  if(bay.bay(x,z))return 'Firefly Bay';
  if(level>3&&roofed(x,z))return 'Rooftop';
  if(z>284&&abs(x)<72)return 'Lantern Market';
  if(x>300&&abs(z+12)<68)return 'Palm Fair';
  if(x< -300&&abs(z+12)<68)return 'Hill Temple';
  if(z< -293&&abs(x+81)<54)return 'Beacon Bridge';
  if(z< -291&&abs(x)<64)return 'Lake Gardens';
  for(let shop of extras.data.shops)if(abs(x-shop.x)<shop.w/2&&abs(z-shop.z)<3.9)return shop.name;
  if(abs(z+18)<4.6)for(let [sx,w,title] of stores)if(abs(x-sx)<w/2+.2)return title;
  if(abs(z+12)<7&&abs(x)>26&&abs(x)<68)return 'Village Road';
  if(abs(z+12)<5.1&&abs(x)<40)return 'Main Road';
  if(abs(x)<12&&z>-8&&z<32)return x<5.1?'Boarding lane':'Sub Road';
  if(hypot(x-FX,z-FZ)<31)return 'River Falls';
  if(river(x,z)<16)return road(x,z)?'River Bridge':'Riverbank';
  if(x>162&&z>36)return 'Sunset Peak';
  if(z< -136&&x<79&&x>-77)return 'Wind Ridge';
  if(x< -138&&z>90)return 'Mist Pass';
  if(z>65)return 'Tea Hills';
  return 'Palm Valley'
 }
 const beacon=make(true);
 box(0x172e5a,0,.96,-.55,.62,.34,.35);box(0xf2eee0,0,1.06,-.55,.65,.08,.38);
 for(const s of [-1,1])ball(s>0?0x288bff:0xff4433,s*.23,1.2,-.55,.073);
 beacon.omit=true;beacon.shift=[0,-.16,.06];
 const vehicleLights=fleet.map(v=>{
  const lamp=make(true);lamp.omit=true;
  lamp.glow=lamp.swap=true;
  if(v.kind!=='bike')for(const side of [-1,1])ball(0xffed9a,side*(v.kind==='car'?.63:.45),.77,v.kind==='car'?2.1:1.29,.18,.1,.063);
  else ball(0xffed9a,0,.91,.94,.16,.16,.08);
  return lamp
 });
 // Join the many small ground and street batches into larger ones: the same shapes
 // in far fewer draw calls. Batches that were never used go away altogether.
 {
  const joined=new Map(),reach=r=>[70,105,140,205].find(v=>r<=v)??r;
  for(const b of list){
   if(!b.tiled||!b.idx.length||b.texture||b.swap||b.building||b.dynamic)continue;
   const [x,z]=b.tiled,k=[floor(x/60),floor(z/60),reach(b.range),b.ground,b.paving,b.simple,b.glow,b.close,b.shadow,b.gloss,b.fog].join(),to=joined.get(k);
   if(!to){joined.set(k,b);b.range=reach(b.range);continue}
   (to.parts??=[to]).push(b);b.gone=true
  }
  // An empty batch may still mark where a modelled building stands.
  const kept=list.filter(b=>!b.gone&&(b.idx.length||b.dynamic||b.look||b.frame));list.length=0;for(const b of kept)list.push(b)
 }
 for(let b of list){
  const all=(Type,key)=>{
   if(!b.parts)return Type.from(b[key]);
   const out=new Type(b.parts.reduce((n,p)=>n+p[key].length,0));let at=0,base=0;
   for(const p of b.parts){const from=p[key];if(key==='idx'){for(let i=0;i<from.length;i++)out[at+i]=from[i]+base;base+=p.corners}else out.set(from,at);at+=from.length}
   return out
  };
  for(const p of b.parts||[])p.corners=p.xyz.length/3;
  const made={idx:all(Uint32Array,'idx'),xyz:all(Float32Array,'xyz'),colors:all(Uint8Array,'colors'),uv:all(Float32Array,'uv'),norm:all(Int8Array,'norm'),kind:all(Uint8Array,'kind')};
  Object.assign(b,made);b.parts=null;
  b.sphere=new T.Sphere();new T.Box3().setFromArray(b.xyz).getBoundingSphere(b.sphere)
 }
 // Shared roadsters use one geometry with individual paint and world transforms.
 const clonePart=b=>{const c={...b,matrix:new M(),omit:false};list.push(c);return c};
 const originalPaint=frame.colors;
 const vehicles=fleet.map((v,i)=>{
  const out=[frame,...wheels,shadows[0]].map(b=>i?clonePart(b):b);
  out[0].tint=v.color;
  const paint=out[0].colors=originalPaint.slice();
  for(let k=0;k<paint.length;k+=3){
   let light=paint[k]/227;
   if(paint[k]>paint[k+1]*2.9&&paint[k+2]<paint[k+1]&&paint[k+2]>paint[k+1]*.54){
    for(let j=0;j<3;j++)paint[k+j]=min(255,((v.color>>(16-8*j))&255)*light)
   }
  }
  return out
 });
 const policeBikes=Array.from({length:8},()=>[vehicles[1][0],...wheels,beacon].map(clonePart));
 const replicas=Array.from({length:8},()=>Object.values(extras.data.gear).map(clonePart));
 for(const parts of replicas)for(const part of parts)part.omit=true;
 function remoteModels(peers){
  const drivers=Array.from(peers.values()),keys=Object.keys(extras.data.gear);
  replicas.forEach((group,j)=>group.forEach((part,k)=>{
   const c=drivers[j];part.omit=!c||c.action!==keys[k];
   if(!part.omit)part.matrix.makeRotationY(c.yaw).setPosition(c.x,c.altitude,c.z)
  }))
 }
 // Keep loose grass off roads, buildings, paving and the water's edge.
 const plazas=[[5,338,36],[0,-342,38],[352,-12,37],[-345,-12,37]];
 function turf(x,z){
  if(x>2325||max(abs(x)*(x<0?1:0),abs(z))>414||roofed(x,z)||vault.inside(x,z)||showroom.inside(x,z)||premises.inside(x,z)||empire.inside(x,z)||abs(x)<3.4&&z>-8.6&&z<21.6||plan.reserve(x,z)||bay.bay(x,z)||river(x,z)<13||road(x,z,.62)||plazas.some(a=>hypot(x-a[0],z-a[1])<a[2]))return null;
  const y=floorY(x,z),c=gColor(x,z,y);
  if((c>>8&255)-(c>>16)<6||collisionGrid.get(floor(x/collisionCell)+','+floor(z/collisionCell))?.blocks.some(b=>x>b[0]-.12&&x<b[2]+.12&&z>b[1]-.12&&z<b[3]+.12))return null;
  return y
 }
 return {vault,showroom,premises,customers,helpers,empire,scenery,greenery,turf,remoteModels,dogs,dealer,fleet,plan,outsideBounds,bay,list,sky,bike,can,tilt,update,surfaceAt,road,district,east,west,stores,routes,land,destructibleBuildings,...extras.data}
}
if(typeof module!=='undefined')module.exports=valley;

// Cartography uses the actual road samples and river functions.
function valleyMap(g,land,p,yaw,near,mini,riding,west=false){
 const {sin,cos,PI}=Math;
 const size=g.canvas.width,k=mini?size/(riding?112:68):size/(near?118:west?414:872);
 const X=x=>size/2-(x-(mini?p.x:near?1:west?2470:0))*k,Z=z=>size/2-(z-(mini?p.z:near?-3:west?3:0))*k;
 function label(str,x,y,sz=22,c='#233e3a'){
  g.fillStyle=c;g.font='700 '+sz+'px Trebuchet MS, Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y)
 }
 function circle(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*PI);g.fill()}
 function path(arr,w,c){
  g.lineJoin='round';g.lineCap='round';g.strokeStyle=c;g.lineWidth=w;g.beginPath();
  for(let a of arr)g.lineTo(X(a.x),Z(a.z));g.stroke()
 }
 g.fillStyle=near?'#bad199':'#a3c989';g.fillRect(0,0,size,size);
 if(!mini)for(let i=0;i<420;i++){
  let x=sin(i*47.71)*414,z=cos(i*16.39)*414;
  if(near){x*=.125;z*=.125}else if(west){x=x*.5+2470;z*=.48}
  circle(X(x),Z(z),near?11:land.land(x,z)*2+12,i%2?'#4a95751e':'#f3f1a01f')
 }
 for(let f of [land.east,land.west]){
  let pts=[];for(let z=-454;z<=454;z+=4)pts.push({x:f(z),z});
  path(pts,k*19,'#f1ddb0');path(pts,k*16,'#489ca9');path(pts,k*11,'#68c7d1')
 }
 for(let pass=0;pass<2;pass++)for(let [i,a] of land.routes.entries()){
  let w=land.plan.width(i)*k;
  path(a,w+(pass?0:mini?1:4),pass?i===1?'#eec57f':'#fff8dc':'#779677')
 }
 g.fillStyle='#42a7ad';g.beginPath();g.ellipse(X(334),Z(261),26*k,16*k,0,0,Math.PI*2);g.fill();
 function build(x,z,w,d,c){
  g.fillStyle='#42564934';g.fillRect(X(x+w/2)+3,Z(z+d/2)+6,w*k,d*k);
  g.fillStyle=c;g.fillRect(X(x+w/2),Z(z+d/2),w*k,d*k)
 }
 build(0,8.72,5.34,24.18,'#916baf');build(17,5,9.8,14.4,'#547d62');
 const colors={uni:'#79588e',house:'#ba8362',park:'#5ca258',bus:'#535e61',stupa:'#f8eecf',temple:'#ed9d46',grocer:'#39916d',market:'#40946a',books:'#5289b8',eat:'#db6953',saloon:'#376880',school:'#6785a5',tower:'#70888b'};
 for(let b of land.plan.plots.concat(land.city)){
  if(X(b.x)<-100||X(b.x)>size+100||Z(b.z)<-100||Z(b.z)>size+100)continue;
  build(b.x,b.z,b.w,b.d,colors[b.kind]||'#b58256');
  if(b.kind==='uni')build(b.x+(b.rotation?-1:1)*b.w/2,b.z,4,7,'#ffde87')
 }
 for(let shop of land.shops)if(shop.extra)build(shop.x,shop.z,shop.w,6.5,"#"+shop.color.toString(16).padStart(6,"0"));
 if(!mini){
  if(near){
   label('House',X(17),Z(5),17,'white');
   g.save();g.translate(X(0),Z(10));g.rotate(-PI/2);label('Boarding',0,0,20,'white');
   label('Sub Road',0,-6.5*k,16);g.restore();label('M A I N   R O A D',X(-10),Z(-12),18);
   for(let {x,z,name} of land.plan.plots)if(Math.abs(x)<57&&z< -15&&z>-50){
    let words=name==='Temple'?['Stupa']:name.split(' ');words.forEach((a,i)=>label(a,X(x),Z(z-5.1)+i*13,12,'#182939'))
   }
   label('Temple hall',X(49.62),Z(5.72),14);
  }else if(west){
   for(let b of land.city)if(b.kind!=='tower'){
    g.fillStyle='#ffffe9';g.fillRect(X(b.x)-62,Z(b.z-10)-13,124,26);
    label(b.name,X(b.x),Z(b.z-10),17)
   }
   label('P A L M   C I T Y',X(2470),Z(76),28);
   label('Valley  →',X(2298),Z(-30),18);
  }else{
   for(let [x,z,n] of [[-147,-263,'Japura Tech'],[-235,-178,'NSBM'],[-178,-101,'Kiri Kade'],[128,-298,'Thattayage Kade'],[366,-83,'←  Palm City'],[211,0,'Road 1'],[225,-105,'Road 2']]){
    label(n,X(x),Z(z),20,'#443452')
   }
   for(let [x,z,title] of [[336,234,'Firefly Bay'],[0,8,'Boarding'],[-83,-12,'River Falls'],[0,-184,'Wind Ridge'],[210,94,'Sunset Peak'],[-206,175,'Mist Pass'],[-6,132,'Tea Hills'],[114,-12,'West Bridge'],[5,338,'Lantern Market'],[352,-12,'Palm Fair'],[-345,-12,'Hill Temple'],[0,-342,'Lake Gardens'],[-91,-340,'Beacon']]){
    circle(X(x),Z(z),9,'#315752');circle(X(x),Z(z),5,'#ffdd85');
    label(title,X(x),Z(z)+(title==='Beacon'?30:-23),23)
   }
  }
 }
 {
  for(let a of land.crowd)if(!a.dead)circle(X(a.x),Z(a.z),mini?4.6:near?4:2,'#284949');
  for(const q of land.peers?.values()||[])circle(X(q.x),Z(q.z),mini?8:6,'#9b3585');
  for(const dog of land.dogs)if(near||mini)circle(X(dog.x),Z(dog.z),4,'#b4723a');
  for(let a of land.locals||[])if(a.zone===7&&!a.pose.player)circle(X(a.pose.x),Z(a.pose.z),7,'#ab4c87')
 }
 if(land.focus&&(!near||mini||Math.hypot(land.focus.x,land.focus.z)<55)){
  if(land.guidance?.length>1)path(land.guidance,mini?6:5,'#17726c');
  const x=X(land.focus.x),z=Z(land.focus.z),a=Math.atan2(z-size/2,x-size/2),r=Math.min(size*.42,Math.hypot(x-size/2,z-size/2));
  const u=mini?size/2+r*cos(a):x,v=mini?size/2+r*sin(a):z;
  circle(u,v,mini?13:18,'#183143');circle(u,v,mini?8:12,'#66ffc9');
  if(!mini)label(land.focus.name,u,v+34,21,'#192f3a')
 }
 if(land.delivery){
  const d=land.delivery,x=X(d.x),z=Z(d.z),a=Math.atan2(z-size/2,x-size/2),dist=Math.min(size*.436,Math.hypot(x-size/2,z-size/2));
  const xx=mini?size/2+dist*cos(a):x,zz=mini?size/2+dist*sin(a):z;
  circle(xx,zz,mini?10:16,'#422936');circle(xx,zz,mini?7:11,'#ffca3d');
  if(!mini)label(d.name,xx,zz-25,22,'#582745')
 }
 const mark=(x,z)=>{circle(X(x),Z(z),mini?11:14,'#412f42');circle(X(x),Z(z),mini?7:9,'#f47359')};
 for(const car of land.trafficVehicles)if(car.ready)circle(X(car.x),Z(car.z),mini?5:near?5:3,'#3573a5');
 for(const b of land.fleet)mark(b.renderX??b.x,b.renderZ??b.z);
 for(const a of land.police||[])if(a.ready)circle(X(a.x),Z(a.z),mini?6:4,'#1b3566');
 const poi=(x,z,s,c)=>{circle(X(x),Z(z),mini?10:12,c);label(s,X(x),Z(z)+5,mini?13:16,'white')};
 for(const q of land.checks||[])poi(q.x,q.z,'P','#142e66');
 for(const [x,z] of valleyRules.pumps)poi(x,z,'F','#147467');
 for(const s of valleyRules.stops)poi(s.x,s.z,'T','#b4690c');
 poi(land.dealer.x,land.dealer.z,'V','#4a316a');poi(36.2,-27,'S','#8a1c22');poi(...valleyRules.workshop.door,'W','#7a5a12');poi(2453,-99,'Y','#142e66');
 const L=valleyRules.big;poi(L.laundry.x,L.laundry.z,'L','#1d6f78');poi(L.store.x,L.store.z,'H','#4b4f55');
 if(!mini){if(west)label('Warehouse',X(L.store.x),Z(L.store.z)+24,15);else if(near)label('Laundry',X(L.laundry.x),Z(L.laundry.z)+22,13)}
 const b=land.big;if(b)for(const [i,q] of L.corners.entries()){const own=b.corners.some(k=>k.id===i),hot=b.contest?.id===i;if(b.debt>0||own)poi(q.x,q.z,hot?'!':own?'★':'M',hot?'#d0342c':own?'#2f8f4e':'#5b2330')}
 for(const [name,x,z] of land.dealers||[])poi(x,z,'D','#7b3f98');
 // Customers who are waiting for an order, or soon will be.
 for(const o of land.orders||[]){const [name,x,z]=valleyRules.places[o.place];poi(x,z,'C','#0f7a5c');if(!mini&&(near||west||Math.hypot(x,z)>70))label(valleyRules.customers[o.who].name,X(x),Z(z)-20,16)}
 if(near&&!mini){label('Valley Motors',X(30),Z(-2),15);label('Valley Supercars',X(36),Z(-34),15)}
 const goal=land.trip||land.destination;
 if(goal){
  const x=X(goal.x)-size/2,z=Z(goal.z)-size/2,f=mini?Math.min(1,size*.42/(Math.hypot(x,z)||1)):1;
  const u=size/2+x*f,v=size/2+z*f;
  circle(u,v,mini?12:16,'#162f45');circle(u,v,mini?8:11,'#7dffd4');
  if(!mini)label(goal.name,u,v-25,18,'#213843')
 }
 if(west&&!mini){
  label('Gunarathna Stores',X(2339),Z(-49)-20,16,'#462637');
  for(const [x,c] of [[2368,'#c83243'],[2428,'#173d76']]){circle(X(x),Z(-98),11,c);label(x===2368?'+':'P',X(x),Z(-98)+5,15,'#fff')}
 }
 g.save();g.translate(X(p.x),Z(p.z));g.rotate(PI-yaw);g.fillStyle='#ffcf62';g.strokeStyle='#302b37';g.lineWidth=mini?3:4;g.beginPath();
 g.moveTo(0,-20);g.lineTo(13,14);g.lineTo(0,9);g.lineTo(-13,14);g.closePath();g.fill();g.stroke();g.restore();
 if(west&&!mini){
  g.fillStyle='#203e3c';g.fillRect(0,0,size,209);
  const U=x=>size-65-x*(size-135)/2580,V=z=>115-z*.34;
  g.beginPath();for(let i of [12,14])for(let a of land.routes[i]){
   g.lineTo(U(a.x),V(a.z))
  }
  g.strokeStyle='#ffe9b8';g.lineWidth=7;g.stroke();
  g.beginPath();g.moveTo(U(147),V(1));g.lineTo(U(0),V(-12));g.stroke();
  label('WEST ROAD    /    2.46 KM TO THE CITY',size/2,39,22,'#fff9e2');
  for(let [x,z,n] of [[2400,-42,'Palm City'],[353,-58,'Palm Fair'],[0,-12,'Home']]){
   circle(U(x),V(z),11,'#fab65a');label(n,U(x),V(z)+(x===0?-32:36),17,'#ffefd1')
  }
  if(p.x>=0&&p.x<2630&&Math.abs(p.z)<220){
   circle(U(p.x),V(p.z),13,'#102f31');circle(U(p.x),V(p.z),9,'#6ff1d0')
  }
 }
 const x=mini?size/2:size-46,y=mini?29:47;
 circle(x,y,mini?18:24,'#283a3e');label('N',x,y,mini?22:26,'#fff9d7')
}
