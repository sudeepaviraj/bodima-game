'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createAdminAuth,safeConnection,ADMIN_PASSWORD}=require('./admin-auth.cjs');

test('admin access requires configuration, validates passwords and expires sessions',()=>{
 let clock=1000;const now=()=>clock;
 assert.equal(createAdminAuth('').login('client','guess').status,503);
 assert.equal(createAdminAuth('short').login('client','short').status,503);
 const auth=createAdminAuth('a-strong-test-password',{now,ttl:100});
 assert.equal(auth.login('client','wrong').status,401);
 const login=auth.login('client','a-strong-test-password');
 assert(login.ok);assert(auth.valid(login.token));assert.equal(auth.valid('fake'),false);
 auth.revoke(login.token);assert.equal(auth.valid(login.token),false);
 const next=auth.login('client','a-strong-test-password');clock+=100;assert.equal(auth.valid(next.token),false)
});

test('the fixed admin password signs in',()=>{
 const auth=createAdminAuth(ADMIN_PASSWORD);
 assert.equal(ADMIN_PASSWORD,'PROJECTMIA');
 assert.equal(auth.login('client','projectmia').status,401);
 assert(auth.login('client','PROJECTMIA').ok)
});

test('admin works locally, in Docker and over HTTPS, but not in the clear over the internet',()=>{
 const from=(remoteAddress,headers={},encrypted=false)=>safeConnection({socket:{remoteAddress,encrypted},headers});
 for(const ip of ['127.0.0.1','::1','::ffff:127.0.0.1','::ffff:172.17.0.1','192.168.1.20','10.0.0.5'])assert(from(ip),ip);
 assert(from('203.0.113.9',{},true));
 assert(from('172.18.0.1',{'x-forwarded-for':'203.0.113.9','x-forwarded-proto':'https'}));
 assert(from('127.0.0.1',{'x-forwarded-for':'203.0.113.9',origin:'https://game.example'}));
 assert(from('172.18.0.1',{'x-forwarded-for':'192.168.1.7'}));
 for(const ip of ['203.0.113.9','172.32.0.1','::ffff:8.8.8.8'])assert.equal(from(ip),false,ip);
 assert.equal(from('172.18.0.1',{'x-forwarded-for':'203.0.113.9','x-forwarded-proto':'http',origin:'http://game.example'}),false)
});

test('days are much longer than nights and the clock never jumps',()=>{
 const rules=require('./rules.js'),{day,night,start}=rules.time;let light=0,dark=0,last=rules.clockAt(0);
 for(let s=0;s<day+night;s++){const m=rules.clockAt(s);Math.sin(Math.PI*(m-360)/720)>0?light++:dark++;const step=(m-last+1440)%1440;assert(step<=3,'step '+step);last=m}
 assert(light>dark*3,light+' light, '+dark+' dark');
 for(let m=0;m<1440;m++)assert(Math.abs(rules.clockAt(rules.secondsAt(m)+.001)-m)<=1,'minute '+m);
 assert.equal(rules.clockAt(rules.secondsAt(start)+.001),start)
});

test('failed admin logins are rate-limited',()=>{
 const auth=createAdminAuth('a-strong-test-password',{now:()=>1000});
 for(let i=0;i<5;i++)assert.equal(auth.login('client','wrong').status,401);
 assert.equal(auth.login('client','a-strong-test-password').status,429)
});
