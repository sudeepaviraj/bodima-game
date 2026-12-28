"use strict";
// Shared palette, directional shadows and a depth-aware finishing pass.
function valleyLighting(T,renderer,world,view,land){
 const {sin,cos,PI,min,max}=Math;
 const sunDirection=new T.Vector3(),shadowMatrix=new T.Matrix4();
 const supported=!!renderer?.capabilities.isWebGL2;
 const shadows=supported?new T.OrthographicCamera(-22,22,22,-22,.25,128):null;
 const high=()=>land.detail!==false;
 let depthTarget,screen,frame,finish,quadCamera,depth,centre=new T.Vector3();
 const lamps=Array.from({length:6},()=>new T.Vector3(0,-100,0));
 const headlamps=Array.from({length:3},()=>new T.Vector4());
 const uniforms={headlamps:{value:headlamps},rain:{value:0},beam:{value:sunDirection},localLight:{value:lamps},shadeProjection:{value:shadowMatrix},atlas:{value:null},rich:{value:0},seconds:{value:0}};
 function target(size){
  const rt=new T.WebGLRenderTarget(size,size,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:false});
  rt.depthTexture=new T.DepthTexture(size,size,T.UnsignedIntType);
  rt.depthTexture.minFilter=rt.depthTexture.magFilter=T.NearestFilter;
  return rt
 }
 if(supported){
  depthTarget=target(1536);screen=target(1);
  depth=new T.MeshDepthMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.25,polygonOffsetUnits:3});
  uniforms.atlas.value=depthTarget.depthTexture;
  frame=new T.Scene();quadCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  finish=new T.ShaderMaterial({
   depthTest:false,depthWrite:false,
   uniforms:{picture:{value:screen.texture},distances:{value:screen.depthTexture},pixel:{value:new T.Vector2()},warmth:{value:0},dusk:{value:0}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   varying vec2 st;
   uniform highp sampler2D picture,distances;
   uniform vec2 pixel;
   uniform float warmth,dusk;
   float zAt(vec2 uvp){return .044/(1.-texture2D(distances,uvp).r*.99996);}
   float val(vec3 c){return dot(c,vec3(.299,.587,.114));}
   void main(){
    vec3 c=texture2D(picture,st).rgb;
    vec3 north=texture2D(picture,st+vec2(0.,pixel.y)).rgb;
    vec3 east=texture2D(picture,st+vec2(pixel.x,0.)).rgb;
    vec3 west=texture2D(picture,st-vec2(pixel.x,0.)).rgb;
    vec3 south=texture2D(picture,st-vec2(0.,pixel.y)).rgb;
    vec3 mean=(north+south+west+east)*.25;
    float edge=max(abs(val(north-south)),abs(val(west-east)));
    c=mix(c,mean,.35*smoothstep(.12,.56,edge));
    float z=zAt(st),ao=0.;
    vec3 shine=vec3(0.);
    vec2 axis=vec2(.8,.6);
    for(int i=0;i<8;i++){
     axis=mat2(.737,-.676,.676,.737)*axis;
     vec2 offset=axis*pixel*(4.+float(i)*2.7);
     if(z<38.){
      vec2 tap=offset*clamp(1.82/z,.38,1.3);
      float a=(z-zAt(st+tap))/z,b=(z-zAt(st-tap))/z;
      float occ=max(a,b)-abs(min(min(a,b),0.));
      ao+=smoothstep(.002,.034,occ)*(1.-smoothstep(.065,.36,max(a,b)));
     }
     vec3 hot=texture2D(picture,st+offset).rgb;
     shine+=hot*smoothstep(.685,.97,val(hot));
    }
    c*=vec3(1.)-min(.33,ao*.037)*vec3(1.,.91,.72);
    c+=shine*(.012+.013*dusk);
    c=mix(vec3(val(c)),c,1.035);
    c=(c-.42)*1.055+.42;
    c+=vec3(.009,.015,.033)*(1.-smoothstep(.08,.48,val(c)));
    c+=vec3(.035,.011,-.008)*smoothstep(.36,.94,val(c))*(.35+warmth);
    float vignette=smoothstep(.28,.85,length((st-.5)*vec2(1.,.82)));
    c*=1.-.10*vignette;
    c=c/(1.+max(c-vec3(.72),vec3(0.))*.35);
    gl_FragColor=vec4(clamp(c,0.,1.),1.);
   }`
  });
  frame.add(new T.Mesh(new T.PlaneGeometry(2,2),finish))
 }
 function material(b,paper,common){
  const outdoor=!!b.fog,shade=outdoor&&!b.glow&&!b.shadow;
  let code=b.shadow?'vec2 v=st*2.-1.;float f=max(0.,1.-dot(v,v));gl_FragColor=vec4(.065,.03,.09,rgb.r*f*f);':
  `vec3 c=rgb${paper?'*texture2D(tex,st).rgb':''};
   ${shade&&supported?`
    if(rich>.5 && across<110.){
     vec3 n=normalize(cross(dFdx(point),dFdy(point)));
     vec3 sight=normalize(cameraPosition-point);
     if(dot(n,sight)<0.)n=-n;
     float directional=dot(n,beam);
     vec3 proj=(shadeProjection*vec4(point+n*.019,1.)).xyz*.5+.5;
     float bias=.00043+.00041*(1.-clamp(directional,0.,1.));
     float shadow=0.;
     vec2 bd=abs(proj.xy-.5);
     if(max(bd.x,bd.y)<.499&&sun>.01){
      for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
       vec2 d=vec2(float(i),float(j))*.00078;
       shadow+=step(texture2D(atlas,proj.xy+d).r+bias,proj.z);
      }
      shadow*=.111111*(1.-smoothstep(.40,.495,max(bd.x,bd.y)));
     }
     float light=max(0.,directional)*(1.-shadow);
     float rim=pow(1.-max(0.,dot(n,sight)),3.)*max(0.,dot(beam,-sight));
     c*=mix(vec3(1.),mix(vec3(.78,.82,.95),vec3(1.23,1.12,1.025),light)-vec3(.15,.14,.085)*shadow,sun);
     c+=vec3(1.,.73,.35)*rim*.173*sun;
     if(sun<.99){
      for(int i=0;i<6;i++){
       vec3 L=localLight[i]-point;
       float gain=max(0.,dot(n,normalize(L)))/(1.+dot(L,L)*.22);
       c+=(1.-sun)*gain*vec3(.51,.271,.091)*(.36+c);
      }
     }
     ${!b.dynamic&&(!paper||b.paving)?`
     vec2 p=point.xz+point.y*vec2(.73,.44);
     float grit=hash(floor(p*125.));
     float wear=(grit-.5)*.073+(hash(floor(p*34.))-.5)*.041;
     c*=1.+wear*(1.-smoothstep(2.,14.,across));
     if(rain>.5&&n.y>.8){
      float gloss=pow(max(0.,dot(reflect(-sight,n),beam)),16.);
      c=mix(c*.81,haze,.16*pow(1.-abs(dot(sight,n)),2.))+vec3(.32,.29,.24)*gloss;
     }
     bool wet=abs(point.y+1.13)<.031||abs(point.y-.075)<.014&&(length(point.xz-vec2(-9.,-361.))<11.99||length((point.xz-vec2(334.,261.))/vec2(26.,16.))<1.02);
     if(wet&&c.b>c.r){
      float ripple=sin(4.*p.y+sin(p.x*3.+seconds)+seconds)*.5+.5*sin(11.*p.y+seconds*1.77);
      vec3 normal=normalize(vec3(.092*cos(p.x*4.+seconds),1.,.139*ripple));
      float fresnel=pow(1.-max(0.,dot(normal,sight)),3.);
      c=mix(c,haze,fresnel*.59);
      c+=vec3(1.,.87,.54)*pow(max(0.,dot(reflect(-beam,normal),sight)),62.)*sun;
      c+=vec3(.42,.65,.67)*max(0.,ripple-.728)*.58;
     }
     ${b.ground?`
     if(!wet&&across<70.){
      float grass=smoothstep(-.035,.11,c.g-c.r)*smoothstep(.46,.85,abs(n.y));
      vec2 g=point.xz;
      float coarse=noise(g*.48),fine=noise(g*4.2);
      float detail=(coarse-.5)*.21+(fine-.5)*.14;
      float distanceFade=1.-smoothstep(20.,70.,across);
      c*=1.+detail*grass*distanceFade;
      c=mix(c,c*vec3(.89,1.025,.84),grass*coarse*.16*distanceFade);
     }`:''}`:''}
    }`:''}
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
   ${b.sky?`float disc=dot(normalize(point-cameraPosition),beam);
    c+=vec3(.39,.255,.087)*sun*pow(max(0.,disc),45.);
    c=mix(c,vec3(.87,.381,.292),gold*.38*exp(-abs(point.y-cameraPosition.y)/83.));`:''}
    gl_FragColor=vec4(c,1.);`;
  return new T.ShaderMaterial({vertexColors:true,side:T.DoubleSide,transparent:!!b.shadow,depthWrite:!b.shadow,
   uniforms:{...common,...uniforms,tex:{value:paper},skyGain:{value:b.sky?1:.53}},
   vertexShader:`
    attribute vec3 night;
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
     gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`
    varying vec3 point,rgb;
    varying vec2 st;
    varying float across;
    uniform highp sampler2D atlas,tex;
    uniform vec3 haze,beam,localLight[6];
    uniform vec4 headlamps[3];uniform float rain;
    uniform mat4 shadeProjection;
    uniform float sun,gold,rich,seconds;
    float hash(vec2 p){
     vec3 q=fract(p.xyx*.1031);
     q+=dot(q,q.yzx+33.33);
     return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
    }
    void main(){${code}}`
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
  if(!supported||!high()){
   uniforms.rich.value=0;renderer.render(world,view);return
  }
  const time=land.clock??970,angle=(time-360)*PI/720;
  const eye=view.position;
  uniforms.rich.value=1;uniforms.seconds.value=land.elapsed||0;
  sunDirection.set(-cos(angle),Math.max(.23,sin(angle)),.26*cos(angle)+.055).normalize();
  const elapsed=land.elapsed||0;
  if(!hidden&&day>.005&&(draw.tick===undefined||elapsed<draw.tick||elapsed-draw.tick>=.1)){
   draw.tick=elapsed;
   centre.set(Math.round(eye.x*2)*.5,Math.round(eye.y),Math.round(eye.z*2)*.5);
   shadows.position.copy(centre).addScaledVector(sunDirection,61);
   shadows.lookAt(centre);shadows.updateMatrixWorld();
   shadowMatrix.multiplyMatrices(shadows.projectionMatrix,shadows.matrixWorldInverse);
   const filtered=[];
   for(let m of world.children)if(m.visible&&m.userData.noShadow){m.visible=false;filtered.push(m)}
   world.overrideMaterial=depth;
   renderer.setRenderTarget(depthTarget);renderer.render(world,shadows);
   world.overrideMaterial=null;for(let m of filtered)m.visible=true
  }
  if(day<1&&!hidden){
   let nearest=land.lamps.map(a=>[a,(eye.x-a[0])**2+(eye.z-a[2])**2]).sort((a,b)=>a[1]-b[1]);
   for(let i=0;i<6;i++)lamps[i].fromArray(nearest[i][0])
  }
  screen.setSize(W,H);
  finish.uniforms.pixel.value.set(1/W,1/H);
  finish.uniforms.dusk.value=1-day;finish.uniforms.warmth.value=warm;
  renderer.setRenderTarget(screen);renderer.render(world,view);
  renderer.setRenderTarget(null);renderer.render(frame,quadCamera)
 }
 return {material,draw,supported}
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
if(typeof module!=='undefined'){module.exports=valleyLighting;module.exports.fallbackLighting=fallbackLighting}

