"use strict";
// Shared palette, directional shadows and a depth-aware finishing pass.
// Keeps the game smooth by drawing the 3D picture a little smaller when a computer
// cannot keep up; the finishing pass sharpens it back to full size. If a smaller
// picture does not help, the time goes elsewhere and full size returns.
function frameGovernor({least=.55,most=1}={}){
 let res=most,sum=0,n=0,calm=0,wait=0,skip=0,trial=null;
 const set=v=>{res=Math.round(Math.min(most,Math.max(least,v))*100)/100;skip=8;calm=0};
 return {get res(){return res},reset(){res=most;sum=n=calm=wait=skip=0;trial=null},
  // Give it the time since the last frame; it answers with the size to draw at.
  frame(ms){
   if(!(ms>0)||ms>150){sum=n=0;return res}
   // The first frames at a new size are not typical.
   if(skip>0){skip--;return res}
   sum+=ms;if(++n<36)return res;const avg=sum/n;sum=n=0;if(wait>0)wait--;
   if(trial){
    if(avg<trial.avg*.95||avg<18)trial=null;
    else if(!trial.again&&res>least){trial.again=true;set(res-.15);return res}
    else{const back=trial.res;trial=null;wait=40;set(back);return res}
   }
   if(avg>19&&res>least&&!wait){trial={avg,res};set(res-.15)}
   // Try a sharper picture now and then; go back at once if it does not fit.
   else if(avg<17.4&&res<most){if(++calm>=16)set(res+.1)}
   else calm=0;
   return res
  }}
}
function valleyLighting(T,renderer,world,view,land){
 const {sin,cos,PI,min,max}=Math;
 const hdr=renderer?.extensions?.has?renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float'):true;
 const supported=!!renderer?.capabilities.isWebGL2&&hdr;
 const real=supported?(typeof module!=='undefined'?require('./realism.js'):valleyRealism)(T,renderer,world,view,land):null;
 const high=()=>land.detail!==false;
 const lamps=Array.from({length:6},()=>new T.Vector3(0,-100,0));
 const headlamps=Array.from({length:3},()=>new T.Vector4());
 const uniforms={headlamps:{value:headlamps},rain:{value:0},localLight:{value:lamps},seconds:{value:0},...(real?.uniforms||{})};
 // Two shadow maps: a sharp one around the viewer and a wide one for the hills.
 let mode=true,near,far,depth,screen,soft,smooth,mirror,rays,glowA,glowB,frame,quad,quadCamera,passes;
 function shadowMap(size,span,range,every){
  const rt=new T.WebGLRenderTarget(size,size,{stencilBuffer:false,generateMipmaps:false}),map=new T.DepthTexture(size,size,T.UnsignedIntType);
  map.compareFunction=T.LessEqualCompare;map.minFilter=map.magFilter=T.LinearFilter;rt.depthTexture=map;
  return {rt,map,size,span,range,every,tick:-1e9,at:new T.Vector3(1e6,0,0),beam:new T.Vector3(),matrix:new T.Matrix4(),camera:new T.OrthographicCamera(-span,span,span,-span,.5,range*2)}
 }
 const pass=(uniforms,fragment)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'varying vec2 st;\n'+fragment});
 function prepare(){
  near=shadowMap(2048,25,70,.048);near.least=.12;near.step=1.2;
  far=shadowMap(2048,150,300,3);far.least=1.4;far.step=11;
  uniforms.nearMap.value=near.map;uniforms.farMap.value=far.map;uniforms.nearView.value=near.matrix;uniforms.farView.value=far.matrix;
  depth=new T.MeshDepthMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.25,polygonOffsetUnits:3});
  screen=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:4,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  screen.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);screen.depthTexture.minFilter=screen.depthTexture.magFilter=T.NearestFilter;
  const plain={depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
  soft=new T.WebGLRenderTarget(1,1,plain);smooth=soft.clone();
  mirror=new T.WebGLRenderTarget(1,1,{...plain,type:T.HalfFloatType});rays=new T.WebGLRenderTarget(1,1,{...plain,type:T.HalfFloatType});
  glowA=new T.WebGLRenderTarget(1,1,{...plain,type:T.HalfFloatType});glowB=glowA.clone();
  const distance='uniform highp sampler2D distances;float zAt(vec2 p){return .044/(1.-texture2D(distances,p).r*.99996);}';
  passes={
   // Contact shading from the depth of nearby surfaces, at half resolution.
   ao:pass({distances:{value:screen.depthTexture},lens:{value:new T.Vector2()},pixel:{value:new T.Vector2()}},distance+`
    uniform vec2 lens,pixel;
    vec3 at(vec2 p){float z=zAt(p);return vec3((p*2.-1.)*lens*z,-z);}
    void main(){
     vec3 p=at(st);float z=-p.z;
     if(z>70.){gl_FragColor=vec4(1.);return;}
     vec3 r=at(st+vec2(pixel.x,0.))-p,l=p-at(st-vec2(pixel.x,0.)),u=at(st+vec2(0.,pixel.y))-p,d=p-at(st-vec2(0.,pixel.y));
     vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(d.z)?u:d));
     float turn=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*6.2832,sum=0.;
     float radius=.42+.012*z;
     for(int i=0;i<12;i++){
      float a=turn+float(i)*2.39996,s=sqrt((float(i)+.5)/12.);
      vec3 q=at(st+vec2(cos(a),sin(a))*s*radius/(z*lens*2.))-p;
      float len=length(q);
      sum+=max(0.,dot(q,n)/max(len,.001)-.09)*smoothstep(radius*1.7,radius*.4,len);
     }
     gl_FragColor=vec4(vec3(mix(clamp(1.-sum*.2,.25,1.),1.,smoothstep(40.,70.,z))),1.);
    }`),
   // Even out the contact shading at half size, so the full size pass stays cheap.
   even:pass({contact:{value:soft.texture},distances:{value:screen.depthTexture},pixel:{value:new T.Vector2()}},distance+`
    uniform highp sampler2D contact;uniform vec2 pixel;
    void main(){float z=zAt(st),sum=0.,weight=0.;
     for(int i=-1;i<=2;i++)for(int j=-1;j<=2;j++){vec2 p=st+(vec2(float(i),float(j))-.5)*pixel;float w=1./(.02+abs(zAt(p)-z)/z);sum+=texture2D(contact,p).r*w;weight+=w;}
     gl_FragColor=vec4(vec3(sum/weight),1.);}`),
   // Reflections of what is on screen, for water, puddles and polished floors. The
   // surface shader marks those pixels with an alpha above 2, or above 4 on still floors.
   mirror:pass({picture:{value:screen.texture},distances:{value:screen.depthTexture},lens:{value:new T.Vector2()},turn:{value:new T.Matrix4()},eye:{value:new T.Vector3()},seconds:uniforms.seconds},distance+`
    uniform highp sampler2D picture;uniform vec2 lens;uniform mat4 turn;uniform vec3 eye;uniform float seconds;
    void main(){
     gl_FragColor=vec4(0.);
     float mark=texture2D(picture,st).a;if(mark<2.02)return;
     float z=zAt(st);vec3 p=vec3((st*2.-1.)*lens*z,-z);
     vec3 world=eye+(turn*vec4(p,0.)).xyz;
     vec2 w=world.xz;float calm=mark>3.6?0.:1./(1.+z*.05);
     vec3 up=normalize(vec3((sin(w.x*2.1+seconds*1.3)+sin(w.y*3.7-seconds*1.1))*.011*calm,1.,(sin(w.y*2.6+seconds*1.2)+sin(w.x*4.1+seconds*.9))*.011*calm));
     vec3 n=(vec4(up,0.)*turn).xyz,r=reflect(normalize(p),n);
     float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),t=.12+.12*jitter,last=0.;
     for(int i=0;i<34;i++){
      vec3 q=p+r*t;if(q.z>-.06)return;
      vec2 at=q.xy/(lens*-q.z)*.5+.5;
      if(at.x<0.||at.x>1.||at.y<0.||at.y>1.)return;
      float gap=-q.z-zAt(at);
      if(gap>0.&&gap<.25+t*.3){
       float a=last,b=t;
       for(int j=0;j<5;j++){float m=(a+b)*.5;q=p+r*m;at=q.xy/(lens*-q.z)*.5+.5;if(-q.z>zAt(at))b=m;else a=m;}
       vec2 e=smoothstep(vec2(0.),vec2(.12),at)*smoothstep(vec2(0.),vec2(.12),1.-at);
       gl_FragColor=vec4(min(texture2D(picture,at).rgb,vec3(8.)),e.x*e.y*smoothstep(160.,60.,t));return;
      }
      last=t;t*=1.24;
     }
    }`),
   // Beams of sunlight between leaves and roofs, gathered towards the sun.
   rays:pass({picture:{value:screen.texture},sunAt:{value:new T.Vector3()}},`
    uniform highp sampler2D picture;uniform vec3 sunAt;
    void main(){
     vec2 to=sunAt.xy-st;float jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.,w=1.,far=length(to);
     for(int i=0;i<26;i++){
      vec2 p=st+to*(float(i)+jitter)/26.*min(1.,.75/max(far,.001));
      if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec4 s=texture2D(picture,p);if(s.a<-.5){float l=dot(s.rgb,vec3(.3,.55,.15));sum+=w*min(l*l,5.);}}
      w*=.955;
     }
     gl_FragColor=vec4(vec3(sum/15.)*sunAt.z*smoothstep(1.15,.1,far),1.);
    }`),
   bright:pass({picture:{value:screen.texture},pixel:{value:new T.Vector2()}},`uniform highp sampler2D picture;uniform vec2 pixel;
    void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++)c+=min(texture2D(picture,st+(vec2(float(i&1),float(i>>1))*2.-1.)*pixel).rgb,vec3(12.));
     c*=.25;float v=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.1,3.2,v),1.);}`),
   blur:pass({picture:{value:null},stride:{value:new T.Vector2()}},`uniform highp sampler2D picture;uniform vec2 stride;
    void main(){vec3 c=texture2D(picture,st).rgb*.2;for(int i=1;i<5;i++){float w=i==1?.17:i==2?.12:i==3?.07:.04;c+=w*(texture2D(picture,st+stride*float(i)).rgb+texture2D(picture,st-stride*float(i)).rgb);}gl_FragColor=vec4(c,1.);}`),
   finish:pass({picture:{value:screen.texture},contact:{value:smooth.texture},reflected:{value:mirror.texture},beams:{value:rays.texture},beamTint:uniforms.glowTint,mistTint:uniforms.horizon,mist:{value:0},sharp:{value:.15},texel:{value:new T.Vector2()},lens:{value:new T.Vector2()},turn:{value:new T.Matrix4()},glow:{value:glowA.texture},half2:{value:new T.Vector2()},exposure:{value:1},dusk:{value:0},distances:{value:screen.depthTexture}},distance+`
    uniform highp sampler2D picture,contact,glow,reflected,beams;uniform vec2 half2,texel,lens;uniform vec3 beamTint,mistTint;uniform mat4 turn;uniform float exposure,dusk,mist,sharp;
    vec3 film(vec3 x){
     x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;
     x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);
     return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);
    }
    void main(){
     vec4 shot=texture2D(picture,st);vec3 c=shot.rgb;
     // Bring back the crispness lost to smoothing, without halos.
     vec3 e=texture2D(picture,st+vec2(texel.x,0.)).rgb,f=texture2D(picture,st-vec2(texel.x,0.)).rgb,g=texture2D(picture,st+vec2(0.,texel.y)).rgb,h=texture2D(picture,st-vec2(0.,texel.y)).rgb;
     c=clamp(c+(c-(e+f+g+h)*.25)*sharp*3.,min(c,min(min(e,f),min(g,h))),max(c,max(max(e,f),max(g,h))));
     if(shot.a>2.02){vec4 r=texture2D(reflected,st);c=mix(c,r.rgb,r.a*clamp(shot.a>3.6?shot.a-4.:shot.a-2.,0.,1.));}
     float z=zAt(st),sum=0.,weight=0.;
     for(int i=0;i<4;i++){
      vec2 p=st+(vec2(float(i&1),float(i>>1))-.5)*half2;
      float w=1./(.02+abs(zAt(p)-z)/z);sum+=texture2D(contact,p).r*w;weight+=w;
     }
     c*=mix(vec3(1.),pow(vec3(sum/weight),vec3(1.,1.04,1.1)),.9);
     if(mist>.001&&shot.a>-.5){
      // Low mist collects near the ground, thicker with distance.
      float y=(turn*vec4((st*2.-1.)*lens*z,-z,0.)).y;
      c=mix(c,mistTint*.8,(1.-exp(-min(z,160.)*.011*mist*exp(-max(y+1.4,0.)*.32)))*.8);
     }
     c+=beamTint*texture2D(beams,st).rgb;
     c+=texture2D(glow,st).rgb*mix(.1,.34,dusk);
     c=film(c*exposure);
     c=pow(c,vec3(1./2.2));
     c*=1.-.16*smoothstep(.35,.9,length((st-.5)*vec2(1.,.85)));
     c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
     gl_FragColor=vec4(c,1.);
    }`)
  };
  frame=new T.Scene();quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  frame.add(quad=new T.Mesh(new T.PlaneGeometry(2,2),passes.finish));
  real.prepare({localLight:uniforms.localLight,rain:uniforms.rain})
 }
 const governor=frameGovernor();let lastFrame=0;const sunAt=new T.Vector3();
 const run=(material,target)=>{quad.material=material;renderer.setRenderTarget(target);renderer.render(frame,quadCamera)};
 const axis=[new (T.Vector3)(),new (T.Vector3)(),new (T.Vector3)()];
 function castShadows(map,eye,elapsed){
  const beam=uniforms.sunBeam.value;
  if(elapsed>=map.tick&&elapsed-map.tick<map.every&&eye.distanceToSquared(map.at)<map.step**2)return;
  map.tick=elapsed;map.at.copy(eye);
  // Move in whole texels so that edges stay still while walking.
  const [x,y,c]=axis,step=map.span*2/map.size;
  x.set(0,1,0).cross(beam).normalize();y.copy(beam).cross(x);
  const u=Math.round(eye.dot(x)/step)*step,v=Math.round(eye.dot(y)/step)*step,w=Math.round(eye.dot(beam));
  c.set(0,0,0).addScaledVector(x,u).addScaledVector(y,v).addScaledVector(beam,w);
  map.camera.position.copy(c).addScaledVector(beam,map.range);map.camera.lookAt(c);map.camera.updateMatrixWorld();
  map.matrix.multiplyMatrices(map.camera.projectionMatrix,map.camera.matrixWorldInverse);
  const skipped=[];if(map===far)real.coarse(true);
  for(const m of world.children){
   if(!m.visible)continue;
   if(m.userData.noShadow||m.userData.lawn||!m.userData.plant&&(m.userData.radius<map.least||map===far&&m.userData.moving)){m.visible=false;skipped.push(m);continue}
   m.userData.look=m.material;m.material=m.userData.shadow||depth
  }
  renderer.setRenderTarget(map.rt);renderer.render(world,map.camera);
  for(const m of world.children)if(m.userData.look){m.material=m.userData.look;m.userData.look=null}
  for(const m of skipped)m.visible=true;
  if(map===far)real.coarse(false);return true
 }
 // High and Performance graphics use separate programs; draw() swaps them.
 function material(b,paper,common){
  const plain=surface(b,paper,common,null);
  if(!real)return plain;
  const rich=surface(b,paper,common,real);rich.rich=true;rich.other=plain;plain.other=rich;
  return rich
 }
 function surface(b,paper,common,real){
  const outdoor=!!b.fog,shade=outdoor&&!b.glow&&!b.shadow;
  let code=b.shadow?'vec2 v=st*2.-1.;float f=max(0.,1.-dot(v,v));gl_FragColor=vec4(.065,.03,.09,rgb.r*f*f);':
  `vec3 c=rgb${paper?'*texture2D(tex,st).rgb':''};
   ${shade?`
   if(across<65.){
    for(int i=0;i<3;i++){
     vec4 lamp=headlamps[i];
     vec3 delta=point-lamp.xyz;
     vec2 axis=vec2(-sin(lamp.w),-cos(lamp.w));
     float ahead=dot(axis,delta.xz);
     float offAxis=length(vec2(dot(vec2(axis.y,-axis.x),delta.xz),1.32*(delta.y+ahead*.085)));
     float width=1.13+ahead*.32;
     float flux=smoothstep(0.,1.4,ahead)*(1.-smoothstep(5.,24.,ahead))*(1.-smoothstep(.39,1.,offAxis/max(.01,width)));
     c+=vec3(1.,.89,.58)*flux*(.27+c)*(.91-.68*sun);
    }
   }`:''}
   ${outdoor?'c=mix(c,haze,clamp((across-17.)*.00453,0.,.948));':''}
   ${b.sky?`c=mix(c,vec3(.87,.381,.292),gold*.38*exp(-abs(point.y-cameraPosition.y)/83.));`:''}
    gl_FragColor=vec4(c,1.);`;
  return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,transparent:!!b.shadow,depthWrite:!b.shadow,
   uniforms:{...common,...uniforms,tex:{value:paper},skyGain:{value:b.sky?1:.53}},
   vertexShader:`
    attribute vec3 night;
    ${real?real.vertexHead:''}
    uniform float sun,gold,skyGain;
    varying vec3 point,rgb;
    varying vec2 st;
    varying float across;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     point=(modelMatrix*vec4(position,1.)).xyz;
     across=-p.z;st=uv;
     rgb=mix(night,color,sun);float w=gold*skyGain;
     rgb+=vec3(.23,.018,-.22*rgb.b)*w;
     ${real?real.vertexBody:''}
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 point,rgb;
    varying vec2 st;
    varying float across;
    uniform highp sampler2D tex;
    uniform vec3 haze,localLight[6];
    uniform vec4 headlamps[3];uniform float rain;
    uniform float sun,gold,seconds;
    float hash(vec2 p){
     vec3 q=fract(p.xyx*.1031);
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
    }
    ${real?real.fragmentHead:''}
    void main(){
     ${real?real.fragmentBody(b,!!paper&&!b.paving):code}
    }`
  })
 }
 function draw(W,H,day,warm,hidden){
  const lit=land.fleet.filter(v=>v.lights).sort((a,b)=>view.position.distanceToSquared(a.meshPos||new T.Vector3(a.x,0,a.z))-view.position.distanceToSquared(b.meshPos||new T.Vector3(b.x,0,b.z)));
  for(const [i,pos] of headlamps.entries()){
   const v=lit[i];
   if(!v){pos.set(0,-1000,0,0);continue}
   const x=v.renderX??v.x,z=v.renderZ??v.z,angle=v.renderYaw??v.yaw,len=v.kind==='car'?2:1;
   pos.set(x-sin(angle)*len,land.surfaceAt(x,z)+.9,z-cos(angle)*len,angle)
  }
  uniforms.rain.value=land.rain?1:0;
  if(real&&mode!==high()){
   mode=high();
   for(const m of world.children)if(m.material.other&&(m.material.rich===true)!==mode)m.material=m.material.other;
   if(passes)real.attach(mode)
  }
  if(!supported||!high()){
   renderer.setRenderTarget(null);renderer.render(world,view);return
  }
  if(!passes)prepare();
  const eye=view.position,elapsed=land.elapsed||0;
  uniforms.seconds.value=elapsed;
  real.setSky(land.clock??970,day,warm,land.rain,elapsed);
  if(hidden)real.hide();else{real.show();real.visit(eye)}
  // Never both in one frame, so that walking and driving stay even.
  if(!hidden&&!(castShadows(far,eye,elapsed)&&near.tick>-1e8))castShadows(near,eye,elapsed);
  if(day<1&&!hidden){
   const nearest=land.lamps.map(a=>[a,(eye.x-a[0])**2+(eye.z-a[2])**2]).sort((a,b)=>a[1]-b[1]);
   for(let i=0;i<6;i++)lamps[i].fromArray(nearest[i][0])
  }
  // The closest lit bulbs give polished floors and metal their highlights.
  const {lamps:bulbs=[],lights=[]}=land.house||{},inside=bulbs.map(a=>[a,(eye.x-a[0])**2+(eye.z-a[2])**2]).sort((a,b)=>a[1]-b[1]);
  uniforms.roomLamps.value.forEach((q,i)=>{const a=inside[i]?.[0];if(a)q.set(a[0],a[1],a[2],lights[a[3]]?1:0);else q.w=0});
  const now=performance.now();if(land.fixedSize)governor.reset();else governor.frame(now-lastFrame);lastFrame=now;
  const res=governor.res;W=Math.round(W*res);H=Math.round(H*res);land.sharpness=res;
  const HW=Math.ceil(W/2),HH=Math.ceil(H/2),QW=Math.ceil(W/4),QH=Math.ceil(H/4);
  if(screen.width!==W||screen.height!==H){screen.setSize(W,H);soft.setSize(HW,HH);smooth.setSize(HW,HH);mirror.setSize(HW,HH);rays.setSize(QW,QH);glowA.setSize(QW,QH);glowB.setSize(QW,QH)}
  renderer.setRenderTarget(screen);renderer.render(world,view);
  const tall=Math.tan(view.fov*Math.PI/360);
  passes.ao.uniforms.lens.value.set(tall*view.aspect,tall);passes.ao.uniforms.pixel.value.set(1/HW,1/HH);run(passes.ao,soft);
  passes.even.uniforms.pixel.value.set(1/HW,1/HH);run(passes.even,smooth);
  const f=passes.finish.uniforms;f.turn.value.extractRotation(view.matrixWorld);f.lens.value.set(tall*view.aspect,tall);f.texel.value.set(1/W,1/H);f.sharp.value=.13+(1-res)*.55;
  const m=passes.mirror.uniforms;m.lens.value.copy(f.lens.value);m.turn.value.copy(f.turn.value);m.eye.value.copy(eye);run(passes.mirror,mirror);
  // The sun's place on screen; no beams when it is behind you, hidden by rain or indoors.
  sunAt.copy(uniforms.sunBeam.value).multiplyScalar(500).add(eye).project(view);
  const facing=uniforms.sunBeam.value.dot(view.getWorldDirection(axis[0])),beam=facing>.05&&!hidden&&!land.rain&&day>.3?min(1,facing*1.6)*(.1+.16*warm)*min(1,uniforms.sunLight.value.x/2):0;
  if(beam>.004){passes.rays.uniforms.sunAt.value.set(sunAt.x*.5+.5,sunAt.y*.5+.5,beam);run(passes.rays,rays);draw.beams=true}
  else if(draw.beams!==false){passes.rays.uniforms.sunAt.value.set(.5,.5,0);run(passes.rays,rays);draw.beams=false}
  const clock=land.clock??970,dawn=max(0,1-Math.abs(clock-385)/105);f.mist.value=hidden||land.indoors?0:max(dawn*.9,land.rain?.45:0,(1-day)*.16);
  passes.bright.uniforms.pixel.value.set(1/W,1/H);run(passes.bright,glowA);
  for(const wide of [1,2.6]){
   passes.blur.uniforms.picture.value=glowA.texture;passes.blur.uniforms.stride.value.set(wide/QW,0);run(passes.blur,glowB);
   passes.blur.uniforms.picture.value=glowB.texture;passes.blur.uniforms.stride.value.set(0,wide/QH);run(passes.blur,glowA)
  }
  f.half2.value.set(1/HW,1/HH);f.dusk.value=1-day;
  // Eyes adapt between the street and the rooms.
  const indoors=Math.abs(eye.x)<2.7&&eye.z>-3.3&&eye.z<20.9&&eye.y<3.2,goal=indoors?1.24:.98+.4*(1-day);
  draw.adapt=draw.adapt===undefined?goal:draw.adapt+(goal-draw.adapt)*.06;f.exposure.value=draw.adapt;
  run(passes.finish,null)
 }
 return {material,draw,supported,real}
}
// Approximate the missing baked interior light using the actual surface
// normals and each room's lamps. This is calculated once at startup.
function fallbackLighting(model){
 const bytes=new Uint8Array(model.total*7),lampsByZone=Array.from({length:8},()=>[]),cool=[3,4,7],warm=[17,10,4];
 for(const lamp of model.lamps||[])if(lampsByZone[lamp[3]])lampsByZone[lamp[3]].push(lamp);
 const room=(x,z)=>x>2.65?7:z<0?1:z<6.45?0:z>17.71?6:x< -1.21?2:z<10.36?3:z<14.27?5:4;
 let k=0;
 for(const item of model.items)for(let i=0;i<item.codes.length;i++){
  const j=i*3,x=item.xyz[j],y=item.xyz[j+1],z=item.xyz[j+2];
  const nx=item.norm[j],ny=item.norm[j+1],nz=item.norm[j+2],zone=room(x,z);
  const facing=Math.max(.55,Math.min(1.2,.79+.16*ny+.12*nx-.07*nz));
  const contact=.78+.22*Math.min(1,Math.max(0,y)/.7);
  let light=0;
  for(const [lx,ly,lz] of lampsByZone[zone]){
   const dx=lx-x,dy=ly-y,dz=lz-z,d2=dx*dx+dy*dy+dz*dz;
   const diffuse=Math.max(.18,(nx*dx+ny*dy+nz*dz)/Math.sqrt(Math.max(.01,d2)));
   light=Math.max(light,(.32+.68*diffuse)/(1+.18*d2))
  }
  const ambient=(.24+.07*Math.max(0,ny))*facing*contact;
  const lit=ambient+.27*facing+.52*light;
  const color=item.codes[i];
  for(let channel=0;channel<3;channel++){
   const base=color>>(16-channel*8)&255;
   bytes[k+channel]=Math.min(255,base*ambient+cool[channel]);
   bytes[k+3+channel]=Math.min(255,base*lit+warm[channel]*light)
  }
  bytes[k+6]=zone;k+=7
 }
 return bytes
}
if(typeof module!=='undefined'){module.exports=valleyLighting;module.exports.fallbackLighting=fallbackLighting;module.exports.frameGovernor=frameGovernor}

