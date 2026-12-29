'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createAdminAuth,ADMIN_PASSWORD}=require('./admin-auth.cjs');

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

test('failed admin logins are rate-limited',()=>{
 const auth=createAdminAuth('a-strong-test-password',{now:()=>1000});
 for(let i=0;i<5;i++)assert.equal(auth.login('client','wrong').status,401);
 assert.equal(auth.login('client','a-strong-test-password').status,429)
});
