'use strict';
// One shared world per server process. This implementation is memory-only.
const rules = require('./rules.js');
const code = '0000000000000001';
const world = {created:Date.now(),players:new Map(),signals:[],events:[],eventId:0,signalId:0,lights:247,shutter:true,yard:false,checkpoint:0,saved:0,saver:null,progress:new Map(),impacts:new Map(),seen:new Map(),collapsed:{},traffic:[],trafficAt:0,crowd:[],crews:new Map(),crewId:0,bikes:rules.bikes.map(([name,x,z,yaw],num)=>({num,x,z,yaw,driver:null,passenger:null,passengers:[],lights:false,fares:0,fuel:100,condition:100,skin:0,towed:null,last:null}))};
const leader=()=>{
 const players=[...world.players].sort((a,b)=>a[0]-b[0]);
 return (players.find(([,p])=>p.pose.active!==false)||players[0])?.[0]??null
};
// A private note, such as money from the crew. Only that player's game acts on it.
const tell=(slot,kind,detail)=>{const p=world.players.get(slot);if(p)world.events.push({id:++world.eventId,kind,slot,recipient:slot,recipientPid:p.pose.pid,detail,sent:Date.now()})};
const crews=require('./crews.cjs')(world,{leader,tell});
function leaveVehicle(b,slot){
 if(b.driver===slot){b.driver=null;b.passengers=[];b.fares=0}
 else b.passengers=b.passengers.filter(id=>id!==slot);
 b.passenger=b.passengers[0]??null
}
function release(slot){
 world.players.delete(slot);
 for(const b of world.bikes)leaveVehicle(b,slot)
}
function prune(now){
 crews.watch(now);
 for(const [slot,p] of world.players)if(now-p.seen>30000)release(slot);
 world.events=world.events.filter(e=>now-e.sent<60000).slice(-300);
 world.signals=world.signals.filter(s=>now-s.time<30000).slice(-300);
 for(const [id,at] of world.seen)if(now-at>60000)world.seen.delete(id);
 for(const [id,hit] of world.impacts)if(now-hit.seen>30000)world.impacts.delete(id);
}
function state(slot,after=0,cursor=0){
 const now=Date.now();
 return {code,created:world.created,now,slots:[...world.players.keys()],players:[...world.players].map(([slot,p])=>({slot,pose:p.pose,seen:p.seen})).sort((a,b)=>a.slot-b.slot),collapsed:world.collapsed,trafficLeader:leader(),traffic:world.traffic,trafficAt:world.trafficAt,crowd:world.crowd,lights:world.lights,shutter:world.shutter,yard:world.yard,bikes:world.bikes,crew:crews.view(slot),impacts:[...world.impacts.values()],progress:world.progress.get(world.players.get(slot)?.progressKey??slot)||null,checkpoint:world.checkpoint,saver:world.saver,saved:world.saved,events:world.events.filter(e=>e.id>cursor),signals:world.signals.filter(s=>s.to===slot&&s.sent>after)}
}
function event(slot,e,now){
 if(!e||typeof e.id!=='string'||world.seen.has(e.id))return;
 world.seen.set(e.id,now);const {type,value,index}=e;crews.event(slot,e,now);
 if(type==='lights'&&Number.isInteger(index)&&index>=0&&index<8)world.lights=value?world.lights|(1<<index):world.lights&~(1<<index);
 if(type==='yard')world.yard=!!value;
 if(type==='shutter')world.shutter=!!value;
 const b=world.bikes[value];
 if(type==='board'&&b&&!b.towed){
  const player=world.players.get(slot),already=world.bikes.some(v=>v.driver===slot||v.passengers.includes(slot));
  const near=player&&Number.isFinite(player.pose.x)&&Number.isFinite(player.pose.z)&&Math.hypot(player.pose.x-b.x,player.pose.z-b.z)<3;
  if(near&&!already){
   const keys=world.progress.get(player.progressKey)?.bank?.owned;
   if(index&&b.driver!==null&&b.passengers.length+b.fares<rules.seats(b.num)){
    b.passengers.push(slot);b.passenger=b.passengers[0]
   }else if(!index&&b.driver===null&&rules.canDrive(slot,b.num,Array.isArray(keys)?keys:[]))b.driver=b.last=slot
  }
 }
 if(type==='fares'&&b&&b.driver===slot&&rules.kind(b.num)==='tuk'&&Number.isInteger(index)&&index>=0&&index+b.passengers.length<=3)b.fares=index;
 if(type==='horn'&&b&&b.driver===slot)world.events.push({id:++world.eventId,kind:'horn',slot,detail:b.num,sent:now});
 if(type==='headlights'&&b&&b.driver===slot)b.lights=!!index;
 // Owners may repaint a supercar while it is parked or while they drive it.
 if(type==='livery'&&b&&b.num>=rules.supers&&rules.paints[index]&&(b.driver===slot||b.driver===null)){
  const keys=world.progress.get(world.players.get(slot)?.progressKey)?.bank?.owned;
  if(Array.isArray(keys)&&keys.includes(b.num))b.skin=index
 }
 if(type==='park'&&b&&Array.isArray(index)&&index.length===5&&index.every(Number.isFinite)){
  if(b.driver===slot){
   [b.x,b.z,b.yaw]=index;
   b.fuel=Math.max(0,Math.min(rules.atPump(b)?100:b.fuel,index[3]));b.condition=Math.max(0,Math.min(100,index[4]))
  }
  leaveVehicle(b,slot)
 }
 if(type==='revive'&&Number.isInteger(value)&&value!==slot){
  const source=world.players.get(slot),target=world.players.get(value),hit=world.impacts.get('a'+value),sourceHit=world.impacts.get('a'+slot);
  if(source&&target&&hit?.hp===0&&sourceHit?.hp!==0&&Number.isFinite(source.pose.x)&&Number.isFinite(source.pose.z)&&Number.isFinite(target.pose.x)&&Number.isFinite(target.pose.z)&&Math.hypot(source.pose.x-target.pose.x,source.pose.z-target.pose.z)<=2.5&&Math.abs((source.pose.altitude||0)-(target.pose.altitude||0))<2){
   world.impacts.set('a'+value,{target:'a'+value,hp:4,seen:now,source:slot});
   world.events.push({id:++world.eventId,kind:'revive',slot,detail:String(value),sent:now})
  }
 }
 if(type==='police_hit'){
  const previous=world.impacts.get('a'+slot);
  if(previous?.hp!==0)world.impacts.set('a'+slot,{target:'a'+slot,hp:0,seen:now,source:null})
 }
 if(type==='police_custody')world.impacts.delete('a'+slot);
 if(type==='traffic_hit'&&Number.isInteger(value)&&value>=0&&value<world.traffic.length&&Number.isFinite(index)){
  const car=world.traffic[value],player=world.players.get(slot);
  if(car&&player?.pose.riding&&Number.isFinite(player.pose.x)&&Number.isFinite(player.pose.z)&&Math.hypot(player.pose.x-car.x,player.pose.z-car.z)<12){car.condition=Math.max(0,(car.condition??100)-Math.min(50,Math.max(0,index)*1.8));car.stoppedUntil=(now-world.created)/1000+4}
 }
 if(type==='vehicle_hit'&&b&&b.driver===null&&!b.towed&&Array.isArray(index)&&index.length===3&&index.every(Number.isFinite)){
  const source=world.players.get(slot),[x,z,damage]=index;
  if(source&&Math.hypot(source.pose.x-b.x,source.pose.z-b.z)<4&&Math.hypot(x-b.x,z-b.z)<=1.5){b.x=x;b.z=z;b.condition=Math.max(0,b.condition-Math.min(40,Math.max(0,damage)))}
 }
 if(type==='officer_hit'&&Number.isInteger(value)&&value!==slot&&(index===1||index===4)){
  const source=world.players.get(slot),foot=world.players.get(value)?.pose?.policeFoot;
  if(source&&foot&&!foot.defeated&&[source.pose.x,source.pose.z,foot.x,foot.z].every(Number.isFinite)&&Math.hypot(source.pose.x-foot.x,source.pose.z-foot.z)<(index===4?32:2.5))world.events.push({id:++world.eventId,kind:'officer_hit',slot,detail:value+':'+index,sent:now})
 }
 if(type==='shot'||type==='swing'){
  if(typeof value==='string'&&/^[an]\d+$/.test(value)){
   const previous=world.impacts.get(value),hp=Math.max(0,(previous?.hp??4)-(type==='shot'?4:1));
   world.impacts.set(value,{target:value,hp,seen:now,source:slot})
  }
 }
 if(['chat','gift','wake','swing','shot'].includes(type)&&typeof value==='string')world.events.push({id:++world.eventId,kind:type,slot,detail:value.slice(0,150),sent:now});
}
// Rows must fill the list in order, so it never has holes.
const place=(i,most,list)=>Number.isInteger(i)&&i>=0&&i<most&&i<=list.length;
function moveCar(i,row,now){
 if(!Array.isArray(row)||row.length!==6||!row.every(Number.isFinite))return;
 const old=world.traffic[i]||{condition:100,stoppedUntil:0};
 if(old.condition<=0&&(now-world.created)/1000>=old.stoppedUntil)old.condition=100;
 Object.assign(old,{x:row[0],z:row[1],yaw:row[2],vx:row[3],vz:row[4],phaseDelay:row[5]});world.traffic[i]=old
}
function handle(body){
 const now=Date.now();prune(now);
 if(body.op==='world'||body.op==='lobby')return state(null);
 const slot=body.slot;
 if(!Number.isInteger(slot)||slot<0||slot>8||typeof body.token!=='string'||body.token.length>128)throw Object.assign(new Error('Invalid player.'),{status:400});
 if(body.op==='join'){
  if(world.players.has(slot))throw Object.assign(new Error('Character already in use.'),{status:409});
  const progressKey=typeof body.playerId==='string'&&/^[a-f0-9]{32}$/.test(body.playerId)?body.playerId+':'+slot:slot;
  world.players.set(slot,{token:body.token,progressKey,pose:{x:0,z:0,yaw:0,altitude:0,jump:0,bank:0,slope:0,pitch:0,walk:0,step:0,spin:0,...body.pose},seen:now});return state(slot)
 }
 const player=world.players.get(slot);
 if(!player||player.token!==body.token)throw Object.assign(new Error('Your connection expired. Reconnect to continue.'),{status:409});
 if(body.op==='leave'){if(body.save)world.progress.set(player.progressKey,body.save);release(slot);return {ok:true}}
 player.seen=now;
 if(body.op==='signal'){
  if(Number.isInteger(body.to)&&typeof body.msg==='string'&&body.msg.length<16000)world.signals.push({sender:slot,to:body.to,msg:body.msg,sent:++world.signalId,time:now});
  return {ok:true}
 }
 if(body.op!=='sync')throw Object.assign(new Error('Unknown operation.'),{status:400});
 if(body.pose&&typeof body.pose==='object')player.pose=body.pose;
 const driven=world.bikes.find(b=>b.driver===slot);
 if(driven&&body.pose?.vehicle===driven.num&&[body.pose.x,body.pose.z,body.pose.yaw,body.pose.fuel,body.pose.condition].every(Number.isFinite)){
  driven.x=body.pose.x;driven.z=body.pose.z;driven.yaw=body.pose.yaw-Math.PI;
  driven.fuel=Math.max(0,Math.min(rules.atPump(driven)?100:driven.fuel,body.pose.fuel));driven.condition=Math.max(0,Math.min(100,body.pose.condition))
 }
 if(slot===leader()&&Array.isArray(body.traffic)&&body.traffic.length<=1000){
  world.trafficAt=now;
  for(let i=0;i<body.traffic.length;i++)moveCar(i,body.traffic[i],now)
 }
 // The live connection sends only some rows, each led by its number.
 if(slot===leader()&&Array.isArray(body.cars)&&body.cars.length<=1000){
  world.trafficAt=now;for(const row of body.cars)if(Array.isArray(row)&&place(row[0],1000,world.traffic))moveCar(row[0],row.slice(1),now)
 }
 if(slot===leader()&&Array.isArray(body.people)&&body.people.length<=2000){
  for(const row of body.people)if(Array.isArray(row)&&row.length===4&&place(row[0],2000,world.crowd)&&row.every(Number.isFinite))world.crowd[row[0]]=row.slice(1)
 }
 if(slot===leader()&&Array.isArray(body.crowd)&&body.crowd.length<=2000){
  for(let i=0;i<body.crowd.length;i++){
   const row=body.crowd[i];if(Array.isArray(row)&&row.length===3&&row.every(Number.isFinite))world.crowd[i]=row
  }
 }
 if(body.save)world.progress.set(player.progressKey,body.save);
 if(body.checkpoint){world.saved=now;world.saver=slot;world.checkpoint++}
 for(const e of (Array.isArray(body.events)?body.events:[]).slice(0,6))event(slot,e,now);
 return state(slot,Number(body.after)||0,Number(body.cursor)||0)
}
function exportState(){
 return {version:1,created:world.created,lights:world.lights,shutter:world.shutter,yard:world.yard,collapsed:world.collapsed,bikes:world.bikes.map(b=>({...b,driver:null,passenger:null,passengers:[],fares:0})),crews:[...world.crews.values()],crewId:world.crewId,traffic:world.traffic,trafficAt:world.trafficAt,crowd:world.crowd,progress:[...world.progress],checkpoint:world.checkpoint,saver:world.saver,saved:world.saved}
}
function importState(data){
 if(!data||data.version!==1||!Array.isArray(data.bikes)||!Array.isArray(data.progress)||!Number.isFinite(data.created))throw new Error('Invalid saved world');
 for(const key of ['created','lights','shutter','yard','trafficAt','checkpoint','saver','saved'])if(data[key]!==undefined)world[key]=data[key];
 world.bikes=world.bikes.map((b,num)=>({...b,...data.bikes[num],num,driver:null,passenger:null,passengers:[],fares:0}));
 world.traffic=Array.isArray(data.traffic)?data.traffic:[];world.crowd=Array.isArray(data.crowd)?data.crowd:[];world.progress=new Map(data.progress);
 world.crews=new Map((Array.isArray(data.crews)?data.crews:[]).filter(c=>c&&Number.isInteger(c.id)&&Array.isArray(c.members)&&Array.isArray(c.stock)).map(c=>[c.id,{invites:[],log:[],workshop:null,...c}]));world.crewId=Math.max(0,Number(data.crewId)||0,...world.crews.keys());
 world.collapsed=data.collapsed&&typeof data.collapsed==='object'?data.collapsed:{}
}
function adminAction({slot,token,action,target=slot}){
 const player=world.players.get(slot);
 if(!player||player.token!==token)throw Object.assign(new Error('Join the game first.'),{status:401});
 if(!Number.isInteger(target)||!world.players.has(target))throw Object.assign(new Error('That player is no longer online.'),{status:409});
 const actions=['heal','knockdown','release','fuel','cash','weapons','wanted','clear_wanted','boarding','hospital','police','bay','city','lights_on','lights_off','open_gates','status'];
 if(!actions.includes(action))throw Object.assign(new Error('Unknown debug action.'),{status:400});
 if(action==='heal'||action==='release')world.impacts.set('a'+target,{target:'a'+target,hp:4,seen:Date.now(),source:null});
 if(action==='knockdown')world.impacts.set('a'+target,{target:'a'+target,hp:0,seen:Date.now(),source:null});
 if(action==='fuel'){
  const bike=world.bikes.find(v=>v.driver===target);if(!bike)throw Object.assign(new Error('That player must be driving a vehicle.'),{status:409});
  bike.fuel=bike.condition=100
 }
 if(action==='lights_on')world.lights=255;
 if(action==='lights_off')world.lights=0;
 if(action==='open_gates'){world.yard=true;world.shutter=true}
 if(target!==slot&&!['status','lights_on','lights_off','open_gates','knockdown'].includes(action))world.events.push({id:++world.eventId,kind:'admin_command',slot,recipient:target,recipientPid:world.players.get(target).pose.pid,detail:action,sent:Date.now()});
 return {ok:true,players:world.players.size,slot,target,trafficLeader:leader(),traffic:world.traffic.length}
}
module.exports={world,crews,leader,prune,handle,exportState,importState,adminAction};
