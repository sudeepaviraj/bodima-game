"use strict";
function renderHouse(T,canvas,model,lights,bytes,terrain){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:false})||canvas.getContext('webgl',{antialias:true,alpha:false});
 const view=new T.PerspectiveCamera(66,1,.044,1100);
 const list=model.items.slice(), M=T.Matrix4, textures={};
 const surfaces=typeof module!=='undefined'?require('./surfaces.js'):valleySurfaces;
 terrain.house={lamps:model.lamps,lights};
 let last=0;
 if(bytes.byteLength!==model.total*7)throw Error('Lighting data needs a refresh');
 for(let q of list){
  q.matrix=new M();q.colors=new Uint8Array(q.xyz.length);q.start=last;last+=q.colors.length/3*7;
  q.house=true;q.visible=true;
  // Surface types and unlit colours for High graphics.
  q.kind=Uint8Array.from(q.codes,code=>{
   const mat=code>>>24,c=code&0xffffff,id=surfaces.id;
   if(mat===2)return id.skin;
   if(mat===4)return id.hair;
   if(q.dynamic)return mat?id.smooth:id.cloth;
   if(mat)return surfaces.guess(c)===id.metal?id.metal:id.smooth;
   const kind=surfaces.guess(c),r=c>>16,g=c>>8&255,b=c&255;
   // Light tan furniture indoors is wood, not painted plaster.
   return kind===id.plaster&&!q.tex&&r>g*1.08&&g>b*1.18&&r-b>50&&r-b<150?id.beam:kind
  });
  q.facet=Int8Array.from(q.norm,n=>n*127);q.pigment=new Uint8Array(q.xyz.length);
  // Distance to the openings controls soft daylight on the interior.
  q.skyLight=new Uint8Array(q.codes.length);
  for(let i=0,j=0;i<q.xyz.length;i+=3,j++){
   const x=q.xyz[i],z=q.xyz[i+2],n=q.norm[i+1];
   const dz=Math.min(...[3.72,5.67,8.3,12.21,16.18].map(v=>Math.abs(v-z)));
   q.skyLight[j]=Math.min(255,(.17+.82*Math.exp(-.11*((x-2.6)**2+dz*dz)))*(.86+.14*n)*255)
  }
  if(q.tex&&!textures[q.tex])textures[q.tex]=artwork(q.tex);
  q.texture=textures[q.tex]||null;
  if(q.texture)q.texture.pixels??=q.texture.getContext('2d').getImageData(0,0,q.texture.width,q.texture.height).data
 }
 let dirty=true;
 function relight(changesOnly=false){
  if(!changesOnly)dirty=true;
  for(let q of list){
   if(!q.house)continue;
   if(changesOnly&&(!q.actor||q.lastZone===q.actor.zone&&q.lastOutfit===q.actor.outfit))continue;
   if(q.actor){q.lastZone=q.actor.zone;q.lastOutfit=q.actor.outfit}
   const style=q.actor?.outfit&&valleyRules.outfits[q.actor.outfit],shirt=parseInt(q.actor?.shirt,16),short=parseInt(q.actor?.short,16);
   const c=q.colors,night=q.night??=new Uint8Array(c.length);q.lastPaint=-1;
   const outdoor=q.actor?.zone===7;
   for(let i=0,k=q.start;i<c.length;i+=3,k+=7){
    let j=k+(lights[q.actor?q.actor.zone:bytes[k+6]]?3:0);
    const k0=i/3,original=q.codes[k0]&0xffffff,code=style?(original===shirt||q.actor.id===2&&original===0x158fda?style[1]:original===short?style[2]:original):original,window=q.dynamic?.456:q.skyLight[k0]/255;
    const lit=lights[q.actor?q.actor.zone:bytes[k+6]];
    q.pigment[i]=code>>16&255;q.pigment[i+1]=code>>8&255;q.pigment[i+2]=code&255;
    const facing=.94+.15*q.norm[i]+.22*q.norm[i+1]-.085*q.norm[i+2];
    for(let a=0;a<3;a++){
     const base=code>>(16-a*8)&255, indoor=code===original?bytes[j+a]:base*(lit?.78:.32);
     night[i+a]=outdoor?Math.min(255,base*facing*[.55,.59,.72][a]+8):indoor;
     c[i+a]=Math.min(255,outdoor?base*facing+4:indoor+(255-indoor)*window*(lit?.34:.94)*base/255*[1,.973,.932][a])
    }
   }
   if(q.mesh){q.mesh.geometry.attributes.color.needsUpdate=true;q.mesh.geometry.attributes.night.needsUpdate=true;if(q.mesh.geometry.attributes.pigment)q.mesh.geometry.attributes.pigment.needsUpdate=true}
  }
 }
 relight();
 // Small feathered contact shadows follow the actor and each foot.

 for(const a of [...model.life.actors,model.life.petLife]){
  for(const foot of [null,...(a.sides||[]).map(s=>s.foot)]){
   const q={dynamic:true,shadow:true,follow:a,foot,matrix:new M(),sphere:new T.Sphere(new T.Vector3(),1.42),
    tex:'contact',xyz:new Float32Array([-1,0,-1,-1,0,1,1,0,1,1,0,-1]),
    idx:new Uint32Array([0,1,2,0,2,3]),colors:new Uint8Array(12).fill(foot?95:75),uv:new Float32Array([0,0,0,1,1,1,1,0])};
   list.push(q)
  }
 }
 const ground=new T.Vector3();
 const renderer=gl?new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:false}):null;
 const drawScene=renderWorld(T,canvas,terrain,renderer,view,list);
 let frame=-1;
 function draw(moving,time=0,day=1,warm=0){
  if(frame!==Math.floor(time*6)){
   frame=Math.floor(time*6);
   for(const [id,img] of Object.entries(textures))if(img.paintFrame){
    img.paintFrame(time,model.life.control.action);
    if(gl){for(const q of list)if(q.tex===id)q.mesh.material.uniforms.tex.value.needsUpdate=true}
    else img.pixels=img.getContext('2d').getImageData(0,0,img.width,img.height).data
   }
  }
  view.updateMatrixWorld();relight(true);
  for(let q of list)if(q.dynamic){
   if(q.shadow){
    const a=q.follow,k=a.pose.stand,foot=q.foot;
    ground.set(0,0,foot?.05:0).applyMatrix4((foot||a.root).matrixWorld);
    const level=a.pose.altitude||0;ground.y-=level;
    const r=a.pose.bike?0:foot?k*Math.max(.1,1.15-3.2*ground.y):k*(a===model.life.petLife?.59:1);
    q.matrix.makeRotationY(a.pose.yaw).scale(new T.Vector3((foot?.15:.49)*r,1,(foot?.24:.448)*r));
    q.matrix.setPosition(ground.x,.012+level,ground.z)
   }else q.matrix.multiplyMatrices(q.base.matrixWorld,q.inverse);
   q.omit=q.actor?.hidden||q.actor?.dead||q.follow?.dead||(!q.shadow&&q.base.scale.x<.0011&&q.base.scale.z<.0011);
   if(q.mesh){q.mesh.visible=!q.omit;q.mesh.matrix.copy(q.matrix);q.mesh.matrixWorldNeedsUpdate=true}}
  drawScene(dirty||moving,day,warm);
  dirty=false
 }
 return {view,draw,relight,gl}
}
// Perspective-correct software fallback for Chrome without hardware acceleration.
function software(canvas,list,transparent=false){
 const ctx=canvas.getContext('2d',{alpha:transparent});
 let W,H,Z,image,pixels,staticPixels,staticDepth,old=new THREE.Matrix4(),pv=new THREE.Matrix4(),cameraSpace=new THREE.Matrix4(),sphere=new THREE.Sphere(),frustum=new THREE.Frustum();
 const near=.044;
 const size=8,maxCount=Math.max(...list.map(q=>q.xyz.length/3))+6;
 const va=new Float32Array(maxCount*size),flags=new Uint8Array(maxCount);
 const tmp=(maxCount-5)*size;
 let projX,projY,tw,th,tex,shadow,repeat;
 function resize(w,h){
  canvas.width=W=w;canvas.height=H=h;
  image=ctx.createImageData(w,h);pixels=new Uint32Array(image.data.buffer);
  Z=new Float32Array(w*h);staticPixels=new Uint32Array(w*h);staticDepth=new Float32Array(w*h)
 }
 // Interpolate 1/z, UV and vertex irradiance across each span.
 function triangle(a,b,c){
  const v=va;
  if(v[a+1]>v[b+1]){let k=a;a=b;b=k}
  if(v[b+1]>v[c+1]){let k=b;b=c;c=k}
  if(v[a+1]>v[b+1]){let k=a;a=b;b=k}
  let ya=v[a+1],yb=v[b+1],yc=v[c+1],start=Math.max(0,Math.ceil(ya)),end=Math.min(H,Math.ceil(yc));
  if(end<=start)return;
  let ax=v[a],bx=v[b],cx=v[c],ac=(cx-ax)/(yc-ya),ab=(bx-ax)/(yb-ya),bc=(cx-bx)/(yc-yb);
  let diff=bx-ax-ac*(yb-ya);if(Math.abs(diff)<.00003)return;
  let height=1/(yc-ya),offset=yb-ya,inv=1/diff;
  const zz=v[a+2],zr=v[a+3],zg=v[a+4],zb=v[a+5],zu=v[a+6],zv=v[a+7],
    dz=(v[c+2]-zz)*height,dr=(v[c+3]-zr)*height,dg=(v[c+4]-zg)*height,db=(v[c+5]-zb)*height,
    du=(v[c+6]-zu)*height,dv=(v[c+7]-zv)*height,
    sz=(v[b+2]-zz-dz*offset)*inv,sr=(v[b+3]-zr-dr*offset)*inv,sg=(v[b+4]-zg-dg*offset)*inv,sb=(v[b+5]-zb-db*offset)*inv,
    su=(v[b+6]-zu-du*offset)*inv,sv=(v[b+7]-zv-dv*offset)*inv;
  for(let y=start;y<end;y++){
   let fy=y-ya,x=ax+fy*ac,other=y<yb?ax+fy*ab:bx+(y-yb)*bc;
   let x1=Math.max(0,Math.ceil(Math.min(x,other))),x2=Math.min(W,Math.ceil(Math.max(x,other)));if(x2<=x1)continue;
   let fx=x1-x,z=zz+dz*fy+sz*fx,r=zr+dr*fy+sr*fx,g=zg+dg*fy+sg*fx,bl=zb+db*fy+sb*fx,u=zu+du*fy+su*fx,t=zv+dv*fy+sv*fx;
   let e=y*W+x2,i=y*W+x1;
   if(shadow){
    for(;i<e;i++,z+=sz,r+=sr,u+=su,t+=sv){
     if(z<=Z[i])continue;
     let x=2*u/z-1,y=2*t/z-1,s=1-x*x-y*y;
     if(s<=0)continue;
     let col=pixels[i],a=s*s*r/(255*z),f=1-a;
     pixels[i]=0xff000000|((col&255)*f+17*a)|(((col>>>8&255)*f+6*a)<<8)|(((col>>>16&255)*f+21*a)<<16)
    }
   }else if(tex){
    for(;i<e;i++,z+=sz,r+=sr,g+=sg,bl+=sb,u+=su,t+=sv){
     if(z<=Z[i])continue;
     Z[i]=z;
     let f=1/z,o=repeat?((Math.floor(u*f)&511)+512*(Math.floor(t*f)&511))*4:((u*f|0)+tw*(t*f|0))*4;
     f*=.0039215686;
     pixels[i]=0xff000000|r*f*tex[o]|g*f*tex[o+1]<<8|bl*f*tex[o+2]<<16
    }
   }else for(;i<e;i++,z+=sz,r+=sr,g+=sg,bl+=sb){
    if(z<=Z[i])continue;
    Z[i]=z;let f=1/z;
    pixels[i]=0xff000000|r*f|g*f<<8|bl*f<<16
   }
  }
 }
 function clip(a,b,c){
  const v=va;
  if(v[a+2]>0){if(v[b+2]<0)return clip(b,c,a);return clip(c,a,b)}
  if(v[b+2]<0&&v[c+2]>0)return clip(b,c,a);
  let n=tmp,m=n+size;
  function cut(k,l,out){
   let z=v[k+2]+near+.0001,z2=1/v[l+2],t=(near-z)/(z2-z),s=1-t;
   v[out]=(v[k]*s+(v[l]-W*.5)*z2*t)/near+W*.5;
   v[out+1]=(v[k+1]*s+(v[l+1]-H*.5)*z2*t)/near+H*.5;
   v[out+2]=1/near;
   for(let i=3;i<8;i++)v[out+i]=(v[k+i]*s+v[l+i]*t*z2)/near
  }
  if(v[c+2]<0){cut(a,b,n);cut(c,b,m);triangle(n,b,m)}
  else {cut(a,b,n);cut(a,c,m);triangle(n,b,c);triangle(n,c,m)}
 }
 function batch(q,view){
  if(q.skip||q.omit)return;
  sphere.copy(q.sphere).applyMatrix4(q.matrix);
  if(!frustum.intersectsSphere(sphere))return;
  if(q.fog&&sphere.center.distanceTo(view.position)>Math.min(q.range,234)+sphere.radius)return;
  if(q.paint)q.paint();
  const m=cameraSpace.multiplyMatrices(view.matrixWorldInverse,q.matrix).elements,
    xyz=q.xyz,uv=q.uv,col=q.mixed||q.colors,idx=q.idx;
  shadow=q.shadow;repeat=!!q.paving;tex=q.texture?q.texture.pixels:null;tw=tex?q.texture.width:1;th=tex?q.texture.height:1;
  const v=va;
  for(let i=0,j=0,k=0,l=0;i<xyz.length;i+=3,j+=8,k++,l+=2){
   let x=xyz[i],y=xyz[i+1],z=xyz[i+2];
   const d=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
   let sx=(m[0]*x+m[4]*y+m[8]*z+m[12])*projX,sy=-(m[1]*x+m[5]*y+m[9]*z+m[13])*projY;
   let inv=1;
   if(d<near){v[j]=sx;v[j+1]=sy;v[j+2]=d-near-.0001;flags[k]=16}
   else{
    inv=1/d;sx=sx*inv+W*.5;sy=sy*inv+H*.5;v[j]=sx;v[j+1]=sy;v[j+2]=inv;
    flags[k]=(sx<0?1:sx>=W?2:0)|(sy<0?4:sy>=H?8:0)
   }
   if(q.fog&&d>17){
    const f=Math.min(.948,(d-17)*.00453);
    v[j+3]=(col[i]+(q.fogColor[0]-col[i])*f)*inv;v[j+4]=(col[i+1]+(q.fogColor[1]-col[i+1])*f)*inv;v[j+5]=(col[i+2]+(q.fogColor[2]-col[i+2])*f)*inv
   }else{v[j+3]=col[i]*inv;v[j+4]=col[i+1]*inv;v[j+5]=col[i+2]*inv}
   v[j+6]=uv[l]*(tw-.002)*inv;v[j+7]=uv[l+1]*(th-.002)*inv;
  }
  for(let i=0;i<idx.length;i+=3){
   let a=idx[i],b=idx[i+1],c=idx[i+2],fa=flags[a],fb=flags[b],fc=flags[c];
   if(fa&fb&fc)continue;
   if((fa|fb|fc)&16)clip(a*8,b*8,c*8);
   else {
    a*=8;b*=8;c*=8;
    const det=(v[b]-v[a])*(v[c+1]-v[a+1])-(v[b+1]-v[a+1])*(v[c]-v[a]);
    if((tex||q.both)?Math.abs(det)<.018:det>=-.035)continue;
    triangle(a,b,c)
   }
  }
 }
 function draw(view,dirty,finish=false){
  let p=view.projectionMatrix.elements;projX=p[0]*W/2;projY=p[5]*H/2;
  pv.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);frustum.setFromProjectionMatrix(pv);
  if(dirty||!old.equals(pv)){
   old.copy(pv);Z.fill(0);pixels.fill(transparent?0:0xff342334);
   for(let q of list)if(!q.dynamic&&!q.skip)batch(q,view);
   staticPixels.set(pixels);staticDepth.set(Z)
  }else{pixels.set(staticPixels);Z.set(staticDepth)}
  for(let q of list)if(q.dynamic&&!q.omit)batch(q,view);
  // Curvature from neighbouring reciprocal depths adds contact shading on
  // machines without WebGL. Work on 2x2 blocks to limit the CPU cost.
  if(finish&&!transparent){
   const r=Math.max(3,Math.round(H*.008)),v=r*W;
   for(let y=r*2;y<H-r*2-1;y+=2)for(let x=r*2;x<W-r*2-1;x+=2){
    let i=y*W+x,d=Z[i];if(d<.035)continue;
    let occ=0;
    for(let k=0;k<4;k++){
     let z=k===0?r:k===1?v:k===2?v+r:v-r;
     let a=Z[i+z]/d-1,b=Z[i-z]/d-1;
     if(Math.abs(a)<.29&&Math.abs(b)<.29)occ+=Math.min(.07,Math.max(0,(a+b-.002)*1.16))
    }
    if(occ<.001)continue;
    for(let n=0;n<4;n++){
     let j=i+(n&1)+(n>1?W:0),c=pixels[j];
     pixels[j]=0xff000000|((c&255)*(1-occ))|((c>>8&255)*(1-occ*.88))<<8|((c>>16&255)*(1-occ*.65))<<16
    }
   }
  }
  ctx.putImageData(image,0,0)
 }
 return {resize,draw}
}

// Both WebGL and the CPU renderer use the same view, world batches and rig.
function renderWorld(T,canvas,terrain,renderer,view,house){
 // A single projection and depth buffer. All the housemates, their props,
 // the cat and the street share the same coordinates on both renderers.
 const list=house.concat(terrain.list),scene=new T.Scene(),steady=new T.Vector3(),shared={},fogColor=[185,209,212];
 const effects=renderer?(typeof module!=='undefined'?require('./lighting.js'):valleyLighting)(T,renderer,scene,view,terrain):null;
 terrain.graphics=effects?.supported?'WebGL 2':renderer?'WebGL':'Software';
 const sun={value:1},gold={value:0},haze={value:new T.Vector3()};
 terrain.sky.dynamic=false;
 // Every matrix is set below, so three.js need not walk all objects for each pass.
 scene.matrixWorldAutoUpdate=false;
 // Nearest first, ground and sky last, so that hidden pixels are never shaded.
 renderer?.setOpaqueSort((a,b)=>a.renderOrder-b.renderOrder||a.z-b.z||a.id-b.id);
 // A tileable coarse and fine grain shared by all the near road patches.
 const grit=document.createElement('canvas');grit.width=grit.height=512;
 const ctx=grit.getContext('2d');
 if(ctx?.createImageData){
  const image=ctx.createImageData(512,512),px=grit.pixels=image.data;
  let seed=611,random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let y=0,n=0;y<512;y++)for(let x=0;x<512;x++,n+=4){
   const u=x*.012271846303,v=y*.012271846303;
   const stain=5*Math.sin(7*u+3*Math.cos(v*4))*Math.cos(v*5-u)+4*Math.sin(17*v+5*u)*Math.cos(u*12-v*3);
   const value=Math.min(255,228+stain+random()*21-(random()<.028?random()*51:0));
   px[n]=px[n+1]=px[n+2]=value;px[n+3]=255
  }
  ctx.putImageData(image,0,0);
  for(let q of terrain.list)if(q.paving){
   q.texture=grit;
   for(let j=0;j<q.colors.length;j++)q.colors[j]=Math.min(255,q.colors[j]*1.071+.5)
  }
 }
 let daylight=1,amber=0,revision=0;
 const lights=terrain.lamps,byCell=new Map(),cell=(x,z)=>Math.floor(x/12)*2000+Math.floor(z/12);
 for(let lamp of lights)for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const k=cell(lamp[0],lamp[2])+2000*i+j;
  if(!byCell.has(k))byCell.set(k,[]);byCell.get(k).push(lamp)
 }
 for(let b of list){
  b.fogColor=fogColor;
  if(!b.night&&!b.shadow){
   b.night=new Uint8Array(b.colors.length);
   const c=b.colors,v=b.xyz;
   for(let i=0;i<c.length;i+=3){
    let x=v[i],y=v[i+1],z=v[i+2],gain=0;
    const near=byCell.get(cell(x,z));
    if(near&&!b.sky&&!b.dynamic)for(let [u,h,k] of near){
     const d=(u-x)**2+.45*(h-y)**2+(k-z)**2;
     if(d<92)gain=Math.max(gain,1/(1+.099*d))
    }
    if(b.glow){b.night.set([255,218,137],i);continue}
    if(b.sky){
     let f=Math.min(1,Math.max(0,y/350)),h=c[i+1]/255;
     b.night[i]=6+(28-24*f)*h;b.night[i+1]=12+(36-26*f)*h;b.night[i+2]=30+(61-32*f)*h
    }else{
     const ambient=b.texture&&!b.paving?.75:b.dynamic?.41:.25;
     b.night[i]=Math.min(255,c[i]*(ambient+.76*gain)+gain*44+3);
     b.night[i+1]=Math.min(255,c[i+1]*(ambient+.08+.45*gain)+gain*28+5);
     b.night[i+2]=Math.min(255,c[i+2]*(ambient+.27+.16*gain)+gain*14+15)
    }
   }
  }
  if(!renderer&&b.night){
   b.mixed=new Uint8ClampedArray(b.colors.length);
   b.paint=()=>{
    if(b.lastPaint===revision)return;
    b.lastPaint=revision;
    const a=b.colors,n=b.night,c=b.mixed,k=1-daylight,w=amber*(b.sky?1:.53);
    for(let i=0;i<c.length;i+=3){
     c[i]=a[i]*daylight+n[i]*k+w*61;
     c[i+1]=a[i+1]*daylight+n[i+1]*k+w*8;
     c[i+2]=(a[i+2]*daylight+n[i+2]*k)*(1-w*.19)
    }
   }
  }
 }
 if(renderer)for(let b of list){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(b.xyz,3));
  const paint=new T.BufferAttribute(b.colors,3,true);geo.setAttribute('color',paint);
  if(effects.real){
   const count=b.xyz.length/3;
   geo.setAttribute('pigment',b.pigment?new T.BufferAttribute(b.pigment,3,true):paint);
   geo.setAttribute('facet',new T.BufferAttribute(b.facet||(b.norm?.length===count*3?b.norm:new Int8Array(count*3)),3,true));
   geo.setAttribute('kind',new T.BufferAttribute(b.kind?.length===count?b.kind:new Uint8Array(count),1))
  }
  geo.setAttribute('night',new T.BufferAttribute(b.night||b.colors,3,true));
  geo.setAttribute('uv',new T.BufferAttribute(b.uv,2));geo.setIndex(new T.BufferAttribute(b.idx,1));
  let key=b.paving?'paving':b.shadow?'shadow':b.glow?'emission':b.ground?'ground':b.fog?(b.dynamic?'mobile':'street'):b.sky?'sky':b.dynamic?'figure':'plain',mat=shared[key];
  if(!mat||b.texture&&!b.paving){
   const paper=b.texture?new T.CanvasTexture(b.texture):null;
   if(paper){if(b.paving)paper.wrapS=paper.wrapT=T.RepeatWrapping;paper.flipY=false;paper.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())}
   mat=effects.material(b,paper,{sun,gold,haze});
   if(!paper||b.paving)shared[key]=mat
  }
  const m=b.mesh=new T.Mesh(geo,mat);m.matrixAutoUpdate=false;m.renderOrder=b.sky?9:b.ground||b.paving?5:0;m.userData.noShadow=!!(b.shadow||b.close||b.sky||b.glow||b.texture&&!b.house);m.userData.radius=b.sphere?.radius||0;m.userData.moving=!!b.dynamic;scene.add(m)
 }
 const soft=renderer?null:software(canvas,list);
 const houseCentre=new T.Vector3(0,1.5,8);let w=0,h=0;
 const frustum=new T.Frustum(),pv=new T.Matrix4(),nudge=new T.Matrix4();
 const openings=[[3.72,.88],[5.67,.837],[8.3,1.02],[12.21,.98],[16.18,.91]].map(([z,r])=>new T.Box3(new T.Vector3(2.53,0,z-r),new T.Vector3(2.83,2.76,z+r)));
 openings.push(new T.Box3(new T.Vector3(-2.42,0,-3.52),new T.Vector3(2.42,2.67,-3.18)));
 for(let q of terrain.list)q.exterior=!q.dynamic;
 return function(moving,day,warm){
  if(daylight!==day||amber!==warm){daylight=day;amber=warm;revision++;moving=true}
  sun.value=day;gold.value=warm;
  fogColor[0]=37+148*day+warm*54;fogColor[1]=53+156*day+warm*7;fogColor[2]=92+120*day-warm*19;
  haze.value.fromArray(fogColor).multiplyScalar(1/255);
  const low=terrain.detail===false;
  const scale=renderer?Math.min(devicePixelRatio,1.5,(low?1080:1930)/innerWidth,(low?700:1300)/innerHeight):Math.min(devicePixelRatio,(moving?low?628:844:low?1040:1510)/innerWidth,(moving?low?405:562:low?720:985)/innerHeight);
  let W=Math.round(innerWidth*scale),H=Math.round(innerHeight*scale);
  if(w!==W||h!==H||canvas.width!==W||canvas.height!==H){
   w=W;h=H;if(renderer)renderer.setSize(w,h,false);else soft.resize(w,h);
   view.aspect=innerWidth/innerHeight;view.fov=view.aspect<1?81:66;view.far=1100;view.updateProjectionMatrix();moving=true
  }
  view.updateMatrixWorld();
  const eye=view.position,far=Math.hypot(Math.max(0,Math.abs(eye.x)-2.7),Math.max(0,Math.abs(eye.z-8.7)-12.1))>20;
  let hidden=false;
  if(eye.y<3&&Math.abs(eye.x)<2.48&&eye.z> -3.19&&eye.z<20.7){
   frustum.setFromProjectionMatrix(pv.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));
   hidden=!openings.some(b=>frustum.intersectsBox(b))
  }
  for(let q of list){
   if(q.exterior)q.skip=hidden;
   if(q.house)q.skip=far&&q.tex!=='lime'&&q.actor?.zone!==7;
   if(renderer){
    let m=q.mesh;
    const rich=effects.real&&!low,reach=rich?Math.min(q.range,effects.real.REACH):Math.min(q.range,234);
    m.visible=q.idx.length>0&&!q.skip&&!q.omit&&!(rich&&(q.simple||q.orb||q.swap&&(q.swap===2?effects.real.built:q.prop?effects.real.props:q.livery!==undefined?effects.real.supers:effects.real.rides)))&&(!q.fog||q.dynamic||q.sphere.center.distanceTo(view.position)<reach+q.sphere.radius);
    // Anything smaller than a couple of pixels is not worth a draw call.
    if(m.visible&&!q.sky&&!q.ground&&q.sphere){const at=q.dynamic?steady.setFromMatrixPosition(q.matrix):q.sphere.center;if(q.sphere.radius<at.distanceTo(eye)*(q.dynamic?.0042:.0035))m.visible=false}
    if(m.visible&&(q.dynamic||q.shift||q.sky||!q.placed)){q.placed=true;m.matrix.copy(q.matrix);if(q.shift&&rich&&(q.shift.home?effects.real.built:effects.real.rides)){const [sx,sy,sz,size=1]=q.shift;m.matrix.multiply(nudge.makeScale(size,size,size).setPosition(sx,sy,sz))}m.matrixWorld.copy(m.matrix)}
   }
  }
  if(renderer)effects.draw(w,h,day,warm,hidden);else soft.draw(view,moving,!low)
 }
}
