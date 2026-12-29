"use strict";
// Room membership is independent of the render loop, including when a menu is open.
function valleyRooms({$,life,ctrl,choose,page,openPanel,show,takeOver,spawn,pose,snapshot,receive,progress,trafficSnapshot,crowdSnapshot}){
 const peers=ctrl.peers=new Map(),actors=life.actors;
 const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 let playerId;
 try{playerId=localStorage.getItem('valley.playerId');if(!/^[a-f0-9]{32}$/.test(playerId||'')){playerId=newId();localStorage.setItem('valley.playerId',playerId)}}catch{playerId=newId()}
 let token=newId(),code='',generation=0,timer,pending=false,playing=false,ended=false,joining=false,slots=[],cursor=0,next=[],early=false;
 let epoch=0,delay=260,failures=0;
 const pid=newId(),direct=directRoom({peers,request,connection,pose:stamped,pid,$,show});
 // Poses carry this computer's own clock, so others can play them back evenly.
 function stamped(){return {...pose(),ts:Math.round(performance.now())}}
 // ---- Live connection. Plain requests take over whenever it is down. -------
 let retry=null,tries=0,savedBy=0,saveSeq=0,trafficAt=0;
 const live=liveLink({connection,
  news(data,first){
   if(!playing)return live.stop();
   if(first){tries=0;clearTimeout(timer);for(const e of next)e.sent=0;later(push,0);back()}
   if(data.ack){next=next.filter(e=>!e.sent||e.sent>data.ack);if(saveSeq&&data.ack>=saveSeq){saveSeq=0;manual=false;$('saveRoom').textContent='Save world';show('World checkpoint updated.')}}
   apply(data,false)
  },
  gone(){if(playing){ended=true;clearTimeout(timer);panel();$('roomStatus').textContent='Your connection expired. Reconnect to continue.'}},
  down(was){
   if(!playing||ended)return;
   if(was){stored=-1;saveSeq=0;for(const e of next)e.sent=0;later(sync,0)}
   clearTimeout(retry);retry=setTimeout(()=>{if(playing&&!ended)goLive()},Math.min(60000,1500*2**tries++))
  }});
 let latest=null;
 function goLive(){if(latest)live.open(latest,cursor,direct.after)}
 function back(){if(failures){$('party').classList.remove('retry');$('roomStatus').textContent='';show('Back online');failures=0}}
 // Nearby traffic ten times a second and the rest about once, when I lead it.
 function rows(all,near,turn,every){
  const spots=[...peers.values()],out=[];
  all.forEach((r,i)=>{if(r&&(every||i%10===turn||spots.some(q=>Math.hypot(r[0]-q.x,r[1]-q.z)<near)))out.push([i,...r.map(v=>Math.round(v*100)/100)])});return out
 }
 function push(){
  if(!playing||ended||!live.ready)return;
  if(pending)return later(push,20);
  const now=performance.now(),extra={},version=revision;let force=now-sentAt>950;
  const events=next.filter(e=>!e.sent).slice(0,6);if(events.length)extra.events=events.map(({sent,...e})=>e);
  if(manual&&!saveSeq||version!==stored||now-savedAt>10000){extra.save=progress();if(manual&&!saveSeq)extra.checkpoint=true}
  if(ctrl.trafficMaster&&now-trafficAt>=(peers.size?95:950)){
   trafficAt=now;lap=(lap+1)%10;const every=!peers.size||!led;led=true;
   extra.cars=rows(trafficSnapshot(),260,lap,every);if(every||lap%2)extra.people=rows(crowdSnapshot(),115,lap,every)
  }else if(!ctrl.trafficMaster)led=false;
  const n=live.send({...stamped(),pid},extra,force);
  if(n){sentAt=now;for(const e of events)e.sent=n;if(extra.save){stored=version;savedAt=now}if(extra.checkpoint)saveSeq=n}
  const more=next.some(e=>!e.sent),alone=!peers.size,linked=direct.count()===peers.size;
  later(push,more?20:document.hidden?1000:alone?400:linked&&!ctrl.trafficMaster?160:50)
 }
 let sentAt=0,lap=0,led=false;
 let manual=false,savedAt=0,checkpoint=0,revision=0,stored=0;
 function persist(){revision++;nudge()}
 function save(){if(playing){manual=true;$('saveRoom').textContent='Saving…';nudge()}}
 $('saveRoom').onclick=save;
 const clock=()=>Math.max(0,(performance.now()-epoch)/1000);
 function note(text=''){
  $('connection').hidden=!text;$('connection').textContent=text
 }
 async function request(payload,keepalive=false){
  const start=performance.now(),abort=new AbortController(),timeout=setTimeout(()=>abort.abort(),8500);
  try{
   const res=await fetch('/api/room',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),cache:'no-store',keepalive,signal:abort.signal});
   const result=await res.json();
   if(!res.ok)throw Object.assign(new Error(result.error),{status:res.status});
   result.latency=Math.min(800,(performance.now()-start)/2);return result
  }catch(err){if(err.status)throw err;throw new Error('Connection interrupted. Check your network and try again.')}
  finally{clearTimeout(timeout)}
 }
 function picker(){
  $('close').hidden=true;$('continueGame').hidden=true;
  $('mapTitle').textContent=joining?'Joining the shared world…':'Choose your character';
  $('mapHint').textContent=!code?'Connecting to the shared world…':slots.length===actors.length?'All characters are currently in use.':'Choose an available character to join the shared world.';
  $('mapFoot').textContent='Characters already in use become available when their player leaves.';
  $('roster').hidden=false;
  for(const [i,b] of [...$('roster').children].entries()){
   const taken=slots.includes(i);b.disabled=!code||joining||taken;
   b.classList.toggle('taken',taken);
   b.setAttribute('aria-label',(taken?'In use: ':'Play as ')+actors[i].name)
  }
 }
 function later(fn,ms){clearTimeout(timer);timer=setTimeout(fn,ms)}
 function showRoster(){
  const ids=[...peers.keys(),ctrl.actor.id].sort();
  $('population').textContent=ids.length+'/9';
  $('liveList').replaceChildren();
  for(const id of ids){
   const item=document.createElement('span');
   item.append(document.createElement('i'),actors[id].name+(id===ctrl.actor.id?' · You':''));
   $('liveList').append(item)
  }
 }
 function panel(){
  page('party');$('partyPage').hidden=false;
  showRoster();
  $('roomStatus').textContent=ended?'Your connection expired. Reconnect to continue.':failures?'Reconnecting…':'';
  $('close').hidden=ended;$('resume').disabled=ended;$('chat').hidden=ended;
  openPanel();$('messages').scrollTop=$('messages').scrollHeight;
 }
 function chat(e,silent){
  const name=actors[e.slot].name,tag=document.createElement('strong'),line=document.createElement('div');
  tag.textContent=name;line.append(tag,e.detail);
  const messages=$('messages');messages.append(line);messages.scrollTop=messages.scrollHeight;
  if(messages.children.length>48)messages.firstChild.remove();
  if(!silent&&e.slot!==ctrl.actor.id&&$('partyPage').hidden)show(name+' · '+e.detail,4.2)
 }
 function apply(data,first){
  const stamp=performance.now(),target=stamp-(data.now-data.created+data.latency);
  if(first||Math.abs(epoch-target)>600)epoch=target;
  else epoch+=(target-epoch)*.09;

  if(checkpoint!==data.checkpoint){
   checkpoint=data.checkpoint;
   if(!first&&data.saver!==ctrl.actor.id){savedAt=0;nudge()}
  }
  const ids=new Set(data.players.map(a=>a.slot));
  let changed=first;
  for(const id of peers.keys())if(!ids.has(id)){
   peers.delete(id);show(actors[id].name+' left the game');changed=true
  }
  for(const s of data.players){
   if(s.slot===ctrl.actor.id)continue;
   const prev=peers.get(s.slot),q=s.pose;
   if(!prev){
    const track=motionTrack();track.push(q.ts,q,stamp);
    peers.set(s.slot,{...q,sample:{...q},at:stamp,seen:s.seen,track});
    if(!first)show(actors[s.slot].name+' joined');changed=true
   }else if(s.seen!==prev.seen){
    prev.pid=q.pid;prev.seen=s.seen;
    // A direct link may already have shown something newer.
    if(q.ts<=prev.sample.ts&&stamp-prev.fast<1500){for(const k of ['vehicle','passenger','seat','outfit','action','pursuit','policeFoot','crashed','riding','outside','cat','since','snack','weapon','finish'])prev.sample[k]=q[k];continue}
    if(!Number.isFinite(prev.sample.ts)||q.ts<prev.sample.ts-3000)prev.track=motionTrack();
    if(prev.track.push(q.ts,q,stamp)){prev.sample={...q,received:s.seen};prev.at=stamp;continue}
    const age=Math.max(.04,(s.seen-prev.sample.received)/1000||.1),prevQ=prev.sample;
    const vx=(q.x-prevQ.x)/age,vz=(q.z-prevQ.z)/age;
    const next={...q};if(!q.action&&Math.hypot(vx,vz)<(q.riding?60:7)){next.vx=vx;next.vz=vz}
    next.received=s.seen;prev.sample=next;prev.at=stamp;
    if(Math.hypot(q.x-prev.x,q.z-prev.z)>6||Math.abs(q.altitude-prev.altitude)>2.5)Object.assign(prev,q)
   }
  }
  if(changed)showRoster();
  direct.update(data).catch(err=>{console.warn('Direct link unavailable',err.name)});
  $('onlineState').textContent='Shared world  ·  '+direct.state()+'  ·  '+Math.round(data.latency*2)+' ms to server'+(live.ready?' (live)':'')+(data.storage==='offline'?'  ·  Storage offline':data.storage==='memory'?'  ·  Temporary world':'')+(data.saved?'  ·  Saved '+new Date(data.saved).toLocaleTimeString():'');
  snapshot(data,next,first,clock());
  for(const event of data.events){
   if(event.id<=cursor)continue;
   cursor=event.id;
   if(event.kind==='chat')chat(event,first);
   else if(event.kind==='admin_command'){if(event.recipient===ctrl.actor.id&&event.recipientPid===pid)receive(event)}
   else if(!first&&event.slot!==ctrl.actor.id&&(event.kind==='gift'||data.now-event.sent<2500))receive(event)
  }
 }
 function interpolate(dt){
  const now=performance.now(),u=1-Math.exp(-dt*22);
  for(const c of peers.values()){
   const q=c.sample,m=c.track?.at(now);
   if(m){
    // Ease out the small corrections that remain; cut straight to a new place.
    const f=Math.hypot(m.x-c.x,m.z-c.z)>6?1:1-Math.exp(-dt*34);
    c.yaw+=Math.atan2(Math.sin(m.yaw-c.yaw),Math.cos(m.yaw-c.yaw))*f;
    for(const key of ['x','z','altitude','jump','pitch','bank','slope','walk','spin'])c[key]+=(m[key]-c[key])*f;
    c.step=m.step;if(m.late>900)c.walk=0;
    for(const key of ['outside','pursuit','policeFoot','crashed','riding','passenger','seat','outfit','vehicle','weapon','finish','snack','action','since','cat'])c[key]=q[key];
    continue
   }
   c.yaw+=Math.atan2(Math.sin(q.yaw-c.yaw),Math.cos(q.yaw-c.yaw))*u;
   for(const key of ['x','z','altitude','jump','pitch','bank','slope','walk','spin']){
    const v=key==='x'?q.vx:key==='z'?q.vz:0;
    c[key]+=(q[key]+(v&&(!c.fast||now-c.fast>=390)?v*Math.min(.13,(now-c.at)/1000):0)-c[key])*u
   }
   for(const key of ['outside','pursuit','policeFoot','crashed','riding','passenger','seat','outfit','vehicle','weapon','finish','snack','action','since','cat'])c[key]=q[key];
   c.step=q.step+Math.min(410,now-c.at)*.009*c.walk;
   if(now-c.at>1300)c.walk=0
  }
 }
 function connection(op){return {op,code,token,slot:ctrl.actor.id}}
 function nudge(){
  if(!playing||ended)return;
  if(live.ready){const wait=Math.max(0,33-(performance.now()-sentAt));return later(push,wait)}
  if(pending)early=true;else later(sync,20)
 }
 function send(type,value,index){
  if(!playing||ended||next.length>36)return;
  next.push({type,value,index,id:newId()});nudge()
 }
 async function sync(){
  if(!playing||pending||ended||live.ready)return;
  pending=true;early=false;
  const events=next.slice(0,6),start=performance.now();
  try{
   const version=revision,saving=manual||version!==stored||start-savedAt>10000||!savedAt;
   const data=await request({...connection('sync'),checkpoint:manual,after:direct.after,pose:{...stamped(),pid},traffic:ctrl.trafficMaster?trafficSnapshot():null,crowd:ctrl.trafficMaster?crowdSnapshot():null,cursor,events:events.map(({sent,...e})=>e),save:saving?progress():null});
   if(saving){stored=version;savedAt=start;if(manual&&data.saver===ctrl.actor.id&&data.checkpoint!==checkpoint){manual=false;$('saveRoom').textContent='Save world';show('World checkpoint updated.')}}
   if(!playing)return;
   next=next.filter(e=>!events.includes(e));
   // The live connection may have opened while this was on its way.
   if(!live.ready){latest=data;apply(data,false)}
   if(failures){$('party').classList.remove('retry');$('roomStatus').textContent='';show('Back online');failures=0}
   delay=document.hidden?4000:peers.size&&direct.count()===peers.size?425:peers.size?(ctrl.walk||ctrl.riding?100:200):850
  }catch(e){
   if(!playing)return;
   if(e.status===404||e.status===409){ended=true;panel();$('roomStatus').textContent=e.message;return}
   failures++;$('party').classList.add('retry');$('roomStatus').textContent='Reconnecting…';
   if(failures===1)show('Reconnecting to the world…',4);
   delay=Math.min(6400,700*failures)
  }finally{pending=false}
  if(live.ready)later(push,0);
  else if(playing&&!ended)later(sync,early&&!failures?25:Math.max(45,delay-(performance.now()-start)))
 }
 async function pick(a){
  if(joining||playing||!code||slots.includes(a.id))return;
  const g=++generation,at=spawn(a.id);token=newId();
  joining=true;clearTimeout(timer);picker();note('Joining as '+a.name+'…');
  const claim={op:'join',code,token,playerId,slot:a.id,pose:{pid,x:at[0],z:at[1],yaw:at[2]+Math.PI}};
  try{
   const data=await request(claim);
   if(g!==generation){request({...claim,op:'leave'},true).catch(()=>{});return}
   joining=false;playing=true;failures=0;note();try{localStorage.setItem('valley.recent',code)}catch{}
   $('party').hidden=false;$('speed').hidden=true;
   $('switchActor').title='Players and chat (R)';$('location').title='Shared world clock';$('location').setAttribute('aria-label','Shared world clock');
   takeOver(a,at);latest=data;apply(data,true);later(sync,60);goLive()
  }catch(e){
   if(g!==generation)return;
   if(!e.status)request({...claim,op:'leave'},true).catch(()=>{});
   joining=false;
   if(e.status===409){slots.push(a.id);picker();note('That character was just taken. Choose another.');return later(refreshWorld,300)}
   code='';picker();note(e.message);later(refreshWorld,2500)
  }
 }
 function release(){
  if(!playing)return;
  playing=false;clearTimeout(timer);clearTimeout(retry);live.stop();
  direct.end();return request({...connection('leave'),save:progress()},true).catch(()=>{})
 }
 $('party').onclick=panel;
 $('resume').onclick=()=>$('panel').close();
 $('leave').onclick=async()=>{
  const res=release();await Promise.race([res,new Promise(resolve=>setTimeout(resolve,700))]);
  history.replaceState(null,'',location.pathname);location.reload()
 };
 $('chat').onsubmit=e=>{
  e.preventDefault();const message=$('sendText').value.trim();
  if(!message||ended)return;
  send('chat',message);$('sendText').value='';$('sendText').focus()
 };
 addEventListener('pagehide',()=>{release()});
 addEventListener('pageshow',e=>{if(e.persisted&&code)location.reload()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)nudge()});
 async function refreshWorld(){
  if(playing||joining)return;
  try{
   const data=await request({op:'world'});code=data.code;slots=data.slots;
   picker();note('');later(refreshWorld,2500)
  }catch(e){code='';picker();note('Connecting to the shared world…');later(refreshWorld,2500)}
 }
 async function adminAction(token,action,target){
  if(!playing||ended)throw new Error('Join the shared world first.');
  const res=await fetch('/api/admin/action',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({...connection('admin'),action,target}),cache:'no-store'});
  const data=await res.json();if(!res.ok)throw new Error(data.error||'Admin action failed.');
  nudge();return data
 }
 return {get code(){return code},get choosing(){return !playing},get playing(){return playing},get ended(){return ended},clock,picker,panel,pick,save,persist,send,nudge,interpolate,
  adminAction,start(){choose();refreshWorld()}}
}
