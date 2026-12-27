{
 land.detail=false;
 const dock=document.createElement('div');
 dock.style.cssText='position:fixed;bottom:4px;left:4px;z-index:9999;background:#222;color:white;max-width:90vw';
 document.body.append(dock);
 const result=document.createElement('div');dock.append(result);
 const report=s=>result.textContent+=s+' / ';
 const assert=(ok,label)=>{if(!ok)throw Error(label);report(label)};
 const button=(name,run)=>{const b=document.createElement('button');b.textContent=name;b.style.cssText='display:inline-block;width:auto;height:auto;padding:6px;font-size:12px';dock.append(b);b.onclick=()=>{result.textContent='';try{run()}catch(e){report('FAIL '+e.stack)}}};
 const go=(x,z,a=0)=>outdoorSpot(x,z,a,-.1,false,true);
 const selectRow=name=>{const b=[...$('kitRows').children].find(b=>b.textContent.includes(name));if(!b)throw Error('Missing '+name);b.click()};
 button('Run scenarios',()=>{
  if(!ctrl.actor)throw Error('Join first');
  bank.restore({mapVersion:11,cash:5000});market.sync(true);const d=bank.data;
  wanted=0;custody='';job=hire=land.trip=null;inspect=roadwork.inspection();inspectionActive=false;endAction();park(false);
  const invalid=land.fleet.filter(v=>!land.can(v.x,v.z,v.kind==='car'?.94:v.kind==='tuk'?.62:.36,land.surfaceAt(v.x,v.z)));report('Invalid spawns '+invalid.map(v=>v.name).join(',')+' ('+invalid.length+')');
  moveTo(0);backpack();selectRow('Change outfit');selectRow('Ocean blue');
  assert(d.outfit===1&&ctrl.actor.outfit===1,'Outfit');
  assert(land.crowd.filter(n=>n.student&&n.upper).length>=12,'Students');
  assert(land.fleet.filter(v=>v.kind==='bike'&&canDrive(v)).length===1,'Starter');
  go(30,-5.8);special().run();selectRow('Ceylon');assert(!canDrive(land.fleet[16]),'Locked');
  d.cash=260000;sales();selectRow('Ceylon');selectRow('Buy vehicle');assert(d.cash===75000&&canDrive(land.fleet[16]),'Car purchase');
  const shop=land.shops[0];go(shop.x,shop.z);counter(shop);$('courier').click();const n=delivery;
  assert(n&&n.target,'Named parcel');go(n.x,n.z);cam.position.copy(p);land.update(t,ctrl.actor,cam,minOfDay,day,ctrl);
  const old=d.cash;use(null);assert(d.cash>old&&!delivery,'Paid once');
  const v=land.fleet[8],home={x:v.x,z:v.z};go(v.x,v.z);sit(v,false);v.lights=false;toggle();horn();
  const yawAtStart=yaw;
  for(let i=0;i<8;i++)valleyFrame(performance.now(),.1,.1,1,0,()=>0);
  assert(v.condition===100&&roadwork.distance(v,home)>2,'Pickup exit');
  Object.assign(v,home,{speed:0});p.x=home.x;p.z=home.z;alt=land.surfaceAt(p.x,p.z);yaw=yawAtStart;
  const testTraffic=land.trafficVehicles[0],original={...testTraffic},condition=v.condition;
  try{
   Object.assign(testTraffic,{x:v.x,z:v.z,ready:true,vx:11,vz:0});
   valleyFrame(performance.now(),.1,.1,0,0,()=>0);
   assert(v.condition===condition,'Parked without damage')
  }finally{Object.assign(testTraffic,original)}
  assert(v.lights,'Headlights');service(v);assert(!$('kitRows').textContent.includes('Fill tank'),'No mobile fuel');panel.close();
  const random=Math.random;try{Math.random=()=>.99;taxiMenu()}finally{Math.random=random}
  $('kitRows').firstChild.click();assert(hire?.count===3,'Three paying riders');
  const price=hire.pay,balance=d.cash;
  p.x=v.x=hire.end.x;p.z=v.z=hire.end.z;roadTick(.1);roadTick(.1);
  assert(!hire&&d.cash===balance+price,'Fare paid once');
  p.x=v.x=18;p.z=v.z=-6;v.fuel=42;service(v);selectRow('Fill tank');assert(v.fuel===100,'Pump');panel.close();
  // Reverse from the front of a pump after moving directly into its collider.
  p.x=v.x=20;p.z=v.z=-4.95;alt=land.surfaceAt(p.x,p.z);yaw=0;v.speed=2;
  valleyFrame(performance.now(),.1,.1,1,0,()=>0);const hitZ=p.z;
  for(let i=0;i<4;i++)valleyFrame(performance.now(),.12,.12,-1,0,()=>0);
  assert(p.z>hitZ+.15&&land.can(p.x,p.z,.62,alt),'Reversed from wall');
  const pt=land.checks[0];d.warned=false;d.stock[0]=1;
  const place=x=>{p.x=v.x=x;p.z=v.z=pt.z;v.speed=0;roadTick(.1)};
  place(pt.x);for(let i=0;i<26;i++)roadTick(.1);
  assert(d.warned&&!custody,'First warning');place(pt.x+48);place(pt.x);place(pt.x+48);assert(wanted>0,'Pursuit');
  wanted=0;inspect=roadwork.inspection();place(pt.x);for(let i=0;i<26;i++)roadTick(.1);
  assert(custody==='Custody'&&bank.count()===0,'Arrest');
  const money=d.cash;lockUntil=0;tickWorld(.1);assert(d.cash===money-3000,'Police fee');
  harm.set('a'+ctrl.actor.id,{hp:0,end:Date.now()-1});tickWorld(.1);tickWorld(.1);assert(!custody&&!ctrl.actor.knocked&&d.cash===money-4000,'Hospital fee');
  Object.assign(v,home);go(home.x,home.z+1.4);assert(!invalid.length,'Spawns');report('PASS')
 });
 button('Campus',()=>go(-136,-219.642,Math.PI/2));
 button('Canteen',()=>{go(-128,-219.642,Math.PI/2);alt=12.955;p.y=alt+1.54});
 button('Motor sale',()=>go(31,-10,Math.PI));
 button('Taxi',()=>{const v=land.fleet[8];go(v.x,v.z+1.4)});
 button('Inspection',()=>{const a=land.checks[0];go(a.x-a.tx*6,a.z-a.tz*6,a.yaw)});
 button('Boarding',()=>moveTo(0));
 button('Voice',()=>{speakEvent('Passenger',ambience.recorded[0]);report(audioCtx?.state)});
}
