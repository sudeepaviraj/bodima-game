"use strict";
// Render actual character meshes for the housemate selector. Unpose only the
// preview copy so looking at a sleeping resident doesn't wake him up.
function castView(T,model,rasterize){
 const cache=new Map(),up=new T.Vector3(0,1,0);
 const key=new T.Vector3(-.63,.87,.84).normalize(),rim=new T.Vector3(.59,.57,-.72).normalize();
 const clamp=x=>Math.max(0,Math.min(255,Math.round(x)));
 function prepare(actor){
  const neck=actor.neck,root=actor.root,body=actor.body;
  const headSpace=new T.Matrix4().makeTranslation(0,.554,.018).multiply(neck.matrixWorld.clone().invert());
  const bodySpace=body.matrixWorld.clone().invert(),parts=[];
  const shoulders=actor.sides.map(s=>s.sleeve);
  for(const q of model.items){
   if(q.actor!==actor||q.tex||q.base.userData.lid)continue;
   let modelToWorld;
   if(q.base===body)modelToWorld=bodySpace;
   else if(shoulders.includes(q.base)){
    const s=shoulders.indexOf(q.base)?1:-1;
    modelToWorld=new T.Matrix4().makeRotationZ(.12*s).setPosition(.176*s,.4,0).multiply(q.inverse);
   }else{
    let parent=q.base;while(parent&&parent!==neck)parent=parent.parent;
    if(!parent)continue;
    modelToWorld=headSpace
   }
   const colors=new Uint8Array(q.xyz.length),n=new T.Vector3(),pt=n.clone(),axis=new T.Matrix3().getNormalMatrix(modelToWorld);
   for(let i=0,j=0;i<q.xyz.length;i+=3,j++){
    const code=q.codes[j],mat=code>>>24,r=code>>16&255,g=code>>8&255,b=code&255;
    n.fromArray(q.norm,i).applyMatrix3(axis).normalize();
    pt.fromArray(q.xyz,i).applyMatrix4(modelToWorld);
    const light=Math.max(0,n.dot(key)),edge=Math.max(0,n.dot(rim)),facing=Math.max(0,n.z);
    let gain=.514+.12*n.y+.52*light+.104*facing;
    let cool=71*edge*edge,warm=10*light;
    if(mat===2){gain+=.09;warm+=7*(1-light)}
    if(mat===4){cool*=.55;gain+=.3*Math.pow(light,6)}
    if(mat===3){warm=cool=0;gain=1}
    if(mat===1)cool+=43*Math.pow(light,9);
    if(pt.y<.6&&pt.y>.49&&Math.abs(pt.x)<.07)gain*=.81;
    colors[i]=clamp(r*gain+warm+cool*.7);
    colors[i+1]=clamp(g*gain+warm*.62+cool*.91);
    colors[i+2]=clamp(b*gain+cool+6*(1-light));
   }
   parts.push({...q,colors,matrix:modelToWorld,dynamic:true})
  }
  return parts
 }
 // Store the initial transforms before the simulation first advances.
 for(const a of model.life.actors)cache.set(a,prepare(a));
 return function paint(canvas,a,angle=0,size=352){
  const view=new T.PerspectiveCamera(12.6,1,.044,6);
  view.position.set(Math.sin(angle)*1.92,.72,Math.cos(angle)*1.92);
  view.up.copy(up);view.lookAt(0,.652,0);view.updateMatrixWorld();
  const engine=rasterize(canvas,cache.get(a),true);
  engine.resize(size,size);engine.draw(view,true);
 }
}
if(typeof module!=='undefined')module.exports=castView;
