"use strict";
function valleySound(){
 const recorded=["අයියේ, හන්දියට යමුද?","මෙතනින් නවත්තන්න. ස්තූතියි!","පාර්සලේ ගෙනාවද? බොහොම ස්තූතියි.","ඉක්මනට එන්න, දේශනේ පටන් ගන්නවා.","අද කැන්ටිමේ කෑම හොඳයි.","ලයිබ්‍රරි එකට යමුද?","හෙට විභාගෙට පාඩම් කළාද?","මචං, බස් එක ගියාද?","අපි කඩේට ගිහින් එමුද?","පරිස්සමෙන් යන්න හොඳේ.","අද හවස වැස්ස වගේ.","ඔය බල්ලා හරි හුරතල් නේද?"];
 const street=['කොහොමද මචං? කාලෙකින් දැක්කේ!','අඩෝ හුත්තෝ, උඹත් මෙහෙද?','පකෝ, අදත් පරක්කුයි නේද?','කැරියෝ, අපිව අමතක වුණාද?','අඩේ, මටත් කතා කරපන් යනකොට.','මේ පාරේ පොලිසිය ඉන්නවා, හෙමින් යමන්.','ඒයි පකයෝ, කෑවද බං?'];
 const rooms={
  sleep:'අනේ බං, තව විනාඩි පහක් නිදාගන්න දියන්.',movie:'එනවද චිත්‍රපටියක් බලන්න?',cook:'බඩගිනියි බං, බත් ටිකක් උයමුද?',code:'කෝඩ් එක ආයෙත් හිරවුණා බං.',game:'අඩෝ, උඹත් සෙල්ලම් කරන්න එනවද?',cat:recorded[11].replace('බල්ලා','පූසා'),tea:'කහට එකක් හදන්නද?',book:recorded[5],study:recorded[6],phone:'මගේ ෆෝන් එක දැක්කද?',light:'ලයිට් එක දාපන්කෝ බං.',rain:recorded[10],food:recorded[4]
 };
 function translate(actor,text){
  if(/[\u0d80-\u0dff]/.test(text))return text;
  const key=Object.keys(rooms).find(k=>text.toLowerCase().includes(k));
  if(key)return rooms[key];
  let seed=actor.id||0;for(const c of text)seed=(seed*31+c.charCodeAt(0))>>>0;
  return street[seed%street.length]
 }
 function chat(n){
  const lines=n.client!==undefined?['ස්තූතියි මචං!','නියමයි! ආයෙත් කතා කරන්නම්.','හරියටම වෙලාවට ආවා.','යාළුවොන්ටත් කියන්නම්.']:n.student?recorded.slice(3,7):n.role==='monk'?['තෙරුවන් සරණයි!','විහාරයට ඇවිත් යන්න.']:n.vendor?[recorded[8],'මොනවද ඕනේ මහත්තයා?']:[...street,...recorded.slice(7)];
  n.turn=(n.turn??Math.floor(Math.random()*lines.length))+1;
  return lines[n.turn%lines.length]
 }
 let buffer,voice,noise,loading=false,last=0,bark=0,cricket=0;
 const layers={};
 function prepare(){
  if(!audioCtx||loading)return;loading=true;
  fetch('sinhala.wav').then(r=>r.arrayBuffer()).then(data=>audioCtx.decodeAudioData(data)).then(decoded=>buffer=decoded).catch(()=>{loading=false});
 }
 function stop(){if(voice){voice.stop();voice=null}}
 function say(text){
  const i=recorded.indexOf(text);
  if(!buffer||i<0)return false;
  stop();voice=audioCtx.createBufferSource();voice.buffer=buffer;
  const volume=audioCtx.createGain();volume.gain.value=.78;voice.connect(volume).connect(audioCtx.destination);
  voice.start(0,i*3.5+.08,3.31);return true
 }
 function layer(key,level,hz,type='bandpass',pan=0){
  const ctx=audioCtx;
  if(!layers[key]){
   const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain(),stereo=ctx.createStereoPanner();
   src.buffer=noise;src.loop=true;filter.type=type;gain.gain.value=0;
   src.connect(filter).connect(gain).connect(stereo).connect(ctx.destination);src.start(0,Math.random()*2);
   layers[key]={gain,filter,stereo}
  }
  const {gain,filter,stereo}=layers[key];
  gain.gain.setTargetAtTime(level,ctx.currentTime,.19);filter.frequency.setTargetAtTime(hz,ctx.currentTime,.13);stereo.pan.setTargetAtTime(pan,ctx.currentTime,.1)
 }
 function quiet(){for(const {gain} of Object.values(layers))gain.gain.setTargetAtTime(0,audioCtx.currentTime,.05)}
 function tick(land,p,ctrl,rain,day,yaw){
  if(!sound||!audioCtx||audioCtx.state!=='running')return;
  prepare();
  const now=audioCtx.currentTime;if(now-last<.12)return;last=now;
  if(!noise){
   noise=audioCtx.createBuffer(1,3*audioCtx.sampleRate,audioCtx.sampleRate);
   const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  const out=ctrl.outside&&!land.indoors,near=(x,z,d)=>Math.max(0,1-Math.hypot(p.x-x,p.z-z)/d);
  const water=Math.max(near(land.east(p.z),p.z,34),near(land.west(p.z),p.z,34),near(334,261,50),near(-9,-361,32));
  const speed=ctrl.riding?Math.abs(land.bike.speed):0;
  layer('wind',out?.032+speed*.002:.007,350+Math.sin(now)*78+speed*21,'lowpass');
  layer('rain',rain?(out?.048:.012):0,2700);
  layer('water',out?water*(.055+.012*Math.sin(now*1.7)):0,1050,'lowpass');
  layer('room',out?0:.034,110+6*Math.sin(now*3),'lowpass');
  let car,level=0;
  for(const v of land.trafficVehicles)if(v.ready&&near(v.x,v.z,40)>level){car=v;level=near(v.x,v.z,40)}
  const pan=car?Math.tanh(((car.x-p.x)*Math.cos(yaw)-(car.z-p.z)*Math.sin(yaw))/6):0;
  layer('traffic',level*(out?.13:.028),145+level*175,'bandpass',pan);
  layer('tyres',speed*.0017,land.road(p.x,p.z)?840:1700);
  const dog=land.dogs.find(a=>near(a.x,a.z,13)>0);
  if(dog&&now>bark){
   bark=now+4+Math.random()*6;
   for(const d of [0,.24])tone(300,.15,.022*near(dog.x,dog.z,14),96,'sawtooth',d)
  }
  if(out&&day<.35&&now>cricket){cricket=now+1+Math.random()*1.9;for(let j=0;j<4;j++)tone(3660,.055,.004,3800,'sine',j*.094)}
 }
 return {chat,translate,stop,say,prepare,quiet,tick,recorded}
}
