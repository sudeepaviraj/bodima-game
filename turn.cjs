'use strict';
// Short-lived sign-ins for Cloudflare's TURN relay. The API token stays on this
// server; players only ever receive a username and password that expire.
const LIFE=12*3600;
function createTurn({id='',token='',fetch:ask=globalThis.fetch,now=Date.now,log=console}={}){
 id=String(id||'').trim();token=String(token||'').trim();
 const enabled=/^[\w-]{8,128}$/.test(id)&&token.length>=16;
 if((id||token)&&!enabled)log.error('Relay not used: set both TURN_APP_ID and TURN_API_TOKEN to the values from Cloudflare.');
 let kept=null,at=0,waiting=null,failed=-Infinity;
 // Browsers slow down with many addresses, so keep one STUN and three ways to
 // reach the relay: the fastest, and two that pass strict networks.
 function choose(list){
  const all=(Array.isArray(list)?list:[list]).filter(s=>s&&s.urls),urls=s=>[].concat(s.urls).filter(u=>typeof u==='string');
  const relay=all.find(s=>s.username&&s.credential);if(!relay)return null;
  const stun=all.flatMap(urls).find(u=>/^stun:.*:3478/.test(u)),mine=urls(relay),want=[/^turn:.*:3478\?transport=udp/,/^turns:.*:443/,/^turn:.*:443\?transport=udp/];
  const picked=want.map(w=>mine.find(u=>w.test(u))).filter(Boolean),relays=picked.length?picked:mine.filter(u=>/^turns?:/.test(u)&&!/:53\b/.test(u)).slice(0,3);
  if(!relays.length)return null;
  return [...(stun?[{urls:[stun]}]:[]),{urls:relays,username:relay.username,credential:relay.credential}]
 }
 async function renew(){
  try{
   const res=await ask('https://rtc.live.cloudflare.com/v1/turn/keys/'+id+'/credentials/generate-ice-servers',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({ttl:LIFE}),signal:AbortSignal.timeout(6000)});
   if(!res.ok)throw new Error(res.status===404?'Cloudflare has no TURN app with this TURN_APP_ID (404). Copy the ID of the TURN app itself, not its name, your account ID or a Serverless SFU app ID':res.status===401||res.status===403?'Cloudflare refused TURN_API_TOKEN ('+res.status+'). Use the token shown when the TURN app was created, not a general Cloudflare API token':'Cloudflare answered '+res.status);
   const servers=choose((await res.json()).iceServers);if(!servers)throw new Error('no relay in the answer');
   if(!kept)log.log('Relay ready: Cloudflare TURN');
   kept=servers;at=now();failed=-Infinity
  }catch(err){failed=now();log.error('Relay unavailable:',err.name==='TimeoutError'?'Cloudflare did not answer':err.message)}
 }
 async function servers(){
  if(!enabled)return null;
  const age=kept?now()-at:Infinity;
  // Renew at half life, so nobody is handed a sign-in about to run out.
  if(age>LIFE*500&&now()-failed>60000){waiting??=renew().finally(()=>waiting=null);if(age>LIFE*900)await waiting}
  return kept&&now()-at<LIFE*950?kept:null
 }
 return {enabled,servers}
}
module.exports={createTurn};
