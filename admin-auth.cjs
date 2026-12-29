'use strict';
const crypto=require('node:crypto');

// The fixed admin password. Server only: never move it into a file the browser loads.
const ADMIN_PASSWORD='PROJECTMIA';

// True unless the request crossed a public network in the clear. Docker, a home
// network and web proxies all reach the server from a private address.
const PRIVATE=/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|f[cd][0-9a-f]{2}:|fe80:)/i;
function safeConnection(req){
 if(req.socket.encrypted)return true;
 const h=req.headers,first=v=>String(v||'').split(',')[0].trim();
 if(/^https:/i.test(h.origin||'')||first(h['x-forwarded-proto']).toLowerCase()==='https'||/proto=https/i.test(h.forwarded||''))return true;
 const from=[req.socket.remoteAddress,...String(h['x-forwarded-for']||'').split(',')].map(a=>String(a||'').trim().replace(/^::ffff:/i,'')).filter(Boolean);
 return from.length>0&&from.every(a=>PRIVATE.test(a))
}
function createAdminAuth(password,{now=Date.now,ttl=15*60*1000}={}){
 const sessions=new Map(),attempts=new Map();
 const digest=value=>crypto.createHash('sha256').update(value).digest();
 const expected=typeof password==='string'&&password.length>=10?digest(password):null;
 function login(ip,supplied){
  if(!expected)return {ok:false,status:503,error:'Admin access is not configured.'};
  const time=now(),recent=(attempts.get(ip)||[]).filter(at=>time-at<60000);
  if(recent.length>=5)return {ok:false,status:429,error:'Too many attempts. Try again later.'};
  if(typeof supplied!=='string'||supplied.length>1024||!crypto.timingSafeEqual(expected,digest(supplied))){
   recent.push(time);attempts.set(ip,recent);return {ok:false,status:401,error:'Invalid password.'}
  }
  attempts.delete(ip);
  for(const [token,expires] of sessions)if(expires<=time)sessions.delete(token);
  const token=crypto.randomBytes(32).toString('hex');sessions.set(token,time+ttl);
  return {ok:true,token,expiresIn:ttl/1000}
 }
 function valid(token){
  if(typeof token!=='string'||!sessions.has(token))return false;
  if(sessions.get(token)<=now()){sessions.delete(token);return false}
  return true
 }
 function revoke(token){if(typeof token==='string')sessions.delete(token)}
 return {login,valid,revoke}
}
module.exports={createAdminAuth,safeConnection,ADMIN_PASSWORD};
