'use strict';
// Where traffic and people go. Roads become a network of junctions, and every
// car, patrol and walker makes real trips across it instead of pacing one road.
const valleyJourneys=(()=>{
 const {hypot,abs,min,max,sin,cos,atan2,PI,sqrt,floor,ceil}=Math;
 const bend=(a,b)=>atan2(sin(b-a),cos(b-a));
 // A small heap for shortest paths.
 function heap(){
  const a=[];
  return {get size(){return a.length},
   push(k,v){let i=a.length;a.push([k,v]);while(i){const p=(i-1)>>1;if(a[p][0]<=k)break;a[i]=a[p];i=p}a[i]=[k,v]},
   pop(){const top=a[0],end=a.pop();if(a.length){let i=0;for(;;){let c=2*i+1;if(c>=a.length)break;if(c+1<a.length&&a[c+1][0]<a[c][0])c++;if(a[c][0]>=end[0])break;a[i]=a[c];i=c}a[i]=end}return top}}
 }
 // Seeded numbers, so patrols follow the same rounds on every screen.
 const seeded=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};

 function roads(routes,width,skip=i=>width(i)<3||routes[i].length<30){
  const nodes=[],lines=routes.map((r,i)=>{
   if(skip(i))return null;
   const at=[0];for(let k=1;k<r.length;k++)at.push(at[k-1]+hypot(r[k].x-r[k-1].x,r[k].z-r[k-1].z));
   const X=r.map(p=>p.x),Z=r.map(p=>p.z);
   return {r,at,len:at.at(-1),marks:[],i,box:[min(...X),min(...Z),max(...X),max(...Z)]}
  });
  const mark=(line,k,x,z)=>line.marks.push({s:line.at[k],x,z});
  for(const a of lines)for(const b of lines){
   if(!a||!b||a.i>=b.i)continue;
   // Every place the two roads touch, once per touch.
   let run=null;
   const close=()=>{if(run){const {i,j}=run,x=(a.r[i].x+b.r[j].x)/2,z=(a.r[i].z+b.r[j].z)/2;mark(a,i,x,z);mark(b,j,x,z)}run=null};
   if(a.box[0]>b.box[2]+3||b.box[0]>a.box[2]+3||a.box[1]>b.box[3]+3||b.box[1]>a.box[3]+3)continue;
   for(let j=0;j<b.r.length;j++){
    if(b.r[j].x<a.box[0]-3||b.r[j].x>a.box[2]+3||b.r[j].z<a.box[1]-3||b.r[j].z>a.box[3]+3){close();continue}
    let best=2.6,i=-1;
    for(let k=0;k<a.r.length;k++){const dx=a.r[k].x-b.r[j].x;if(abs(dx)>=best)continue;const d=hypot(dx,a.r[k].z-b.r[j].z);if(d<best){best=d;i=k}}
    if(i<0)close();else if(!run||best<run.d)run={i,j,d:best}
   }
   close()
  }
  // Junctions a few metres apart act as one.
  const join=m=>{
   let n=nodes.find(n=>n.spots.some(q=>hypot(q.x-m.x,q.z-m.z)<9));
   if(!n)nodes.push(n={id:nodes.length,spots:[],out:[],in:[],active:[],wide:0});
   n.spots.push(m);m.node=n
  };
  const all=lines.flatMap(l=>l?l.marks:[]).sort((p,q)=>p.x-q.x||p.z-q.z);for(const m of all)join(m);
  let edges=[];
  for(const l of lines){
   if(!l)continue;l.marks.sort((p,q)=>p.s-q.s);
   for(let k=1;k<l.marks.length;k++){
    const p=l.marks[k-1],q=l.marks[k];if(p.node===q.node&&q.s-p.s<40)continue;
    edges.push({a:p.node,b:q.node,s0:p.s,s1:q.s,line:l,w:width(l.i),route:l.i})
   }
  }
  // Where two roads run together, keep one of them.
  edges=edges.filter((e,i)=>e.s1-e.s0>35||!edges.some((f,j)=>j<i&&f.s1-f.s0<35&&(f.a===e.a&&f.b===e.b||f.a===e.b&&f.b===e.a)));
  // Leave out stubs that go nowhere.
  for(let again=true;again;){
   again=false;
   for(const n of nodes){const mine=edges.filter(e=>e.a===n||e.b===n);if(mine.length===1){edges=edges.filter(e=>e!==mine[0]);again=true}}
  }
  // A junction left with one road running straight through is not a junction.
  for(const n of nodes){
   const mine=edges.filter(e=>e.a===n||e.b===n);if(mine.length!==2||mine[0].line!==mine[1].line)continue;
   const [p,q]=mine.sort((e,f)=>e.s0-f.s0);if(p.b!==n||q.a!==n||p.a===q.b)continue;
   edges=edges.filter(e=>e!==q);p.b=q.b;p.s1=q.s1
  }
  for(const e of edges)for(const n of [e.a,e.b])n.wide=max(n.wide,e.w);
  for(const n of nodes){n.x=n.spots.reduce((s,q)=>s+q.x,0)/n.spots.length;n.z=n.spots.reduce((s,q)=>s+q.z,0)/n.spots.length}
  const point=(l,s)=>{
   let lo=0,hi=l.at.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(l.at[m]<=s)lo=m;else hi=m}
   const f=(s-l.at[lo])/max(1e-6,l.at[hi]-l.at[lo]),a=l.r[lo],b=l.r[hi],ta=atan2(-a.tz,a.tx),tb=atan2(-b.tz,b.tx);
   return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,h:ta+bend(ta,tb)*f}
  };
  // Tangents are stored as the road's side vector; recover the heading once.
  for(const l of lines)if(l){const a=l.r[0],b=l.r[1];l.flip=cos(bend(point(l,0).h,atan2(b.x-a.x,b.z-a.z)))<0?PI:0}
  const centre=(e,s)=>{const p=point(e.line,s);p.h+=e.line.flip;return p};
  // Drive on the left. Each lane stops short of the junctions at its ends.
  const measure=q=>{
   q.at=[0];for(let i=1;i<q.pts.length;i++)q.at.push(q.at[i-1]+hypot(q.pts[i].x-q.pts[i-1].x,q.pts[i].z-q.pts[i-1].z));q.len=q.at.at(-1);
   // How fast each bend can be taken.
   for(let i=0;i<q.pts.length;i++){const a=q.pts[max(0,i-2)],b=q.pts[min(q.pts.length-1,i+2)],d=q.at[min(q.pts.length-1,i+2)]-q.at[max(0,i-2)];q.pts[i].v=max(3.4,sqrt(2.6/max(.0012,abs(bend(a.h,b.h))/max(.5,d))))}
   return q
  };
  const lanes=[];
  for(const e of edges){
   const L=e.s1-e.s0,cut=n=>min(max(5.6,n.wide/2+3.4),(L-2)/2),t0=cut(e.a),t1=cut(e.b);
   for(const way of [1,-1]){
    const from=way>0?e.a:e.b,to=way>0?e.b:e.a,step=e.w>8&&L>400?3.4:1.5,n=max(1,ceil((L-t0-t1)/step)),pts=[];
    for(let k=0;k<=n;k++){
     const s=e.s0+t0+(L-t0-t1)*(way>0?k/n:1-k/n),p=centre(e,s),h=p.h+(way>0?0:PI),side=e.w*.225;
     pts.push({x:p.x+side*cos(h),z:p.z-side*sin(h),h})
    }
    const lane=measure({id:lanes.length,edge:e,way,from,to,pts,w:e.w,turns:new Map()});lanes.push(lane);from.out.push(lane);to.in.push(lane)
   }
  }
  for(let i=0;i<lanes.length;i+=2){lanes[i].back=lanes[i+1];lanes[i+1].back=lanes[i]}
  // The curve through a junction from one lane into another.
  function turn(a,b){
   let q=a.turns.get(b);if(q)return q;
   const p=a.pts.at(-1),r=b.pts[0],d=hypot(r.x-p.x,r.z-p.z),angle=abs(bend(p.h,r.h)),k=d*(.36+.12*min(1,angle/PI)),pts=[],n=max(4,ceil(d/1.1));
   const x1=p.x+k*sin(p.h),z1=p.z+k*cos(p.h),x2=r.x-k*sin(r.h),z2=r.z-k*cos(r.h);
   for(let i=0;i<=n;i++){
    const t=i/n,u=1-t,w0=u*u*u,w1=3*u*u*t,w2=3*u*t*t,w3=t*t*t,dx=3*u*u*(x1-p.x)+6*u*t*(x2-x1)+3*t*t*(r.x-x2),dz=3*u*u*(z1-p.z)+6*u*t*(z2-z1)+3*t*t*(r.z-z2);
    pts.push({x:w0*p.x+w1*x1+w2*x2+w3*r.x,z:w0*p.z+w1*z1+w2*z2+w3*r.z,h:hypot(dx,dz)<1e-4?p.h:atan2(dx,dz)})
   }
   q=measure({pts,node:a.to,from:a,to:b,angle,clash:new Map()});a.turns.set(b,q);return q
  }
  function clash(p,q){
   if(p===q||p.from===q.from)return false;
   let hit=p.clash.get(q);
   if(hit===undefined){hit=p.pts.some(a=>q.pts.some(b=>hypot(a.x-b.x,a.z-b.z)<2.5));p.clash.set(q,hit);q.clash.set(p,hit)}
   return hit
  }
  // Tight switchbacks are only taken when a junction offers nothing else.
  const choices=(lane,narrow)=>{
   const can=lane.to.out.filter(b=>b!==lane.back&&(narrow||b.w>5)),easy=can.filter(b=>abs(bend(lane.pts.at(-1).h,b.pts[0].h))<2.25);
   return easy.length?easy:can
  };
  // Shortest way from the end of a lane to a junction, as a list of lanes.
  function plan(start,goal,narrow,random){
   const best=new Map([[start,0]]),came=new Map(),open=heap(),jitter=new Map();open.push(0,start);
   while(open.size){
    const [c,l]=open.pop();if(c>best.get(l)+1e-9)continue;
    if(l.to===goal&&l!==start){const out=[];for(let q=l;q!==start;q=came.get(q))out.unshift(q);return out}
    for(const b of choices(l,narrow)){
     if(!jitter.has(b))jitter.set(b,.75+.7*random());
     const d=c+b.len*jitter.get(b)+4+7*abs(bend(l.pts.at(-1).h,b.pts[0].h));
     if(d<(best.get(b)??Infinity)){best.set(b,d);came.set(b,l);open.push(d,b)}
    }
   }
   return null
  }
  const along=(q,s)=>{
   let lo=0,hi=q.at.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(q.at[m]<=s)lo=m;else hi=m}
   const f=max(0,min(1,(s-q.at[lo])/max(1e-6,q.at[hi]-q.at[lo]))),a=q.pts[lo],b=q.pts[hi];
   return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,h:a.h+bend(a.h,b.h)*f,v:min(a.v,b.v)}
  };
  function nearest(x,z,h,narrow=true){
   let best=null,score=Infinity;
   for(const l of lanes)if(narrow||l.w>5)for(let i=0;i<l.pts.length;i++){
    const p=l.pts[i],dx=abs(p.x-x);if(dx>score)continue;
    const d=hypot(dx,p.z-z)+(h===undefined?0:4*(1-cos(p.h-h)));if(d<score){score=d;best={lane:l,s:l.at[i]}}
   }
   return best
  }
  const far=n=>n.x>1800;
  // Somewhere worth driving to: usually across this area, sometimes to the other.
  function destination(here,narrow,random){
   const open=nodes.filter(n=>n!==here&&n.in.some(l=>narrow||l.w>5)),cross=random()<(far(here)?.16:.1);
   const pool=open.filter(n=>far(n)!==far(here)===cross),away=pool.filter(n=>cross||hypot(n.x-here.x,n.z-here.z)>(far(here)?90:170));
   const list=away.length?away:pool.length?pool:open;return list[floor(random()*list.length)]
  }
  // A long closed round for a patrol. The same seed gives the same round.
  function round(x,z,seed,length=2600){
   const random=seeded(seed),first=nearest(x,z,undefined,false).lane,parts=[];let lane=first,total=0;const used=new Map();
   const add=b=>{const t=turn(lane,b);parts.push(t,b);total+=t.len+b.len;lane=b};
   while(total<length){
    const next=choices(lane,false).filter(b=>far(b.to)===far(first.to)),list=next.length?next:choices(lane,false);
    list.sort((a,b)=>(used.get(a.edge)||0)-(used.get(b.edge)||0)||a.id-b.id);const few=used.get(list[0].edge)||0,fresh=list.filter(b=>(used.get(b.edge)||0)===few);
    const b=fresh[floor(random()*fresh.length)];used.set(b.edge,few+1);add(b)
   }
   for(const b of plan(lane,first.from,false,seeded(seed+1))||[])add(b);
   if(lane!==first)add(first);
   const start=[0];for(const p of parts)start.push(start.at(-1)+p.len);const len=start.at(-1);
   return {len,at(d){d=((d%len)+len)%len;let i=0;while(i<parts.length-1&&start[i+1]<=d)i++;return along(parts[i],d-start[i])}}
  }
  return {nodes,edges,lanes,turn,clash,choices,plan,along,nearest,destination,round,centre}
 }

 // ---- Cars -------------------------------------------------------------------
 // One driver per car. step() moves it and returns the pose; the caller draws.
 function driver(net,vehicle,kind,cars,{road,can,surface,random}){
  const narrow=kind===4,pace=[8.6,7.2,7,8,7.1][kind]*(.92+.16*random()),fast=[16.5,14,13,15,11][kind]*(.94+.12*random());
  let trip=[],segs=[],s=0,speed=0,offset=0,drift=0,wait=0,passing=null,seen=null,stuck=0,asked=0,limit=Infinity,held=null,think=.1*random();
  const me={vehicle,get segs(){return segs},get s(){return s},get speed(){return speed}};cars.push(me);
  const cruise=q=>(q.w>8?fast:pace);
  function leave(){for(const n of net.nodes){const i=n.active.findIndex(a=>a.me===me);if(i>=0)n.active.splice(i,1)}}
  function start(lane,at){leave();segs=[lane];s=min(at,max(0,lane.len-.5));trip=[];speed=pace*.6;offset=drift=0;limit=Infinity;think=0;wait=0;passing=null;asked=0}
  function extend(){
   let ahead=-s;for(const q of segs)ahead+=q.len;
   while(ahead<75){
    const last=segs.at(-1);
    if(!trip.length)trip=net.plan(last,net.destination(last.to,narrow,random),narrow,random)||[net.choices(last,narrow)[0]||last.back];
    const b=trip.shift(),t=net.turn(last,b);segs.push(t,b);ahead+=t.len+b.len
   }
  }
  const look=d=>{let i=0,q=s+d;while(i<segs.length-1&&q>segs[i].len){q-=segs[i].len;i++}return net.along(segs[i],max(0,q))};
  const shifted=(p,o)=>({x:p.x+o*cos(p.h),z:p.z-o*sin(p.h),h:p.h,v:p.v});
  const size=o=>o.kind==='car'?.99:o.kind==='tuk'?.67:o.kind==='bike'?.41:o.riding?.7:.35;
  return Object.assign(me,{
   place(x,z,h){
    const at=net.nearest(x,z,h,narrow),p=net.along(at.lane,at.s);let best=hypot(p.x-x,p.z-z)+4*(1-cos(p.h-h)),mid=null;
    // It may be half way through a junction.
    if(best>1.6)for(const n of net.nodes)if(hypot(n.x-x,n.z-z)<22)for(const a of n.in)for(const b of net.choices(a,narrow)){
     const q=net.turn(a,b);for(let i=0;i<q.pts.length;i++){const d=hypot(q.pts[i].x-x,q.pts[i].z-z)+4*(1-cos(q.pts[i].h-h));if(d<best){best=d;mid=[q,b,q.at[i]]}}
    }
    start(at.lane,at.s);if(mid){segs=[mid[0],mid[1]];s=mid[2];mid[0].node.active.push({me,turn:mid[0]})}
   },
   forget(){if(segs.length){leave();segs=[]}},
   step(dt,obstacles,halted,now){
    if(!segs.length||seen&&hypot(vehicle.x-seen.x,vehicle.z-seen.z)>.6)me.place(vehicle.x,vehicle.z,vehicle.yaw);
    extend();
    const half=vehicle.length/2,brake=3.2,stop=speed*speed/(2*brake),reach=min(60,stop+9);
    const here=net.along(segs[0],s);
    const upto=(gap,v=0)=>{limit=min(limit,sqrt(max(0,v*v+2*brake*max(0,gap))))};
    // Drivers look around about ten times a second and keep moving in between.
    think-=dt;if(halted){limit=0;held=null;me.want=null}
    else if(think<=0||limit===0&&speed>0){
     think=.09+.02*random();limit=Infinity;held=null;me.want=null;
     // Ease off for bends, then for junctions that someone else is using.
     let d=-s;
     for(let i=0;i<segs.length&&d<reach+4;i++){
      const q=segs[i],w=q.w?cruise(q):min(pace,q.angle>.5?4.6:pace);
      for(let k=0;k<q.pts.length;k++){const g=d+q.at[k];if(g<-1)continue;if(g>reach)break;upto(max(0,g),min(w,q.pts[k].v))}
      if(q.node&&d>=0&&!q.node.active.some(a=>a.me===me)){
       if(d-half<stop+7){
        const n=q.node,b=q.to;asked=asked||now;
        // Never enter unless the road beyond has room to leave the junction clear.
        const full=cars.some(c=>c!==me&&c.speed<1.6&&c.segs[0]===b&&c.s-c.vehicle.length/2<vehicle.length+2.5);
        const busy=n.active.some(a=>net.clash(a.turn,q));
        const before=cars.some(c=>c!==me&&c.want?.turn&&c.want.turn.node===n&&!c.want.full&&c.want.since<asked-3&&net.clash(c.want.turn,q));
        me.want={turn:q,since:asked,full};
        if(full||busy||before)upto(d-half-.7);else{n.active.push({me,turn:q});asked=0;me.want=null}
       }
       if(!q.node.active.some(a=>a.me===me)){upto(d-half-.7);break}
      }
      d+=q.len
     }
     // Follow the car in front along the road I am about to take.
     const near=cars.filter(c=>c!==me&&c.vehicle.ready&&hypot(c.vehicle.x-here.x,c.vehicle.z-here.z)<reach+half+6);
     if(near.length)search:for(let g=half*.6;g<reach+half;g+=1.1){
      const p=shifted(look(g),offset);
      for(const c of near){
       const o=c.vehicle,dx=o.x-p.x,dz=o.z-p.z,f=dx*sin(o.yaw)+dz*cos(o.yaw),r=dx*cos(o.yaw)-dz*sin(o.yaw);
       if(abs(f)>o.length/2+.35||abs(r)>(o.width+vehicle.width)/2+.12)continue;
       const same=cos(o.yaw-p.h);if(same<-.5&&!offset)continue;
       // Whoever is further into the shared space goes first.
       const ahead=(o.x-here.x)*sin(here.h)+(o.z-here.z)*cos(here.h);if(ahead<=0)continue;
       upto(g-half-1.5,same>.5?max(0,c.speed*same)*.9:0);break search
      }
     }
     // People and parked vehicles.
     const things=obstacles.filter(o=>hypot(o.x-here.x,o.z-here.z)<reach+half+4&&abs((o.altitude??surface(o.x,o.z))-surface(here.x,here.z))<2);
     if(things.length){
      const goal=passing?-min(2*segs[0].w*.225||3,vehicle.width/2+1.7):0;
      find:for(let g=0;g<reach+half;g+=.5){
       const p=shifted(look(g),offset);
       for(const o of things){
        const dx=o.x-p.x,dz=o.z-p.z,f=dx*sin(p.h)+dz*cos(p.h),r=dx*cos(p.h)-dz*sin(p.h),k=size(o);
        if(abs(r)<vehicle.width/2+k+.05&&f>-.2&&f<.6){const gap=g+f-half-k-.8;upto(gap);if(gap<3)held=o;break find}
       }
      }
      if(passing&&!things.includes(passing))passing=null;
      if(passing){const f=(passing.x-here.x)*sin(here.h)+(passing.z-here.z)*cos(here.h);if(f<-half-2||f>20)passing=null}
      if(held&&held.kind&&held.driver==null&&speed<.4){if((wait+=.1)>=2)passing=held}else if(!held)wait=0;
      // Pull out only while the other side of the road is clear for long enough.
      if(offset!==goal){
       const next=offset+max(-.2,min(.2,goal-offset)),p=shifted(look(0),next);
       const oncoming=passing&&abs(offset)<.4&&cars.some(c=>c!==me&&c.vehicle.ready&&(()=>{const o=c.vehicle,f=(o.x-here.x)*sin(here.h)+(o.z-here.z)*cos(here.h),r=(o.x-here.x)*cos(here.h)-(o.z-here.z)*sin(here.h);return f>-6&&f<34&&abs(r-goal)<2})());
       const nudge=things.some(o=>{const dx=o.x-p.x,dz=o.z-p.z;return abs(dx*cos(p.h)-dz*sin(p.h))<vehicle.width/2+size(o)&&abs(dx*sin(p.h)+dz*cos(p.h))<half+size(o)});
       if(!oncoming&&!nudge&&road(p.x,p.z)&&can(p.x,p.z,vehicle.width/2,surface(here.x,here.z)))offset=next
      }
     }else{passing=null;wait=0;offset+=max(-.2,min(.2,-offset))}
    }
    // A driver pulling round something creeps rather than waits.
    speed=max(0,min(limit,speed+dt*(speed>limit?-8:2.4)));if(limit<.25)speed=0;
    if(passing&&abs(offset)>.2&&limit>.5)speed=max(speed,min(limit,1.2));
    if(held&&!held.crossing||halted)vehicle.phaseDelay+=dt;
    stuck=speed<.05&&!held&&!halted?stuck+dt:0;
    s+=speed*dt;
    while(s>segs[0].len&&segs.length>1){s-=segs[0].len;segs.shift()}
    // Free the junction once the back of the car is clear of it.
    for(const n of net.nodes)if(n.active.length){const i=n.active.findIndex(a=>a.me===me);if(i>=0&&!segs.some((q,k)=>q.node===n&&(k<1||q===n.active[i].turn))&&(segs[0].from!==n||s>half+.3))n.active.splice(i,1)}
    if(stuck>45){stuck=0;asked=0;trip=[];if(segs[0].w)segs=[segs[0]]}
    drift+=max(-dt*2.2,min(dt*2.2,offset-drift));
    const p=shifted(net.along(segs[0],s),drift);seen=p;return p
   }
  })
 }

 // ---- People -----------------------------------------------------------------
 // Built in slices: each yield is a chance to draw a frame.
 function* walks(net,places,{can,surfaceAt,random}){
  const nodes=[],grid=new Map(),cell=(x,z,l)=>l+','+floor(x/8)+','+floor(z/8);
  const base=l=>l?12.955:0,height=(x,z,l)=>surfaceAt(x,z,base(l));
  const free=(x,z,l,y=height(x,z,l))=>can(x,z,.27,y);
  function clear(a,b){
   if(a.level!==b.level)return false;
   const d=hypot(a.x-b.x,a.z-b.z),n=max(1,ceil(d/.6));let y=height(a.x,a.z,a.level);
   for(let i=0;i<=n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;if(!can(x,z,.27,y))return false;y=height(x,z,a.level)}
   return true
  }
  function add(x,z,level=0,info={}){
   const n={id:nodes.length,x,z,level,next:[],...info};nodes.push(n);
   const k=cell(x,z,level);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(n);return n
  }
  function around(x,z,level,r){const out=[],k=ceil(r/8),i=floor(x/8),j=floor(z/8);for(let u=i-k;u<=i+k;u++)for(let v=j-k;v<=j+k;v++)for(const n of grid.get(level+','+u+','+v)||[])if(hypot(n.x-x,n.z-z)<=r)out.push(n);return out}
  const link=(a,b,cross=false)=>{if(a===b||a.next.some(e=>e.to===b))return;const d=hypot(a.x-b.x,a.z-b.z);a.next.push({to:b,d,cross});b.next.push({to:a,d,cross})};
  // Pavements down both sides of every street, broken where something is built.
  const corners=new Map();
  for(const e of net.edges){
   const L=e.s1-e.s0;if(e.w>8&&L>400)continue;
   const rows=[[],[]];
   for(const [k,side] of [1,-1].entries()){
    let last=null;const n=max(2,ceil((L-9)/3.2));
    for(let i=0;i<=n;i++){
     const s=e.s0+4.5+(L-9)*i/n,p=net.centre(e,s);let made=null;
     for(const out of [1.15,1.7,.75,2.3,.35,-.25]){
      const o=side*(e.w/2+out),x=p.x+o*cos(p.h),z=p.z-o*sin(p.h);if(!free(x,z,0))continue;
      const q={x,z,level:0};if(last&&!clear(last,q))continue;
      made=add(x,z,0,{street:true});if(last)link(last,made);break
     }
     rows[k][i]=made;last=made;if(i%8===7)yield
    }
    for(const [n2,i] of [[e.a,0],[e.b,rows[k].length-1]]){const c=rows[k][i];if(c){if(!corners.has(n2))corners.set(n2,[]);corners.get(n2).push(c)}}
   }
   // A few places to cross between junctions.
   for(let i=6;i<rows[0].length-6;i+=13)if(rows[0][i]&&rows[1][i]&&clear(rows[0][i],rows[1][i]))link(rows[0][i],rows[1][i],true)
  }
  for(const list of corners.values()){yield;for(let i=0;i<list.length;i++)for(let j=0;j<i;j++)if(hypot(list[i].x-list[j].x,list[i].z-list[j].z)<27&&clear(list[i],list[j]))link(list[i],list[j],true)}
  // Places people stop at, joined to each other and to the pavement.
  const spots=[];
  for(const {path,level=0} of places){
   const mine=path.map(([x,z,stop=0])=>{
    const old=around(x,z,level,.4).find(n=>n.spot!==undefined);if(old){old.spot=max(old.spot,stop);return old}
    const n=add(x,z,level,{spot:stop});spots.push(n);return n
   });
   for(let i=0;i<mine.length;i++)link(mine[i],mine[(i+1)%mine.length])
  }
  for(const a of spots){yield;for(const b of around(a.x,a.z,a.level,11))if(b.id<a.id&&b.spot!==undefined&&clear(a,b))link(a,b)}
  for(const a of spots){
   if(a.level)continue;yield;
   const near=around(a.x,a.z,0,24).filter(n=>n.street).sort((p,q)=>hypot(p.x-a.x,p.z-a.z)-hypot(q.x-a.x,q.z-a.z));let made=0;
   for(const b of near){if(clear(a,b)){link(a,b);if(++made>1)break}}
  }
  function nearest(x,z,level){
   for(const r of [2,6,14,40,120]){
    const list=around(x,z,level,r).sort((p,q)=>hypot(p.x-x,p.z-z)-hypot(q.x-x,q.z-z));
    const ok=list.slice(0,14).find(n=>n.next.length&&clear({x,z,level},n));if(ok)return ok;if(r>30&&list.length)return list.find(n=>n.next.length)||list[0]
   }
   return null
  }
  // Pick somewhere within a walk of home and find the way there.
  function trip(from,home,radius){
   const cost=new Map([[from,0]]),came=new Map(),open=heap(),reach=[];open.push(0,from);
   while(open.size&&cost.size<4000){
    const [c,n]=open.pop();if(c>cost.get(n)+1e-9)continue;
    if(n!==from&&n.spot!==undefined||n.street&&c>18)reach.push(n);
    for(const e of n.next){
     if(hypot(e.to.x-home.x,e.to.z-home.z)>radius)continue;
     const d=c+e.d+(e.cross?6+3*max(0,e.d-10):0);if(d<(cost.get(e.to)??Infinity)){cost.set(e.to,d);came.set(e.to,[n,e]);open.push(d,e.to)}
    }
   }
   if(!reach.length)return null;
   const real=reach.filter(n=>n.spot!==undefined),long=real.filter(n=>cost.get(n)>12),pick=random()<.72&&real.length?(long.length?long:real):reach;
   let n=pick[floor(random()*pick.length)];const out=[];
   for(;n!==from;){const [p,e]=came.get(n);out.unshift({to:n,cross:e.cross});n=p}
   return out
  }
  return {nodes,spots,trip,nearest,clear}
 }
 return {roads,driver,walks,seeded}
})();
if(typeof module!=='undefined')module.exports=valleyJourneys;
