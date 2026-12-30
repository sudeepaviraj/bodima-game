"use strict";
const $=id=>document.getElementById(id);
let sound=true,audioCtx;
function tone(freq,duration,volume=.04,finish=freq,kind='sine',delay=0){
 if(!audioCtx||!sound)return;
 const t=audioCtx.currentTime+delay,os=audioCtx.createOscillator(),gain=audioCtx.createGain();
 os.type=kind;os.frequency.setValueAtTime(freq,t);os.frequency.exponentialRampToValueAtTime(finish,t+duration);
 gain.gain.setValueAtTime(.00001,t);gain.gain.exponentialRampToValueAtTime(volume,t+Math.min(.035,duration*.12));gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
 os.connect(gain).connect(audioCtx.destination);os.start(t);os.stop(t+duration+.01)
}
function enableAudio(){if(!sound||!window.AudioContext)return;audioCtx??=new AudioContext();if(audioCtx.state==='suspended')audioCtx.resume()}
function run(model,lightData){
 const T=THREE, V=T.Vector3,canvas=$('world'),fx=$('fx'),ink=fx.getContext('2d'),lights=[true,true,true,false,true,true,true,true];
 const land=valley(T);
 model.life.connect(land);land.locals=model.life.actors;
 let alt=0,offset=0,minOfDay=valleyRules.time.start,day=1,warm=0;
 const engine=renderHouse(T,canvas,model,lights,lightData,land),cam=engine.view,p=new V();
 const {min,max,sin,cos,abs,PI}=Math,clamp=(x,a,b)=>max(a,min(b,x));
 const paintCast=castView(T,model,software),portraits=new Map();
 const portraitColors=['#94c9d0','#dfad81','#9ebae9','#e39c71','#deb2b4','#e4c278','#8ebac1','#b4c597','#b9b0df'];
 function portrait(a){
  if(!portraits.has(a)){
   const c=document.createElement('canvas');
   c.setAttribute('aria-hidden','true');
   c.style.setProperty('--tint',portraitColors[a.id]);
   const home=[-.18,.16,-.23,.17,.29,-.17,.2,-.15,.33][a.id];
   paintCast(c,a,home,416);
   portraits.set(a,c)
  }
  return portraits.get(a)
 }
 function showCast(on){
  $('mapPage').classList.toggle('portraits',on);
  $('toggleCast').setAttribute('aria-pressed',on);
  $('toggleCast').textContent=on?'House map':'Portraits';
  $('mapTitle').textContent=on?'Housemates':'House map';
  $('mapHint').textContent=on?'Housemates and current activities.':'Rooms and housemates.';
  panel.scrollTop=0
 }
 $('toggleCast').onclick=()=>showCast(!$('mapPage').classList.contains('portraits'));
 const spots=[[1.483,5.66,.412,-.15],[-1.843,-.165,-.744,-.302],[-1.876,6.96,-2.918,-.091],[-.678,7.98,-1.804,-.432],[-.53,15.565,-2.492,-.254],[-.67,11.828,-2.043,-.426],[-1.992,18.015,-2.872,-.252],[5.456,5.782,1.488,-.12]];
 const taps=new Set(),keys=new Set(),panel=$('panel'),allBlocks=[...model.walls,...model.blocks];
 let yaw=0,pitch=0,crouch=false,t=0,zone=0,pet=0,aim=null,locked=false,drag=null,joyX=0,joyY=0,walk=0,toastTimer=0,changed=true,lastMouse=0;
 const impacts=[];
 function collisionVisual(x,z,power){if(power<2)return;impacts.push({x,z,y:land.surfaceAt(x,z)+.6,at:performance.now(),power:Math.min(1,power/18),seed:Math.random()*6.28});if(impacts.length>8)impacts.shift()}
 function impactEffects(){const now=performance.now();for(let i=impacts.length-1;i>=0;i--){const hit=impacts[i],age=(now-hit.at)/1000;if(age>.65){impacts.splice(i,1);continue}test.set(hit.x,hit.y,hit.z);test.project(cam);if(test.z<0||test.z>1||Math.abs(test.x)>1.2||Math.abs(test.y)>1.2)continue;const x=(test.x+1)*innerWidth/2,y=(1-test.y)*innerHeight/2,scale=innerHeight*.035*(.5+hit.power),alpha=1-age/.65;ink.save();ink.globalAlpha=alpha;ink.lineWidth=2+hit.power*3;ink.strokeStyle='#ffde81';ink.beginPath();for(let j=0;j<12;j++){const a=hit.seed+j*Math.PI/6,r=scale*(.4+age*3)*(1+j%3*.3);ink.moveTo(x+Math.cos(a)*r*.45,y+Math.sin(a)*r*.45);ink.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}ink.stroke();ink.fillStyle='rgba(210,205,190,.35)';ink.beginPath();ink.arc(x,y,scale*(.25+age*2),0,Math.PI*2);ink.fill();ink.restore()}}
 const targetDir=new V(),ray=new V(),test=new V();
 let speedFactor=1,paused=false,lastHint='';
 // Movement, menus and activity cameras all use the selected resident.
 const life=model.life,ctrl=life.control,cat=life.petLife;
 let third=false,viewAz=0,viewEl=.22,viewDist=1.95,lastPosition,menuMode='';
 const roles=['Movies & the cat','Clan raids & bike repairs','Electronics','Reels in bed','Coding & naps','Gaming & scrolling','Late-night scrolling','Books & cooking','Books & the cat'];
 const glyphs={
  study:'M12 6C8 3 5 3 2 4v15q5-2 10 1 5-3 10-1V4q-5-2-10 2v14',
  cook:'M3 9h18M5 10v7q0 3 3 3h8q3 0 3-3v-7M2 13h3m14 0h3M8 6Q6 4 8 2m4 4q-2-2 0-4m4 4q-2-2 0-4',
  movie:'M3 6h18v13H3zM10 9l5 3.5-5 3.5z',code:'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18',
  pet:'M3 10V3l6 4h6l6-4v10q0 8-9 8t-9-8zM8 12v1m8-1v1m-5 3h2',
  repair:'M20 3l-4 4 1 2 2 1 3-3q0 7-7 7l-8 8-4-4 8-8q0-7 9-7z',
  scroll:'M6 2h12v20H6zM11 19h2',game:'M8 6h8q4 0 5 6l1 6q-1 4-6-2H8q-5 6-6 2l1-6q1-6 5-6zM6 11h4m-2-2v4m7-1h.2m2-2h.2',
  sleep:'M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12ZM14 4h5l-5 5h5',
  stretch:'M9.5 5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M12 10L3 6m9 4 9-4m-9 4v5l-5 7m5-7 5 7',
  cigarette:'M2 15h16v4H2zm11 0v4m8-4v4m0-7c0-4-6-2-6-7M17 12c0-3-6-1-6-7',
  roll:'M3 8l13-5 5 13-13 5zM8 17l11-4M7 13l11-4',
  joint:'M2 15l15-4 1 5-16 1zm19-3q1-3-3-4t-2-5',
  circuit:'M6 6h12v12H6zM10 10h4v4h-4zM2 9h4m-4 6h4m12 0h4m-4-6h4M9 2v4m6-4v4M9 18v4m6-4v4'
 };
 const spawn=id=>[
  [1.46,5.66,.48],[.12,4.23,-2.38],[-.57,5.94,-1.78],[1.60,3.76,.84],
  [.47,5.16,.62],[-.58,4.81,-1.65],[1.02,4.32,-.39],[.32,3.26,2.91],[.36,6.07,.04]
 ][id];
 let lastGate=true,hitAt=-10,hitPoint;
 const finish=()=>ctrl.weapon?bank.data?.skins?.[ctrl.weapon-1]||0:0;
 function pose(){
  const foot=ctrl.officerFoot;
  return {passenger:!!ctrl.passenger,seat:ctrl.seat||0,outfit:bank.data?.outfit||0,finish:finish(),active:!document.hidden&&(!panel.open||!$('atlas').hidden),pursuit:wanted?[officer.x,officer.z,officer.yaw]:null,policeFoot:foot?{x:foot.x,z:foot.z,yaw:foot.yaw,walk:foot.walk||0,defeated:!!foot.defeated,striking:!!foot.strike&&performance.now()-foot.strike<500}:null,crashed:!!ctrl.crashed,vehicle:ctrl.vehicle??-1,jump:ctrl.jump||0,snack:ctrl.snack||0,weapon:ctrl.weapon||0,fuel:land.bike.fuel,condition:land.bike.condition,x:p.x,z:p.z,yaw:yaw+PI,step:walk,pitch,walk:panel.open?0:ctrl.walk,altitude:alt,bank:ctrl.bank,slope:ctrl.slope,riding:ctrl.riding,
   spin:land.bike.spin,outside:ctrl.outside,since:ctrl.since,action:ctrl.action,cat:cat.sample}
 }
 function snapshot(state,queue,first,seconds){
  if(first){land.epoch=state.created;t=seconds;speedFactor=1;paused=false;offset=0}
  const isLeader=state.trafficLeader===undefined||state.trafficLeader===ctrl.actor.id;
  const becameLeader=isLeader&&!ctrl.trafficMaster;
  ctrl.trafficMaster=isLeader;
  if(Array.isArray(state.traffic)){
   ctrl.sharedTraffic=state.traffic;if(ctrl.sharedTrafficOf!==state.trafficAt||!state.trafficAt){ctrl.sharedTrafficOf=state.trafficAt;ctrl.sharedTrafficAt=performance.now()-Math.min(400,Math.max(0,state.now-(state.trafficAt||state.now))+(state.latency||0))}
   for(let i=0;i<land.trafficVehicles.length;i++){
    const shared=state.traffic[i],car=land.trafficVehicles[i];if(!shared)continue;
    if(becameLeader)Object.assign(car,{x:shared.x,z:shared.z,yaw:shared.yaw,vx:shared.vx,vz:shared.vz,phaseDelay:shared.phaseDelay,ready:true});
    car.condition=shared.condition;car.stoppedUntil=shared.stoppedUntil
   }
  }
  if(Array.isArray(state.crowd))ctrl.sharedCrowd=state.crowd;
  for(const building of land.destructibleBuildings){
   const when=state.collapsed?.[building.id];
   if(Number.isFinite(when)&&building.collapsedAt===null)building.collapsedAt=(when-state.created)/1000
  }
  let relight=false;
  for(let i=0;i<lights.length;i++){
   const on=!!(state.lights&(1<<i));
   if(on!==lights[i]&&!queue.some(e=>e.type==='lights'&&e.index===i)){
    lights[i]=on;if(!first)life.lightsChanged(i,on,t,p);relight=true
   }
  }
  if(relight){engine.relight();updateRoom(true);changed=true}
  if(!queue.some(e=>e.type==='shutter')){
   lastGate=model.gate.open=!!state.shutter;
   if(first)model.gate.amount=+lastGate
  }
  world(state,queue,first);
  const leader=state.players[0];
  ctrl.catSample=leader.slot===ctrl.actor.id?null:leader.pose.cat
 }
 function gateChanged(){
  if(model.yard.open!==lastYard){lastYard=model.yard.open;network.send("yard",lastYard)}
  if(lastGate!==model.gate.open){
   lastGate=model.gate.open;network.send('shutter',lastGate)
  }
 }
 function receive(e){
  if(e.kind==='admin_command'){applyAdminCommand(e.detail);return}
  if(e.kind==='wake'){life.wake(life.actors[+e.detail.slice(1)],t);return}
  if(e.kind==='revive'){show(life.actors[e.slot].name+' revived '+life.actors[+e.detail]?.name,3);return}
  if(e.kind==='officer_hit'){
   const [owner,damage]=e.detail.split(':').map(Number);
   if(owner===ctrl.actor.id&&ctrl.officerFoot&&!ctrl.officerFoot.defeated)damageOfficer(ctrl.officerFoot,damage);
   return
  }
  if(e.kind==='horn'){const v=land.fleet[e.detail];if(v)horn(max(0,1-meters(v.x,v.z)/48),false);return}
  if(e.kind==='gift')return gift(e);
  if(e.kind==='crew')return fromCrew(JSON.parse(e.detail));
  if(e.kind==='towed')return towedAway(land.fleet[e.detail],e.slot);
  if(e.kind!=='swing'&&e.kind!=='shot')return;
  const source=life.actors[e.slot],driver=ctrl.peers.get(e.slot);
  if(!driver)return;
  const now=performance.now()/1000;
  source.strike=now;
  const actor=e.detail[0]==='a',index=Number(e.detail.slice(1));
  const target=actor?life.actors[index]:land.crowd.find(n=>n.id===index);
  if(e.detail==='air'||!target||target===ctrl.actor||actor&&ctrl.peers.has(index))return;
  const point=target.target.at;
  if(Math.hypot(driver.sample.x-point.x,driver.sample.z-point.z)>3.3||Math.abs(driver.sample.altitude+1.35-point.y)>1.7)return;
  target.recoil=now;
  if(point.distanceTo(p)<6)tone(126,.17,.04,49,'triangle')
 }
 const trafficSnapshot=()=>land.trafficVehicles.map(v=>v.ready?[v.x,v.z,v.yaw,v.vx,v.vz,v.phaseDelay].map(n=>Math.round((n||0)*1000)/1000):null);
 const crowdSnapshot=()=>land.crowd.map(n=>[n.x,n.z,n.heading||0].map(v=>Math.round((v||0)*1000)/1000));
 const network=valleyRooms({$,life,ctrl,choose,page,openPanel,show,takeOver,spawn,pose,snapshot,receive,progress,trafficSnapshot,crowdSnapshot});
 function clearPath(at){
  if(blocked(at))return false;
  if(!ctrl.outside)return true;
  const steps=Math.ceil(p.distanceTo(at)*5);
  for(let j=1;j<steps;j++){
   test.copy(p).lerp(at,j/steps);
   if(!land.can(test.x,test.z,.035,test.y,true))return false
  }
  return true
 }
 function damageOfficer(foot,damage){
  foot.hp=max(0,(foot.hp??4)-damage);foot.recoil=performance.now();
  if(!foot.hp){foot.defeated=true;foot.defeatedAt=performance.now();wanted=min(5,wanted+1);show('Officer down · More police may come',3)}
  else show('Officer hit',1.3);
  network.nudge()
 }
 function punch(){
  if(custody||ctrl.actor?.knocked||panel.open||!ctrl.actor||network.ended)return;
  if(ctrl.riding||ctrl.action){show(ctrl.riding?'Park the bike first.':'Press E to stop your activity first.',1.3);return}
  const now=performance.now()/1000;
  const gun=valleyRules.guns[ctrl.weapon-1];
  if(now-(ctrl.actor.strike??-100)<(gun?.delay||.59))return;
  if(gun&&!bank.fire(ctrl.weapon))return show('Out of ammunition · 0 for fists');
  if(gun){tone(129,.23,.22,28,'sawtooth');pitch=min(1.33,pitch+.013)}
  enableAudio();ctrl.actor.strike=now;changed=true;
  let winner=null,best=Infinity,code='air';
  const candidates=life.actors.concat(ctrl.outside?land.crowd:[]);
  const foot=ctrl.officerFoot;
  if(foot&&!foot.defeated)candidates.push({officer:true,owner:ctrl.actor.id,name:'Officer',target:{at:new V(foot.x,land.surfaceAt(foot.x,foot.z)+1.25,foot.z)}});
  for(const [id,peer] of ctrl.peers){
   const other=peer.policeFoot;
   if(other&&!other.defeated)candidates.push({officer:true,owner:id,name:'Officer',target:{at:new V(other.x,land.surfaceAt(other.x,other.z)+1.25,other.z)}})
  }
  for(const n of candidates){
   if(n===ctrl.actor||n.hidden||n.dead)continue;
   const resident=!!n.root,at=n.target.at;

   const dx=at.x-p.x,dz=at.z-p.z,d=Math.hypot(dx,dz);
   if(d>(gun?.range||1.86)||!gun&&Math.abs(at.y-p.y)>1.31)continue;
   const ahead=-sin(yaw)*dx-cos(yaw)*dz,side=Math.abs(dx*cos(yaw)-dz*sin(yaw));
   if(gun?(ahead<0||side>.38+.014*d||Math.abs((at.y-.31)-p.y-Math.tan(pitch)*d)>.76+.012*d):(ahead<d*.69||side>.44+d*.18||Math.abs(Math.atan2(at.y-.17-p.y,Math.max(.4,d))-pitch)>.92))continue;
   const score=d+.91*side;
   if(score>=best||!clearPath(at))continue;
   best=score;winner=n;code=n.officer?'officer':(resident?'a':'n')+n.id
  }
  tone(270,.115,.022,68,'triangle');network.send(gun?'shot':'swing',code==='officer'?'air':code);
  if(!winner){if(!gun)show('Punch · Face someone nearby',1);return}
  if(winner.officer){
   if(winner.owner===ctrl.actor.id)damageOfficer(foot,gun?4:1);
   else{network.send('officer_hit',winner.owner,gun?4:1);show('Officer hit',1.3)}
   hitAt=now;hitPoint=winner.target.at.clone();tone(139,.173,.114,37,'triangle',.082);
   return
  }
  if(!network.playing){
   const hp=max(0,(harm.get(code)?.hp??4)-(gun?4:1));
   harm.set(code,{hp,end:Date.now()+30000});
   if(!hp){pursue(3);return}
  }
  winner.recoil=now+.065;hitAt=now;hitPoint=winner.target.at.clone();
  tone(139,.173,.114,37,'triangle',.082);tone(65,.105,.052,27,'sine',.105);
  if(winner.root)life.react(winner,t,['Oi! Easy!','Hey, what was that for?','Careful, machan!'][winner.id%3],true);
  else townLine={actor:winner,text:'ඒයි, බලාගෙන පලයන් බං!',strength:1,until:t+1.42};
  show('Hit · '+winner.name,1.15)
 }
 function combatEffects(){
  if(!ctrl.actor)return;
  const now=performance.now()/1000;
  ink.save();ink.globalCompositeOperation='source-over';ink.globalAlpha=1;
  for(const [id] of ctrl.peers){
   const a=life.actors[id],pos=a.target.at;
   if(pos.distanceTo(p)>22||!clearPath(pos))continue;
   test.copy(pos);test.y+=.5;test.project(cam);
   if(test.z<0||test.z>1||abs(test.x)>.98||abs(test.y)>.96)continue;
   const x=(test.x+1)*innerWidth/2,y=(1-test.y)*innerHeight/2;
   ink.font='bold 14px Arial';ink.textAlign='center';
   const w=ink.measureText(a.name).width+36;
   ink.fillStyle='#161324da';ink.beginPath();ink.roundRect(x-w/2,y-15,w,25,13);ink.fill();
   ink.fillStyle='#95f1bd';ink.beginPath();ink.arc(x-w/2+12,y-3,3.5,0,PI*2);ink.fill();
   ink.fillStyle='#fff2d7';ink.fillText(a.name,x+6,y+2)
  }
  let age=now-(ctrl.actor.strike??-10);
  if(ctrl.weapon&&ctrl.actor.hidden&&!ctrl.riding&&!ctrl.action){
   ink.save();
   // The weapon itself is part of the scene. Only the flash is drawn here.
   const tip=age>=0&&age<.09&&land.vault.flash();
   if(tip){
    test.copy(tip).project(cam);
    const x=(test.x+1)*innerWidth/2,y=(1-test.y)*innerHeight/2,r=min(innerWidth,innerHeight)*(ctrl.weapon===2?.15:.12)*(1-age/.09*.5);
    const glow=ink.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'#fffbe6');glow.addColorStop(.16,'#ffdf8cee');glow.addColorStop(.45,'#ff9a3c66');glow.addColorStop(1,'#ff7a1a00');
    ink.globalCompositeOperation='lighter';ink.fillStyle=glow;ink.beginPath();ink.arc(x,y,r,0,PI*2);ink.fill()
   }
   ink.restore()
  }else if(age>=0&&age<.42&&ctrl.actor.hidden&&!ctrl.riding){
   const f=sin(PI*Math.pow(age/.42,.7)),size=min(innerHeight,innerWidth)*.0016;
   ink.save();ink.translate(innerWidth*.5+(266-225*f)*size,innerHeight+(115-329*f)*size);
   ink.scale(size,size);ink.rotate(-.7+.09*f);
   const skin='#'+ctrl.actor.skin;
   function shade(x,r){
    let g=ink.createLinearGradient(x-r,0,x+r,0);
    g.addColorStop(0,'#743b30');g.addColorStop(.42,skin);g.addColorStop(.72,skin);g.addColorStop(1,'#874333');return g
   }
   ink.fillStyle=shade(0,64);ink.beginPath();ink.moveTo(-39,0);ink.lineTo(-75,430);ink.lineTo(82,430);ink.lineTo(37,0);ink.fill();
   ink.fillStyle=shade(0,56);ink.beginPath();ink.roundRect(-55,-68,110,99,33);ink.fill();
   for(let i=0;i<4;i++){
    const x=-41+i*27;
    ink.fillStyle=shade(x,17);ink.beginPath();ink.roundRect(x-15,-82+Math.abs(i-1)*6,32,61,15);ink.fill()
   }
   ink.fillStyle=shade(-44,18);ink.beginPath();ink.ellipse(-43,-15,18,34,-.47,0,PI*2);ink.fill();
   ink.fillStyle='#ffffff20';ink.beginPath();ink.ellipse(8,123,11,81,0,0,PI*2);ink.fill();
   ink.restore()
  }
  age=now-hitAt;
  if(age<.45&&hitPoint){
   test.copy(hitPoint).project(cam);
   if(test.z>0&&test.z<1){
    ink.translate((test.x+1)*innerWidth/2,(1-test.y)*innerHeight/2);ink.lineWidth=3;ink.lineCap='round';
    ink.strokeStyle='#ffe39a';ink.globalAlpha=1-age/.45;
    for(let i=0;i<8;i++){ink.rotate(PI/4);ink.beginPath();ink.moveTo(13+age*100,0);ink.lineTo(22+age*113,0);ink.stroke()}
   }
  }
  ink.restore()
 }
 function page(mode){
  $('kit').hidden=mode!=='kit';
  $('lounge').hidden=mode!=='pick';$('partyPage').hidden=mode!=='party';
  motor(false);
  $('market').hidden=mode!=='market';$('shop').hidden=mode!=='shop';$('atlas').hidden=mode!=='atlas';$('seeWorld').hidden=mode!=='map';
  stop();if(locked)document.exitPointerLock();
  hush();menuMode=mode;
  $('mapPage').hidden=!['pick','map'].includes(mode);$('helpPage').hidden=mode!=='help';$('creditsPage').hidden=mode!=='credits';$('activities').hidden=mode!=='actions';
  panel.classList.toggle('choosing',mode==='pick');$('close').hidden=!ctrl.actor;
  $('toggleCast').hidden=mode==='pick';$('findCat').hidden=mode==='pick';
  panel.scrollTop=0;
 }
 function openPanel(){if(!panel.open)panel.showModal()}
 function choose(){
  if(network.playing)return network.panel();
  page('pick');showCast(true);
  $('mapTitle').textContent=ctrl.actor?'Switch character':'Choose your character';
  $('mapHint').textContent='Pick a housemate to play as. The other eight will go about their day.';
  $('mapFoot').textContent='Each housemate has a wallet. Press I to find Gune in Firefly Bay.';
  $('roster').replaceChildren();
  for(const a of life.actors){
   const b=document.createElement('button'),label=document.createElement('span'),small=document.createElement('b');
   label.textContent=a.name;small.textContent=roles[a.id];label.append(small);
   b.append(portrait(a),label);b.setAttribute('aria-label','Play as '+a.name);b.classList.toggle('selected',a===ctrl.actor);
   b.onclick=()=>network.pick(a);$('roster').append(b)
  }
  try{$('continueGame').hidden=!!network.code||!localStorage.getItem('valley.world.13')}catch{}
  network.picker();openPanel()
 }
 function takeOver(a,at){
  endAction();const first=!ctrl.actor;
  if(ctrl.actor)ctrl.actor.hidden=false;
  if(ctrl.riding)park();ctrl.weapon=0;ctrl.actor=a;delete a.woke;
  panel.close();stop();if(at){park();paused=false;speedFactor=1}if(first||at)moveTo(0);
  if(at){
   [p.x,p.z,yaw]=at;pitch=-.145;alt=0;p.y=1.52;
   Object.assign(ctrl,{x:p.x,z:p.z,yaw:yaw+PI,outside:false,altitude:0});
   updateRoom(true)
  }
  const pic=portrait(a),thumb=$('avatar');thumb.width=thumb.height=100;
  thumb.getContext('2d').drawImage(pic,0,0,100,100);
  thumb.style.backgroundColor=portraitColors[a.id];$('playerName').textContent=a.name;
  $('playTools').hidden=false;$('wallet').hidden=false;market.choose(at?'room.'+network.code+'.'+a.id:a.id);
  if(paused)speedChange(true);
  if(at){show('Joined as '+a.name+' · R for players and chat',3.6);return}
  show(first?'Turn right and walk through the shutter to go outside.':'Playing as '+a.name+' · Q for activities',first?4:2.6)
 }
 function actions(){
  if(custody)return;
  if(!ctrl.actor)return choose();
  if(ctrl.riding)return taxiMenu();
  $('activities').querySelector('p').textContent='Stay here and choose an activity. Drag to look around · E to stop.';
  page('actions');$('actionTitle').textContent=ctrl.actor.name+'’s activities';$('actionList').replaceChildren();
  for(let [id,label,where] of life.options(ctrl.actor.id)){
   let b=document.createElement('button'),name=document.createElement('strong'),sub=document.createElement('small');
   b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[id]+'"/></svg>';
   name.textContent=label;sub.textContent=where;b.append(name,sub);
   b.classList.toggle('selected',ctrl.action===id);
   b.onclick=()=>beginAction(id);$('actionList').append(b)
  }
  const trade=document.createElement('button');
  trade.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 7h18v14H3z M3 7 17 3v4m4 6h-5v3h5"/></svg><strong>Weed trade</strong><small>Wallet &amp; contacts</small>';
  trade.onclick=()=>market.open();$('actionList').append(trade);
  openPanel()
 }
 function endAction(){
  if(!ctrl.action)return;
  ctrl.action=null;network.nudge();
  if(lastPosition){p.copy(lastPosition.p);yaw=lastPosition.yaw;pitch=lastPosition.pitch}
  lastPosition=null;
  $('doing').hidden=true;$('dot').hidden=false;$('keys').hidden=false;
  changed=true;updateRoom(true);stop()
 }
 function beginAction(id){
  const who=ctrl.actor;
  if(!who||!life.options(who.id).some(r=>r[0]===id))return;
  if(ctrl.riding)return;
  endAction();if(panel.open)panel.close();stop();
  if(paused)speedChange(true);
  const beforePose={p:p.clone(),yaw,pitch};
  if(id==='pet'){
   if(['up','down','launch','gather'].includes(cat.mode)){show('Let her land first.');return}
   const head=cat.target.at;
   if(ctrl.outside||blocked(head)||Math.hypot(p.x-head.x,p.z-head.z)>1.05){show('Walk up to the cat to pet her. She’s in the '+model.zones[cat.zone].toLowerCase()+'.',3);return}
   yaw=Math.atan2(p.x-head.x,p.z-head.z);
   pet=3;tone(646,.18,.063,830,'triangle');tone(870,.44,.062,390,'triangle',.13)
  }
  if(id==='repair'){
   if(ctrl.outside&&motorDist()<2.3&&abs(alt-land.surfaceAt(land.bike.x,land.bike.z))<.8)yaw=Math.atan2(p.x-land.bike.x,p.z-land.bike.z);
   else if(!ctrl.outside&&zone===1)yaw=Math.atan2(p.x-Math.sign(p.x)*1.5,p.z+1.64);
   else {show('Stand beside the motorcycle or walk to the bike porch.',3);return}
  }
  const activity=life.options(who.id).find(x=>x[0]===id);
  const angles={code:2.21,movie:2.21,cook:1.49,repair:1.89,pet:1.25,sleep:0,scroll:0,circuit:.77};
  Object.assign(ctrl,{action:id,since:t,x:p.x,z:p.z,yaw:yaw+PI,walk:0});
  network.nudge();lastPosition=beforePose;ctrl.altitude=alt;
  life.update(t,lights,p,pet);model.scene.updateMatrixWorld();
  viewAz=who.pose.yaw+(angles[id]??.51);
  viewEl=id==='circuit'?.46:id==='movie'||id==='code'?.34:id==='pet'||id==='repair'||id==='scroll'||id==='sleep'?.4:.174;
  viewDist=id==='movie'||id==='code'?1.21:id==='sleep'?2.42:1.67;
  let best=-Infinity,preferred=viewAz;
  const focus=actionFocus(who,id);
  for(let i=0;i<32;i++){
   const angle=preferred+Math.PI/16*(i%2?-1:1)*Math.ceil(i/2);
   const reach=boom(focus.x,focus.z,angle,viewDist);
   const delta=new V(sin(angle)*reach,sin(viewEl)*viewDist,cos(angle)*reach);
   // Give nearby faces room, even when looking across the study table.
   let penalty=0;
   for(const other of [...life.actors,cat]){
    if(other===who||other===cat&&id==='pet')continue;
    const v=other.target.at.clone().sub(focus);
    const u=clamp(v.dot(delta)/delta.lengthSq(),0,1);
    if(u<.04)continue;
    const gap=v.addScaledVector(delta,-u).length();
    penalty+=max(0,.67-gap)*5
   }
   const score=reach-.046*i-penalty;
   if(score>best){best=score;viewAz=angle}
  }
  $('currentTask').textContent=activity[1];$('doing').hidden=false;
  $('dot').hidden=true;$('keys').hidden=true;$('hint').classList.remove('show');aim=null;
  $('toast').classList.remove('show');updateRoom(true);changed=true;
  if(id==='cigarette'||id==='joint')tone(956,.046,.05,120,'triangle');
  lastHint='';
 }
 function boom(x,z,theta,distance){
  for(let r=.04;r<=distance;r+=.052){
   const xx=x+sin(theta)*r,zz=z+cos(theta)*r;
   if(alt<2.9&&model.walls.some(([x1,z1,x2,z2])=>xx>x1-.107&&xx<x2+.107&&zz>z1-.107&&zz<z2+.107))return max(.03,r-.067)
   if(!inHouse(xx,zz)&&(!land.can(xx,zz,.103,p.y,true)||land.surfaceAt(xx,zz,alt)>p.y-.23))return max(.04,r-.086)
  }
  return distance
 }
 function actionFocus(a,k){
  const at=a.target.at.clone();at.y-=.19;
  if(k==='pet')at.lerp(cat.target.at,.54);
  if(k==='cook')at.z+=.237;
  if(k==='code'||k==='movie'){at.y-=.072;at.x-=.28}
  if(k==='circuit'){at.x+=.22;at.y-=.044}
  if(k==='repair'){at.z-=.315;at.y-=.09}
  if(k==='sleep'){at.copy(a.root.position);at.y+=.17;at.x+=.28}
  return at
 }
 function camera(){
  const a=ctrl.actor;
  if(a)a.hidden=false;
  if(crash||a?.knocked){
   const d=boom(p.x,p.z,yaw,3);
   cam.position.set(p.x+sin(yaw)*d,alt+ctrl.jump+2.5,p.z+cos(yaw)*d);
   cam.lookAt(p.x,alt+ctrl.jump+.45,p.z)
  }else if(ctrl.action){
   const at=actionFocus(a,ctrl.action);
   const d=boom(at.x,at.z,viewAz,viewDist);
   cam.position.set(at.x+sin(viewAz)*d,min(ctrl.outside?Infinity:2.71,at.y+sin(viewEl)*viewDist),at.z+cos(viewAz)*d);cam.lookAt(at);
  }else{
   cam.position.copy(p);cam.rotation.set(pitch,yaw,0,'YXZ');
   const distance=third?boom(p.x,p.z,yaw,1.61):0;
   if(distance>.72&&a){
    cam.position.x+=sin(yaw)*distance+.067*cos(yaw);cam.position.z+=cos(yaw)*distance-.067*sin(yaw);
    cam.position.y+=.546;cam.rotation.x=pitch-.166
   }else if(a)a.hidden=true
  }
  cam.updateMatrixWorld()
 }
 function swapCamera(){
  if(ctrl.riding){roadcam=!roadcam;orbit=ridePitch=0;changed=true;show(roadcam?'Follow camera':'Handlebar camera');return}
  if(ctrl.action){viewAz+=PI*.5;return}
  third=!third;show(third?'Follow camera':'First person');changed=true
 }
 $('switchActor').onclick=choose;$('openActions').onclick=actions;$('changeView').onclick=swapCamera;$('finish').onclick=endAction;
 $('findCat').onclick=()=>visit(cat);
 panel.addEventListener('cancel',e=>{if(!ctrl.actor||network.ended||network.choosing)e.preventDefault()});
 function detail(first=false){
  if(first!==true)land.detail=land.detail===false;
  const mode=land.detail===false?'Performance':'High';
  $('detail').textContent=mode+' · '+land.graphics;$('detail').setAttribute('aria-pressed',land.detail!==false);
  document.body.classList.toggle('high',land.detail!==false);
  if(first!==true)show(mode+' graphics');changed=true
 }
 detail(true);$('detail').onclick=detail;
 function speedChange(freeze=false){
  if(network.playing){show('Everyone shares the same clock.');return}
  if(freeze)paused=!paused;
  else if(paused)paused=false;
  else speedFactor=speedFactor===4?1:speedFactor*2;
  $('speed').textContent=paused?'Ⅱ':speedFactor+'×';
  $('speed').classList.toggle('fast',paused||speedFactor>1);
  show(paused?'Routines paused · P to resume':'Routine speed '+speedFactor+'×',1.4)
 }
 $('speed').onclick=()=>speedChange();
 function show(s,hold=2){$('toast').textContent=s;$('toast').classList.add('show');toastTimer=hold}
 function region(x,z){return x>2.65?7:z>17.71?6:z<0?1:z<6.45?0:x<-1.21?2:z<10.36?3:z<14.27?5:4}
 function updateRoom(force){
  if(ctrl.outside){
   zone=7;let name=land.district(p.x,p.z,alt);
   if($('area').textContent!==name)$('area').textContent=name;
   return
  }
  const next=region(p.x,p.z);
  if(zone===next&&!force)return;
  zone=next;$('area').textContent=model.zones[zone];$('light').setAttribute('aria-pressed',lights[zone])
 }
 function moveTo(j,local=false){
  if(ctrl.actor&&ctrl.outside&&(wanted||job||hire||inspectionActive||delivery&&meters(0,0)>50)&&!custody&&!local){panel.close();show('Return by road to complete your trip.');return}
  if(j===7&&!local)return outdoorSpot(3.51,5.68,-1.1,-.31);
  if(ctrl.outside)leaveValley();
  endAction();
  alt=ctrl.altitude=0;[p.x,p.z,yaw,pitch]=spots[j];crouch=false;p.y=1.52;changed=true;
  if(j===0&&innerWidth<innerHeight)yaw=.45;
  updateRoom(true);if(panel.open)panel.close();keys.clear();$('toast').classList.remove('show');cam.rotation.set(pitch,yaw,0,'YXZ')
 }
 moveTo(0);
 function can(x,z){
  const r=.178;
  for(let b of allBlocks){
   if(x<b[0]-r||x>b[2]+r||z<b[1]-r||z>b[3]+r)continue;
   const dx=x-clamp(x,b[0],b[2]),dz=z-clamp(z,b[1],b[3]);if(dx*dx+dz*dz<r*r)return false
  }return true
 }
 function inHouse(x,z){
  return alt<2.9&&abs(x)<=2.65&&z>=-3.35&&z<=20.85
 }
 function trafficDepth(car,x,z,r,level){
  if(!car.ready||Math.abs(x-car.x)>car.length+2||Math.abs(z-car.z)>car.length+2||Math.abs(land.surfaceAt(car.x,car.z)-level)>1.5)return 0;
  const dx=x-car.x,dz=z-car.z,side=dx*cos(car.yaw)-dz*sin(car.yaw),forward=dx*sin(car.yaw)+dz*cos(car.yaw);
  return max(0,min(car.width/2+r-abs(side),car.length/2+r-abs(forward)))
 }
 function canStep(x,z){
  if(!model.yard.clear&&abs(z+3.35)<.19&&abs(x)<2.65)return false;
  if(inHouse(x,z)||alt<1&&x>2.64&&x<2.96&&abs(z-5.67)<.85)return can(x,z);
  for(const car of land.trafficVehicles){
   const depth=trafficDepth(car,x,z,.18,alt);
   if(depth>0&&depth>=trafficDepth(car,p.x,p.z,.18,alt)-.0001)return false
  }
  for(const car of [officer,...patrols]){
   const depth=trafficDepth(car,x,z,.18,alt);
   if(depth>0&&depth>=trafficDepth(car,p.x,p.z,.18,alt)-.0001)return false
  }
  for(const vehicle of land.fleet){
   if(abs(x-vehicle.x)>2||abs(z-vehicle.z)>2)continue;
   if(abs(land.surfaceAt(vehicle.x,vehicle.z)-alt)>1.5)continue;
   const radius=vehicle.kind==='car'?1.12:vehicle.kind==='tuk'?.85:.55,old=Math.hypot(p.x-vehicle.x,p.z-vehicle.z),next=Math.hypot(x-vehicle.x,z-vehicle.z);
   if(next<radius&&next<=old)return false
  }
  return land.can(x,z,.178,alt)
 }
 function blocked(q){
  for(let b of model.walls){
   if(p.x<b[0]&&q.x<b[0]||p.x>b[2]&&q.x>b[2]||p.z<b[1]&&q.z<b[1]||p.z>b[3]&&q.z>b[3])continue;
   let a=(b[0]-p.x)/(q.x-p.x||.0001),c=(b[2]-p.x)/(q.x-p.x||.0001),d=(b[1]-p.z)/(q.z-p.z||.0001),e=(b[3]-p.z)/(q.z-p.z||.0001);
   if(max(0,min(a,c),min(d,e))<min(.986,max(a,c),max(d,e)))return true
  }return false
 }
 function toggle(i=zone){
  if(ctrl.riding&&!ctrl.passenger){land.bike.lights=!land.bike.lights;network.send('headlights',land.bike.num,land.bike.lights);$('light').setAttribute('aria-pressed',land.bike.lights);show('Vehicle lights '+(land.bike.lights?'on':'off'));tone(550,.06);return}
  if(ctrl.outside){show('The light switches are inside the boarding.');return}
  lights[i]=!lights[i];network.send('lights',lights[i],i);if(!paused)model.life.lightsChanged(i,lights[i],t,p);engine.relight();updateRoom(true);changed=true;
  tone(lights[i]?1120:770,.047,.08,141,'triangle');tone(370,.053,.044,112,'square',.038);
  show(model.zones[i]+' lights '+(lights[i]?'on':'off'),1.3)
 }
 function pick(dir){
  let nearest=null,rank=99;
  for(let o of model.targets){
   if(o.actor===ctrl.actor)continue;
   const d=test.copy(o.at).sub(p),dist=d.length(),dot=d.dot(dir);
   if(dist>(o.type==='cat'||o.type==='door'||o.actor?.pose.bed>.4?3.36:2.24)||dot<.05||dist<.05)continue;
   const dif=Math.sqrt(max(0,dist*dist-dot*dot));
   if(dif>o.r+dist*.05||blocked(o.at))continue;
   const value=dif/o.r+.12*dist;if(value<rank){nearest=o;rank=value}
  }return nearest
 }
 function downedPeer(){
  for(const [id,q] of ctrl.peers){
   const h=harm.get('a'+id);
   if(h?.hp===0&&Date.now()<h.end&&Math.hypot(q.x-p.x,q.z-p.z)<2.25&&Math.abs((q.altitude||0)-alt)<1.8)return life.actors[id]
  }
  return null
 }
 function use(o=aim){
  if(custody||ctrl.actor?.knocked)return;
  const downed=downedPeer();
  if(downed){network.send('revive',downed.id);show('Helping '+downed.name+'…',2);return}
  if(ctrl.riding)return mount();
  if(!ctrl.action&&ctrl.outside&&delivery&&bank.data.parcelPerson!==null&&meters(delivery.x,delivery.z)<2.4){
   const handoff=outsideTarget();if(handoff?.recipient)return handoff.run()
  }
  const ride=vehiclePrompt();if(!ctrl.action&&ride)return ride.run();
  if(ctrl.action){endAction();return}
  if(ctrl.outside&&!o)return outdoorUse();
  if(!o){show('Look at a housemate, the cat, a light switch or the shutter.');return}
  if(o.type==='door'){
   if(!model.gate.toggle(p)){show(model.gate.busy?'Someone is using the doorway.':'Step clear of the doorway first.');return}
   gateChanged();for(let i=0;i<12;i++)tone(128+i*4,.104,.031,52,'triangle',i*.073);
   tone(78,.2,.08,35,'triangle',.88);return
  }
  if(o.type==='switch')return toggle(o.line);
  if(o.actor&&ctrl.peers.has(o.actor.id))return network.panel();
  if(model.life.wake(o.actor,t)){
   network.send('wake','a'+o.actor.id);
   if(paused)speedChange(true);
   tone(432,.34,.04,605);show(o.actor.name+' is waking up.',1.54);return
  }
  if(o.type==='cat'){
   const friend=life.actors[0];
   if(!paused&&friend.pose.carry>.5&&!friend.pose.walk)model.life.react(friend,t,'She likes you!',true);
   if(ctrl.actor){beginAction('pet');return}
   pet=2.4;tone(615,.217,.08,865,'triangle');tone(852,.47,.077,422,'triangle',.132);
   for(let j=0;j<16;j++)tone(77,.15,.034,51,'sine',.46+j*.095)
  }else if(o.actor){
   if(paused)speedChange(true);
   tone(443,.152,.033,549);model.life.react(o.actor,t,o.line,true);return
  }
  show(o.line,2.85)
 }
 function hint(){
  if(ctrl.action)return;
  const downed=downedPeer();if(downed){aim=null;lastHint='Revive '+downed.name;$('hint').classList.add('show');$('hint').textContent='E  '+lastHint;return}
  const v=vehiclePrompt();if(v){aim=null;lastHint=v.label;$('hint').classList.add('show');$('hint').innerHTML='<kbd>E</kbd>'+v.label;return}
  let o=pick(cam.getWorldDirection(targetDir));if(aim===o&&lastHint===(o?.name||''))return;aim=o;lastHint=o?.name||'';
  $('hint').classList.toggle('show',!!aim);$('dot').classList.toggle('active',!!aim);
  if(!aim)$('hint').textContent='';else $('hint').innerHTML='<kbd>E</kbd>'+(aim.type==='switch'?'Switch light':aim.name==='Sleeping'?'Wake '+aim.actor.name:aim.actor?aim.actor.name+' · '+aim.name:aim.name)
 }
 function stop(){taps.clear();keys.clear();drag=null;joyX=joyY=0;$('stick').firstElementChild.style.transform=''}
 function visit(a){
  if(a.zone===7){
   for(let j=0;j<12;j++){
    const r=a.pose.yaw+j*PI/6,x=a.pose.x+1.85*sin(r),z=a.pose.z+1.85*cos(r);
    if(land.can(x,z,.18,a.pose.altitude||0))return outdoorSpot(x,z,r,-.142)
   }
   show('No clear spot nearby.');return
  }
  moveTo(a.zone,true);
  const q=a.target.at;
  // Choose an open spot within speaking distance, with a clear view of the face.
  if(a.pose.bed<.5){
   const origin=p.clone();
   let score=-Infinity,best=origin;
   for(const radius of [1.59,1.86,1.31,1.105]){
    for(let i=0;i<36;i++){
     const dir=i*PI/18,x=q.x+sin(dir)*radius,z=q.z+cos(dir)*radius;
     if(region(x,z)!==a.zone||!can(x,z))continue;
     p.set(x,1.52,z);
     if(blocked(q))continue;
     let free=2,view=1;
     for(const b of model.life.actors)if(b!==a&&b!==ctrl.actor){
      const loc=b.root.position;
      free=min(free,Math.hypot(x-loc.x,z-loc.z));
      const u=clamp(((loc.x-x)*(q.x-x)+(loc.z-z)*(q.z-z))/(radius*radius),0,1);
      view=min(view,Math.hypot(x+u*(q.x-x)-loc.x,z+u*(q.z-z)-loc.z));
     }
     if(free<.62||view<.41)continue;
     const value=cos(dir-a.pose.yaw)+.31*view-.6*abs(radius-1.59)-.024*p.distanceTo(origin);
     if(value>score){best=p.clone();score=value}
    }
   }
   p.copy(best);
  }
  yaw=Math.atan2(p.x-q.x,p.z-q.z);
  pitch=clamp(Math.atan2(q.y-p.y,Math.hypot(q.x-p.x,q.z-p.z)),-1.09,.84);
  cam.rotation.set(pitch,yaw,0,'YXZ')
 }
 function map(help=false,house=false){
  if(panel.open){panel.close();return}
  if(locked)document.exitPointerLock();
  if(ctrl.outside&&!help&&!house)return atlas();
  endAction();page(help?'help':'map');
  $('mapFoot').textContent=network.playing?'The shared world keeps running.':'The house pauses while you’re here.';
  $('findCat').textContent='Find cat · '+model.zones[cat.zone];
  $('findCat').hidden=!!ctrl.actor;
  if(!help){
   let labels=[[114,105],[114,36],[51,227],[152,179],[152,285],[152,232],[77,341],[263,132]];
   showCast(false);$('jumps').replaceChildren();
   $('roster').replaceChildren();
   for(let a of model.life.actors){
    const b=document.createElement('button'),thumb=portrait(a),label=document.createElement('span'),where=document.createElement('small');
    label.textContent=a.name;let action=document.createElement('b');action.textContent=a.talking?'Talking':a.listening?'Listening':a.target.name;label.append(action);where.textContent=a.zone===7?land.district(a.pose.x,a.pose.z,a.pose.altitude):model.zones[a.zone];
    b.append(thumb,label,where);$('roster').append(b);
    if(ctrl.peers.has(a.id))action.textContent='Online · '+a.target.name;
    if(a===ctrl.actor){action.textContent=network.playing?'You · Online':'You';b.classList.add('selected')}
   }
   labels.forEach(([x,y],i)=>{let b=document.createElement('button');b.style.left=x/3.2+'%';b.style.top=y/3.82+'%';b.textContent=model.zones[i];if(i===zone)b.className='current';b.disabled=true;$('jumps').append(b)});
   const pinX=p.x>2.65?216+(p.x-2.65)*25.4:p.z<6.45?114+p.x*38.49:p.z>17.71?12+(p.x+2.65)*39.5:p.x<-1.21?12+(p.x+2.65)*54.17:90+(p.x+1.21)*32.64;
   const pinY=p.z<0?62+p.z*15.52:p.z<6.45?62+p.z*14.108:p.z<17.71?153+(p.z-6.45)*13.94:310+(p.z-17.71)*20.06;
   $('pin').setAttribute('cx',ctrl.outside?267:pinX);$('pin').setAttribute('cy',ctrl.outside?168:pinY);
  }
  hush();panel.showModal()
 }
 function volume(){
  sound=!sound;
  $('wave').setAttribute('d',sound?'M15.5 8.5q3.2 3.5 0 7M18.5 5q6.2 7 0 14':'M16 9l6 6m0-6-6 6');
  $('audio').setAttribute('aria-pressed',sound);
  if(!sound){audioCtx?.suspend();hush()}else {enableAudio();tone(578,.22)}
  show(sound?'Sound on':'Sound off',1.15)
 }
 async function full(){
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{show('Use your browser’s full screen option.')}
 }
 $('mapButton').onclick=()=>map();$('light').onclick=()=>toggle();$('fullscreen').onclick=full;
 $('close').onclick=()=>panel.close();$('help').onclick=()=>map(true);$('openCredits').onclick=()=>page('credits');$('closeCredits').onclick=()=>page('help');$('audio').onclick=volume;
 $('hint').onclick=$('touchAction').onclick=()=>use();$('reset').onclick=()=>moveTo(0);
 panel.onclick=e=>{if(ctrl.actor&&!network.ended&&!network.choosing&&e.target===panel)panel.close()};
 document.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey)return;
  if(document.getElementById('adminDebug')?.open)return;
  const k=e.key.toLowerCase();
  if(panel.open){if(e.target.tagName==='INPUT'||network.ended||network.choosing)return;if(ctrl.actor&&['m','?','r','q','i','o'].includes(k))panel.close();return}
  if(custody||ctrl.actor?.knocked)return;
  if(!e.repeat){
   if(k==='h'&&ctrl.riding){horn();return}
   if(k==='i'){e.preventDefault();backpack();return}
   if(k==='o'){e.preventDefault();phonePage();return}
   if(k==='y')toggleYard();
   if(k===' '&&!ctrl.riding&&!ctrl.action&&hop<0&&stamina>9){hop=0;stamina-=9;network.nudge()}
   if(['0','1','2'].includes(k)){if(!+k||bank.data.guns&+k){ctrl.weapon=+k;network.nudge()}else show('Not in your backpack.')}
  }
  if(k==='q'||k==='r'){e.preventDefault();if(!e.repeat)(k==='q'?actions:choose)();return}
  if(network.playing&&['w','a','s','d'].includes(k)&&!e.repeat)network.nudge();
  if(k==='x'&&!e.repeat){punch();return}
  if(k==='g'&&!e.repeat)swapCamera();
  if(k==='k'&&!e.repeat)detail();
  if(k.startsWith('arrow')||k===' ')e.preventDefault();
  if(e.repeat)return;
  if(k==='escape'&&ctrl.action)endAction();
  enableAudio();keys.add(k);if(['w','a','s','d','arrowleft','arrowright','arrowup','arrowdown'].includes(k))taps.add(k);
  if(k==='n')advanceClock();if(k==='j')trackBike();if(k==='l')toggle();if(k==='e')use();if(k==='m')map();if(k==='?')map(true);if(k==='c')crouch=!crouch;
  if(k==='h')$('hud').hidden=!$('hud').hidden;
  if(k==='b')voices();if(k==='t')speedChange();if(k==='p')speedChange(true);if(k==='v')volume();if(k==='f')full()
 });
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
 window.addEventListener('blur',()=>{stop();motor(false);ambience.quiet()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)motor(false)});document.addEventListener('visibilitychange',stop);
 document.addEventListener('pointerdown',enableAudio,{passive:true});
 // A click that locks the mouse never fires. Clicks only fire unlocked where the browser cannot lock at all;
 // a refusal after an earlier lock is just its short pause after Esc.
 let lockWorks=false,lockFails=!canvas.requestPointerLock;
 function lockRefused(){if(!lockWorks)lockFails=true;$('looking').textContent=lockFails?'Drag to look':'Click to look'}
 function lockMouse(){try{canvas.requestPointerLock()?.catch(lockRefused)}catch{lockRefused()}}
 document.addEventListener('pointerlockchange',()=>{
  locked=document.pointerLockElement===canvas;if(locked){lockWorks=true;lockFails=false}$('looking').textContent=locked?'Esc to release':'Click to look';
  stop()
 });
 function look(dx,dy,m){
  if(ctrl.riding){orbit-=dx*m;ridePitch=clamp(ridePitch+dy*m,-.59,.94);lastMouse=performance.now();changed=true;return}
  if(ctrl.action){viewAz-=dx*m;viewEl=clamp(viewEl+dy*m,-.2,1.1);return}yaw-=dx*m;pitch=clamp(pitch-dy*m,-1.373,1.334);changed=true;lastMouse=performance.now()}
 document.addEventListener('mousemove',e=>{if(locked&&!panel.open)look(e.movementX,e.movementY,.00245)});
 canvas.oncontextmenu=e=>e.preventDefault();
 $('hint').oncontextmenu=e=>e.preventDefault();
 $('touchPunch').onclick=punch;
 canvas.onpointerdown=e=>{
  if(e.button!==0||panel.open)return;
  if(locked){punch();return}
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,n:0};canvas.setPointerCapture(e.pointerId)
 };
 canvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId||locked)return;
  let x=e.clientX-drag.x,y=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.n+=abs(x)+abs(y);
  if(drag.n>3)look(x,y,e.pointerType==='touch'?.0056:.0045)
 };
 canvas.onpointercancel=()=>drag=null;
 canvas.onpointerup=e=>{
  if(e.button===2||!drag||drag.id!==e.pointerId)return;
  let was=drag;drag=null;if(was.n>5)return;
  if(ctrl.action)return;
  if(e.pointerType==='mouse'){if(lockFails)punch();if(canvas.requestPointerLock)lockMouse();return}
  if(ctrl.outside&&!ctrl.riding&&lastHint&&abs(e.clientX/innerWidth-.5)<.174&&abs(e.clientY/innerHeight-.52)<.225){outdoorUse();return}
  const obj=!ctrl.outside&&pick(ray.set(e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2,.4).unproject(cam).sub(p).normalize());
  if(obj)use(obj)
 };
 document.addEventListener('pointerlockerror',lockRefused);
 let finger=null,stick=$('stick');
 stick.onpointerdown=e=>{finger=e.pointerId;stick.setPointerCapture(finger);stick.onpointermove(e)};
 stick.onpointermove=e=>{
  if(e.pointerId!==finger)return;
  let b=stick.getBoundingClientRect(),x=e.clientX-b.x-b.width/2,y=e.clientY-b.y-b.height/2,m=max(32,Math.hypot(x,y));
  joyX=x/m;joyY=-y/m;stick.firstElementChild.style.transform='translate('+joyX*30+'px,'+(-joyY*30)+'px)'
 };
 stick.onpointerup=stick.onpointercancel=()=>{finger=null;joyX=joyY=0;stick.firstElementChild.style.transform=''};
 let glow=document.createElement('canvas');glow.width=glow.height=256;
 let c=glow.getContext('2d'),r=c.createRadialGradient(128,128,0,128,128,128);
 for(let [v,a] of [[0,.91],[.085,.66],[.24,.231],[.5,.078],[1,0]])r.addColorStop(v,'rgba(255,183,84,'+a+')');
 c.fillStyle=r;c.fillRect(0,0,256,256);
 const synth=window.speechSynthesis,caption=$('speech');
 const ambience=valleySound();
 document.addEventListener('pointerdown',ambience.prepare);
 let spoken=true,prevLine='',localVoices=[];
 function loadVoices(){
  localVoices=(synth?.getVoices()||[]).filter(v=>v.lang.toLowerCase().startsWith('si'));
 }
 loadVoices();synth?.addEventListener('voiceschanged',loadVoices);
 function hush(){if(spoken)synth?.cancel();ambience.stop()}
 function voices(){
  loadVoices();
  hush();spoken=!spoken;
  if(spoken&&!sound)volume();
  $('voiceMode').textContent=spoken?'On':'Off';
  $('voiceMode').setAttribute('aria-pressed',spoken);
  show(spoken?'Sinhala voices on':'Sinhala voices off',2.25)
 }
 $('voiceMode').onclick=voices;
 let townLine=null,eventLine=null;
 function speakEvent(name,text){eventLine={actor:{id:0,name,target:{at:p}},text,strength:1,until:t+3.55}}
 function dialogue(){
  const line=eventLine&&t<eventLine.until?eventLine:townLine&&ctrl.outside&&t<townLine.until?townLine:model.life.speech;
  if(!line||paused){caption.hidden=true;if(prevLine)hush();prevLine='';return}
  const {actor,strength}=line,at=actor.target.at,text=ambience.translate(actor,line.text);
  if(line!==eventLine&&(at.distanceTo(p)>5.65||blocked(at))){caption.hidden=true;hush();return}
  const msg=actor.name+'  '+line.text;
  if(msg!==prevLine){
   $('speaker').textContent=actor.name;$('words').textContent=text;
   if(spoken&&sound&&speedFactor===1){
    hush();
    if(!ambience.say(text)&&localVoices.length&&window.SpeechSynthesisUtterance&&!/හුත්තෝ|කැරියෝ|පකයෝ|පකෝ/.test(text)){
     const u=new SpeechSynthesisUtterance(text);
     u.voice=localVoices[actor.id%localVoices.length];u.lang='si-LK';u.volume=.68;
     u.pitch=.82+(actor.id%5)*.063;synth.speak(u)
    }
   }
   prevLine=msg
  }
  test.copy(at);test.y+=.545;test.project(cam);
  let visible=line!==eventLine&&test.z>0&&test.z<=1&&abs(test.x)<1.07&&test.y<.87&&test.y>-.72;
  caption.hidden=false;caption.style.opacity=min(1,strength+.18);
  caption.classList.toggle('aside',!visible);
  let x=visible?(1+test.x)*innerWidth*.5:innerWidth*.5,
      y=visible?(1-test.y)*innerHeight*.5:innerHeight*.79;
  let w=caption.offsetWidth/2;
  caption.style.left=clamp(x,w+12,innerWidth-w-12)+'px';
  caption.style.top=clamp(y,min(innerHeight*.37,137),innerHeight-89)+'px';
 }
 window.addEventListener('pagehide',hush);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
 function effects(){
  if(fx.width!==innerWidth||fx.height!==innerHeight){fx.width=innerWidth;fx.height=innerHeight}
  ink.clearRect(0,0,fx.width,fx.height);ink.globalCompositeOperation='screen';
  if(ctrl.outside&&day<.9&&land.detail!==false){
   for(let [x,y,z] of land.lamps){
    if(y<1.9||abs(x-p.x)>14||abs(z-p.z)>14)continue;
    test.set(x,y,z);let d=test.distanceTo(p);
    if(d>14||blocked(test))continue;
    test.project(cam);if(test.z<0||test.z>=1||abs(test.x)>1.3||abs(test.y)>1.3)continue;
    let size=innerHeight*1.19/max(2,d);ink.globalAlpha=.49*(1-day)*min(1,(14-d)*.32);
    ink.drawImage(glow,(1+test.x)*innerWidth*.5-size,(1-test.y)*innerHeight*.5-size,2*size,2*size)
   }
   ink.globalAlpha=1
  }
  for(let b of model.bulbs){
   if(!lights[b.zone]||b.at.distanceToSquared(p)>110)continue;
   test.copy(b.at).project(cam);if(test.z<0||test.z>1||abs(test.x)>1.48||abs(test.y)>1.4||blocked(b.at))continue;
   let s=innerHeight*.76/p.distanceTo(b.at);
   ink.drawImage(glow,(test.x+1)*innerWidth/2-s,(1-test.y)*innerHeight/2-s,s*2,s*2)
  }
  if(zone===4){
   for(let k=0;k<5;k++){
    let phase=(t*.55+k/5)%1;
    test.set(.54+.069*cos(k*5+t*2)+.05*phase,1.25+phase*.44,17.144+.039*sin(k*7+t)).project(cam);
    if(test.z<0||test.z>=1)continue;
    const r=innerHeight*(.024+phase*.068)/max(.45,Math.hypot(p.x-.54,p.z-17.144));
    ink.globalAlpha=.115*sin(phase*PI);ink.drawImage(glow,(1+test.x)*innerWidth/2-r,(1-test.y)*innerHeight/2-r,r*2,r*2)
   }
   ink.globalAlpha=1
  }
  // Billows are projected from the animated mouth. The ember follows the hand.
  for(const actor of model.life.actors){
   const q=actor.pose;
   if(!q.smoke||actor.zone!==zone||blocked(actor.target.at))continue;
   const fp=actor.hidden;
   function smokePoint(pt,size,opacity,color){
    test.copy(pt).project(cam);if(test.z<0||test.z>=1)return;
    let x=(test.x+1)*innerWidth/2,y=(1-test.y)*innerHeight/2,r=innerHeight*size/max(.42,pt.distanceTo(cam.position));
    const g=ink.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    ink.globalAlpha=opacity;ink.fillStyle=g;ink.fillRect(x-r,y-r,2*r,2*r)
   }
   const from=actor.neck.localToWorld(new V(0,.066,.12)),tip=actor.tip.localToWorld(new V());
   if(!fp)smokePoint(tip,q.light?.08:.029,q.light?1:.79,'#ff9438');
   for(let j=0;j<10;j++){
    const age=(t*.55+j/10)%1,cloud=j<6;
    if(cloud&&!q.exhale)continue;
    const r=cloud?.13:.047,amount=cloud?q.exhale*.26:.14*q.smoke;
    const origin=(cloud?from:tip).clone();
    origin.x+=.053*sin(8*age+2*t)+sin(q.yaw)*r*age*3;origin.z+=.043*cos(7*age)+cos(q.yaw)*r*age*3;origin.y+=age*.52;
    smokePoint(origin,.026+age*r,amount*(1-age),'#d1d6ed')
   }
   ink.globalAlpha=1
  }

  if(pet>0||ctrl.action==='pet'){
   const a=model.targets.find(k=>k.type==='cat');
   test.copy(a.at);test.y+=.29+.084*sin(t*3);test.project(cam);
   if(test.z>0&&test.z<1){ink.globalCompositeOperation='source-over';ink.font='32px sans-serif';ink.fillStyle='#ff8372';ink.fillText('♥',(test.x+1)*innerWidth/2-13,(1-test.y)*innerHeight/2)}
  }
 }
 // Foot travel and the motorcycle share the same world position.
 let roadcam=true,orbit=0,ridePitch=0,rideTime=0,lastMini=-1,chirp=.7,engineNote,volumeNode;
 const outdoors=()=>!!ctrl.outside;
 function motor(on){
  on=on&&sound&&!document.hidden;
  if(on&&audioCtx&&sound&&!engineNote){
   engineNote=audioCtx.createOscillator();engineNote.type='triangle';volumeNode=audioCtx.createGain();
   volumeNode.gain.value=0;engineNote.connect(volumeNode).connect(audioCtx.destination);engineNote.start()
  }
  if(!engineNote)return;
  if(!on){engineNote.stop();engineNote=null;return}
  let k=abs(land.bike.speed);
  if(isSuper(land.bike)){
   // Revs climb through each gear and drop on the change.
   const top=valleyRules.tune[land.bike.num][0]/5.2,gear=min(5,Math.floor(k/top)),rev=(k-gear*top)/top;
   engineNote.type='sawtooth';engineNote.frequency.setTargetAtTime(58+gear*7+rev*74+sin(rideTime*31)*1.5,audioCtx.currentTime,.05);
   volumeNode.gain.setTargetAtTime(.018+.012*rev,audioCtx.currentTime,.05);return
  }
  engineNote.type='triangle';
  engineNote.frequency.setTargetAtTime(46+3.85*k+sin(rideTime*27)*2,audioCtx.currentTime,.038);
  volumeNode.gain.setTargetAtTime(.045+k*.002,audioCtx.currentTime,.04)
 }
 function horn(level=1,send=true){
  if(level<=0||send&&(!ctrl.riding||ctrl.passenger))return;
  if(send){enableAudio();network.send('horn',land.bike.num)}
  tone(330,.29,.042*level,330,'square');tone(440,.25,.034*level,440,'square')
 }
 $('honk').onclick=()=>horn();
 function landscapeUI(){
  let out=outdoors(),ride=ctrl.riding;
  $('honk').hidden=!ride||ctrl.passenger;
  $('openActions').firstChild.textContent=ride?'Fares ':'Activities ';
  $('light').title=ride?'Headlights (L)':'Switch lights (L)';
  $('light').setAttribute('aria-label',$('light').title);
  $('light').setAttribute('aria-pressed',ride?!!land.bike.lights:lights[zone]);
  document.body.classList.toggle('outside',out);document.body.classList.toggle('riding',!!ride);
  $('mapButton').title=out?'Valley map (M)':'House map (M)';$('mapButton').setAttribute('aria-label',out?'Open valley map':'Open house map');
  const k=$('keys').children;
  k[0].lastChild.textContent=ride?' Ride':' Walk';
  k[2].innerHTML=ride?'<kbd>Space</kbd> Brake':out?'<kbd>M</kbd> Map':'<kbd>L</kbd> Lights';
  k[3].innerHTML=ride?'<kbd>E</kbd> Park':'<kbd>E</kbd> Interact';
  $('ride').querySelector('span').textContent=ride?'Park':'Find bike';
  $('ride').title=ride?'Park the motorcycle (E)':'Find the motorcycle (J)';
  $('ride').querySelector('kbd').textContent=ride?'E':'J';
  aim=null;lastHint='';$('hint').classList.remove('show');$('dot').classList.remove('active');
  if(out){
   zone=7;
   $('area').textContent=land.district(p.x,p.z,alt)
  }
  changed=true;lastMini=-1
 }
 let seatRequest=false,lastYard=false,hop=-1,stamina=100,wanted=0,lost=0,lockUntil=0,custody='',lastDeath=-1,rounds=0,weather=0,lastImpact=-10000,lastTrafficImpact=-10000,crash=null,pendingCrash=null,testCar=null,testStatus=null;
 const officer=ctrl.officer={x:31,z:-12,yaw:0,ready:true,width:1.86,length:4.35},crime=new Map(),harm=new Map(),routePolice=bayNavigation(land.routes);
 const sites={hospital:[2368,-98],police:[2428,-98],jail:[2580,-185],},pumps=valleyRules.pumps;
 const meters=(x,z)=>Math.hypot(p.x-x,p.z-z);
 const inYard=()=>abs(p.x)<2.9&&p.z<.2&&p.z> -5.7;
 function nearestBike(){
  const valid=land.fleet.filter(v=>v.towed?!v.riding:v.driver==null||v.passengers.length+v.fares<valleyRules.seats(v.num));
  return valid.sort((a,b)=>meters(a.x,a.z)-meters(b.x,b.z))[0]||land.bike
 }
 function toggleYard(){
  if(!inYard())return show('The roller is at the back of the bike yard.');
  if(abs(p.z+3.35)<.6&&model.yard.open)return show('Step away from the roller first.');
  model.yard.open=!model.yard.open;gateChanged();tone(113,.64,.078,53,'triangle')
 }
 function vehiclePrompt(){
  if(ctrl.riding)return;
  const v=nearestBike(),d=meters(v.x,v.z),back=inYard()&&abs(p.z+3.35)<1.35;
  if(back&&(!model.yard.open||d>1.2))return {run:toggleYard,label:(model.yard.open?'Close':'Open')+' yard roller'};
  const big=isSuper(v)||isVan(v);
  if(isVan(v)&&d<3&&v.driver==null&&!canDrive(v))return network.playing?{run:vanPage,label:'Bodima van · For sale'}:undefined;
  if(v.towed)return d<2.9&&!v.riding?{run:()=>towPage(v),label:v.name+' · Towed · Fine '+cash(valleyRules.fine(v.num))}:undefined;
  if(big&&d<2.9&&v.driver==null&&!canDrive(v)&&ctrl.actor)return {run:()=>carPage(v),label:v.name+' · '+cash(valleyRules.prices[v.num])};
  if(d<2.14&&v.driver==null&&!canDrive(v)&&ctrl.actor)return {run:()=>navigate(valleyRules.dealer),label:v.name+' locked · Find Valley Motors'};
  if(d<(big?2.85:2.14)&&abs(alt-land.surfaceAt(v.x,v.z))<1&&!(p.z< -3.35&&v.z> -3.35&&!model.yard.clear))
   return {run:()=>mount(v),label:(v.driver!=null?'Ride pillion · ':'Ride · ')+v.name+(inYard()?'   /   Y Roller':'')}
 }
 function park(send=true){
  if(ctrl.riding){
   const v=land.bike;
   if(!ctrl.passenger&&hire){hire=null;land.trip=null;show('Fare cancelled')}
   if(send)network.send('park',v.num,[v.x,v.z,v.yaw,v.fuel,v.condition]);
   if(!ctrl.passenger){v.speed=v.lean=0;v.driver=null}
   if(!ctrl.passenger){v.passengers=[];v.fares=0}ctrl.seat=0;ctrl.vehicle=-1;ctrl.passenger=ctrl.riding=false;ctrl.slope=ctrl.bank=0;
   orbit=ridePitch=0;motor(false)
  }
 }
 function sit(v,guest){
  endAction();land.bike=v;ctrl.outside=true;ctrl.riding=true;ctrl.passenger=guest;ctrl.vehicle=v.num;ctrl.weapon=0;
  if(!guest){v.driver=ctrl.actor.id;if(isSuper(v)&&(bank.data.paint[v.num]||0)!==(v.skin||0))respray(v,bank.data.paint[v.num]||0)}
  ctrl.seat=guest?max(0,v.passengers.indexOf(ctrl.actor.id)):0;tracking=false;roadcam=true;orbit=ridePitch=pitch=0;
  yaw=v.yaw;p.x=v.x;p.z=v.z;alt=land.surfaceAt(p.x,p.z);p.y=alt+1.5;
  if(inYard()&&!model.yard.open)toggleYard();
  stop();landscapeUI();tone(45,.39,.09,107,'triangle');
  show(guest?'Passenger · E to get off':'W/S Drive · Space Brake · E Park · L Lights · H Horn'+(v.kind==='tuk'?' · Q Fares':''),3)
 }
 function mount(v=nearestBike()){
  if(seatRequest||crash)return;
  if(ctrl.riding){
   park();
   for(let a of [PI/2,-PI/2,PI,0]){
    let x=p.x+.88*sin(yaw+a),z=p.z+.88*cos(yaw+a);
    if(canStep(x,z)){p.x=x;p.z=z;break}
   }
   ctrl.outside=!inHouse(p.x,p.z);pitch=-.28;stop();landscapeUI();updateRoom(true);network.nudge();return
  }
  if(meters(v.x,v.z)>(isSuper(v)||isVan(v)?2.95:2.4))return;
  if(v.towed)return towPage(v);
  const guest=v.driver!=null;if(!guest&&!canDrive(v))return show('Locked · Buy at Valley Motors');
  if(network.playing){seatRequest=true;network.send('board',v.num,+guest);show('Taking seat…');return}
  sit(v,false)
 }
 // Everyone on a vehicle is drawn where the vehicle is on this screen. Their own
 // reports describe where they saw it, which is always a little behind.
 function seatRiders(){
  const me=ctrl.actor?.id;
  for(const [id,q] of ctrl.peers){
   q.track?.calm(ctrl.passenger&&land.bike.driver===id);
   if(!q.riding||!q.passenger)continue;
   const driver=land.fleet[q.vehicle]?.driver,d=driver===me?ctrl:ctrl.peers.get(driver);
   if(d&&d!==q&&d.riding&&!d.passenger&&d.vehicle===q.vehicle){for(const k of ['x','z','yaw','altitude','bank','slope'])q[k]=d[k]}
  }
 }
 function progress(){
  return {x:p.x,z:p.z,alt,yaw,bank:bank.data,weapon:ctrl.weapon||0,wanted,custody,left:Math.max(0,lockUntil-Date.now()),lastDeath,rounds}
 }
 function resumeProgress(d){
  if(!d||!Number.isFinite(d.x)||!Number.isFinite(d.z)||!Number.isFinite(d.yaw))return;
  bank.restore(d.bank);market.sync(true);
  p.x=d.x;p.z=d.z;alt=land.surfaceAt(d.x,d.z,+d.alt||0);yaw=d.yaw;p.y=alt+1.52;ctrl.outside=!inHouse(p.x,p.z);
  ctrl.weapon=valleyRules.guns[d.weapon-1]?d.weapon:0;
  rounds=+d.rounds||0;wanted=clamp(+d.wanted||0,0,5);lockUntil=Date.now()+min(120000,+d.left||0);
  custody=['Hospital','Custody'].includes(d.custody)?d.custody:'';lastDeath=d.lastDeath||-1;
  if(wanted)Object.assign(officer,{x:p.x+21,z:p.z});
  landscapeUI();updateRoom(true);show('Welcome back · '+ctrl.actor.name,3)
 }
 function saveSolo(){
  try{localStorage.setItem('valley.world.13',JSON.stringify({actor:ctrl.actor.id,t,offset,lights,door:model.gate.open,yard:model.yard.open,fleet:land.fleet.map(v=>[v.x,v.z,v.yaw,v.fuel,v.condition,v.skin||0]),player:progress()}));show('Game saved')}catch{show('Save unavailable on this device')}
 }
 function loadSolo(){
  const w=JSON.parse(localStorage.getItem('valley.world.13')||'null');
  if(!w)return;
  takeOver(life.actors[w.actor]);t=w.t;offset=w.offset;Object.assign(lights,w.lights);model.gate.open=w.door;model.yard.open=w.yard;
  land.fleet.forEach((v,i)=>{if(w.fleet[i])[v.x,v.z,v.yaw,v.fuel,v.condition,v.skin=0]=w.fleet[i]});
  resumeProgress(w.player);engine.relight()
 }
 function world(state,queue,first){
  const me=ctrl.actor.id;ctrl.crew=state.crew||null;
  if(first){wanted=0;custody="";lastDeath=-1;harm.clear();for(const n of [...life.actors,...land.crowd])n.dead=false;bank.restore(state.progress?.bank||{});market.sync(true);resumeProgress(state.progress)}
  if(!queue.some(e=>e.type==='yard')){
   lastYard=model.yard.open=!!state.yard;if(first)model.yard.amount=+lastYard
  }
  if(!queue.some(e=>['board','park'].includes(e.type))){
   for(const row of state.bikes){
    const v=land.fleet[row.num];if(!v)continue;
    const skin=queue.some(e=>e.type==='livery'&&e.value===row.num)?v.skin:row.skin||0;
    if(!(ctrl.riding&&!ctrl.passenger&&row.driver===me&&v.num===ctrl.vehicle))Object.assign(v,row);
    else {v.passengers=row.passengers||[];v.fares=row.fares||0;if(!queue.some(e=>e.type==='headlights'))v.lights=row.lights}
    v.skin=skin;v.towedAt=v.towed?(v.towed.at-land.epoch)/1000:0
   }
   const vehicle=state.bikes.find(v=>v.driver===me||v.passengers?.includes(me));
   if(vehicle&&!ctrl.riding)sit(land.fleet[vehicle.num],vehicle.driver!==me);
   if(vehicle&&ctrl.passenger)ctrl.seat=vehicle.passengers.indexOf(me);
   if(hire&&vehicle&&!queue.some(e=>e.type==='fares')&&vehicle.fares!==hire.count){hire=land.trip=null;show('Seats taken · choose another fare')}
   if(!vehicle&&ctrl.riding){park(false);ctrl.outside=!inHouse(p.x,p.z);landscapeUI();updateRoom(true);show('Ride ended')}
   if(!vehicle&&seatRequest)show('Seat unavailable. Move closer or try another bike.');
   seatRequest=false
  }
  for(const hit of state.impacts){
   const elapsed=state.now-hit.seen;
   if(hit.target==='a'+me&&ctrl.officerFoot?.policePending){
    if(hit.hp>0)continue;
    ctrl.officerFoot.policePending=false
   }
   if(!first&&!hit.hp&&hit.source===me&&hit.target!=='a'+me&&crime.get(hit.target)!==hit.seen&&elapsed<5000){
    crime.set(hit.target,hit.seen);pursue(3)
   }
   if(!(custody&&hit.target==='a'+me))harm.set(hit.target,{...hit,end:Date.now()+30000-elapsed})
  }
 }
 function sentence(kind,time){
  if(custody)return;
  ctrl.officerFoot=null;inspect=roadwork.inspection();inspectionActive=false;job=hire=land.trip=null;
  if(panel.open)panel.close();
  wanted=lost=ctrl.weapon=0;custody=kind;lockUntil=Date.now()+time;
  const sick=kind==='Hospital',loc=sick?sites.hospital:sites.jail;
  harm.delete('a'+ctrl.actor.id);ctrl.actor.knocked=false;ctrl.actor.falling=0;
  if(!sick)network.send('police_custody',0)
  outdoorSpot(...loc,0,-.08);if(sick){bank.charge('Emergency treatment',-1000);market.sync()}
  network.persist()
 }
 // Each patrol drives a long round of its own district, the same on every screen.
 const patrols=ctrl.patrols=[[336,229],[10,342],[-6,-344],[354,-17],[-339,-7],[2410,-85],[12,-12]].map(([x,z],i)=>
  ({x,z,round:land.roadNet.round(x,z,41+i),yaw:0,ready:false,width:1.86,length:4.35,delay:0,lastTime:null}));
 const beat=land.roadNet.round(31,-12,97);
 let chaseRoute=[],reroute=0,alarm=0;
 function pursue(count){
  if(custody)return;
  if(!wanted&&meters(officer.x,officer.z)>75){
   const a=land.routes.flat().filter(o=>meters(o.x,o.z)>26&&meters(o.x,o.z)<55);
   Object.assign(officer,a.length?{x:a[0].x,z:a[0].z}:{x:p.x+27,z:p.z})
  }
  wanted=min(5,wanted+count);lost=0;reroute=0;
  show('හෝමාගම පොලිසිය  ·  Wanted '+wanted+'/5',3)
 }
 function patrol(dt){
  tidyPreviews();
  for(const [index,car] of patrols.entries()){
   const elapsed=car.lastTime===null?0:max(0,min(.2,t-car.lastTime));car.lastTime=t;
   const {x,z,h:yaw}=car.round.at((t-car.delay)*6.6+index*61);
   const candidate={x,z,yaw,ready:true,width:car.width,length:car.length};
   const players=[ctrl,...ctrl.peers.values()];
   const blocked=players.some(q=>q.outside&&trafficDepth(candidate,q.x,q.z,q.riding?.7:.35,q.altitude||0)>0)||
    land.fleet.some(v=>abs(x-v.x)<5&&abs(z-v.z)<5&&trafficDepth(candidate,v.x,v.z,v.kind==='car'?.99:v.kind==='tuk'?.67:.41,land.surfaceAt(v.x,v.z))>0);
   if(car.ready&&blocked)car.delay+=elapsed;
   else Object.assign(car,{x,z,yaw,ready:true})
  }
  ctrl.chasing=!!wanted;
  const d=meters(officer.x,officer.z);
  if(wanted){
   if(d>65)lost+=dt;else lost=0;
   if(lost>10){wanted--;lost=0;if(!wanted){show('Pursuit ended');return}}
   if(d<10&&!ctrl.officerFoot){
    ctrl.officerFoot={x:officer.x+1.3*cos(officer.yaw),z:officer.z-1.3*sin(officer.yaw),yaw:officer.yaw,walk:0,attackAt:0,arrestAt:0};
    show('An officer is approaching',2)
   }
   if(ctrl.officerFoot){
     const foot=ctrl.officerFoot,dx=p.x-foot.x,dz=p.z-foot.z,distance=Math.hypot(dx,dz);
     if(foot.defeated){
      if(performance.now()-foot.defeatedAt>15000)ctrl.officerFoot=null;
      return
     }
     foot.yaw=Math.atan2(dx,dz);
     const nearby=distance<1.7&&Math.abs(land.surfaceAt(foot.x,foot.z)-alt)<1.5;
     if(nearby&&ctrl.actor?.knocked){
      if(!foot.arrestAt)foot.arrestAt=performance.now()+2500;
      if(performance.now()>=foot.arrestAt){sentence('Custody',120000);return}
      return
     }
     foot.arrestAt=0;
     if(nearby){
      if(!foot.attackAt)foot.attackAt=performance.now()+1500;
      if(performance.now()>=foot.attackAt){
       foot.attackAt=performance.now()+1800;foot.strike=performance.now();
       // Apply the knockout immediately, and use the existing damage event so
       // older running servers can relay it without a world-resetting restart.
       harm.set('a'+ctrl.actor.id,{hp:0,end:Date.now()+30000,source:null});
       ctrl.actor.knocked=true;ctrl.actor.falling=ctrl.animTime;
       if(ctrl.riding){park();landscapeUI()}
       stop();hop=-1;ctrl.jump=0;
       if(network.playing){foot.policePending=true;network.send('shot','a'+ctrl.actor.id)}
       show('Knocked down · Another player can revive you',3)
      }
      return
     }
     foot.attackAt=0;
     if(d>40&&!ctrl.actor?.knocked){ctrl.officerFoot=null;return}
     const step=Math.min(distance,2.8*dt),x=foot.x+dx/(distance||1)*step,z=foot.z+dz/(distance||1)*step;
     const level=land.surfaceAt(foot.x,foot.z);
     if(land.can(x,z,.2,level)){foot.x=x;foot.z=z;foot.walk+=step*5}
     else if(land.can(x,foot.z,.2,level)){foot.x=x;foot.walk+=step*5}
     else if(land.can(foot.x,z,.2,level)){foot.z=z;foot.walk+=step*5}
     return
   }
   if((alarm-=dt)<0&&d<70){tone(560,.4,.025,895);tone(895,.4,.025,560,'sine',.4);alarm=1}
   if((reroute-=dt)<0){reroute=1.7;chaseRoute=routePolice(officer,{x:p.x,z:p.z}).slice(1)}
   while(chaseRoute.length>1&&Math.hypot(officer.x-chaseRoute[0].x,officer.z-chaseRoute[0].z)<3)chaseRoute.shift();
   const a=d<24||!chaseRoute.length?p:chaseRoute[0];
   officer.yaw=Math.atan2(a.x-officer.x,a.z-officer.z);
   // Leave room around the player for the officer to dismount and approach.
   const clearance=8,step=min(max(0,d-clearance),dt*(d<12?2.8:4.5+wanted*.65));
   const x=officer.x+step*sin(officer.yaw),z=officer.z+step*cos(officer.yaw);
   if(Math.hypot(x-p.x,z-p.z)>=clearance){officer.x=x;officer.z=z}
  }else{
   ctrl.officerFoot=null;
   const q=beat.at(t*8+76);officer.yaw=q.h;officer.x=q.x;officer.z=q.z
  }
 }
 // Street sales pass their size on; the server already knows about phone orders.
 ctrl.sale=n=>{
  const law=valleyRules.law,level=network.playing?valleyRules.heated(ctrl.crew?.heat?.v||0):0;if(n&&network.playing)network.send('heat_sale',n);
  if(Math.random()<law.plain[level]){pursue(1);return show('Plain-clothes police! Get away',4)}
  const car=[officer,...patrols].find(a=>meters(a.x,a.z)<law.sight[level]&&clearPath(new V(a.x,land.surfaceAt(a.x,a.z)+1.4,a.z)));
  if(car){if(!wanted)Object.assign(officer,{x:car.x,z:car.z,yaw:car.yaw});pursue(1)}
 };
 function tickWorld(dt){
  watchParking(dt);
  if(!ctrl.actor||!bank.data){ctrl.jump=0;return}
  if(custody){
   const left=Math.ceil((lockUntil-Date.now())/1000);
   if(left>0){stop();$('hold').hidden=false;$('hold').textContent=custody+'  ·  '+left+'s  ·  '+(custody==='Hospital'?'Treatment Rs 1,000':'Release Rs 3,000')}
   else{
    if(custody==='Custody'){bank.charge('Police release',-3000);market.sync();outdoorSpot(...sites.police,0,-.08)}
    custody='';$('hold').hidden=true;network.persist()
   }
  }
  for(const [key,h] of harm){
   const target=key[0]==='a'?life.actors[+key.slice(1)]:land.crowd.find(n=>n.id===+key.slice(1));
   if(!target)continue;
   const down=h.hp===0&&Date.now()<h.end;
   // A successful revive replaces the hit with full HP before the timer expires.
   if(target===ctrl.actor&&h.hp===0&&!down&&!custody){
    sentence('Hospital',0);show('Treated at hospital · Rs 1,000',4);continue
   }
   if(down&&!target.knocked){
    target.knockX=target.x??target.pose?.x;target.knockZ=target.z??target.pose?.z;
    target.falling=ctrl.animTime;
    if(target===ctrl.actor){if(ctrl.riding){park();landscapeUI()}stop();show('Knocked down · Get revived within 30 s or pay Rs 1,000 at hospital',5)}
   }
   if(!down&&target.knocked&&target===ctrl.actor)show('You are back on your feet',3);
   target.knocked=down;target.dead=false;
   if(!down)target.falling=0;
   if(Date.now()>=h.end)harm.delete(key)
  }
  if(!paused){patrol(dt);roadTick(dt)}
  ctrl.jump=hop<0?0:max(0,3.24*hop*(1-hop));if(hop>=0)hop=hop>=1?-1:hop+dt*1.38;
  const run=keys.has('shift')&&ctrl.walk>0&&!ctrl.riding;
  stamina=clamp(stamina+dt*(run?-9:6),0,100);
  if(!paused)bank.data.hunger=max(0,bank.data.hunger-dt*(run?.115:.042));
  const hp=harm.get('a'+ctrl.actor.id)?.hp??4;
  weather=sin(t*.021)>.84&&Math.cos(t*.009)<.8;
  const st=(wanted?'★'.repeat(wanted)+'  ':'')+(bank.data.cash<0?'DEBT  ':'')+'♥ '+hp*25+'   /   Food '+Math.round(bank.data.hunger)+'   /   Run '+Math.ceil(stamina)+(network.playing&&ctrl.crew?.heat?.v?'   /   Heat '+ctrl.crew.heat.v:'')+(weather?'  ·  Rain':'');
  const eq=ctrl.can>0&&shed.inside(p.x,p.z)?'Watering can   '+ctrl.can+' of 6':ctrl.riding?(ctrl.passenger?'Passenger · ':'')+land.bike.name+'   Fuel '+Math.ceil(land.bike.fuel)+'   Body '+Math.ceil(land.bike.condition):ctrl.weapon?valleyRules.guns[ctrl.weapon-1].name+'  ·  '+bank.data.ammo:'Backpack   I';
  phoneTick();
  if($('vitals').textContent!==st)$('vitals').textContent=st;
  if($('gearKey').textContent!==eq)$('gearKey').textContent=eq;
  $('vitals').classList.toggle('danger',!!wanted||hp<2||!!ctrl.crew?.heat?.raid)
 }
 const underRoof=()=>land.vault.inside(p.x,p.z)||land.premises.inside(p.x,p.z)||land.showroom.covered(p.x,p.z)||land.empire.inside(p.x,p.z);
 function climate(){
  if(!weather||!ctrl.outside||campus()?.v>24||underRoof())return;
  const g=ink;g.save();g.strokeStyle='#ddf1ff70';g.fillStyle=t%13<.085?'#e5f3ffab':'#16304928';
  g.fillRect(0,0,innerWidth,innerHeight);g.beginPath();
  for(let i=1;i<=160;i++){let x=(i*147.9+t*60)%innerWidth,y=(i*i*17+t*(810+37*(i%8)))%innerHeight;g.moveTo(x,y);g.lineTo(x+2,y+15)}
  g.stroke();g.restore()
 }
 function menu(title,info=''){
  page('kit');$('kitTitle').textContent=title;$('kitInfo').textContent=info;
  const box=$('kitRows');box.replaceChildren();openPanel();
  return (label,text,fn)=>{
   const row=document.createElement('button'),span=document.createElement('span'),val=document.createElement('strong');
   span.textContent=label;val.textContent=text;row.append(span,val);if(fn)row.onclick=fn;else row.disabled=true;box.append(row)
  }
 }
 function backpack(){
  if(custody)return;
  const d=bank.data,row=menu('Backpack',ctrl.actor.name+'   /   Rs '+d.cash.toLocaleString()+'   /   Food '+Math.floor(d.hunger)+'%');
  if(!ctrl.outside)row('Change outfit',valleyRules.outfits[d.outfit][0]+'  ›',wardrobe);
  row('Work & vehicles','Jobs, fares, garage  ›',workMenu);
  if(ctrl.riding&&!ctrl.passenger)row('Headlights',land.bike.lights?'On':'Off',()=>{toggle();backpack()});
  if(network.playing&&ctrl.crew?.mine)row('Shared safe and workshop',cash(ctrl.crew.mine.money)+'  ›',crewMenu);
  if(ctrl.crew?.phone)row('Phone orders',(ctrl.crew.phone.orders.length||'No')+' open  ›',phonePage);
  row('Wallet & bay contacts',bank.count()+' packs  ›',()=>market.open());
  if(delivery)row('Parcel for '+delivery.name,'Rs '+d.fare,()=>atlas());
  for(const [i,n] of Object.entries(d.items)){
   const it=land.shops[i]?.item;if(!it)continue;
   const food=valleyRules.food(it);row(it+'  × '+n,food?'Eat':'Packed',food?()=>{
    if(bank.eat(+i,land.shops)){d.hunger=min(100,d.hunger+32);stamina=100;ctrl.snack=t+1.55;bank.save();market.sync();panel.close();show('Ate '+it);tone(362,.17)}
   }:null)
  }
  d.stock.forEach((n,i)=>{if(n)row(bank.products[i].name,'× '+n)});
  if(d.guns)row('Unarmed · '+d.ammo+' rounds stored','Fists  0',()=>{ctrl.weapon=0;panel.close()});
  for(let i=1;i<=2;i++)if(d.guns&i)row(valleyRules.guns[i-1].name,'Equip  '+i,()=>{ctrl.weapon=i;network.nudge();panel.close()});
  if(d.finishes.some((v,i)=>v>1&&d.guns&i+1))row('Weapon skins','Change  ›',()=>skins());
  if(!ctrl.passenger&&(ctrl.riding||meters(nearestBike().x,nearestBike().z)<2.3))row('Fuel & repairs','Service  ›',()=>service(ctrl.riding?land.bike:nearestBike()));
  if(network.playing){
   row('Save world','Save',()=>{panel.close();network.save()});
   for(const [id,q] of ctrl.peers)if(meters(q.x,q.z)<4)row('Give to '+life.actors[id].name,'Choose  ›',()=>gifts(id))
  }else row('Save world on this device','Save',()=>{panel.close();saveSolo()})
 }
 // Skins you own, from the backpack; every skin when standing with the monk.
 function skins(id=0,free=false){
  const d=bank.data;
  if(!id){
   const row=menu('Weapon skins','Friends see the skin you choose.');
   for(let i=1;i<=2;i++)if(d.guns&i)row(valleyRules.guns[i-1].name,valleyRules.skins[d.skins[i-1]][0]+'  ›',()=>skins(i));
   return row('Back to backpack','‹',backpack)
  }
  const row=menu(valleyRules.guns[id-1].name+' skins',free?'All free. Skins you take stay in your backpack.':'Skins from the storeroom.');
  valleyRules.skins.forEach(([name,colour],n)=>{
   const owned=d.finishes[id-1]>>n&1;if(!owned&&!free)return;
   row(name,d.skins[id-1]===n?'Applied':owned?'Apply':'Take free',()=>{
    if(free&&!atKeeper()||!bank.skin(id,n,free))return;
    ctrl.weapon=id;market.sync();network.persist();network.nudge();tone(520,.12,.04,780);skins(id,free)
   });
   $('kitRows').lastChild.style.borderLeft='7px solid #'+colour.toString(16).padStart(6,'0')
  });
  row('Back','‹',free?storeroom:()=>skins())
 }
 const atKeeper=()=>ctrl.outside&&!ctrl.riding&&!land.vault.monk.dead&&roadwork.distance(p,land.vault.keeper)<2.7&&land.vault.inside(p.x,p.z);
 function storeroom(){
  if(!atKeeper())return;
  const d=bank.data,row=menu('Temple storeroom','Loku Hamuduruwo  /  Everything here is free.');
  valleyRules.guns.forEach((gun,i)=>{
   const id=i+1,owned=d.guns&id;
   row(gun.name,owned?ctrl.weapon===id?'In hand':'Equip  '+id:'Take free',()=>{
    if(!atKeeper())return;
    if(!owned)bank.donate(id);
    ctrl.weapon=id;market.sync();network.persist();network.nudge();tone(392,.16,.05,588);storeroom()
   });
   if(owned)row(gun.name+' skins',valleyRules.skins[d.skins[i]][0]+'  ›',()=>skins(id,true))
  });
  row('Ammunition · '+d.ammo+' rounds',d.ammo<120?'Fill up free':'Full',d.ammo<120?()=>{if(!atKeeper())return;bank.donate(0);market.sync();network.persist();tone(300,.1,.04,420);storeroom()}:null)
 }
 function gifts(id){
  const d=bank.data,row=menu('Give to '+life.actors[id].name,'Send an item or money to a nearby friend.');
  const send=(k,n)=>{network.send('gift',id+':'+k+':'+n);bank.save();market.sync();panel.close();show('Sent to '+life.actors[id].name)};
  for(let n of [100,500,1000])if(d.cash>=n)row('Rs '+n,'Give',()=>{bank.charge('Gift',-n);send('cash',n)});
  for(const [i,n] of Object.entries(d.items))if(n&&land.shops[i])row(land.shops[i].item,'Give 1',()=>{if(!--d.items[i])delete d.items[i];send('item',i)});
  d.stock.forEach((n,i)=>{if(n)row(bank.products[i].name,'Give 1',()=>{d.stock[i]--;send('pack',i)})});
  if(d.ammo>=8)row('Ammunition','Give 8',()=>{d.ammo-=8;send('ammo',8)})
 }
 function gift(e){
  const [id,type,index]=e.detail.split(':'),i=+index,d=bank.data;
  if(+id!==ctrl.actor.id)return;
  if(type==='cash')bank.charge('From '+life.actors[e.slot].name,i);
  else if(type==='item'&&land.shops[i])d.items[i]=(d.items[i]||0)+1;
  else if(type==='pack'&&bank.products[i])d.stock[i]++;
  else if(type==='ammo')d.ammo+=i;
  bank.save();market.sync();show('Gift from '+life.actors[e.slot].name)
 }
 let hire=null,inspectionActive=false,inspect=roadwork.inspection(),job=null;
 const locations=roadwork.checkpoints(land);
 const isSuper=v=>valleyRules.isSuper(v.num),isVan=v=>v.num===valleyRules.van;
 const canDrive=v=>isVan(v)?!!ctrl.crew?.big?.van:valleyRules.canDrive(ctrl.actor?.id,v.num,bank.data?.owned);
 const cash=n=>'Rs '+n.toLocaleString('en-US');
 const nearest=points=>points.reduce((a,b)=>roadwork.distance(p,a)<roadwork.distance(p,b)?a:b);
 function navigate(goal){
  tracking=false;land.destination=goal;panel.close();show(goal?'Tracking '+goal.name:'Route cleared');lastMini=-1
 }
 function wardrobe(){
  if(ctrl.outside)return;
  const d=bank.data,row=menu('Change outfit','Boarding  /  Press G to see your outfit in third person.');
  valleyRules.outfits.forEach(([name,top,bottom],i)=>{
   row(name,d.outfit===i?'Wearing':'Wear',()=>{d.outfit=i;bank.save();market.sync();engine.relight();network.persist();panel.close();show(name+' · Outfit changed')});
   if(i)$('kitRows').lastChild.style.borderLeft='7px solid #'+top.toString(16).padStart(6,'0')
  })
 }
 function sales(){
  const d=bank.data,row=menu('Valley Motors',cash(d.cash)+'  /  Car keys stay with your character. Track your purchase to collect it.');
  for(const [key,price] of Object.entries(valleyRules.prices)){
   if(isSuper({num:+key}))continue;
   const v=land.fleet[+key],owned=canDrive(v);
   row(v.name+' · '+v.kind,owned?'Track':cash(price),()=>{
    if(owned)return navigate(v);
    if(d.cash<price){$('kitInfo').textContent='You need '+cash(price-d.cash)+' more.';return}
    const confirm=menu(v.name,'Price '+cash(price)+' · Balance after purchase '+cash(d.cash-price));
    confirm('Buy vehicle','Confirm',()=>{
     if(roadwork.distance(p,valleyRules.dealer)>2.8||canDrive(v)||d.cash<price)return;
     d.owned.push(v.num);bank.charge(v.name,-price);market.sync();network.persist();navigate(v);tone(640,.2,.06,1080)
    });
    confirm('Back to vehicles','Cancel',sales)
   })
  }
 }
 // ---- Towing. The player running the traffic reports what is left by a road;
 // the server decides, so everyone sees the same thing.
 const loose=new Map();let parkingCheck=0;
 function watchParking(dt){
  if((parkingCheck-=dt)>0||!network.playing||!ctrl.trafficMaster)return;parkingCheck=2;
  const people=[ctrl,...ctrl.peers.values()],now=performance.now();
  for(const v of land.fleet){
   const [,hx,hz]=valleyRules.bikes[v.num],busy=v.driver!=null||v.towed||v.passengers.length||Math.hypot(v.x-hx,v.z-hz)<4.5||people.some(q=>Math.hypot(q.x-v.x,q.z-v.z)<valleyRules.tow.near)||!land.road(v.x,v.z,v.kind==='bike'?.7:1.5);
   if(busy)loose.delete(v.num);
   else if(!loose.has(v.num))loose.set(v.num,now);
   else if(now-loose.get(v.num)>valleyRules.tow.wait+2500){loose.set(v.num,now-valleyRules.tow.wait+12000);network.send('abandoned',v.num)}
  }
 }
 function towedAway(v,by){
  if(!v)return;const mine=by===ctrl.actor.id||bank.data.owned.includes(v.num);
  if(mine)show(v.name+' was left by the road and towed · Fine '+cash(valleyRules.fine(v.num))+' · I, Work & vehicles',6);
  else if(meters(v.towed?.x??v.x,v.towed?.z??v.z)<200)show('A tow truck is taking '+v.name,3)
 }
 function towPage(v){
  const fine=valleyRules.fine(v.num),d=bank.data,near=meters(v.x,v.z)<6,row=menu(v.name+' · Towed','Police yard, Palm City  /  You have '+cash(d.cash));
  if(!canDrive(v))return row('Only its owner can collect it','Back',()=>panel.close());
  if(v.riding)return row('On the tow truck','Try again shortly',()=>panel.close());
  const pay=(price,home)=>()=>{
   if(!v.towed||d.cash<price)return;bank.charge(home?v.name+' · Fine and delivery':v.name+' · Fine',-price);network.send('untow',v.num,+home);market.sync();network.persist();panel.close();
   show(home?v.name+' is back at its stand':'Fine paid · '+v.name+' is yours to drive',4)
  };
  row('Pay the fine here',near?cash(fine):'At the yard',near&&d.cash>=fine?pay(fine,false):null);
  row('Pay and have it delivered to its stand',cash(fine*2),d.cash>=fine*2?pay(fine*2,true):null);
  if(!near)row('Show me the yard',Math.round(meters(v.x,v.z))+' m  ›',()=>navigate(v));
  if(d.cash<fine)$('kitInfo').textContent+='  /  Not enough for the fine'
 }
 // ---- The crew. Shared money and stock live on the server. -------------------
 const mate=slot=>slot===ctrl.actor.id?'You':life.actors[slot]?.name||'Someone',work=valleyRules.workshop,shed=land.premises;
 const crewNow=()=>ctrl.crew?.mine,send=(...a)=>{network.send(...a);network.nudge()};
 // Menus redraw once the server has answered.
 const after=fn=>setTimeout(()=>{if(panel.open&&menuMode==='kit')fn()},380);
 function fromCrew(e){
  const d=bank.data;
  if(e.cash){bank.charge(e.back?'Returned':'Shared safe',e.cash);if(e.back)show('That did not go through. Your money is back.',3)}
  if(e.pack!==undefined&&d.stock[e.pack]!==undefined){d.stock[e.pack]+=e.n;bank.save();if(e.back)show(e.why||'The rack could not take that. You have it back.',3)}
  phoneNote(e);heatNote(e);storyNote(e);
  if(e.picked!==undefined)show((e.picked===ctrl.actor.id?'Harvested ':mate(e.picked)+' harvested ')+e.n+' × '+valleyRules.packs[e.kind]+' · On the shelves',4);
  if(e.made!==undefined){if(e.fresh)tone(660,.3,.05,990);show((e.fresh?'New recipe! ':'')+e.n+' × '+valleyRules.packs[e.made]+' · Pack it at the bench',e.fresh?6:4)}
  // News about a customer waits until the payment has been read.
  if(e.say)setTimeout(()=>show(e.say,5),Math.max(0,paidAt+4000-performance.now()));
  market.sync();network.persist()
 }
 function crewMenu(){
  const c=crewNow();
  if(!c)return;
  const row=menu('Shared safe and workshop','Safe '+cash(c.money)+'  /  Shared by everyone in the bodima.');
  if(!c.workshop){
   row('Goal · Rent the workshop',cash(min(c.money,work.price))+' of '+cash(work.price),()=>navigate({name:'Workshop',x:work.door[0]+1.2,z:work.door[1]}));
   row('Put in or take out money',cash(c.money)+'  ›',crewMoney)
  }else row(c.workshop.owed?'Workshop · Rent owed '+cash(c.workshop.owed*work.rent):'Workshop',Math.round(meters(work.x,work.z))+' m  ›',()=>navigate({name:'Workshop',x:work.door[0]+1.2,z:work.door[1]}));
  {const b=ctrl.crew.big;row('Clean money · Growth',cash(b.clean)+'  ›',growthPage);row('Story · '+valleyRules.story[b.chapter][0],valleyRules.story[b.chapter][1]+'  ›',storyPage)}
  if(c.workshop)row('Helpers',ctrl.crew.staff.hired.length+' of '+valleyRules.staff.length+' hired  ›',staffPage);
  row('What happened lately','Open  ›',()=>{
   const r=menu('What happened lately','');for(const l of c.log)r((l.slot===null?'':mate(l.slot)+' · ')+l.text,l.amount?(l.amount>0?'+':'−')+cash(abs(l.amount)):'');r('Back','‹',crewMenu)});
  row('Back','‹',backpack)
 }
 function crewMoney(){
  const c=crewNow(),d=bank.data;if(!c)return;
  const row=menu('Shared safe','In the safe '+cash(c.money)+'  /  You have '+cash(d.cash));
  for(const n of [...new Set([500,2000,10000,d.cash])].filter(n=>n>0&&n<=d.cash))row(n===d.cash?'Put in everything':'Put in',cash(n),()=>{bank.charge('Shared safe',-n);send('crew_fund',n);market.sync();network.persist();tone(520,.12,.04,780);after(crewMoney)});
  for(const n of [...new Set([500,2000,10000,c.money])].filter(n=>n>0&&n<=c.money))row(n===c.money?'Take out everything':'Take out',cash(n),()=>{send('crew_take',n);tone(392,.12,.04,300);after(crewMoney)});
  row('Back','‹',crewMenu)
 }
 function crewStock(){
  const c=crewNow(),d=bank.data;if(!c?.workshop)return;
  const total=c.stock.reduce((a,b)=>a+b,0),row=menu('Storage rack',total+' of '+work.room+' packs  /  Everyone in the bodima can use it.');
  valleyRules.packs.forEach((name,i)=>{
   const mine=d.stock[i],room=work.room-total;
   if(mine)row('Store '+name,min(mine,room)+' packs',room?()=>{const n=min(d.stock[i],room);if(n<1)return;d.stock[i]-=n;bank.save();send('crew_store',i,n);market.sync();network.persist();after(crewStock)}:null);
   if(c.stock[i]){const carry=max(0,bank.size()-bank.count());row('Take '+name+' · '+c.stock[i]+' stored',carry?min(carry,c.stock[i])+' packs':'Bag full',carry?()=>{send('crew_unstore',i,min(carry,c.stock[i]));after(crewStock)}:null)}
  });
  if(ctrl.crew.big?.van)vanRows(row,c,crewStock);
  if(!total&&!bank.count())row('Nothing here yet','Buy packs from Gune');
  row('Close','×',()=>panel.close())
 }
 function workshopPrompt(){
  if(!network.playing||ctrl.riding||meters(work.x,work.z)>11)return;
  const c=crewNow(),at=shed.at,close=(q,r)=>meters(q.x,q.z)<r;
  if(close(at.door,2.3)&&shed.shut)return {label:c?.workshop?'Rent owed '+cash(c.workshop.owed*work.rent)+' · Pay':'Workshop to let · '+cash(work.price),run:rentPage};
  if(!shed.inside(p.x,p.z)||shed.shut)return;
  if(close(at.barrel,1.35)&&(ctrl.can||0)<6)return {label:'Fill the watering can',run:()=>{ctrl.can=6;tone(210,.5,.05,340,'triangle');show('Watering can full · 6 pots',2)}};
  if(close(at.bench,1.4)&&cos(yaw)>.2)return {label:c.workshop.loose.some(n=>n)?'Work bench · Pack '+c.workshop.loose.reduce((a,b)=>a+b,0)+' loose':'Work bench · Seeds and pots',run:benchPage};
  if(close(at.cabinet,1.35)&&cos(yaw)>.2)return cabinetPrompt(c);
  const bed=gardenPrompt(c);if(bed)return bed;
  if(close(at.safe,1.5))return {label:'Shared safe · '+cash(c.money),run:crewMoney};
  if(close(at.rack,1.7))return {label:'Storage rack · '+c.stock.reduce((a,b)=>a+b,0)+' packs',run:crewStock}
 }
 // ---- Phone orders. The server decides everything; this shows it and hands over.
 const {customers:clients,places,phone:line}=valleyRules,placeOf=o=>({name:places[o.place][0],x:places[o.place][1],z:places[o.place][2]});
 const timeAt=ms=>{const m=valleyRules.clockAt(valleyRules.secondsAt(valleyRules.time.start)+(ms-land.epoch)/1000),h=Math.floor(m/60);return (h%12||12)+':'+String(m%60).padStart(2,'0')+(h<12?' AM':' PM')};
 const greeted=new Set();let handing=0,calls=-1,ringing=0,paidAt=-1e4;
 function phonePage(){
  const f=ctrl.crew?.phone;if(!ctrl.actor||custody)return;if(!network.playing||!f)return show('Phone orders work when you play online.');
  const row=menu('Phone','Orders are shared. Whoever brings the packs is paid.');
  {const b=ctrl.crew.big,s=valleyRules.story[b.chapter];row('Story · '+s[0],s[1]+'  ›',storyPage);if(b.contest)row('Trouble at '+growth.corners[b.contest.id].name,Math.max(0,Math.ceil((b.contest.until-serverNow())/1000))+' s  ›',()=>cornerPage(b.contest.id))}
  for(const o of [...f.orders].sort((a,b)=>a.ok-b.ok||a.from-b.from))row((o.ok?'':'New · ')+clients[o.who].name+' · '+o.n+' × '+valleyRules.packs[o.kind]+' · '+places[o.place][0],cash(o.price)+'  ›',()=>orderPage(o.id));
  if(!f.orders.length)row(f.quiet?'The phone is off':'No orders right now',f.quiet?'':'Wait for a call');
  {const h=ctrl.crew.heat;row(h.raid&&!h.raid.done?'POLICE ARE COMING':'Police heat',valleyRules.law.names[valleyRules.heated(h.v)]+' · '+h.v+'  ›',heatPage)}
  row('Customers',f.people.length+' of '+clients.length+'  ›',clientPage);
  if(crewNow()?.workshop)row('Helpers',ctrl.crew.staff.hired.length+' hired  ›',staffPage);
  row('Take new orders',f.quiet?'Off':'On',()=>{send('order_quiet',+!f.quiet);after(phonePage)});row('Close','×',()=>panel.close())
 }
 function orderPage(id){
  const o=ctrl.crew?.phone?.orders.find(q=>q.id===id);if(!o)return phonePage();
  const at=placeOf(o),have=bank.data.stock[o.kind],rack=crewNow()?.stock[o.kind]||0,now=serverNow(),row=menu(clients[o.who].name+' · '+cash(o.price),o.n+' × '+valleyRules.packs[o.kind]+'  /  '+at.name);
  row('Waiting from '+timeAt(o.from)+' to '+timeAt(o.until),now<o.from?'In '+mins(o.from-now):mins(o.until-now)+' left');
  row('Place · '+at.name,Math.round(meters(at.x,at.z))+' m');
  row('In your bag '+have+' · On the rack '+rack,have>=o.n?'Ready':'Need '+(o.n-have)+' more');
  if(o.ok)row('Show me the way','Track  ›',()=>navigate(at));
  else{row('Take the order','Accept',()=>{send('order_yes',id);navigate(at);show(clients[o.who].name+' will be at '+at.name+' from '+timeAt(o.from)+' · Marked C',4)});row('Not this time','Decline',()=>{send('order_no',id);after(phonePage)})}
  row('Back','‹',phonePage)
 }
 function clientPage(){
  const f=ctrl.crew.phone,row=menu('Customers','Come early in their time to be liked more. Regulars bring friends.');
  for(const [who,love,deals] of [...f.people].sort((a,b)=>b[1]-a[1]))row(clients[who].name+' · Likes '+valleyRules.packs[clients[who].likes],valleyRules.trust[valleyRules.regular(love)]+' · '+deals+(deals===1?' order':' orders'));
  row('Back','‹',phonePage)
 }
 function clientPrompt(){
  const o=network.playing&&!ctrl.riding&&ctrl.crew?.phone?.orders.find(q=>q.ok&&meters(places[q.place][1],places[q.place][2])<line.reach);if(!o)return;
  const who=clients[o.who].name,now=serverNow(),have=bank.data.stock[o.kind],what=o.n+' × '+valleyRules.packs[o.kind],npc=land.customers.people[o.who];
  if(now<o.from+500)return {label:who+' comes at '+timeAt(o.from)+' · '+mins(o.from-now),run(){}};
  if(npc.knocked||npc.dead)return;
  if(have<o.n)return {label:who+' wants '+what+' · You have '+have,run:()=>orderPage(o.id)};
  return {label:handing===o.id?'Handing over…':'Give '+who+' '+what+' · +'+cash(o.price),run:()=>{
   if(handing===o.id||bank.data.stock[o.kind]<o.n)return;
   handing=o.id;bank.data.stock[o.kind]-=o.n;bank.save();send('order_give',o.id,o.kind*100+o.n);market.sync();network.persist()
  }}
 }
 function phoneNote(e){
  if(e.back)handing=0;
  if(e.ring!==undefined){ringing=performance.now()+4200;for(let i=0;i<4;i++){tone(880,.13,.05,880,'sine',i*.62);tone(1175,.13,.05,1175,'sine',i*.62+.15)}show('Phone · '+clients[e.ring].name+' wants to order · Press O',5)}
  if(e.dealt!==undefined)show(mate(e.dealt)+' served '+clients[e.who].name+' · '+cash(e.amount),3);
  if(e.sold!==undefined){
   const npc=land.customers.people[e.sold],rank=bank.deliver(clients[e.sold].name,e.kind,e.n,e.amount);handing=0;paidAt=performance.now();land.destination=null;ctrl.sale?.();
   npc.talk(t,minOfDay);townLine={actor:npc,text:ambience.chat(npc),strength:1,until:t+3.65};
   tone(594,.146,.049,725);tone(942,.18,.042,1192,'sine',.113);show(clients[e.sold].name+' paid '+cash(e.amount)+(e.quick?' · Glad you were quick':'')+(rank?' · Your rank is now '+rank:''),4)
  }
 }
 function phoneTick(){
  raidTick();
  const f=network.playing&&ctrl.crew?.phone,open=f?f.orders:[],n=open.length;land.orders=open.filter(o=>o.ok);land.big=network.playing&&ctrl.crew?.big||null;land.dealers=(network.playing&&ctrl.crew?.staff?.hired||[]).map(h=>valleyRules.staff[h.id]).filter(q=>q.job==='sell').map(q=>q.at);
  if(f&&calls<0&&land.big?.chapter===0)setTimeout(()=>show('A letter came for the boarding house · Press O to read the story',7),4000);
  if(n!==calls&&(f||calls>=0)){calls=n;$('calls').hidden=!n;$('calls').textContent=n;lastMini=-1}
  $('phone').classList.toggle('ringing',performance.now()<ringing);
  const now=serverNow();for(const o of land.orders)if(now>=o.from&&!greeted.has(o.id)){greeted.add(o.id);show(clients[o.who].name+' is waiting at '+places[o.place][0],4)}
 }
 // ---- Helpers. Hired for the whole bodima and paid out of the shared safe.
 const {staff:hands,crewing}=valleyRules,pct=v=>Math.round(v*100)+'%',hiredOne=i=>ctrl.crew?.staff?.hired.find(h=>h.id===i);
 const REASONS={rest:'Resting',locked:'Rent is owed',pay:'Safe is too low',shelf:'Shelves are full',rack:'Rack is full',stock:'Nothing to sell',wait:'Waiting for work',held:'Arrested'};
 const helperDoing=i=>{const h=hiredOne(i);return !h?'':h.why?REASONS[h.why]:{water:'Watering',pick:'Harvesting',plant:'Planting',pack:'Packing',sell:'Selling',wash:'Washing cash'}[h.act]||'Starting'};
 function staffPage(){
  const c=crewNow(),s=ctrl.crew?.staff;if(!c?.workshop||!s)return;
  const row=menu('Helpers','In the shared safe '+cash(c.money)+'  /  They leave '+cash(work.rent)+' for the rent.');
  hands.forEach((q,i)=>{const h=hiredOne(i),what=q.title+(q.at?' · '+q.at[0]:'');row(q.name+' · '+what,h?helperDoing(i)+'  ›':q.job==='wash'&&!ctrl.crew.big.machines?'Needs the laundry':s.orders<q.need?'After '+q.need+' orders':'Hire '+cash(q.fee)+'  ›',h||s.orders>=q.need&&(q.job!=='wash'||ctrl.crew.big.machines)?()=>helperPage(i):null)});
  row('Back','‹',crewMenu)
 }
 function helperPage(i){
  const q=hands[i],h=hiredOne(i),c=crewNow(),s=ctrl.crew.staff,packs=valleyRules.packs;if(!c?.workshop)return;
  const about={grow:'Waters, harvests and plants again. Paid '+pct(q.share)+' of the street price of each harvest.',pack:'Packs loose goods and buys pouches. Paid '+pct(q.share)+' of the street price of each pack.',sell:'Sells packs from the rack'+(q.rate>1?' for '+pct(q.rate-1)+' more than the street':'')+'. Keeps '+pct(q.share)+' and puts the rest in the safe.',wash:'Fills the machines and keeps '+cash(crewing.purse)+' in the safe for everything else. Paid '+pct(q.share)+' of what is washed.'}[q.job];
  const row=menu(q.name+' · '+q.title,about),redo=()=>after(()=>helperPage(i));
  if(!h){row('Hire '+q.name,cash(q.fee),c.money>=q.fee?()=>{send('staff_hire',i);tone(640,.2,.06,1080);redo()}:null);if(c.money<q.fee)row('Not enough in the safe','Put money in  ›',crewMoney);return row('Back','‹',staffPage)}
  row('Right now',helperDoing(i));
  if(h.held>serverNow())row('Pay bail · Or free in '+mins(h.held-serverNow()),cash(valleyRules.law.bail),c.money>=valleyRules.law.bail?()=>{send('heat_bail',i);redo()}:null);
  if(q.job==='wash')row('Washed',cash(h.brought));else row({grow:'Harvested',pack:'Packed',sell:'Sold'}[q.job],h.made+(q.job==='grow'?'':h.made===1?' pack':' packs'));if(q.job==='sell')row('Put in the safe',cash(h.brought));row(q.job==='sell'?'Kept as share':'Paid so far',cash(h.paid));
  if(q.job==='grow')row('Plants',h.set<3?packs[h.set]:'Nothing new',()=>{send('staff_set',i,(h.set+1)%4);redo()});
  if(q.job==='pack')row('Packs',h.set?'Only mixes':'Everything',()=>{send('staff_set',i,1-h.set);redo()});
  if(q.job==='sell'){row('Keep on the rack for us',s.keep+' of each',()=>{const k=crewing.keeps;send('staff_keep',k[(k.indexOf(s.keep)+1)%k.length]);redo()});row('Show me the way',Math.round(meters(q.at[1],q.at[2]))+' m  ›',()=>navigate({name:q.name,x:q.at[1],z:q.at[2]}))}
  row(h.on?'Take a break':'Back to work',h.on?'Pause':'Start',()=>{send('staff_rest',i,+h.on);redo()});
  row('Let '+q.name+' go','Leave  ›',()=>{const r=menu('Let '+q.name+' go?','Hiring again costs '+cash(q.fee)+'.');r('Let go','Confirm',()=>{send('staff_fire',i);after(staffPage)});r('Keep','‹',()=>helperPage(i))});
  row('Back','‹',staffPage)
 }
 // ---- Police heat. Shared, like everything else.
 function heatPage(){
  const h=ctrl.crew?.heat,c=crewNow(),law=valleyRules.law;if(!h||!c)return;
  const level=valleyRules.heated(h.v),now=serverNow(),row=menu('Police heat · '+law.names[level],h.v+' of 100  /  Sales raise it, time lowers it.');
  if(h.raid&&!h.raid.done){row('They reach the workshop in',Math.max(0,Math.ceil((h.raid.at-now)/1000))+' s');row('They take half of what they find','Hide it');row('Show me the workshop',Math.round(meters(work.x,work.z))+' m  ›',()=>navigate({name:'Workshop',x:work.door[0]+1.2,z:work.door[1]}))}
  row('Call the lawyer · Heat −'+law.help,h.lawyer>now?'Again in '+mins(h.lawyer-now):cash(law.fee),h.lawyer<=now&&h.v>0&&c.money>=law.fee?()=>{send('heat_lawyer');after(heatPage)}:null);
  row(level<1?'The police are not looking at you':level<2?'Patrols watch from further away':level<3?'Dealers may be arrested':'Anyone may be watching you sell',level<1?'':'Now');
  row('At '+law.raid+' they search the workshop',level<3?'':'Close');row('Stop selling for 2 minutes','Cools twice as fast');row('Back','‹',phonePage)
 }
 let raidSaid=0;
 function heatNote(e){
  if(e.heat)show(['','The police have noticed you · Press O to see the heat','The police are watching · Dealers may be arrested','The police are close · Stop selling, or they will search the workshop'][e.heat],5);
  if(e.raid){tone(560,.5,.06,895);tone(895,.5,.06,560,'sine',.5);show('POLICE ARE COMING to the workshop! Take the packs out, or call the lawyer · Press O',6)}
  if(e.raided!==undefined){show(e.raided+e.loose?'Police took '+e.raided+' packs and '+e.loose+' loose goods':'The police found nothing. They look disappointed.',6);if(e.busted&&!custody)setTimeout(()=>{if(!custody){Object.assign(officer,{x:40.8,z:5.6,yaw:0});pursue(1)}},4500)}
 }
 function raidTick(){
  const r=network.playing&&ctrl.crew?.heat?.raid;if(!r||r.done){raidSaid=0;return}
  const s=Math.ceil((r.at-serverNow())/1000);for(const n of [60,30,14])if(s<=n&&(!raidSaid||raidSaid>n)){raidSaid=n;show(n>14?'Police reach the workshop in '+s+' s':'The police are at the workshop!',3);if(n<60){tone(560,.4,.04,895);tone(895,.4,.04,560,'sine',.4)}break}
 }
 // ---- Growth and the story. Only clean money buys these, and it is shared too.
 const growth=valleyRules.big,bigNow=()=>network.playing?ctrl.crew?.big:null,add=a=>a.reduce((x,y)=>x+y,0),vanNear=q=>{const v=land.fleet[valleyRules.van];return !v.towed&&v.driver==null&&Math.hypot(v.x-q.x,v.z-q.z)<=growth.van.near};
 function storyPage(){
  const b=bigNow();if(!b)return;const [title,goal,text]=valleyRules.story[b.chapter],last=b.chapter===valleyRules.story.length-1,row=menu((last?'The end · ':'Chapter '+(b.chapter+1)+' · ')+title,text);
  if(!last)row('Now · '+goal,storyProgress(b));
  if(b.chapter>=8&&!last){
   for(const n of [...new Set([10000,50000,Math.min(b.clean,b.debt)])].filter(n=>n>0&&n<=b.clean&&n<=b.debt).sort((x,y)=>x-y))row(n===b.debt?'Pay everything that is left':'Pay the Mudalali',cash(n),()=>{send('big_debt',n);tone(440,.2,.05,660);after(storyPage)});
   row('Still owed',cash(b.debt))
  }
  if(last){const c=crewNow();row('Washed in all',cash(b.washed));row('Orders delivered',String(ctrl.crew.staff.orders));row('Corners in the city',b.corners.length+' of '+growth.corners.length);row('In the shared safe',cash(c.money));row('Keep playing for as long as you like','')}
  for(let i=b.chapter-1;i>=0;i--)row(valleyRules.story[i][0],'✓ '+valleyRules.story[i][1]);
  row('Back','‹',phonePage)
 }
 function storyProgress(b){
  const c=crewNow(),s=ctrl.crew.staff;
  return [cash(min(c.money,work.price))+' of '+cash(work.price),'',s.orders+' of 3',s.hired.length+' of 2',cash(min(b.washed,10000))+' of '+cash(10000),cash(min(b.clean,growth.van.price))+' of '+cash(growth.van.price),cash(min(b.clean,growth.store.price))+' of '+cash(growth.store.price),b.corners.length+' of 3',cash(growth.debt-b.debt)+' of '+cash(growth.debt)][b.chapter]||''
 }
 function growthPage(){
  const b=bigNow(),c=crewNow();if(!b||!c)return;const row=menu('Clean money · '+cash(b.clean),'Cash goes into the laundry and comes out clean, less '+Math.round((1-growth.laundry.keep)*100)+'%.');
  const go=q=>()=>navigate({name:q.name,x:q.x,z:q.z+(q.d||0)/2+1});
  row('Laundry',b.machines?b.machines.filter(Boolean).length+' of '+b.machines.length+' running  ›':cash(growth.laundry.price)+' cash  ›',go(growth.laundry));
  row('Van',b.van?add(b.cargo)+' of '+growth.van.hold+' packs  ›':cash(growth.van.price)+' clean  ›',vanPage);
  row('Warehouse',b.store?add(b.store)+' of '+growth.store.hold+' packs  ›':cash(growth.store.price)+' clean  ›',go(growth.store));
  growth.corners.forEach((q,i)=>{const own=b.corners.find(k=>k.id===i);row(q.name,b.contest?.id===i?'TROUBLE  ›':own?(own.empty?'Nothing to sell':'Yours · '+cash(own.brought))+'  ›':cash(valleyRules.cornerPrice(i,b.lost))+' clean  ›',()=>cornerPage(i))});
  row('Back','‹',crewMenu)
 }
 // Load at the workshop, unload at the warehouse, or back on the rack.
 function vanRows(row,c,again){
  const b=bigNow(),room=growth.van.hold-add(b.cargo),near=vanNear(work);
  if(!near)return row('Bodima van','Park it by the door to load');
  valleyRules.packs.forEach((name,i)=>{const n=min(c.stock[i],room);if(c.stock[i])row('Load the van · '+name,n?n+' packs':'Van full',n?()=>{send('big_load',i,n);tone(220,.12,.05,170,'triangle');after(again)}:null)});
  if(add(b.cargo))row('Unload the van to the rack',add(b.cargo)+' packs',()=>{send('big_unload');tone(170,.12,.05,220,'triangle');after(again)})
 }
 function vanPage(){
  const b=bigNow(),v=land.fleet[valleyRules.van];if(!b)return;const row=menu('Bodima van',b.van?'Carries '+growth.van.hold+' packs  /  Anyone can drive it.':'Carries '+growth.van.hold+' packs from the workshop to the city. Everyone may drive it.');
  if(!b.van){row('Buy it with clean money',cash(growth.van.price),b.clean>=growth.van.price?()=>{send('big_van');tone(640,.2,.06,1080);after(vanPage)}:null);row('You have',cash(b.clean)+' clean')}
  else{b.cargo.forEach((n,i)=>{if(n)row(valleyRules.packs[i],n+' packs')});if(!add(b.cargo))row('It is empty','Load it at the rack')}
  row(v.towed?'Towed · See the yard':'Where is it',Math.round(meters(v.x,v.z))+' m  ›',()=>v.towed?towPage(v):navigate(v));row('Back','‹',growthPage)
 }
 function laundryPage(){
  const b=bigNow(),c=crewNow(),L=growth.laundry;if(!b)return;const free=b.machines?.filter(m=>!m).length||0,row=menu(L.name,b.machines?'Clean '+cash(b.clean)+'  /  In the safe '+cash(c.money):'Put cash in, take clean money out.');
  if(!b.machines){row('Buy the laundry',cash(L.price)+' cash',c.money>=L.price?()=>{send('big_laundry');tone(640,.2,.06,1080);after(laundryPage)}:null);row('In the shared safe',cash(c.money));return row('Close','×',()=>panel.close())}
  const most=min(c.money,free*L.load);for(const n of [...new Set([min(L.load,most),most])].filter(n=>n>=L.least))row(n===most&&n>L.load?'Fill every free machine':'Wash cash',cash(n),()=>{send('big_wash',n);tone(150,.5,.05,190,'triangle');after(laundryPage)});
  if(!free)row('Every machine is running','');else if(most<L.least)row('Not enough cash in the safe','From '+cash(L.least));
  b.machines.forEach((m,i)=>row('Machine '+(i+1),m?cash(m.n)+' · '+mins(clamp(m.at+L.time-serverNow(),1000,L.time)):'Free'));
  if(b.machines.length<L.most)row('Another machine',cash(L.machine)+' cash',c.money>=L.machine?()=>{send('big_machine');after(laundryPage)}:null);
  row('Close','×',()=>panel.close())
 }
 function storePage(){
  const b=bigNow(),H=growth.store;if(!b)return;const row=menu(H.name,b.store?add(b.store)+' of '+H.hold+' packs  /  Supplies your corners.':'Room for '+H.hold+' packs. The police do not know about it.');
  if(!b.store){row('Buy it with clean money',cash(H.price),b.clean>=H.price?()=>{send('big_store');tone(640,.2,.06,1080);after(storePage)}:null);row('You have',cash(b.clean)+' clean');return row('Close','×',()=>panel.close())}
  if(b.van)row(vanNear(H)?'Unload the van':'Van · Park it outside',add(b.cargo)+' packs',vanNear(H)&&add(b.cargo)?()=>{send('big_unload');tone(170,.12,.05,220,'triangle');after(storePage)}:null);
  b.store.forEach((n,i)=>{if(n){const carry=max(0,bank.size()-bank.count());row('Take '+valleyRules.packs[i]+' · '+n+' stored',carry?min(carry,n)+' packs':'Bag full',carry?()=>{send('big_carry',i,min(carry,n));after(storePage)}:null)}});
  row('Close','×',()=>panel.close())
 }
 function cornerPage(i){
  const b=bigNow(),q=growth.corners[i];if(!b)return;const own=b.corners.find(k=>k.id===i),hot=b.contest?.id===i,near=meters(q.x,q.z)<6,price=valleyRules.cornerPrice(i,b.lost);
  const row=menu(q.name,own?q.seller+' sells here for '+pct(q.rate-1)+' more than the street, and keeps '+pct(growth.share)+'.':'The Mudalali’s corner. Packs sell for '+pct(q.rate-1)+' more here.');
  if(hot)row(near?'Stand your ground':'His men are here · '+Math.max(0,Math.ceil((b.contest.until-serverNow())/1000))+' s',near?'Send them away':'Be there',near?()=>{send('big_stand',i);tone(120,.3,.07,90,'triangle');panel.close()}:null);
  if(own){row('Sold',own.sold+' packs');row('Put in the safe',cash(own.brought));if(own.empty)row('The warehouse is empty','Bring the van')}
  else{
   row('Take over',cash(price)+' clean',near&&b.store&&b.clean>=price&&add(b.store)>=growth.samples?()=>{send('big_corner',i);tone(640,.2,.06,1080);after(()=>cornerPage(i))}:null);
   row('You need','');row('· the warehouse, with '+growth.samples+' packs to give away',b.store?add(b.store)+' packs':'Not yet');row('· clean money',cash(b.clean));if(!near)row('· to be there yourself',Math.round(meters(q.x,q.z))+' m')
  }
  if(!near)row('Show me the way',Math.round(meters(q.x,q.z))+' m  ›',()=>navigate(q));row('Back','‹',growthPage)
 }
 function empirePrompt(){
  const b=bigNow();if(!b||ctrl.riding)return;const L=growth.laundry,H=growth.store;
  if(meters(L.x,L.z)<7){
   if(!b.machines&&meters(L.x,L.z+3)<3.2)return {label:'Sudu Laundry · For sale',run:laundryPage};
   if(b.machines&&abs(p.x-L.x+.75)<3.3&&p.z<L.z+.6&&p.z>L.z-3.4)return {label:'Washing machines · '+b.machines.filter(Boolean).length+' of '+b.machines.length+' running',run:laundryPage}
  }
  if(abs(p.x-H.x)<7&&p.z>H.z-5&&p.z<H.z+(b.store?5.4:8))return {label:b.store?'Warehouse · '+add(b.store)+' packs':'Warehouse · For sale',run:storePage}
 }
 function storyNote(e){
  if(e.chapter!==undefined){const [title,goal]=valleyRules.story[e.chapter];for(const [i,f] of [523,659,784].entries())tone(f,.22,.05,f,'sine',i*.13);setTimeout(()=>show('Chapter '+(e.chapter+1)+' · '+title+' — '+goal,6),4500)}
  if(e.ending){for(const [i,f] of [523,659,784,1047,784,1047].entries())tone(f,.4,.06,f,'sine',i*.2);setTimeout(()=>{if(!custody&&!ctrl.riding)storyPage();else show('The boarding house is yours! Press O for the story',8)},1200)}
  if(e.trouble!==undefined){tone(196,.4,.06,150,'triangle');show('The Mudalali’s men are at '+growth.corners[e.trouble].name+'! Be there within 4 minutes, or lose it',6)}
  if(e.stood!==undefined)show((e.stood===ctrl.actor.id?'You kept ':mate(e.stood)+' kept ')+growth.corners[e.corner].name,4)
 }
 // ---- Growing. Anyone in the crew can do any part of it.
 const serverNow=()=>(land.epoch||0)+t*1000,mins=ms=>ms>90000?Math.ceil(ms/60000)+' min':Math.max(1,Math.ceil(ms/1000))+' s';
 function gardenPrompt(c){
  // The pot in front of you, of those within reach.
  let best=-1,score=1.55;shed.beds.forEach(([x,z],i)=>{if(i>=c.workshop.pots.length)return;const d=meters(x,z),face=d>.01?((x-p.x)*-sin(yaw)+(z-p.z)*-cos(yaw))/d:1,s=d-.55*face;if(d<1.75&&s<score){score=s;best=i}});
  if(best<0)return;
  const pot=c.workshop.pots[best],name='Pot '+(best+1);
  if(!pot){
   const have=c.workshop.seeds.map((n,i)=>n?i:-1).filter(i=>i>=0);
   return {label:have.length?name+' · Plant'+(have.length===1?' '+valleyRules.packs[have[0]]:''):name+' · Empty · Seeds are at the bench',run:()=>{if(have.length===1)plantIn(best,have[0]);else if(have.length)plantPage(best);else benchPage()}}
  }
  const now=serverNow(),q=valleyRules.plant(pot,now),what=valleyRules.packs[pot.kind];
  if(q.ripe)return {label:'Harvest '+what+' · '+valleyRules.harvest(pot,now),run:()=>{send('crew_pick',best);tone(440,.18,.05,740)}};
  const wet=Math.round(q.water/valleyRules.water*100);
  if(wet<80&&ctrl.can>0)return {label:'Water '+what+' · Soil '+wet+'%',run:()=>{ctrl.can--;send('crew_water',best);shed.water(best,t);tone(620,.4,.03,380,'sine');tone(840,.3,.02,520,'sine',.1);if(!ctrl.can)show('The can is empty · Fill it at the barrel',2.5)}};
  return {label:wet<25?what+' is thirsty · Fill the can at the barrel':what+' · '+Math.floor(q.part*100)+'% · '+mins(q.left)+' of growing left',run:()=>show(what+' · '+Math.floor(q.part*100)+'% grown · Soil '+wet+'%',3)}
 }
 function plantIn(i,kind){send('crew_plant',i,kind);tone(180,.2,.06,130,'triangle');show(valleyRules.packs[kind]+' planted · Now give it water',3)}
 function plantPage(i){
  const c=crewNow(),row=menu('Pot '+(i+1),'What do you want to plant?');if(!c?.workshop)return;
  c.workshop.seeds.forEach((n,k)=>{if(n)row(valleyRules.packs[k]+' · '+n+(n===1?' seed':' seeds'),valleyRules.strains[k].minutes+' min',()=>{panel.close();plantIn(i,k)})});
  row('Close','×',()=>panel.close())
 }
 // ---- Mixing. Every stir saves twelve seconds, so friends get it done faster.
 let stirAt=0;
 function cabinetPrompt(c){
  const m=c.workshop.mixer;if(!m)return {label:'Mixing cabinet',run:mixPage};
  const now=serverNow(),q=valleyRules.mixed(m,now),id=valleyRules.blend(m.plant,m.add),name=c.known.includes(id)?valleyRules.packs[id]:'Something new';
  if(q.done)return {label:'Take out '+m.n+' × '+name,run:()=>{send('crew_empty');tone(440,.18,.05,660)}};
  const ready=performance.now()-stirAt>=valleyRules.mixing.rest;
  return {label:(ready?'Stir':'Stirring…')+' · '+name+' · '+Math.floor(q.part*100)+'%',run:()=>{if(performance.now()-stirAt<valleyRules.mixing.rest)return;stirAt=performance.now();send('crew_stir');tone(170,.35,.04,120,'triangle');tone(210,.3,.03,150,'triangle',.18)}}
 }
 function mixPage(plant=-1){
  const c=crewNow(),w=c?.workshop;if(!w)return;
  const {strains,ingredients,mixing,packs,blend}=valleyRules;
  if(plant<0){
   const row=menu('Mixing cabinet','Mix a plant with an ingredient to sell it for more.');let any=false;
   strains.forEach((s,i)=>{if(w.loose[i]){any=true;row(packs[i],w.loose[i]+' loose  ›',()=>mixPage(i))}});
   if(!any)row('You need loose Moon Mint, Sun Drop or Orchid','Grow some first');
   row('Recipes found',c.known.length+' of '+strains.length*ingredients.length+'  ›',recipesPage);return row('Close','×',()=>panel.close())
  }
  const n=min(w.loose[plant],mixing.most),row=menu('Mix '+n+' × '+packs[plant],'Paid from the shared safe  /  '+cash(c.money));
  ingredients.forEach((g,i)=>{
   const id=blend(plant,i),cost=Math.ceil(n/2)*g.cost;
   row(g.name+' · '+(c.known.includes(id)?packs[id]+' · +'+cash(valleyRules.extra[plant][i])+' a pack':'Try it and see'),cash(cost),c.money>=cost&&n?()=>{send('crew_mix',plant,i*10+n);panel.close();tone(230,.4,.05,310,'triangle');show('Mixing · Stir it to finish sooner',3)}:null)
  });
  row('Back','‹',()=>mixPage())
 }
 function recipesPage(){
  const c=crewNow(),{packs,ingredients,strains,blend,extra}=valleyRules,row=menu('Recipes',c.known.length+' found. Mix to find the rest.');
  strains.forEach((s,p)=>ingredients.forEach((g,i)=>{const id=blend(p,i),known=c.known.includes(id);row(packs[p]+' + '+g.name,known?packs[id]+' · +'+cash(extra[p][i]):'?')}));
  row('Back','‹',()=>mixPage())
 }
 function benchPage(){
  const c=crewNow(),w=c?.workshop;if(!w)return;
  const row=menu('Work bench','Pouches '+w.pouches+'  /  Rack '+c.stock.reduce((a,b)=>a+b,0)+' of '+work.room+'  /  Safe '+cash(c.money)),room=work.room-c.stock.reduce((a,b)=>a+b,0);
  // Packing: loose goods and pouches in, packs for the rack out.
  w.loose.forEach((n,i)=>{const can=min(n,w.pouches,room);if(n)row('Pack '+valleyRules.packs[i]+' · '+n+' loose',can?can+(can===1?' pack':' packs'):room?'No pouches':'Rack full',can?()=>{send('crew_pack',i,can);tone(360,.08,.05,300,'triangle');tone(420,.08,.05,340,'triangle',.12);after(benchPage)}:null)});
  row('Pouches × 20 · You have '+w.pouches,cash(valleyRules.pouch*20),c.money>=valleyRules.pouch*20?()=>{send('crew_pouches',20);tone(520,.1,.04,700);after(benchPage)}:null);
  valleyRules.strains.forEach((s,i)=>{
   const name=valleyRules.packs[i];
   for(const n of [1,w.pots.length])row(name+' seed'+(n>1?'s × '+n:'')+(n===1?' · You have '+w.seeds[i]:''),cash(s.seed*n),c.money>=s.seed*n?()=>{send('crew_seeds',i,n);tone(520,.1,.04,700);after(benchPage)}:null)
  });
  if(w.pots.length<work.most)row('Another pot · '+w.pots.length+' of '+work.most,cash(work.pot),c.money>=work.pot?()=>{send('crew_pot');tone(300,.2,.05,220,'triangle');after(benchPage)}:null);
  row('How it works','Open  ›',()=>{
   const r=menu('Growing','Plants grow while you are away, as long as the soil is wet.');
   r('1 · Plant a seed','In any empty pot');r('2 · Water it','A full pot lasts '+valleyRules.water/60000+' min');r('3 · Harvest','It goes on the shelves, loose');r('4 · Mix it, if you like','In the white cabinet');r('5 · Pack it here','One pouch for each pack');
   valleyRules.strains.forEach((s,i)=>{r(valleyRules.packs[i],s.minutes+' min · '+s.yield+' to '+(s.yield+1))});r('Never dry for over a minute','1 more');r('Back','‹',benchPage)});
  row('Close','×',()=>panel.close())
 }
 function rentPage(){
  const c=crewNow(),row=menu('Workshop','A room for the whole bodima, with a safe and a storage rack.');
  if(!c)return;
  if(c.workshop){
   const due=c.workshop.owed*work.rent;row('Pay the rent owed',cash(due),c.money>=due?()=>{send('crew_settle');panel.close();show('Rent paid. The door is open.')}:null);
   if(c.money<due)row('Not enough in the safe','Put money in  ›',crewMoney);return
  }
  row('Rent it from the shared safe',cash(work.price),c.money>=work.price?()=>{send('crew_rent');panel.close();tone(640,.2,.06,1080);show('The workshop is yours · Rent '+cash(work.rent)+' a day',4)}:null);
  row('In the shared safe',cash(c.money)+'  ›',crewMoney);
  $('kitInfo').textContent='Then '+cash(work.rent)+' each game day, taken from the safe while someone is playing.'
 }
 // ---- Supercars. Each has its own page; every skin comes free with the car.
 const kmh=v=>Math.round(valleyRules.tune[v.num][0]*3.6),wearing=v=>valleyRules.paints[v.skin||0][0];
 const atShowroom=v=>v?meters(v.x,v.z)<4.5||roadwork.distance(p,valleyRules.showroom)<2.8:roadwork.distance(p,valleyRules.showroom)<2.8;
 function showroom(){
  const row=menu('Valley Supercars',cash(bank.data.cash)+'  /  Every skin is free with the car.');
  land.fleet.filter(isSuper).sort((a,b)=>valleyRules.prices[a.num]-valleyRules.prices[b.num]).forEach(v=>{
   row(v.name+' · '+kmh(v)+' km/h',canDrive(v)?'Yours  ›':cash(valleyRules.prices[v.num])+'  ›',()=>carPage(v));
   $('kitRows').lastChild.style.borderLeft='7px solid #'+v.color.toString(16).padStart(6,'0')
  })
 }
 function carPage(v){
  const d=bank.data,price=valleyRules.prices[v.num],owned=canDrive(v),row=menu(v.name,kmh(v)+' km/h  /  '+(owned?'Yours · '+wearing(v):cash(price)+' · You have '+cash(d.cash)));
  if(owned)row('Take me to it',Math.round(meters(v.x,v.z))+' m  ›',()=>navigate(v));
  else row('Buy '+v.name,d.cash<price?'Need '+cash(price-d.cash)+' more':cash(price),d.cash<price?null:()=>{
   const confirm=menu(v.name,'Price '+cash(price)+' · Balance after purchase '+cash(d.cash-price));
   confirm('Buy car','Confirm',()=>{
    if(!atShowroom(v)||canDrive(v)||bank.data.cash<price)return;
    const n=v.preview??0;v.preview=undefined;
    bank.data.owned.push(v.num);bank.charge(v.name,-price);respray(v,n);
    market.sync();network.persist();tone(640,.2,.06,1080);
    if(meters(v.x,v.z)<4.5){panel.close();show(v.name+' is yours · E to drive',4)}else navigate(v)
   });
   confirm('Back','‹',()=>carPage(v))
  });
  row(owned?'Change skin':'See it in another skin',(owned?wearing(v):valleyRules.paints[v.preview??v.skin??0][0])+'  ›',()=>carSkins(v));
  if(atShowroom())row('All supercars','‹',showroom)
 }
 function carSkins(v){
  const owned=canDrive(v),near=meters(v.x,v.z)<9,row=menu(v.name+' skins',owned?'Friends see the skin you choose.':'Look at it on the car. Free when you buy it.');
  valleyRules.paints.forEach(([name,colour],n)=>{
   const on=owned?(v.skin||0)===n:(v.preview??v.skin??0)===n;
   row(name,on?'Showing':owned?'Apply':'Show me',on||!owned&&!near?null:()=>{
    if(owned){
     if(v.driver!=null&&v.driver!==ctrl.actor.id)return show(v.name+' is out with a friend. Try again when it is parked.',3);
     respray(v,n);market.sync();network.persist()
    }else v.preview=n;
    tone(520,.12,.04,780);changed=true;
    if(near){panel.close();show(v.name+' · '+name+(owned?'':' · E for more'),3)}else carSkins(v)
   });
   $('kitRows').lastChild.style.borderLeft='7px solid #'+(n?colour:v.color).toString(16).padStart(6,'0')
  });
  row('Back','‹',()=>carPage(v))
 }
 function respray(v,n){if(bank.respray(v.num,n)){v.skin=n;v.preview=undefined;network.send('livery',v.num,n);network.nudge()}}
 // Showroom previews last until you walk away.
 function tidyPreviews(){for(const v of land.fleet)if(v.preview!==undefined&&meters(v.x,v.z)>12)v.preview=undefined}
 function workMenu(){
  const row=menu('Work & vehicles','Choose a job or mark a destination on the map.');
  if(ctrl.riding&&land.bike.kind==='tuk'&&!ctrl.passenger)row('Three-wheeler fares','Open  ›',taxiMenu);
  else row('Drive passengers','Find a free tuk',()=>{
   const free=land.fleet.filter(v=>v.kind==='tuk'&&v.driver==null&&!v.towed);
   if(free.length)navigate(nearest(free));else $('kitInfo').textContent='All three-wheelers are in use.'
  });
  row('Parcel courier',delivery?'Track '+delivery.name:'Nearest store',()=>navigate(delivery||nearest(land.shops.filter(s=>!s.upstairs))));
  if(job)row('End '+job.name,'Cancel',()=>{job=land.trip=null;workMenu()});
  else for(const [name,ids,pay] of [['Campus shuttle survey',[4,2,0],3800],['Market supply run',[1,5,6,3],5300]]){
   row(name,cash(pay),()=>{
    if(hire||delivery){$('kitInfo').textContent='Finish your current trip first.';return}
    job={name,ids,pay};land.trip=valleyRules.stops[ids[0]];navigate(null);show('Visit the marked stops in order · Stop at '+land.trip.name,4)
   })
  }
  row('Valley Motors','Find showroom',()=>navigate(valleyRules.dealer));
  row('Valley Supercars','Find showroom',()=>navigate(valleyRules.showroom));
  if(network.playing&&ctrl.crew?.big?.van){const v=land.fleet[valleyRules.van];row('Bodima van'+(v.towed?' · Towed':''),v.towed?'Fine '+cash(valleyRules.fine(v.num))+'  ›':Math.round(meters(v.x,v.z))+' m  ›',()=>v.towed?towPage(v):navigate(v))}
  row('Nearest available bike','Track',()=>{const v=availableBike();if(v)navigate(v);else show('All bikes are in use.')});
  for(const num of bank.data.owned){
   const v=land.fleet[num];if(v.towed){row(v.name+' · Towed','Fine '+cash(valleyRules.fine(num))+'  ›',()=>towPage(v));continue}
   row(v.name+' · Owned',Math.round(meters(v.x,v.z))+' m  ›',()=>isSuper(v)?carPage(v):navigate(v))
  }
  row('Nearest filling station','Track',()=>navigate(nearest(pumps.map(([x,z])=>({x,z,name:'Fuel station'})))));
  if(land.destination)row('Route to '+land.destination.name,'Clear',()=>navigate(null))
 }
 function taxiMenu(){
  const v=land.bike;
  if(!ctrl.riding||ctrl.passenger||v.kind!=='tuk')return workMenu();
  const origin=nearest(valleyRules.stops),free=3-v.passengers.length;
  if(hire){
   const row=menu('On hire',hire.count+' passengers · '+hire.end.name+' · '+cash(hire.pay));
   row('Continue trip','Drive',()=>panel.close());
   row('End without payment','Cancel',()=>{network.send('fares',v.num,0);v.fares=0;hire=land.trip=null;panel.close()});return
  }
  if(delivery||job||!free){if(panel.open)panel.close();return show(free?'Finish the current job first':'Rear seats full')}
  if(roadwork.distance(origin,p)>8||abs(v.speed)>.6){
   navigate(origin);show('Stop at '+origin.name+' · Q to pick up passengers',4);return
  }
  const row=menu('Three-wheeler hire',origin.name+'  /  '+free+' free rear seats · Stop at the destination to collect.');
  for(const end of valleyRules.stops.filter(s=>s!==origin).sort((a,b)=>roadwork.distance(a,p)-roadwork.distance(b,p)).slice(0,4)){
   const offer=roadwork.fare(origin,end,free);
   row(end.name+' · '+offer.metres+' m · '+offer.count+' riding',cash(offer.pay),()=>{
    if(v.passengers.length+offer.count>3||v.driver!==ctrl.actor.id)return taxiMenu();
    hire=offer;v.fares=offer.count;network.send('fares',v.num,v.fares);land.trip=end;land.destination=null;tracking=false;panel.close();
    speakEvent('Passenger','අයියේ, හන්දියට යමුද?');show('On hire · '+end.name+' · '+cash(hire.pay))
   })
  }
 }
 function roadTick(dt){
  if(custody)return;
  const driving=ctrl.riding&&!ctrl.passenger,v=land.bike;
  if(land.destination&&roadwork.distance(land.destination,p)<2.5)land.destination=null;
  if(land.trip&&driving&&abs(v.speed)<.45&&roadwork.distance(land.trip,p)<8){
   if(job&&job.ids.length>1){
    job.ids.shift();land.trip=valleyRules.stops[job.ids[0]];show('Stop reached · Next '+land.trip.name)
   }else if(hire||job){
    if(hire){network.send('fares',v.num,0);v.fares=0;speakEvent('Passenger','මෙතනින් නවත්තන්න. ස්තූතියි!')}
    const amount=(job||hire).pay;
    bank.charge(job?.name||'Taxi fare',amount);market.sync();network.persist();tone(534,.24,.05,1110);show('Trip complete · +'+cash(amount),4);
    job=hire=land.trip=null
   }
  }
  const shift=Math.floor((t+(land.epoch||0)/1000)/240);
  land.checks=[0,1].map(i=>{
   const set=locations[(shift+i*Math.ceil(locations.length/2))%locations.length];
   const old=land.checks?.[i];
   return old&&(roadwork.distance(old,p)<55||[...ctrl.peers.values()].some(peer=>peer.outside&&roadwork.distance(old,peer)<55))?old:set[(shift+i)%set.length]
  });
  if(wanted){inspect=roadwork.inspection();inspectionActive=false;return}
  const check=inspect(land.checks,p,driving,v.speed,dt);
  if(!check)return;
  if(!inspectionActive){speakEvent('පොලිසිය','වාහනය නවත්වන්න!');tone(1100,.23,.08,880)}
  inspectionActive=true;
  if(check.state==='checking'||check.state==='stop'){
   show(check.held?'Police checking your bag · '+(2.5-check.held).toFixed(1)+' s':'POLICE · Stop and hold Space for inspection',.5);return
  }
  inspectionActive=false;
  const fled=check.state==='fled';
  if(!fled&&!bank.count()){show('Check complete · Free to go');speakEvent('පොලිසිය','හරි, යන්න.');return}
  if(!bank.data.warned){
   bank.data.warned=true;bank.save();network.persist();show('First warning · '+(fled?'Stop at the next checkpoint':'Carrying weed')+' · Next offense carries a penalty',5);return
  }
  if(fled){Object.assign(officer,{x:check.point.x,z:check.point.z});pursue(2)}
  else {bank.data.stock.fill(0);bank.save();market.sync();sentence('Custody',120000)}
 }
 function service(v){
  if(ctrl.passenger)return show('Only the driver can service this ride.');
  const forecourt=valleyRules.atPump(v),row=menu(v.name,'Fuel '+Math.ceil(v.fuel)+'%  /  Condition '+Math.ceil(v.condition)+'%'+(forecourt?'  /  Forecourt':'  /  Fuel available at stations'));
  for(const [k,l,c] of [...(forecourt?[['fuel','Fill tank',250]]:[]),['condition','Repair',forecourt?500:1100]]){
   row(l,'Rs '+c,()=>{if(bank.data.cash<c||v[k]>=100||!ctrl.riding){$('kitInfo').textContent=!ctrl.riding?'Get on to service this vehicle.':v[k]>=100?'Already full':'Insufficient funds';return}
    if(v!==land.bike||ctrl.passenger||k==='fuel'&&!valleyRules.atPump(v)){$('kitInfo').textContent='Refuel at a filling station.';return}
    bank.charge(l,-c);v[k]=100;market.sync();network.nudge();service(v)})
  }
 }
 function campus(){
  for(const [name,x,z,s] of [['Japura Tech',-169.377,-219.642,1],['NSBM',-190.503,-215.207,-1]]){
   const u=s*(p.z-z),v=s*(p.x-x);
   if(v>24&&v<48&&abs(u)<17)return {name,u,v}
  }
 }
 function special(){
  if(!ctrl.riding&&land.vault.closed&&land.vault.atDoor(p.x,p.z)&&(land.vault.inside(p.x,p.z)||Math.cos(yaw)<-.35))
   return {label:land.vault.inside(p.x,p.z)?'Slide the panel open':'Loose panel · Push',run:()=>{land.vault.push();tone(92,.7,.06,58,'triangle')}};
  if(atKeeper())return {label:'Loku Hamuduruwo · Free weapons & skins',run:()=>{
   land.vault.monk.talk(t,minOfDay);townLine={actor:land.vault.monk,text:'නොමිලේ. අරගෙන යන්න.',strength:1,until:t+3.65};storeroom()
  }};
  const order=clientPrompt();if(order)return order;
  const place=empirePrompt();if(place)return place;
  const shed=workshopPrompt();if(shed)return shed;
  if(roadwork.distance(p,valleyRules.dealer)<2.8)return {label:'Valley Motors · Buy vehicles',run:sales};
  if(!ctrl.riding&&atShowroom())return {label:'Nuwan · Valley Supercars',run:showroom};
  const c=campus();
  if(c){
   const up=alt>11.8;
   if(up&&c.u>9&&c.v>37)return {label:'Wash up',run:()=>{stamina=100;show('Refreshed')}};
   if(up)return {label:'Canteen · Egg roti',run:()=>counter(land.shops.find(s=>s.name===c.name+' Canteen'))};
   if(abs(c.u)<3)return;
   if(c.v>36)return {label:c.u<0?'Library · Study':'Lounge · Relax',run:()=>beginAction(c.u<0?'study':'scroll')};
   if(c.u>0)return {label:'Use lab bench',run:()=>beginAction(c.name==='NSBM'?'code':'circuit')};
   return {label:'Attend a class',run:()=>{
    const row=menu(c.name+' · Lecture 01','Materials science   /   Polymers consist of repeating units formed from monomers.');
    row('Read lecture notes','Study',()=>beginAction('study'));
    row('Quick exam','Start',()=>{
     const quiz=menu('Materials · Exam','What are the small molecules that join to form a polymer?');
     for(const a of ['Isotopes','Monomers','Photons'])quiz(a,'Submit',()=>{panel.close();show(a==='Monomers'?'Correct · Exam passed':'Review the lecture notes',3)})
    })
   }}
  }
 }
 $('phone').onclick=()=>phonePage();$('gearKey').onclick=backpack;$('wallet').onclick=backpack;
 $('continueGame').onclick=loadSolo;
 function leaveValley(){
  if(!outdoors())return;
  park();ctrl.outside=false;ctrl.bank=ctrl.slope=ctrl.altitude=0;
  landscapeUI()
 }
 function outdoorSpot(x,z,angle=0,tilt=-.16,keepRide=false,force=false){
  if(!force&&(delivery||wanted)&&!custody&&meters(x,z)>50){panel.close();show('Finish your delivery or pursuit before fast travel');return}
  endAction();toastTimer=0;if(panel.open)panel.close();
  if(!keepRide||ctrl.passenger)park();
  else if(ctrl.riding){Object.assign(land.bike,{x,z,yaw:angle,lean:0,speed:0});orbit=0;ridePitch=tilt>.01?-.257:0}
  stop();ctrl.outside=true;alt=land.surfaceAt(x,z);crouch=false;
  p.set(x,alt+1.52,z);yaw=angle;pitch=tilt;landscapeUI()
 }
 function applyAdminCommand(action){
  if(!ctrl.actor)return;
  if(action==='heal'||action==='release'){
   harm.delete('a'+ctrl.actor.id);ctrl.actor.knocked=false;ctrl.crashed=false;crash=null;ctrl.jump=0;
   if(action==='release'){custody='';lockUntil=0;$('hold').hidden=true}
   show(action==='release'?'Admin released you':'Admin restored your health',2)
  }else if(action==='fuel'){
   if(ctrl.riding&&!ctrl.passenger){land.bike.fuel=land.bike.condition=100;show('Vehicle serviced by admin',2)}
  }else if(action==='cash'){
   bank.charge('Admin debug',10000000);bank.save();market.sync();show('Admin added Rs 10,000',2)
  }else if(action==='weapons'){
   bank.data.guns=3;bank.data.ammo+=100;bank.save();market.sync();show('Admin added weapons and ammunition',2)
  }else if(action==='wanted')pursue(1);
  else if(action==='clear_wanted'){wanted=lost=0;ctrl.officerFoot=null;show('Pursuit cleared by admin',2)}
  else{
   const locations={boarding:[6.46,5.38,0],hospital:[...sites.hospital,0],police:[...sites.police,0],bay:[336,235,0],city:[2343,-42,0]};
   if(locations[action]){const [x,z,yaw]=locations[action];outdoorSpot(x,z,yaw,-.14,false,true);show('Teleported by admin',2)}
  }
  network.nudge()
 }
 let tracking=false;
 function availableBike(){
  const bikes=land.fleet.filter(v=>v.kind==='bike'&&v.driver==null&&!v.towed);
  return bikes.length?nearest(bikes):null
 }
 function trackBike(){
  if(ctrl.riding)return mount();
  tracking=!tracking;if(!tracking)return;
  const v=availableBike();if(!v){tracking=false;return show('All bikes are in use.')}
  land.bike=v;
  if(tracking&&!ctrl.outside)show(land.bike.z<0&&land.bike.z> -3.35?'Go to the bike porch · E to ride':'Walk through the shutter beside the study room window.',3)
 }
 function bearing(){
  let out=ctrl.outside,goal=tracking?land.bike:land.trip||land.destination||delivery||land.focus;
  const mark=$('bearing');mark.hidden=!goal||!!ctrl.action;
  if(mark.hidden)return;
  const dx=goal.x-p.x,dz=goal.z-p.z;
  const next=out&&goal===land.focus&&land.guidance?.find(pt=>Math.hypot(pt.x-p.x,pt.z-p.z)>(ctrl.riding?13:5));
  const dir=out?(next?Math.atan2(p.x-next.x,p.z-next.z):Math.atan2(-dx,-dz)):Math.atan2(p.x-2.65,p.z-5.67);
  mark.children[0].style.transform='rotate('+(yaw-dir)+'rad)';
  mark.children[1].textContent=!out?(tracking&&land.bike.z<0&&land.bike.z> -3.35?'Bike porch':'Study room exit'):(tracking?'Motorcycle':goal.name)+' · '+Math.round(Math.hypot(dx,dz))+' m'
 }
 function motorDist(){return Math.hypot(land.bike.x-p.x,land.bike.z-p.z)}
 function nearDoor(){return p.x>=2.63&&p.x<4.61&&Math.abs(p.z-5.67)<.99&&alt<.6}
 // New orders track a recipient. Existing shop-to-shop orders can still be completed.
 let delivery=null,mapMode=null,lastChart=0;
 const market=bayMarket({$,land,p,ctrl,page,openPanel,panel,clock:()=>minOfDay,tone,show,goMap:()=>atlas(false),onRefresh(reset){
  if(reset)tracking=false;
  if(ctrl.actor)ctrl.actor.outfit=market.bank.data.outfit;
  const d=market.bank.data,person=land.crowd.find(n=>n.id===d.parcelPerson);
  delivery=land.delivery=d.parcel<0?null:person||land.shops[d.parcel]||null;
  lastMini=-1;changed=true
 }});
 const bank=market.bank;
 function outsideTarget(){
  if(ctrl.riding)return null;
  if(delivery&&bank.data.parcelPerson!==null&&meters(delivery.x,delivery.z)<2.4&&abs(land.surfaceAt(delivery.x,delivery.z,delivery.upper?13:0)-alt)<1.6&&!delivery.knocked)return {recipient:true,run:()=>{
   bank.courier(bank.data.parcel);land.destination=null;market.sync(true);network.persist();speakEvent('Customer',ambience.recorded[2]);panel.close();show('Parcel delivered · Rs '+bank.data.cash+' in your pocket',3);tone(590,.23,.04,940)
  },label:'Deliver parcel to '+delivery.name+' · +Rs '+bank.data.fare};
  const student=land.crowd.find(n=>n.student&&!n.hidden&&meters(n.x,n.z)<1.65&&abs(n.target.at.y-p.y)<1.4);
  if(student)return {npc:student,label:'Talk to '+student.name};
  const spec=vehiclePrompt()||special();if(spec)return spec;
  const dir=cam.getWorldDirection(targetDir),o=pick(dir);
  if(o?.type==='door'||o?.actor&&o.actor.zone===7)return {aim:o,label:o.actor?o.actor.name+' · '+o.name:o.name};
  if(nearDoor()&&sin(yaw)>.5)return {aim:model.gate.item,label:model.gate.item.name};
  const seller=market.nearby();
  const bx=land.bike.x-p.x,bz=land.bike.z-p.z;
  const facingBike=motorDist()<2.38&&dir.x*bx+dir.z*bz>.85*motorDist();
  if(seller&&!facingBike)
   return {seller,label:seller.id?'Sell to '+seller.name:'Buy weed from Gune'};
  const shop=land.shops.find(s=>!s.upstairs&&abs(p.x-s.x)<s.w/2+.19&&abs(p.z-s.z)<2.16&&abs(alt-land.surfaceAt(s.x,s.z))<1);
  if(shop){
   const complete=delivery===shop;
   return {shop,label:complete?'Deliver parcel · +Rs '+bank.data.fare:shop.name+' · '+shop.item+' · Rs '+shop.price}
  }
  if(Math.hypot(p.x+354,p.z+18)<2.45)return {bell:true,label:'Ring the bell'};

  let best=2.4,npc;
  for(let n of land.crowd){
   if(n.trade!=null||n.hidden||n.vendor&&typeof n.vendor!=='string')continue;
   let x=n.x-p.x,z=n.z-p.z,d=Math.hypot(x,z);
   if(d<best&&(x*dir.x+z*dir.z>.52*d||d<.85)){npc=n;best=d}
  }
  if(npc?.corner!==undefined)return {label:npc.rival?'Talk to the Mudalali’s man':'Talk to '+npc.name,run:()=>cornerPage(npc.corner)};
  if(npc?.staff!==undefined)return {label:'Talk to '+npc.name+' · '+helperDoing(npc.staff),run:()=>helperPage(npc.staff)};
  if(npc)return {npc,label:'Talk to '+npc.name};
  return null
 }
 function counter(shop){
  const i=land.shops.indexOf(shop);
  let long=Math.random()>.5,offer;
  const roll=()=>{offer=roadwork.courier(shop,land.crowd,bank.data.previous[i],long)};
  roll();
  $('routeChoice').hidden=!!delivery||!!job;
  $('routeChoice').onclick=()=>{long=!long;roll();refresh()};
  page('shop');$('storeName').textContent=shop.name;
  const refresh=()=>{
   const wallet=bank.data.cash,receipts=new Map(Object.entries(bank.data.items).filter(([i])=>land.shops[i]).map(([i,n])=>[land.shops[i],n]));
   $('money').textContent='Rs '+wallet+'   ·   '+(receipts.size?receipts.size+(receipts.size===1?' shop visited':' shops visited'):'Pocket money');
   $('purchase').textContent='Buy '+shop.item+'  ·  Rs '+shop.price;
   $('purchase').disabled=wallet<shop.price;
   $('routeChoice').textContent=long?'Choose a local run':'Choose a long run';
   $('courier').textContent=delivery===shop?'Hand over parcel  ·  +Rs '+bank.data.fare:delivery?'Taking parcel to '+delivery.name:job?'Finish your current job first':offer?offer.target.name+' · '+land.district(offer.target.x,offer.target.z)+' · '+offer.metres+' m · '+cash(offer.fare):'No orders available';
   $('courier').disabled=delivery?delivery!==shop:!!job||!offer;
   $('purchases').textContent=Array.from(receipts,([s,n])=>s.item+(n===1?'':' ×'+n)).join('  ·  ')||'Take a parcel to the named customer.'
  };
  $('purchase').onclick=()=>{
   if(!bank.shop(shop,i))return;
   market.sync();tone(720,.17,.056,914);refresh()
  };
  $('courier').onclick=()=>{
   const complete=delivery===shop;
   if(!complete)bank.data.previous[i]=offer.target.id;
   if(!bank.courier(i,offer?.fare,complete?null:offer.target.id))return;
   land.destination=null;market.sync(true);network.persist();
   if(complete){show('Parcel delivered · Rs '+bank.data.cash+' in your pocket',3);tone(590,.23,.04,940)}
   else show('Deliver to '+offer.target.name+' · M for map',3);
   land.delivery=delivery;panel.close();stop()
  };
  refresh();openPanel()
 }
 function outdoorUse(){
  if(ctrl.riding)return mount();
  const o=outsideTarget();
  if(o?.run)return o.run();
  if(o?.aim)return use(o.aim);
  if(o?.bike)return mount();
  if(o?.seller)return market.open(o.seller);
  if(o?.shop)return counter(o.shop);
  if(o?.bell){for(let f of [327,658,970,1324])tone(f,2.62,.05,f*.99);return}
  if(o?.npc?.vendor==='music') [220,330,392,494,440,392,330,294,220].forEach((f,j)=>tone(f,.542,.042,f,'triangle',j*.194));
  if(o?.npc){
   o.npc.talk(t,minOfDay);
   townLine={actor:o.npc,text:ambience.chat(o.npc),strength:1,until:t+3.65};
   if(paused)speedChange(true);
   return
  }
  show('Walk to a counter or face someone nearby. M opens the map.')
 }
 function roadHint(){
  if(ctrl.action)return;
  const downed=downedPeer();if(downed){aim=null;lastHint='Revive '+downed.name;$('hint').classList.add('show');$('hint').textContent='E  '+lastHint;return}
  const item=outsideTarget(),text=item?.label||'';
  aim=item?.aim||null;
  if(text!==lastHint){
   lastHint=text;$('hint').classList.toggle('show',!!text);$('hint').innerHTML=text?'<kbd>E</kbd>'+text:'';
   $('dot').classList.toggle('active',!!text)
  }
 }
 function atlas(near=false,west=!near&&p.x>414){
  mapMode={near,west};page('atlas');
  const goal=land.trip||land.destination||delivery||land.focus;
  $('guide').textContent=goal?'Tracking '+goal.name:'Travel or set a marker';
  $('westMap').setAttribute('aria-pressed',west);$('region').setAttribute('aria-pressed',!near&&!west);$('village').setAttribute('aria-pressed',near);
  valleyMap($('chart').getContext('2d'),land,p,yaw,near,false,ctrl.riding,west);
  let dest=$('destinations');dest.replaceChildren();dest.scrollTop=0;
  function button(name,f){let b=document.createElement('button');b.textContent=name;b.onclick=f;dest.append(b)}
  button('Travel to boarding',()=>moveTo(0));
  button('Track Valley Motors',()=>navigate(valleyRules.dealer));
  button('Track nearest fuel',()=>navigate(nearest(pumps.map(([x,z])=>({x,z,name:'Fuel station'})))));
  button('Track nearest taxi stop',()=>navigate(nearest(valleyRules.stops)));
  button('Track Gunarathna Stores',()=>navigate(land.shops.find(s=>s.name==='Gunarathna Stores')));
  if(land.destination)button('Clear marker',()=>navigate(null));
  openPanel()
 }
 $('westMap').onclick=()=>atlas(false,true);$('region').onclick=()=>atlas(false,false);$('village').onclick=()=>atlas(true);
 $('indoors').onclick=()=>{panel.close();map(false,true)};
 $('seeWorld').onclick=()=>atlas(true);$('radar').onclick=()=>atlas();
 $('ride').onclick=()=>trackBike();
 function valleyFrame(now,dt,advance,a,b,key){
  const bike=land.bike,ride=ctrl.riding;
  rideTime+=dt;
  if(day>.35&&(chirp-=dt)<0){
   chirp=1.85+Math.random()*4;tone(1680,.149,.012,2450);tone(2300,.18,.011,1630,'sine',.165)
  }
  if(ride&&ctrl.passenger){
   const driver=ctrl.peers.get(bike.driver);
   if(driver){p.x=bike.x=driver.x;p.z=bike.z=driver.z;alt=driver.altitude;yaw=bike.yaw=driver.yaw-PI;bike.lean=driver.bank;bike.spin=driver.spin}
   $('kmh').textContent='P'
  }else if(ride){
   const approach=(x,target,rate)=>x+clamp(target-x,-rate,rate);
   const tune=valleyRules.tune[bike.num];
   const car=bike.kind==='car',tuk=bike.kind==='tuk',radius=car?.94:tuk?.62:.36;
   const patrolClear=(x,z)=>![officer,...patrols].some(car=>trafficDepth(car,x,z,radius,alt)>0);
   const open=(x,z)=>patrolClear(x,z)&&land.can(x,z,radius,alt)&&!(abs(x)<2.65&&abs(z+3.35)<.54&&!model.yard.clear);
   const obstacle=(x,z)=>land.fleet.find(o=>o!==bike&&Math.hypot(o.x-x,o.z-z)<radius+(o.kind==='car'?.94:o.kind==='tuk'?.62:.36));
   const clearPose=(x,z)=>open(x,z)&&!obstacle(x,z)&&!land.trafficVehicles.some(car=>trafficDepth(car,x,z,radius,alt)>0);
   if(!clearPose(p.x,p.z)){
    const free=roadwork.freePoint(p.x,p.z,clearPose);
    if(free){p.x=bike.x=free.x;p.z=bike.z=free.z;alt=land.surfaceAt(p.x,p.z);bike.speed=0}
   }
   const throttle=bike.fuel>0&&bike.condition>0?clamp(a,-1,1):0,turn=clamp(b,-1,1),paved=land.road(p.x,p.z);
   let v=bike.speed;
   let braking=key(' ')||v*throttle<-.1;
   v=approach(v,key(' ')?0:throttle*(throttle<0?4:paved?(tune?tune[0]:car?29:tuk?15:(bike.num>=4&&bike.num<=7)?25:21):10),advance*(braking?(weather?13:tune?26:18):!throttle?3.7:tune?tune[1]:car?6.2:7.8));
   // Steering requires motion and ramps in smoothly at low speed.
   const steer=turn*(v<-.15?-1:1)*(car?1.4:tuk?1.61:1.99)*max(.36,1-.024*abs(v))*min(1,abs(v)/1.8);
   yaw-=steer*advance;bike.yaw=yaw;
   bike.lean=approach(bike.lean,-turn*(car||tuk?.035:.27)*min(1,abs(v)*.12),dt*1.4);
   const steps=max(1,Math.ceil(abs(v)*advance/.153));
   for(let i=0;i<steps;i++){
    let d=v*advance/steps,x=p.x-d*sin(yaw),z=p.z-d*cos(yaw);
    if(abs(d)<.000001)break;
    const traffic=land.trafficVehicles.find(car=>{
     const depth=trafficDepth(car,x,z,radius,alt);
     return depth>0&&depth>trafficDepth(car,p.x,p.z,radius,alt)+.000001
    });
    if(traffic){
     if(now-lastTrafficImpact>1000){
      lastTrafficImpact=now;
      const impact=Math.hypot(-v*sin(yaw)-traffic.vx,-v*cos(yaw)-traffic.vz);
      bike.condition=max(0,bike.condition-max(1,impact-2)*1.15);collisionVisual(x,z,impact);
      if(network.playing){
       network.send('traffic_hit',land.trafficVehicles.indexOf(traffic),max(1,impact-2));
       if(impact>8&&bike.kind==='bike')pendingCrash={vx:-v*sin(yaw),vz:-v*cos(yaw),impact};
      }else{
       traffic.condition=max(0,traffic.condition-max(1,impact-2)*1.8);
       traffic.stoppedUntil=t+4;
       if(impact>8&&bike.kind==='bike')pendingCrash={vx:-v*sin(yaw),vz:-v*cos(yaw),impact};
      }
      tone(85,.2,.11,32,'triangle');show('Traffic collision · Vehicle condition '+Math.ceil(bike.condition)+'%',2);
      network.nudge()
     }
     v=abs(v)>1?-v*.15:0;break
    }
    const other=obstacle(x,z);
    if(!open(x,z)||other){
     // Resolve a glancing hit along the free axis. Leave space to reverse on a direct impact.
     const slideX=clearPose(x,p.z),slideZ=clearPose(p.x,z);
     if(slideX&&abs(x-p.x)>abs(d)*.35||slideZ&&abs(z-p.z)>abs(d)*.35){
      if(slideX&&(!slideZ||abs(x-p.x)>abs(z-p.z)))z=p.z;else x=p.x;
      p.x=bike.x=x;p.z=bike.z=z;alt=land.surfaceAt(x,z);v*=Math.exp(-advance*5/steps);continue
     }
     const back=Math.sign(d)*.14,bx=p.x+back*sin(yaw),bz=p.z+back*cos(yaw);
     if(clearPose(bx,bz)){p.x=bike.x=bx;p.z=bike.z=bz;alt=land.surfaceAt(bx,bz)}
     const impact=abs(v);
     if(impact>3&&now-lastImpact>400){
      lastImpact=now;
      bike.condition=max(0,bike.condition-(impact-3)*1.3);collisionVisual(x,z,impact);
      tone(95,.163,.09,33,'triangle');
      bike.lean=clamp(bike.lean+turn*.16,-.45,.45);
      // A parked vehicle can be pushed in solo play; online ownership stays
      // with the room server so clients cannot move each other's vehicles.
      if(other&&!network.playing&&other.driver==null){
       const length=Math.hypot(other.x-p.x,other.z-p.z)||1;
       other.pushX=(other.x-p.x)/length*min(impact*.42,5);
       other.pushZ=(other.z-p.z)/length*min(impact*.42,5);
       other.condition=max(0,other.condition-(impact-3)*.5)
      }
      if(other&&network.playing&&other.driver==null){
       const length=Math.hypot(other.x-p.x,other.z-p.z)||1,push=min(.9,impact*.04);
       const ox=other.x+(other.x-p.x)/length*push,oz=other.z+(other.z-p.z)/length*push;
       const clear=land.can(ox,oz,other.kind==='car'?.94:other.kind==='tuk'?.62:.36,land.surfaceAt(other.x,other.z))&&!land.fleet.some(v=>v!==other&&v!==bike&&Math.hypot(v.x-ox,v.z-oz)<.76);
       network.send('vehicle_hit',other.num,[clear?ox:other.x,clear?oz:other.z,(impact-3)*.5])
      }
      if(impact>9&&bike.kind==='bike')pendingCrash={vx:-v*sin(yaw),vz:-v*cos(yaw),impact};
     }
     if(land.outsideBounds(x,z))show('End of the valley · Turn back to the road');
     v=impact>3?-v*.16:0;break
    }
    p.x=bike.x=x;p.z=bike.z=z;alt=land.surfaceAt(x,z);bike.spin+=d/.334
   }
   bike.fuel=max(0,bike.fuel-abs(v)*dt*.011);bike.speed=v;motor(true);$('kmh').textContent=Math.round(abs(v)*3.6);
   if(abs(v)>.2&&now-lastMouse>660){
    orbit=Math.atan2(sin(orbit),cos(orbit))*max(0,1-4*dt);ridePitch*=max(0,1-4*dt)
   }
  }
  p.y+=(alt+(crouch&&!ride?.91:1.54)+(!ride&&(a||b)?.014*sin(walk):0)-p.y)*min(1,15*dt);
  const slope=ride?land.tilt(p.x,p.z,yaw):0;
  Object.assign(ctrl,{x:p.x,z:p.z,yaw:yaw+PI,pitch:ride?0:pitch,walk:ride?0:min(1,Math.hypot(a,b)),step:walk,altitude:alt,slope,bank:ride?bike.lean:0});
  seatRiders();
  for(let f of model.moving)f(t,lights,p,0);
  model.gate.update(dt,p);model.yard.update(dt,p);gateChanged();model.scene.updateMatrixWorld();
  let facing=yaw+(ride?orbit:0);
  const grade=ride?land.tilt(p.x,p.z,facing):0;
  const follow=ride?roadcam&&!(abs(p.x)<3&&p.z<0&&p.z> -6.75):third;
  let radius=follow?(ride?(bike.kind==='car'?6.4:4.17)+abs(bike.speed)*.027:2.59):0;
  if(follow)for(let r=.1;r<radius;r+=.1){
   const x=p.x+r*sin(facing),z=p.z+r*cos(facing);
   if(!land.can(x,z,.12,p.y+.27*r,true)||land.surfaceAt(x,z,alt)>p.y+.28*r-.18){radius=r-.099;break}
  }
  const see=radius>1.01;ctrl.actor.hidden=!see;
  if(see){
   cam.position.set(p.x+radius*sin(facing),p.y+.34+radius*(ride?.269+.53*grade:.215)+radius*sin(ride?ridePitch:-pitch*.55),p.z+radius*cos(facing));
   cam.position.y=max(cam.position.y,land.surfaceAt(cam.position.x,cam.position.z,alt)+.45);
   if(land.showroom.covered(cam.position.x,cam.position.z))cam.position.y=min(cam.position.y,3.2);
   cam.rotation.set((ride?-.241-.63*ridePitch-.57*grade:-.249+.61*pitch),facing,0,'YXZ')
  }else{
   cam.position.copy(p);cam.rotation.set(ride?-.21-ridePitch-slope*.65:pitch,facing,0,'YXZ')
  }
  render(now,changed||!!a||!!b||abs(bike.speed)>.01||now-lastMouse<170||ctrl.passenger)
 }
 function advanceClock(){
  if(network.playing){show('Everyone shares the same clock.');return}
  bank.tick(180);bank.save();offset+=(valleyRules.secondsAt(minOfDay+180)-valleyRules.secondsAt(minOfDay)+valleyRules.time.day+valleyRules.time.night)%(valleyRules.time.day+valleyRules.time.night);changed=true;show('Three hours later',1.2)
 }
 $('location').onclick=advanceClock;
 $('location').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();advanceClock()}};
 function render(now,moving){
  for(const a of life.actors)if(a!==ctrl.actor)a.outfit=ctrl.peers.get(a.id)?.outfit||0;
  market.update();land.clock=minOfDay;land.elapsed=t;
  ctrl.finish=finish();land.update(t,ctrl.actor,cam,minOfDay,day,ctrl);
  land.indoors=!!campus()||underRoof();land.rain=weather;ambience.tick(land,p,ctrl,weather,day,yaw);
  engine.draw(moving,t,day,warm);effects();climate();impactEffects();combatEffects();dialogue();bearing();
  if(ctrl.outside){
   updateRoom();roadHint();
   if(now-lastMini>133||lastMini<0){valleyMap($('mini').getContext('2d'),land,p,yaw,false,true,ctrl.riding);lastMini=now}
  }else hint();
  changed=false
 }
 let prev=performance.now(),stepTime=0,elapsed=0,clack=0;
 function frame(now){
  let wallDt=min(.5,max(0,(now-prev)*.001)),dt=min(.143,wallDt);prev=now;
  if(panel.open||document.hidden){
   if(!document.hidden&&panel.open&&ctrl.actor&&network.playing&&now-lastChart>160){
    lastChart=now;
    const next=max(t,network.clock());bank.tick((next-t)*2);t=next;
    network.interpolate(.16);seatRiders();land.update(t,ctrl.actor,cam,minOfDay,day,ctrl);
    if(mapMode&&!$('atlas').hidden)valleyMap($('chart').getContext('2d'),land,p,yaw,mapMode.near,false,ctrl.riding,mapMode.west)
   }
   requestAnimationFrame(frame);return
  }
  let before=t;
  ctrl.animTime=now*.001;
  if(!network.playing)for(const vehicle of land.fleet){
   if(vehicle.driver!=null||!(vehicle.pushX||vehicle.pushZ))continue;
   const x=vehicle.x+vehicle.pushX*dt,z=vehicle.z+vehicle.pushZ*dt;
   const y=land.surfaceAt(vehicle.x,vehicle.z);
   if(land.can(x,z,vehicle.kind==='car'?.94:vehicle.kind==='tuk'?.62:.36,y)&&!land.fleet.some(other=>other!==vehicle&&Math.hypot(other.x-x,other.z-z)<.76)){
    vehicle.x=x;vehicle.z=z;vehicle.spin+=Math.hypot(vehicle.pushX,vehicle.pushZ)*dt/.334;
    const drag=Math.exp(-4*dt);vehicle.pushX*=drag;vehicle.pushZ*=drag;
    if(Math.hypot(vehicle.pushX,vehicle.pushZ)<.03)vehicle.pushX=vehicle.pushZ=0
   }else vehicle.pushX=vehicle.pushZ=0
  }
  if(network.playing){
   t=max(t,network.clock());network.interpolate(dt);land.remoteModels(ctrl.peers)
  }else if(!paused)t+=wallDt*speedFactor;
  bank.tick((t-before)*2);tickWorld(dt);
  if(testStatus&&testCar)testStatus.textContent='Traffic condition '+Math.ceil(testCar.condition)+'% · '+(t<testCar.stoppedUntil?'stopped':'moving');
  if(crash){
   crash.time+=dt;
   if(crash.airborne){
    const x=p.x+crash.vx*dt,z=p.z+crash.vz*dt;
    if(land.can(x,z,.178,alt)){p.x=x;p.z=z;alt=land.surfaceAt(x,z,alt)}else crash.vx=crash.vz=0;
    crash.vy-=9.8*dt;crash.height+=crash.vy*dt;
    if(crash.height<=0){crash.height=0;crash.airborne=false;crash.time=0;tone(90,.2,.09,40,'triangle');show('You hit the road',2)}
   }
   ctrl.jump=crash.height;ctrl.crashed=!crash.airborne;
   if(!crash.airborne&&crash.time>2){crash=null;ctrl.crashed=false;ctrl.jump=0;show('Back on your feet',2)}
  }
  elapsed=t;pet-=wallDt;toastTimer-=wallDt;
  if(zone===0&&cat.scratch>.25&&!cat.chirped){
   cat.chirped=true;
   tone(592,.29,.056,802,'triangle');tone(810,.4,.05,492,'triangle',.2)
  }
  if(cat.scratch<.1)cat.chirped=false;
  if(toastTimer<=0)$('toast').classList.remove('show');
  minOfDay=valleyRules.clockAt(valleyRules.secondsAt(valleyRules.time.start)+offset+elapsed);
  const sunHeight=sin(PI*(minOfDay-360)/720),phase=clamp(.51+sunHeight*2.95,0,1);
  day=phase*phase*(3-2*phase);warm=Math.round(100*clamp(1-abs(sunHeight-.061)*3.37,0,1))/100;
  document.body.classList.toggle('daytime',day>.48);
  if(ctrl.outside&&!ctrl.riding&&day>.62&&(chirp-=dt)<0){
   chirp=3+Math.random()*6;tone(1680,.149,.012,2450);tone(2300,.18,.011,1630,'sine',.165)
  }
  let clock=(Math.floor(minOfDay/60)%12||12)+':'+String(minOfDay%60).padStart(2,'0')+(minOfDay<720?' AM':' PM');if($('time').textContent!==clock)$('time').textContent=clock;
  const key=k=>keys.has(k)?1:taps.has(k)?.067/max(.001,dt):0;
  let turn=key('arrowright')-key('arrowleft'),tilt=key('arrowdown')-key('arrowup');
  if(turn||tilt)look(turn,tilt,1.82*dt);
  let a=key('w')-key('s')+joyY,b=key('d')-key('a')+joyX;
  if(crash||ctrl.actor?.knocked)a=b=0;
  if(ctrl.action&&(a||b)){endAction();a=b=0}
  if(taps.size&&!keys.size){a=Math.sign(a);b=Math.sign(b)}
  let stepDelta=taps.size&&keys.size===0?.067:dt;
  taps.clear();
  if(ctrl.riding){
   valleyFrame(now,dt,stepDelta,a,b,key);
   if(pendingCrash){
    const hit=pendingCrash;pendingCrash=null;park();landscapeUI();hop=-1;
    crash={time:0,airborne:true,height:.2,vy:min(6,3+hit.impact*.16),vx:hit.vx*.7,vz:hit.vz*.7};
    ctrl.jump=crash.height;stop();show('Thrown from the vehicle!',2)
   }
   requestAnimationFrame(frame);return
  }
  const openPace=clamp((Math.hypot(p.x-clamp(p.x,-2.65,2.65),p.z-clamp(p.z,-3.35,20.85))-.6)/4,0,1);
  let speed=(crouch?1.03:key('shift')&&stamina>1&&bank.data.hunger>0?3.57+openPace*2.42:1.94+openPace*1.09)*stepDelta/max(1,Math.hypot(a,b)),dx=(cos(yaw)*b-sin(yaw)*a)*speed,dz=(-cos(yaw)*a-sin(yaw)*b)*speed;
  if(a||b){
   let steps=Math.ceil(speed/.056);
   for(let i=0;i<steps;i++){
    if(canStep(p.x+dx/steps,p.z))p.x+=dx/steps;
    if(canStep(p.x,p.z+dz/steps))p.z+=dz/steps;
    const out=!inHouse(p.x,p.z);
    alt=out?land.surfaceAt(p.x,p.z,alt):0;
    if(!!ctrl.outside!==out){ctrl.outside=out;landscapeUI()}
   }
   walk+=dt*(key('shift')?13:9);updateRoom();changed=true;
   if((stepTime-=dt)<0){tone(131,.128,.036,47,'triangle');stepTime=key('shift')?.265:.392}
  }
  const ground=alt+ctrl.jump+(crash&&!crash.airborne?.55:crouch?.874:1.52)+(a||b?.017*sin(walk):0);
  if(abs(ground-p.y)>.001){p.y+=(ground-p.y)*min(1,dt*16);changed=true}
  cam.rotation.set(pitch,yaw,0,'YXZ');
  if(zone===0&&!paused&&(clack-=dt)<0){tone(693+Math.random()*200,.042,.007,375,'triangle');clack=.11+Math.random()*.547}
  if(!ctrl.action){
   Object.assign(ctrl,{x:p.x,z:p.z,yaw:yaw+PI,pitch,altitude:alt,slope:0,bank:0,walk:Math.min(1,Math.hypot(a,b)),step:walk});
  }
  for(let f of model.moving)f(t,lights,p,pet);
  model.gate.update(dt,p);model.yard.update(dt,p);gateChanged();
  model.scene.updateMatrixWorld();
  camera();
  if(ctrl.action&&$('currentTask').textContent!==ctrl.actor.target.name)$('currentTask').textContent=ctrl.actor.target.name;
  render(now,changed||now-lastMouse<127);
  requestAnimationFrame(frame)
 }
 // Admin access is checked by the server; the console function only opens UI.
 let adminToken='';
 const adminDialog=document.createElement('dialog');adminDialog.id='adminDebug';
 adminDialog.setAttribute('aria-label','Admin debugging');
 Object.assign(adminDialog.style,{maxWidth:'min(560px,90vw)',maxHeight:'85vh',overflow:'auto',padding:'20px',border:'1px solid #667',borderRadius:'12px',background:'#18202b',color:'#fff',fontFamily:'sans-serif'});
 adminDialog.innerHTML='<h2>Admin debugging</h2><p>Sign in to use player and world controls.</p><form id="adminLogin"><label>Password <input id="adminPassword" type="password" autocomplete="current-password" required></label> <button type="submit">Sign in</button></form><div id="adminControls" hidden><label>Player <select id="adminTarget"></select></label> <button type="button" id="adminRefresh">Refresh players</button><div id="adminActions" class="adminGrid"></div></div><p id="adminStatus" role="status"></p><button type="button" id="adminClose">Close</button>';
 document.body.append(adminDialog);
 const adminStatus=adminDialog.querySelector('#adminStatus'),adminControls=adminDialog.querySelector('#adminControls'),adminLogin=adminDialog.querySelector('#adminLogin'),adminTarget=adminDialog.querySelector('#adminTarget');
 function refreshAdminPlayers(){
  const previous=adminTarget.value;adminTarget.replaceChildren();
  for(const id of [ctrl.actor?.id,...ctrl.peers.keys()].filter(id=>Number.isInteger(id)).sort((a,b)=>a-b)){
   const option=document.createElement('option');option.value=id;option.textContent=life.actors[id].name+(id===ctrl.actor.id?' · You':'');adminTarget.append(option)
  }
  if([...adminTarget.options].some(option=>option.value===previous))adminTarget.value=previous
 }
 adminDialog.querySelector('#adminRefresh').onclick=refreshAdminPlayers;
 adminDialog.querySelector('#adminClose').onclick=()=>adminDialog.close();
 adminDialog.addEventListener('close',()=>{
  const token=adminToken;adminToken='';adminControls.hidden=true;adminLogin.hidden=false;adminDialog.querySelector('#adminPassword').value='';adminStatus.textContent='';
  if(token)fetch('/api/admin/logout',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:'{}',keepalive:true}).catch(()=>{})
 });
 adminLogin.onsubmit=async e=>{
  e.preventDefault();adminStatus.textContent='Signing in…';
  const input=adminDialog.querySelector('#adminPassword');
  try{
   const res=await fetch('/api/admin/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({password:input.value}),cache:'no-store'});
   const result=await res.json();input.value='';if(!res.ok)throw new Error(result.error||'Sign-in failed.');
   adminToken=result.token;adminLogin.hidden=true;adminControls.hidden=false;refreshAdminPlayers();adminStatus.textContent='Signed in · Session expires in 15 minutes.'
  }catch(err){input.value='';adminStatus.textContent=err.message}
 };
 for(const [action,label] of [['status','World status'],['heal','Heal player'],['knockdown','Knock down player'],['release','Release from jail'],['fuel','Repair and refuel'],['cash','Add Rs 10,000'],['weapons','Weapons + ammo'],['wanted','Add wanted level'],['clear_wanted','Clear pursuit'],['boarding','Teleport: boarding'],['hospital','Teleport: hospital'],['police','Teleport: police'],['bay','Teleport: bay'],['city','Teleport: city'],['lights_on','All lights on'],['lights_off','All lights off'],['open_gates','Open gates']]){
  const button=document.createElement('button');button.type='button';button.textContent=label;
  button.onclick=async()=>{
   button.disabled=true;adminStatus.textContent='Sending…';
   try{
    const target=Number(adminTarget.value),result=await network.adminAction(adminToken,action,target);
    if(target===ctrl.actor.id&&!['status','lights_on','lights_off','open_gates','knockdown'].includes(action))applyAdminCommand(action);
    adminStatus.textContent=action==='status'?`${result.players} online · ${result.traffic} traffic vehicles · simulation leader ${life.actors[result.trafficLeader]?.name||'none'}`:'Command sent.'
   }catch(err){adminStatus.textContent=err.message}
   finally{button.disabled=false}
  };
  adminDialog.querySelector('#adminActions').append(button)
 }
 window.openAdminMenu=()=>{
  if(!network.playing||!ctrl.actor){show('Join the shared world before opening admin tools.');return}
  if(panel.open)panel.close();stop();if(!adminDialog.open)adminDialog.showModal()
 };
 if(new URLSearchParams(location.search).has('crashtest')){
  const button=document.createElement('button');button.textContent='Test traffic crash';
  Object.assign(button.style,{position:'fixed',bottom:'12px',left:'12px',zIndex:'9999',padding:'12px'});
  testStatus=document.createElement('div');Object.assign(testStatus.style,{position:'fixed',bottom:'64px',left:'12px',zIndex:'9999',background:'#fff',color:'#111',padding:'6px'});document.body.append(testStatus);
  button.onclick=()=>{
   if(!ctrl.actor||network.playing)return show('Choose a character in single player first');
   const car=land.trafficVehicles.find(v=>v.ready&&v.condition>0);
   if(!car)return show('Waiting for traffic');
   testCar=car;
   if(ctrl.riding)park();
   const bike=land.fleet.find(v=>v.driver==null);if(!bike)return;
   crash=null;ctrl.crashed=false;ctrl.jump=0;
   bike.x=car.x+sin(car.yaw)*(car.length/2+.45);bike.z=car.z+cos(car.yaw)*(car.length/2+.45);bike.yaw=car.yaw;
   sit(bike,false);bike.speed=15;third=true;
  };
  document.body.append(button)
 }
 frame(performance.now());network.start();requestAnimationFrame(()=>$('loading').classList.add('ready'))
}
async function start(){
 try{
 const media=districtV11.prepare(),request=fetch('baked.bin?v=day13x');const model=boarding(THREE);let res=await request;
 let lighting;
 if(res.ok)lighting=new Uint8Array(await res.arrayBuffer());
 // Saved lighting only fits the exact models it was baked for.
 if(lighting?.length!==model.total*7)lighting=fallbackLighting(model);
 await media;run(model,lighting)
 }catch(e){$('status').textContent=e.message+' Reload to try again.';console.error(e)}
}
start()
