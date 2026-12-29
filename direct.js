"use strict";
// Gameplay state is still committed by the room. Fast poses can be dropped.
function directRoom({peers,request,connection,pose,pid,$,show}){
 const links=new Map();
 let mic,after=0,alive=true,warning='',sequence=0;
 const close=id=>{const l=links.get(id);if(!l)return;links.delete(id);l.pc.close();l.audio.pause();l.audio.srcObject=null};
 // Ways through strict networks, handed out by the server once I have joined.
 let ice=[{urls:'stun:stun.l.google.com:19302'}],relayed=false,asked=-Infinity,asking=null;
 function relays(){
  if(performance.now()-asked<3*3600e3)return asking;
  asked=performance.now();const {slot,token}=connection('ice');
  return asking=fetch('/api/ice',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({slot,token}),cache:'no-store',signal:AbortSignal.timeout?.(5000)})
   .then(r=>r.ok?r.json():null).then(d=>{if(Array.isArray(d?.iceServers)&&d.iceServers.length){ice=d.iceServers;relayed=true}else asked=performance.now()-3*3600e3+120e3})
   .catch(()=>{asked=performance.now()-3*3600e3+60e3}).finally(()=>asking=null)
 }
 // Is this link straight, or through the relay?
 async function route(l){
  try{
   const stats=await l.pc.getStats();let pair=null;stats.forEach(s=>{if(s.type==='transport'&&s.selectedCandidatePairId)pair=stats.get(s.selectedCandidatePairId)});
   if(!pair)stats.forEach(s=>{if(s.type==='candidate-pair'&&s.nominated&&s.state==='succeeded')pair=s});
   l.relay=!!pair&&[pair.localCandidateId,pair.remoteCandidateId].some(id=>stats.get(id)?.candidateType==='relay')
  }catch{}
 }
 function open(id,remote){
  const pc=new RTCPeerConnection({iceServers:ice}),audio=new Audio();
  const l={pc,audio,start:performance.now(),remote,relay:false};links.set(id,l);
  pc.ontrack=e=>{audio.srcObject=new MediaStream([e.track]);audio.play().catch(()=>{})};
  // Don't hold local candidates hostage while a STUN server is unreachable.
  let sent=false;
  function offer(){
   if(sent||!pc.localDescription||links.get(id)!==l)return;
   sent=true;
   request({...connection('signal'),to:id,msg:JSON.stringify({sdp:pc.localDescription.toJSON(),from:pid,to:l.remote})}).catch(()=>{warning='Signalling unavailable';close(id)})
  }
  // With a relay, wait for its address: it is the one that always works.
  pc.onicecandidate=e=>{if(!e.candidate)offer();else if(relayed&&/ typ relay /.test(e.candidate.candidate))setTimeout(offer,150)};
  pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='gathering')setTimeout(offer,relayed?4000:1400)};
  pc.onconnectionstatechange=()=>{if(pc.connectionState==='connected'){warning='';route(l)}};
  function setup(ch){
   l.ch=ch;
   ch.onmessage=e=>{
    if(typeof e.data!=='string'||e.data.length>1700)return;
    try{
     const p=peers.get(id),q=JSON.parse(e.data);
     if(!p||![q.x,q.z,q.yaw,q.altitude,q.jump,q.bank,q.slope,q.pitch,q.walk,q.step,q.spin].every(Number.isFinite))return;
     if(p.track&&Number.isFinite(q.ts)&&p.track.push(q.ts,q,performance.now())===false)return;
     if(Number.isSafeInteger(q.seq)){
      if(l.lastSequence!==undefined&&q.seq<=l.lastSequence)return;
      l.lastSequence=q.seq
     }
     for(const k of ['x','z','yaw','altitude','jump','bank','slope','pitch','walk','step','spin','ts'])p.sample[k]=q[k];
     p.fast=p.at=performance.now();
    }catch{}
   }
  }
  pc.ondatachannel=e=>setup(e.channel);
  if(connection().slot<id){
   setup(pc.createDataChannel('motion',{ordered:false,maxRetransmits:0}));
   l.sender=pc.addTransceiver('audio',{direction:'sendrecv'}).sender;
   if(mic)l.sender.replaceTrack(mic);
   pc.createOffer().then(x=>pc.setLocalDescription(x)).catch(err=>{warning=err.name;close(id)})
  }
  return l
 }
 const interval=setInterval(()=>{
  if(!links.size||!alive)return;
  const q=pose();q.seq=sequence++;delete q.cat;for(const k of ['jump','bank','slope','pitch','walk','step','spin'])if(!Number.isFinite(q[k]))q[k]=0;const message=JSON.stringify(q);
  for(const {ch} of links.values())if(ch?.readyState==='open'&&ch.bufferedAmount<8000)ch.send(message)
 },42);
 async function update(data){
  if(!window.RTCPeerConnection||!alive)return;
  if(peers.size){const wait=relays();if(wait)await wait;if(!alive)return}
  const me=connection().slot;
  for(const [id,l] of links)if(!peers.has(id)||l.remote!==peers.get(id).pid||l.pc.connectionState==='failed'||(l.ch?.readyState!=='open'&&performance.now()-l.start>32000))close(id);
  for(const [id,q] of peers)if(me<id&&q.pid&&!links.has(id))open(id,q.pid);
  for(const {sender:id,msg,sent} of data.signals||[]){
   after=Math.max(after,sent);
   try{
    const {to,from,sdp}=JSON.parse(msg);
    if(to!==pid||peers.get(id)?.pid!==from)continue;
    if(sdp.type==='offer'&&me>id){
     close(id);const l=open(id,from);
     await l.pc.setRemoteDescription(sdp);
     const tr=l.pc.getTransceivers()[0];
     if(tr){tr.direction='sendrecv';l.sender=tr.sender;if(mic)await l.sender.replaceTrack(mic)}
     await l.pc.setLocalDescription(await l.pc.createAnswer())
    }else if(sdp.type==='answer'&&links.has(id))await links.get(id).pc.setRemoteDescription(sdp)
   }catch(err){warning=err.name}
  }
 }
 $('mic').onclick=async()=>{
  if(mic){mic.stop();mic=null}
  else try{
   mic=(await navigator.mediaDevices.getUserMedia({audio:true})).getAudioTracks()[0]
  }catch{return show('Check microphone permission in your device settings.')}
  for(const l of links.values()){l.sender?.replaceTrack(mic||null);l.audio.play().catch(()=>{})}
  $('mic').textContent=mic?'Voice on':'Voice off'
 };
 return {state(){
   if(!peers.size)return 'Waiting for friends';
   if(!window.RTCPeerConnection)return 'Server only';
   if(warning)return 'Server fallback · '+warning;
   const open=[...links.values()].filter(l=>l.ch?.readyState==='open'),relay=open.filter(l=>l.relay).length;
   return (open.length-relay)+' direct · '+(relay?relay+' via relay · ':'')+(peers.size-open.length)+' via server'
  },update,get after(){return after},count:()=>[...links.values()].filter(l=>l.ch?.readyState==='open').length,
  end(){alive=false;clearInterval(interval);mic?.stop();for(const id of links.keys())close(id)}}
}
