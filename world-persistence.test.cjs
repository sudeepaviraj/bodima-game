'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createPersistence}=require('./world-persistence.cjs');

test('loads, coalesces and flushes a versioned world snapshot',async()=>{
 const values=new Map(),writes=[];
 const client={get:async key=>values.get(key)??null,set:async(key,value)=>{writes.push(value);values.set(key,value)}};
 let state={version:1,value:1},loaded;
 const world={exportState:()=>state,importState:value=>{loaded=value}};
 const persistence=createPersistence(client,world,'test-key');
 await persistence.load();assert.equal(loaded,undefined);
 persistence.schedule();state={version:1,value:2};persistence.schedule();
 await persistence.close();assert.equal(writes.length,1);assert.equal(JSON.parse(writes[0]).value,2);
 const second=createPersistence(client,world,'test-key');await second.load();
 assert.deepEqual(loaded,{version:1,value:2});await second.close()
});

test('failed writes remain retryable',async()=>{
 let fail=true,saved;
 const client={get:async()=>null,set:async(_key,value)=>{if(fail)throw Error('offline');saved=value}};
 const world={exportState:()=>({version:1}),importState:()=>{}};
 const persistence=createPersistence(client,world,'test-key');persistence.schedule();
 await assert.rejects(persistence.flush(),/offline/);
 fail=false;await persistence.close();assert.equal(JSON.parse(saved).version,1)
});
