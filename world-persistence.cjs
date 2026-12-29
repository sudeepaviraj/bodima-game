'use strict';

// Redis stores one versioned snapshot. The live simulation still runs in one
// Node process; this is persistence, not coordination between server replicas.
function createPersistence(client,world,key='boarding-after-hours:shared-world:v1'){
 let dirty=false,timer=null,writing=null,closed=false;
 async function load(){
  const saved=await client.get(key);
  if(saved!==null)world.importState(JSON.parse(saved));
 }
 function schedule(delay=1500){
  if(closed)return;
  dirty=true;
  if(!timer)timer=setTimeout(()=>{timer=null;flush().catch(err=>console.error('World persistence failed:',err.message))},delay)
 }
 async function flush(){
  if(writing){await writing;if(!dirty)return}
  if(!dirty)return;
  dirty=false;
  const snapshot=JSON.stringify(world.exportState());
  writing=client.set(key,snapshot);
  try{await writing}
  catch(err){dirty=true;if(!closed&&!timer)timer=setTimeout(()=>{timer=null;flush().catch(e=>console.error('World persistence failed:',e.message))},5000);throw err}
  finally{writing=null}
  if(dirty&&!closed&&!timer)timer=setTimeout(()=>{timer=null;flush().catch(err=>console.error('World persistence failed:',err.message))},1500)
 }
 async function close(){
  if(timer){clearTimeout(timer);timer=null}
  closed=true;
  await flush()
 }
 return {load,schedule,flush,close}
}
// The same snapshot in a plain file, for servers without Redis. A new copy is
// written beside the old one and swapped in, so a crash cannot leave half a file.
const fs=require('node:fs/promises'),path=require('node:path');
function fileStore(file){
 return {
  async get(){try{return await fs.readFile(file,'utf8')}catch(err){if(err.code==='ENOENT')return null;throw err}},
  async set(key,text){await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file+'.new',text);await fs.rename(file+'.new',file)}
 }
}
module.exports={createPersistence,fileStore};
