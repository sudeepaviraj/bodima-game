"use strict";
// Materials, atmosphere and plants for High graphics. Every texture is
// first generated on the GPU; photographed surfaces replace them once loaded.
// Photo sources (CC0): polyhaven.com and ambientcg.com, see TEXTURES.md.
function valleyRealism(T,renderer,world,view,land){
 const {sin,cos,PI,min,max,floor,hypot,random}=Math,V=T.Vector3;
 const surfaces=typeof module!=='undefined'?require('./surfaces.js'):valleySurfaces,MAT=surfaces.id;
 const REACH=285;
 // Average brightness of each photographed layer, in the order they are packed.
 const PHOTO=[0.1641,0.0749,0.2694,0.1454,0.0242,0.0585,0.1051,0.2032,0.0417,0.3962,0.0568,0.174,0.5557,0.0212,0.2474,0.9408,0.0664,0.2875,0.3242],SHEET=[5,4,1024];
 const uniforms={
  photoColor:{value:null},photoSurface:{value:null},photoReady:{value:0},photoTone:{value:PHOTO},
  detail:{value:null},nearMap:{value:null},farMap:{value:null},nearView:{value:new T.Matrix4()},farView:{value:new T.Matrix4()},
  sunBeam:{value:new V(0,1,0)},sunLight:{value:new V()},zenith:{value:new V()},horizon:{value:new V()},glowTint:{value:new V()},ground:{value:new V()},
  overcast:{value:0},wind:{value:0},eveningLamps:{value:0},roomLamps:{value:Array.from({length:4},()=>new T.Vector4(0,-100,0,0))}
 };
 // ---- Shared shader code ----
 const atmosphere=`
  uniform vec3 sunBeam,sunLight,zenith,horizon,glowTint,ground;
  uniform float overcast,wind,eveningLamps;
  vec3 skyTone(vec3 d){
   float h=max(d.y,0.),low=pow(1.-h,4.5);
   vec3 c=mix(zenith,horizon,low);
   float s=max(dot(d,sunBeam),0.);
   c+=glowTint*(pow(s,6.)*.32*(.25+low)+pow(s,90.)*.5);
   if(d.y<0.)c=mix(c,ground,smoothstep(0.,-.25,d.y));
   return c;
  }
  vec3 airlight(vec3 c,vec3 toward,float d){
   vec3 dir=normalize(vec3(toward.x,max(toward.y,.015),toward.z));
   float f=1.-exp(-pow(d*.0044,1.6));
   f=mix(f,1.,smoothstep(${(REACH*.72).toFixed(1)},${(REACH*.98).toFixed(1)},d));
   f=max(f,overcast*(1.-exp(-d*.009)));
   return mix(c,skyTone(dir),f);
  }`;
 const shadowCode=`
  uniform highp sampler2DShadow nearMap,farMap;
  uniform mat4 nearView,farView;
  float tapShadow(vec3 at,vec3 n){
   vec3 p=(nearView*vec4(at+n*.035,1.)).xyz*.5+.5;
   vec2 e=abs(p.xy-.5);
   float edge=max(e.x,e.y),lit=0.;
   if(edge<.49){
    // The hardware blends four texels for each of these five taps.
    lit=texture(nearMap,vec3(p.xy,p.z-.0006));
    for(int i=0;i<4;i++)lit+=texture(nearMap,vec3(p.xy+(vec2(float(i&1),float(i>>1))*2.-1.)*.00062,p.z-.0006));
    lit*=.2;
    if(edge<.42)return lit;
   }
   vec3 q=(farView*vec4(at+n*.22,1.)).xyz*.5+.5;
   vec2 g=abs(q.xy-.5);
   float outer=max(g.x,g.y),wide=1.;
   if(outer<.49&&q.z<1.){
    wide=0.;
    for(int i=0;i<4;i++)wide+=texture(farMap,vec3(q.xy+vec2(float(i&1)-.5,float(i>>1)-.5)*.0009,q.z-.0012));
    wide=mix(wide*.25,1.,smoothstep(.42,.49,outer));
   }
   return edge<.49?mix(lit,wide,smoothstep(.42,.49,edge)):wide;
  }`;
 // Three long ceiling strips light the supercar showroom, dimly by day.
 const SHOWROOM=`
   bool inShowroom(vec3 p){return p.x>26.8&&p.x<45.6&&p.z>-32.8&&p.z<-19.4&&p.y<3.56;}
   bool inWorkshop(vec3 p){return p.x>26.55&&p.x<36.45&&p.z>5.95&&p.z<13.45&&p.y<3.2;}
   vec3 stripAt(int i,vec3 p){return vec3(i==0?29.4:i==1?36.2:43.,3.42,clamp(p.z,-32.2,-21.8));}`;
 const shineCode=`
  // Reflection strength for a rough dielectric or metal (Karis approximation).
  vec3 envGain(vec3 f0,float rough,float nv){
   vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
   float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;
   vec2 ab=vec2(-1.04,1.04)*a+r.zw;
   return f0*ab.x+ab.y;
  }
  vec3 gloss(vec3 n,vec3 v,vec3 l,vec3 f0,float rough){
   vec3 h=normalize(v+l);
   float a=rough*rough,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.001);
   float d=nh*nh*(a2-1.)+1.,k=a*.5;
   return (f0+(1.-f0)*pow(1.-max(dot(v,h),0.),5.))*(a2/(d*d))*nl/((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);
  }`;
 const vertexHead=`
  attribute vec3 facet;attribute float kind;attribute vec3 pigment;
  varying vec3 vDay,vNight,vFacet,vLocal,vLocalFacet;varying float vKind;`;
 const vertexBody=`
  vDay=pigment;vNight=night;vKind=kind;vLocal=position;vLocalFacet=facet;
  vFacet=mat3(modelMatrix)*facet;`;
 // One physically based surface model for the town, the house and vehicles.
 const fragmentHead=`
  varying vec3 vDay,vNight,vFacet,vLocal,vLocalFacet;varying float vKind;
  uniform highp sampler2DArray detail,photoColor,photoSurface;
  uniform float photoReady,photoTone[${PHOTO.length}];
  uniform vec4 roomLamps[4];uniform mat4 modelMatrix;
  ${atmosphere}${shadowCode}
  vec3 lin(vec3 c){return pow(max(c,vec3(0.)),vec3(2.2));}
  float fbm(vec2 p){return noise(p)*.5+noise(p*2.03+7.)*.27+noise(p*4.1+3.)*.15+noise(p*8.3)*.08;}
${shineCode}${SHOWROOM}
  // Rings where raindrops land, as a slope across the surface.
  vec2 ripple(vec2 p){
   vec2 s=vec2(0.);
   for(int i=0;i<2;i++){
    vec2 q=p*(1.7+float(i)*1.1)+float(i)*3.7,c=floor(q),o=fract(q)-.5-(vec2(hash(c),hash(c+7.3))-.5)*.5;
    float age=fract(seconds*1.15+hash(c+2.1)),d=length(o),ring=d-age*.42;
    s+=o/max(d,.01)*sin(ring*46.)*exp(-ring*ring*420.)*(1.-age)*.5;
   }
   return s;
  }
  // Light glances off hair in a band across the strands.
  float sheen(vec3 n,vec3 v,vec3 l,float strand){
   vec3 t=normalize(vec3(0.,1.,0.)-n*n.y+vec3(.001));t=normalize(t+n*(strand-.5)*.55);
   float d=dot(t,normalize(l+v));
   return pow(sqrt(max(0.,1.-d*d)),70.)*max(0.,dot(n,l)+.25);
  }
  vec3 clouds(vec3 d,vec3 sky){
   if(d.y<.015)return sky;
   vec2 p=d.xz/(d.y+.16)*1.15+vec2(wind*.0035,wind*.0012);
   float cover=mix(.52,.28,overcast);
   float body=fbm(p*1.3+fbm(p*2.6)*.55);
   float dense=smoothstep(cover,cover+.3,body);
   float shade=smoothstep(cover,cover+.42,fbm((p+sunBeam.xz*.09)*1.3+fbm(p*2.6)*.55));
   float s=pow(max(dot(d,sunBeam),0.),5.);
   vec3 lit=sunLight*.34+zenith*.75+horizon*.38,dark=horizon*.4+zenith*.42+sunLight*.05;
   vec3 c=mix(lit,dark,shade*(.72+.25*overcast))+glowTint*s*.5*(1.-shade);
   return mix(sky,c,dense*smoothstep(.015,.2,d.y)*.93);
  }`;
 const layerCode=`
  float layer=0.,span=1.6,bump=.6,rough=.88,metal=0.;
  int k=int(vKind+.5);`;
 // Painted house textures that a photo replaces: layer, colour and finish.
 const finishes={lime:[0,'e7dfd4',1.,2.2,.9],oxide:[5,'b0604d',1.,2.4,.34],tile:[11,'9a7a5c',.12,1.7,.5],backsplash:[12,'86a9a8',.75,1.05,.2]};
 const vec=c=>'lin(vec3('+[0,2,4].map(i=>(parseInt(c.slice(i,i+2),16)/255).toFixed(4)).join()+'))';
 function fragmentBody(b,textured){
  const finish=b.house&&textured?finishes[b.tex]:null,woven=textured&&/^(towel|cotton|pillow|duvet|cloth|mat|rug)/.test(b.tex||'');
  const moving=!!b.dynamic,house=!!b.house;
  if(b.shadow)return `vec2 v=st*2.-1.;float f=max(0.,1.-dot(v,v));gl_FragColor=vec4(0.,0.,0.,rgb.r*f*f*.85);`;
  if(b.glow)return `gl_FragColor=vec4(${b.sky?'lin(rgb)*5.':'lin(vDay)*mix(1.1,7.,eveningLamps)'},1.);`;
  if(b.sky)return `
   vec3 d=normalize(point-cameraPosition);
   int k=int(vKind+.5);
   vec3 c;
   if(k==${MAT.sky}){
    c=clouds(d,skyTone(d));
    float disc=smoothstep(.99955,.99982,dot(d,sunBeam));
    c+=sunLight*disc*5.*(1.-overcast)*(1.-eveningLamps);
   }else if(k==${MAT.cloud})discard;
   else if(k==${MAT.ridge}){
    float r=length(point.xz-cameraPosition.xz);
    vec3 forest=vec3(.035,.062,.03)*(.7+.6*fbm(vec2(atan(d.x,d.z)*90.,d.y*160.)));
    c=mix(forest*(sunLight*.35+zenith),skyTone(normalize(vec3(d.x,.02,d.z))),clamp(mix(.97,.5+(r-300.)*.0034,smoothstep(.0,.17,d.y))+overcast*.15,.4,.98));
   }else c=lin(vNight)*eveningLamps*1.6;
   // An alpha of -1 tells the finishing passes that this is sky.
   gl_FragColor=vec4(c,-1.);`;
  return `
  ${layerCode}
  // Photo layer, repeat in metres, share of painted colour, relief and brightness.
  float pl=-1.,ps=1.,own=1.,relief2=.8,gain=1.;
  bool photo=photoReady>.5;
  vec3 sight=cameraPosition-point;float reach=length(sight);sight/=reach;
  vec3 plane=normalize(cross(dFdx(point),dFdy(point)));
  vec3 n=dot(vFacet,vFacet)>.2?normalize(vFacet):plane;
  if(dot(plane,sight)<0.)plane=-plane;
  if(dot(n,plane)<0.)n=-n;
  vec3 ln=dot(vLocalFacet,vLocalFacet)>.2?normalize(vLocalFacet):normalize(cross(dFdx(vLocal),dFdy(vLocal)));
  vec3 albedo=lin(vDay);
  float grey=dot(albedo,vec3(.2126,.7152,.0722)),pool=0.,strand=0.;
  vec2 plan=point.xz;
  ${house?'':`
  bool wet=k==${MAT.water}||k==0&&(abs(point.y-.075)<.014&&(length(point.xz-vec2(-9.,-361.))<11.99||length((point.xz-vec2(334.,261.))/vec2(26.,16.))<1.02));
  if(wet){
   vec3 wave=vec3(0.);
   vec2 q=point.xz;
   for(int i=0;i<4;i++){
    float f=1.1+float(i)*1.65,a=float(i)*1.9+.4;
    vec2 dir=vec2(cos(a),sin(a));
    wave.xz+=dir*cos(dot(q,dir)*f+seconds*(1.1+.45*float(i))+3.*noise(q*.4+float(i)))*(.075/(1.+float(i)*.3));
   }
   wave.xz+=(vec2(noise(q*3.+seconds*.7),noise(q*3.2-seconds*.6))-.5)*.2;
   if(rain>.5&&reach<38.)wave.xz+=ripple(q)*.55*(1.-reach/38.);
   vec3 w=normalize(vec3(wave.x,1.,wave.z)*vec3(1.,1.+reach*.02,1.));
   float fres=.045+.955*pow(1.-max(dot(w,sight),0.),5.);
   vec3 r=reflect(-sight,w);r.y=abs(r.y)+.02;
   float sun0=tapShadow(point,vec3(0.,1.,0.));
   vec3 body=mix(vec3(.012,.05,.048),vec3(.05,.13,.1),clamp(grey*1.6,0.,1.))*(sunLight*.3*(.4+.6*sun0)+zenith+horizon*.3);
   vec3 c=mix(body,skyTone(normalize(r)),fres*.92)+sunLight*sun0*min(gloss(w,sight,sunBeam,vec3(.02),.12),vec3(6.));
   c+=lin(vNight)*eveningLamps*.35;
   gl_FragColor=vec4(airlight(c,-sight,reach),2.+fres*.9*(1.-smoothstep(90.,170.,reach)));return;
  }`}
  vec3 raw=albedo;
  // Choose a texture layer, scale and finish for this surface.
  if(k==${MAT.asphalt}){layer=1.;span=1.9;rough=.92;bump=.42;
   albedo=mix(albedo,vec3(grey),.55)*.62;}
  else if(k==${MAT.soil}){layer=2.;span=2.1;rough=.95;bump=.55;albedo=mix(albedo,vec3(.27,.17,.095)*(grey/.36),.7)*.72;}
  else if(k==${MAT.wood}||k==${MAT.beam}){layer=4.;span=1.1;rough=.72;bump=.5;albedo=mix(albedo,vec3(grey),.2)*.8;}
  else if(k==${MAT.stone}){layer=5.;span=1.5;rough=.92;bump=.8;albedo=mix(albedo,vec3(grey),.3)*.78;}
  else if(k==${MAT.roof}){layer=6.;span=2.2;rough=.82;bump=1.;albedo=mix(albedo,vec3(.3,.1,.055)*(.5+grey*2.),.45)*.85;}
  else if(k==${MAT.metal}){layer=0.;span=.9;rough=grey>.12?.34:.5;metal=grey>.12?.85:.15;bump=.12;}
  else if(k==${MAT.glass}){rough=.06;bump=0.;albedo=albedo*.22;}
  else if(k==${MAT.rubber}){layer=5.;span=.5;rough=.78;bump=.25;albedo=mix(albedo,vec3(grey),.6)*.6;}
  else if(k==${MAT.paint}){rough=.24;bump=0.;albedo*=.85;}
  else if(k==${MAT.cloth}){layer=7.;span=.22;rough=.93;bump=.35;}
  else if(k==${MAT.leaf}){layer=3.;span=.7;rough=.8;albedo*=vec3(.62,.7,.5);}
  else if(k==${MAT.skin}){
   // Fine variation in tone and shine keeps skin from looking like plastic.
   float tone=noise(vLocal.xy*46.+vLocal.z*31.),pores=noise(vLocal.yz*520.+vLocal.x*410.);
   albedo*=mix(vec3(.93,.9,.88),vec3(1.06,1.04,1.03),tone)*(.965+.07*pores);rough=.47+.12*pores;bump=0.;albedo=mix(albedo,vec3(grey),.16);
  }
  else if(k==${MAT.hair}){
   // Strands run mostly downwards; break the colour up along them.
   strand=noise(vec2((vLocal.x+vLocal.z*.7)*330.,vLocal.y*14.))*.6+noise(vec2((vLocal.z-vLocal.x*.6)*640.,vLocal.y*24.))*.4;
   albedo*=.55+.8*strand;rough=.62;bump=0.;
  }
  else if(k==${MAT.smooth}){rough=.42;bump=0.;}
  ${b.ground?`else if(k==${MAT.turf}){
   // Blend grass, dry patches and bare soil from the painted ground colour.
   float green=smoothstep(-.02,.13,vDay.g-vDay.r);
   float coarse=noise(plan*.31),fine=noise(plan*2.3);
   green*=smoothstep(.16,.42,coarse*.6+fine*.25+green*.35);
   layer=green>.5?3.:2.;span=green>.5?1.7:2.1;bump=green>.5?.9:.55;rough=.94;
   vec3 grass=mix(vec3(.052,.098,.021),vec3(.142,.158,.046),smoothstep(.25,.85,coarse*.65+noise(plan*.071)*.5));
   vec3 soil=mix(vec3(.17,.108,.062),vec3(.27,.19,.12),fine);
   albedo=mix(soil,grass*(.8+.45*fine),green);
  }`:`else if(k==${MAT.turf}){layer=3.;span=1.7;rough=.94;bump=.9;albedo=vec3(.1,.13,.034);}`}
  else{
   // Painted plaster picks up rain streaks and dirt.
   rough=.9;bump=.5;span=2.3;
   float across1=abs(n.x)>abs(n.z)?point.z:point.x;
   float streak=0.,stain=0.;
   if(reach<110.){streak=fbm(vec2(across1*2.6,point.y*.23));stain=noise(vec2(across1,point.y)*.55+3.);}
   albedo=mix(albedo,vec3(grey),${house?'.12':'.36'})*.88;
   ${house?'':`if(abs(n.y)<.5)albedo*=mix(vec3(1.),vec3(.7,.66,.58),smoothstep(.42,.78,streak)*.55+smoothstep(.5,.8,stain)*.3);`}
  }
  if(photo){
   if(k==${MAT.plaster}){pl=0.;ps=2.4;relief2=.7;}
   else if(k==${MAT.asphalt}){pl=1.;ps=3.4;own=grey>.4?.92:.12;relief2=.8;gain=1.15;}
   else if(k==${MAT.soil}){pl=2.;ps=2.6;own=.2;gain=.8;}
   else if(k==${MAT.turf}){pl=3.;ps=2.1;own=0.;relief2=.7;}
   else if(k==${MAT.wood}||k==${MAT.beam}){pl=4.;ps=1.;own=.8;gain=1.1;}
   else if(k==${MAT.stone}){pl=5.;ps=2.6;own=.85;}
   else if(k==${MAT.roof}){pl=6.;ps=2.5;own=raw.r>raw.g*1.5?.2:.95;relief2=1.1;}
   else if(k==${MAT.shutter}){pl=7.;ps=2.2;relief2=1.;rough=.55;metal=.1;}
   else if(k==${MAT.metal}){pl=grey>.12?14.:8.;ps=grey>.12?.8:1.9;relief2=.5;}
   else if(k==${MAT.paint}){pl=8.;ps=3.1;relief2=.25;}
   else if(k==${MAT.cloth}){pl=9.;ps=.32;relief2=.9;}
   else if(k==${MAT.rubber}){pl=13.;ps=.45;own=.4;}
   else if(k==${MAT.smooth}){pl=15.;ps=.7;relief2=.4;}
   else if(k==${MAT.bark}){pl=16.;ps=1.5;own=.12;relief2=1.2;gain=1.5;}
   else if(k==${MAT.palmbark}){pl=17.;ps=1.2;own=.12;relief2=1.1;gain=.72;}
   else if(k==${MAT.rock}){pl=18.;ps=3.4;own=.35;relief2=1.2;gain=.8;}
  }
  if(k==${MAT.bark}||k==${MAT.palmbark}||k==${MAT.rock}||k==${MAT.shutter})if(!photo){layer=k==${MAT.rock}?5.:4.;span=1.4;rough=.85;bump=.6;albedo*=.8;}
  ${finish?`if(photo){pl=${finish[0]}.;raw=lin(vDay)*${vec(finish[1])};albedo=raw;own=${finish[2].toFixed(2)};ps=${finish[3].toFixed(2)};rough=${finish[4].toFixed(2)};relief2=${b.tex==='oxide'?'.35':'.8'};metal=0.;}else{`:''}
  ${textured?`albedo=lin(texture2D(tex,st).rgb)*lin(vDay);raw=albedo;layer=0.;bump=${house?'.25':'0.'};rough=${house?'plane.y>.9?.34:.72':'.7'};metal=0.;`:''}
  ${finish?'}':''}
  ${textured&&!finish?`if(photo){pl=${woven?'10.':'-1.'};ps=.3;own=1.;relief2=.8;}`:''}
  float ao=1.;vec3 smoothFace=n;
  if(pl>=0.||bump>0.&&reach<150.){
   vec3 axis=abs(ln);vec3 at=vLocal/(pl>=0.?ps:span);
   vec2 uvp=axis.y>axis.x&&axis.y>axis.z?at.xz:axis.x>axis.z?at.zy:at.xy;
   int side=axis.y>axis.x&&axis.y>axis.z?0:axis.x>axis.z?1:2;
   bool turned=k==${MAT.beam}||k==${MAT.shutter}&&side!=0;
   if(turned)uvp=uvp.yx;
   if(k==${MAT.roof}&&side==0)uvp=axis.x>axis.z?at.zx:at.xz;
   vec2 gx=side==0?dFdx(at.xz):side==1?dFdx(at.zy):dFdx(at.xy),gy=side==0?dFdy(at.xz):side==1?dFdy(at.zy):dFdy(at.xy);
   vec2 g;float fade=1.-smoothstep(50.,150.,reach);
   if(pl>=0.){
    if(turned){gx=gx.yx;gy=gy.yx;}
    vec3 shot=textureGrad(photoColor,vec3(uvp,pl),gx,gy).rgb,skin=textureGrad(photoSurface,vec3(uvp,pl),gx,gy).rgb;
    if(k==${MAT.turf}||k==${MAT.asphalt}||k==${MAT.soil}||k==${MAT.rock}){
     // Fade between two placements of the photo so that no repeat shows.
     vec2 far2=mat2(.77,-.64,.64,.77)*uvp*.83+.41;float swap=smoothstep(.38,.62,noise(uvp*.63+5.));
     vec2 hx=mat2(.77,-.64,.64,.77)*gx*.83,hy=mat2(.77,-.64,.64,.77)*gy*.83;
     shot=mix(shot,textureGrad(photoColor,vec3(far2,pl),hx,hy).rgb,swap);skin=mix(skin,textureGrad(photoSurface,vec3(far2,pl),hx,hy).rgb,swap);
    }
    float mark=dot(shot,vec3(.2126,.7152,.0722))/photoTone[int(pl)];
    ${b.ground?`if(k==${MAT.turf}){
     // Grass and bare earth photos blend along the painted ground.
     float green=smoothstep(-.02,.13,vDay.g-vDay.r),coarse=noise(plan*.31),dry=noise(plan*.071);
     green=smoothstep(.25,.7,green*smoothstep(.1,.42,coarse*.6+noise(plan*2.3)*.25+green*.35)+(mark-1.)*.12);
     vec3 earth=textureGrad(photoColor,vec3(uvp*.8,2.),gx*.8,gy*.8).rgb*.62;
     shot=mix(earth,shot*mix(vec3(.62,.72,.7),vec3(1.05,.92,.95),smoothstep(.3,.8,coarse*.6+dry*.5)),green);rough=.94;
    }else`:''}
    if(k!=${MAT.turf})rough=clamp(mix(rough,skin.b,k==${MAT.plaster}||k==${MAT.cloth}?.3:.6),.05,1.);
    if(k==${MAT.paint}||k==${MAT.smooth})mark=mix(1.,mark,.5);
    ${b.ground?'':`if(k==${MAT.turf}){rough=.94;shot*=vec3(.8,.8,.78);}`}
    if(k==${MAT.plaster})mark=mix(1.,mark,${house?'.3':'.5'});
    ${finish?`mark=mix(1.,mark,${b.tex==='lime'?'.3':'.6'});`:''}
    albedo=mix(shot*gain,albedo*min(mark,2.4)*(own<.99?1.:gain),own);
    g=-(skin.rg*2.-1.)*relief2*fade;if(turned)g=g.yx;
   }else{
   vec4 t=textureGrad(detail,vec3(uvp,layer),gx,gy);
   if(k==${MAT.turf}||k==${MAT.asphalt}||k==${MAT.soil}){
    // A second, rotated sample hides the repeat across open ground.
    vec4 t2=textureGrad(detail,vec3(mat2(.31,-.23,.23,.31)*uvp+.37,layer),gx*.39,gy*.39);
    t=mix(t,t2,.42);
   }
   albedo*=mix(1.,t.r*2.,fade*(k==${MAT.metal}?.35:1.));
   rough=clamp(rough+(t.a-.5)*.3*fade,.05,1.);
   g=(t.gb-.5)*2.*bump*fade*(1.-smoothstep(12.,60.,reach)*.6);
   }
   ao=1.-min(.3,length(g)*.25);
   ${moving&&!house?'':`vec3 tilt=side==0?vec3(g.x,0.,g.y):side==1?vec3(0.,g.y,g.x):vec3(g.x,g.y,0.);
   ${moving?'tilt=mat3(modelMatrix)*tilt;':''}
   n=normalize(n-tilt);`}
  }
  if(rain>.5&&n.y>.6&&k!=${MAT.turf}){
   float damp=smoothstep(.45,.62,fbm(plan*.45));
   pool=k==${MAT.asphalt}||k==${MAT.soil}||k==${MAT.stone}?damp*smoothstep(.93,.99,plane.y):0.;
   albedo*=mix(.62,.4,pool);rough=mix(rough*.55,.04,pool);n=normalize(mix(n,plane,pool));
   if(pool>.05&&reach<24.){vec2 s=ripple(plan)*pool*.4*(1.-reach/24.);n=normalize(n+vec3(s.x,0.,s.y));}
  }
  vec3 f0=mix(vec3(k==${MAT.glass}?.13:k==${MAT.paint}?.06:.035),albedo,metal);
  vec3 matte=albedo*(1.-metal);
  float nv=max(dot(n,sight),.001);
  vec3 c;
  ${house?`
  bool inside=point.x>-2.75&&point.x<2.75&&point.z>-3.36&&point.z<20.9&&point.y<3.25;
  if(inside){
   // Room light is already stored on each vertex. Add texture, bounce and shine.
   vec3 baked=lin(rgb)${finish?`*(photo?${vec(finish[1])}:lin(texture2D(tex,st).rgb))`:textured?'*lin(texture2D(tex,st).rgb)':''};
   float relief=1.,shineSum=0.;vec3 shine=vec3(0.);
   for(int i=0;i<4;i++){
    vec3 L=roomLamps[i].xyz-point;float d2=dot(L,L);L=normalize(L);
    float w=roomLamps[i].w/(1.+d2*.35);
    relief+=(dot(n,L)-dot(smoothFace,L))*w*1.5;
    if(k==${MAT.hair})shine+=w*vec3(1.,.8,.6)*sheen(n,sight,L,strand)*.09;
    else shine+=w*vec3(1.,.72,.42)*min(gloss(n,sight,L,f0,max(rough,.16)),vec3(4.));
   }
   float tone=max(.05,dot(lin(vDay),vec3(.2126,.7152,.0722)));
   vec3 weather=k==${MAT.smooth}||${textured}?vec3(1.):clamp(vec3(dot(albedo,vec3(.2126,.7152,.0722))/tone),.55,1.35);
   if(photo)weather=clamp(albedo/max(raw,vec3(.012)),vec3(0.),vec3(2.4));
   c=mix(vec3(dot(baked,vec3(.2126,.7152,.0722))),baked,.97)*weather*clamp(relief,.45,1.6)*ao*1.62;
   c+=shine*1.4+horizon*envGain(f0,rough,nv)*.1;
   float ndl=max(dot(n,sunBeam),0.);
   if(ndl>0.&&sunLight.x>.02)c+=matte*sunLight*ndl*tapShadow(point,plane)*.85;
   gl_FragColor=vec4(c,${finish&&/^(oxide|tile)$/.test(b.tex)?'plane.y>.95?4.05+.4*pow(1.-nv,3.):1.':'1.'});return;
  }
`:''}
  float ndl=max(dot(n,sunBeam),0.),lit=dot(plane,sunBeam)>-.05||dot(vFacet,vFacet)>.2?1.:0.;
  float shade=ndl>0.&&sunLight.x+sunLight.z>.001?tapShadow(point,plane)*lit:0.;
  vec3 fill=mix(ground,zenith*.5+horizon*.62,n.y*.5+.5)*1.3*ao;
  // The windowless temple storeroom keeps its lamps on all day.
  bool store=point.x>45.48&&point.x<52.12&&point.z>2.84&&point.z<6.52&&point.y<2.85;
  if(store)fill*=.25;
  vec3 direct=sunLight*shade;
  c=matte*(direct*ndl+fill);
  if(k==${MAT.skin})c+=matte*direct*vec3(.22,.07,.04)*(1.-ndl);
  if(k==${MAT.hair})c+=direct*vec3(1.,.86,.7)*sheen(n,sight,sunBeam,strand)*.07;
  else c+=direct*min(gloss(n,sight,sunBeam,f0,max(rough,.09)),vec3(9.));
  vec3 mirror=reflect(-sight,n);
  vec3 around=mix(skyTone(mirror),fill,rough*rough);
  float open=mix(.32,1.,smoothstep(-.1,.35,mirror.y));
  c+=around*envGain(f0,rough,nv)*open*ao*(rough<.3?1.:.7);
  // Stored lamp pools carry the evening light beyond the closest lamps.
  c+=mix(vec3(1.),albedo/max(lin(vDay),vec3(.02)),.7)*lin(vNight)${textured?'*lin(texture2D(tex,st).rgb)':''}*eveningLamps*.62;
  if(store){
   for(int i=0;i<2;i++){
    vec3 L=vec3(i==0?47.3:50.3,2.2,4.6)-point;float d2=dot(L,L);L=normalize(L);
    vec3 e=vec3(1.,.74,.46)*2.9/(1.+d2*.42);
    c+=e*(matte*(.34+.66*max(dot(n,L),0.))*ao+min(gloss(n,sight,L,f0,max(rough,.16)),vec3(3.)));
   }
  }else if(eveningLamps>.01)for(int i=0;i<6;i++){
   vec3 L=localLight[i]-point;float d2=dot(L,L);
   if(d2>260.)continue;
   L=normalize(L);
   vec3 e=vec3(1.,.58,.24)*eveningLamps*5.5/(1.+d2*.55);
   c+=e*(matte*max(dot(n,L),0.)+min(gloss(n,sight,L,f0,max(rough,.14)),vec3(4.)));
  }
  if(inShowroom(point))for(int i=0;i<3;i++){
   vec3 L=stripAt(i,point)-point;float d2=dot(L,L);L=normalize(L);float power=(.3+eveningLamps*1.15)/(1.+d2*.16);
   c+=vec3(1.,.9,.74)*power*(matte*(.25+max(dot(n,L),0.))*ao+min(gloss(n,sight,L,f0,max(rough,.16)),vec3(3.)));
  }
  if(inWorkshop(point)){
   // Two tube lights, on all day, in a room with little daylight.
   c*=.55;for(int i=0;i<2;i++){
    vec3 L=vec3(i==0?29.6:33.4,3.,clamp(point.z,8.5,10.9))-point;float d2=dot(L,L);L=normalize(L);
    c+=vec3(1.,.91,.76)*1.75/(1.+d2*.2)*(matte*(.3+max(dot(n,L),0.))*ao+min(gloss(n,sight,L,f0,max(rough,.16)),vec3(3.)));
   }
   {vec3 L=vec3(clamp(point.x,30.2,32.8),1.93,clamp(point.z,9.3,10.3))-point;float d2=dot(L,L);if(L.y>0.)c+=vec3(1.,.62,.9)*.55/(1.+d2*1.3)*matte*max(normalize(L).y,0.)*ao;}
  }
  if(reach<65.)for(int i=0;i<3;i++){
   vec4 lamp=headlamps[i];vec3 delta=point-lamp.xyz;
   vec2 dir=vec2(-sin(lamp.w),-cos(lamp.w));
   float ahead=dot(dir,delta.xz);
   float off=length(vec2(dot(vec2(dir.y,-dir.x),delta.xz),1.32*(delta.y+ahead*.085)));
   float flux=smoothstep(0.,1.4,ahead)*(1.-smoothstep(5.,24.,ahead))*(1.-smoothstep(.39,1.,off/max(.01,1.13+ahead*.32)));
   c+=vec3(1.,.89,.68)*flux*(matte*2.2+pool*.3)*(1.-.75*(1.-eveningLamps));
  }
  // Puddles and the showroom floor mirror what stands on them.
  float glassy=pool*(.07+.9*pow(1.-nv,4.)),still=0.;
  if(plane.y>.95&&inShowroom(point)){glassy=.1+.55*pow(1.-nv,3.);still=2.;}
  gl_FragColor=vec4(airlight(c,-sight,reach),glassy>.02?2.+still+min(glassy,.95):1.);`
 }
 // ---- Generated textures ----
 // r: colour variation, gb: surface slope, a: roughness.
 function paintLayers(){
  const size=1024,layers=8,rt=new T.WebGLArrayRenderTarget(size,size,layers,{depthBuffer:false});
  // This render target ignores sampling options passed to its constructor.
  Object.assign(rt.texture,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,generateMipmaps:false});
  rt.texture.anisotropy=min(8,renderer.capabilities.getMaxAnisotropy());
  const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{layer:{value:0}},
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`
   varying vec2 st;uniform float layer;
   float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
   float pn(vec2 u,vec2 per){
    vec2 p=u*per,i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h(mod(i,per)),h(mod(i+vec2(1.,0.),per)),f.x),mix(h(mod(i+vec2(0.,1.),per)),h(mod(i+1.,per)),f.x),f.y);
   }
   float fb(vec2 u,float per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*pn(u+float(i)*.137,vec2(per));a*=.5;per*=2.;}return s;}
   vec3 cells(vec2 u,float per){
    vec2 p=u*per,i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;
    for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
     vec2 o=vec2(float(x),float(y)),c=mod(i+o,per),d=o+vec2(h(c),h(c+71.))-f;float r=dot(d,d);
     if(r<a){b=a;a=r;id=h(c+19.);}else b=min(b,r);
    }
    return vec3(sqrt(a),sqrt(b),id);
   }
   // Returns height, colour and roughness.
   vec3 surf(vec2 u){
    if(layer<.5){float a=fb(u,6.),b=pn(u,vec2(170.));return vec3(a*.55+b*.07,.5+(a-.5)*.2+(b-.5)*.035,.5+(a-.5)*.4);}
    if(layer<1.5){vec3 c=cells(u,88.),e=cells(u+.31,41.);float a=fb(u,4.),crack=smoothstep(.0,.014,abs(fb(u+.21,3.)-.485));
     float stone=1.-smoothstep(.1,.55,c.x);
     return vec3(stone*.22+(1.-smoothstep(.1,.5,e.x))*.12+crack*.25,(.38+.16*c.z*stone+.1*e.z+(a-.5)*.34)*(.62+.38*crack),.52-(stone*.2));}
    if(layer<2.5){vec3 c=cells(u,34.),e=cells(u+.5,95.);float a=fb(u,7.),peb=step(.68,c.z)*(1.-smoothstep(.16,.36,c.x));
     return vec3(a*.6+peb*.3+(1.-e.x)*.06,.42+(a-.5)*.4+peb*.09*(c.z-.5)+(e.z-.5)*.1,.55-peb*.25);}
    if(layer<3.5){float w=fb(u,5.)-.5;
     float a=pn(u+vec2(w*.05,0.),vec2(210.,34.)),b=pn(u+vec2(0.,w*.05),vec2(38.,190.)),c=pn(u+w*.04,vec2(150.,60.));
     float blade=max(a,max(b*.94,c*.9));
     return vec3(blade*.55+w*.25,.18+blade*.44+w*.24,.6);}
    if(layer<4.5){float w=fb(u,3.),g=pn(u,vec2(130.,5.)),f=pn(u,vec2(300.,16.)),ring=.5+.5*sin((u.x*9.+w*2.4)*6.28318);
     return vec3(g*.22+f*.1+ring*.08,.33+ring*.1+g*.16+f*.1,.5+g*.2);}
    if(layer<5.5){float a=fb(u,5.),c=fb(u+.4,22.),pit=1.;vec3 q=cells(u,30.);pit-=step(.86,q.z)*(1.-smoothstep(.05,.16,q.x));
     return vec3(a*.6+c*.22+pit*.03,.4+(a-.5)*.42+(c-.5)*.24+pit*.04,.5+(a-.5)*.3);}
    if(layer<6.5){vec2 p=u*vec2(12.,8.);float id=h(floor(p)),x=fract(p.x),y=fract(p.y);
     float curve=sqrt(max(0.,1.-pow(abs(x*2.-1.),2.))),lip=smoothstep(0.,.1,y);
     float a=fb(u,8.);
     return vec3(curve*.75+(1.-y)*.45*lip+a*.08,(.27+.2*id+(a-.5)*.4+.07*curve)*(.45+.55*lip)*(.55+.45*smoothstep(0.,.35,curve)),.55);}
    vec2 p=u*96.*6.28318;float t=sin(p.x)*sin(p.y),a=fb(u,6.);
    return vec3(t*.05+a*.3,.5+t*.045+(a-.5)*.18,.6);
   }
   void main(){
    const float e=1./1024.;
    vec3 c=surf(st),x=surf(st+vec2(e,0.)),y=surf(st+vec2(0.,e));
    vec2 slope=vec2(x.r-c.r,y.r-c.r)*(layer>5.5&&layer<6.5?26.:layer<1.5&&layer>.5?7.:9.);
    gl_FragColor=vec4(c.g,clamp(slope,-1.,1.)*.5+.5,c.b);
   }`});
  const stage=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  stage.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  const before=renderer.getRenderTarget();
  for(let i=0;i<layers;i++){mat.uniforms.layer.value=i;renderer.setRenderTarget(rt,i);renderer.render(stage,cam)}
  renderer.setRenderTarget(before);
  const gl=renderer.getContext(),handle=renderer.properties.get(rt.texture).__webglTexture;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,handle);gl.generateMipmap(gl.TEXTURE_2D_ARRAY);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);
  renderer.resetState();
  uniforms.detail.value=rt.texture
 }
 // Paint colour under transparent edges so that distant leaves do not go black.
 function cutout(w,h,base,draw){
  const layer=()=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
  const colour=layer(),mask=layer();
  colour.fillStyle=base;colour.fillRect(0,0,w,h);
  draw((path,fill)=>{
   for(const g of [colour,mask]){g.save();g.fillStyle=g===mask?'#fff':fill;path(g);g.restore()}
  });
  const image=colour.getImageData(0,0,w,h).data,alpha=mask.getImageData(0,0,w,h).data,data=new Uint8Array(w*h*4);
  for(let i=0;i<data.length;i+=4){data[i]=image[i];data[i+1]=image[i+1];data[i+2]=image[i+2];data[i+3]=alpha[i+3]}
  const t=new T.DataTexture(data,w,h);
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t
 }
 // Own number stream: the world generator's sequence must stay untouched.
 let seed=4177;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,rr=(a,b)=>a+(b-a)*rnd();
 const leafTexture=()=>cutout(512,512,'#6f7f5c',put=>{
  for(let i=0;i<190;i++){
   const a=rnd()*PI*2,r=Math.sqrt(rnd())*212,x=256+cos(a)*r,y=256+sin(a)*r,turn=a+rr(-1.1,1.1),l=rr(25,45),w=l*rr(.24,.36);
   const v=floor(rr(92,205)*(.55+.45*i/190)),tone=`rgb(${floor(v*rr(.86,1.04))},${v},${floor(v*rr(.62,.78))})`;
   const shape=(l,w)=>g=>{g.translate(x,y);g.rotate(turn);g.beginPath();g.moveTo(-l,0);g.quadraticCurveTo(-l*.1,-w*1.5,l,0);g.quadraticCurveTo(-l*.1,w*1.5,-l,0);g.fill()};
   put(shape(l,w),tone);
   put(g=>{g.translate(x,y);g.rotate(turn);g.fillRect(-l*.9,-.8,l*1.7,1.6)},`rgb(${floor(v*1.15)},${floor(v*1.2)},${floor(v*.85)})`)
  }
 });
 const frondTexture=()=>cutout(256,1024,'#75855a',put=>{
  for(let i=0;i<78;i++)for(const s of [-1,1]){
   const f=i/78,y=20+f*950,l=(26+100*sin(PI*Math.pow(f*.9+.08,.75)))*rr(.86,1.06),v=floor(rr(120,205)),drop=rr(34,62);
   put(g=>{g.translate(128,y);g.beginPath();g.moveTo(0,-5);g.quadraticCurveTo(s*l*.55,drop*.1,s*l,drop);g.quadraticCurveTo(s*l*.45,drop*.42,0,6);g.fill()},`rgb(${floor(v*.95)},${v},${floor(v*.6)})`)
  }
  put(g=>{g.beginPath();g.moveTo(121,0);g.lineTo(135,0);g.lineTo(130,1010);g.lineTo(126,1010);g.fill()},'#b5b078')
 });
 const grassTexture=()=>cutout(256,256,'#76875a',put=>{
  for(let i=0;i<46;i++){
   const x=rr(28,228),h=rr(90,245),lean=rr(-52,52),w=rr(3,6.5),v=floor(rr(110,215));
   put(g=>{g.beginPath();g.moveTo(x-w,256);g.quadraticCurveTo(x-w*.6+lean*.2,256-h*.6,x+lean,256-h);g.quadraticCurveTo(x+w+lean*.2,256-h*.55,x+w,256);g.fill()},`rgb(${floor(v*rr(.86,1.12))},${v},${floor(v*.55)})`)
  }
 });
 // ---- Photographed surfaces ----
 const picture=async name=>{const img=new Image();img.src=name+'.jpg?v=3';await img.decode();return img},rest=()=>new Promise(done=>setTimeout(done,12));
 const small=()=>navigator.maxTouchPoints>1&&min(screen.width,screen.height)<900||(navigator.deviceMemory||8)<=4;
 // Cut a sheet of square pictures into texture layers. An optional second
 // sheet supplies the alpha channel.
 async function stack(sheet,across,cell,count,N,format,alpha){
  const gl=renderer.getContext(),levels=Math.log2(N)+1,handle=gl.createTexture(),bind=()=>gl.bindTexture(gl.TEXTURE_2D_ARRAY,handle);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=N;const pen=canvas.getContext('2d',{willReadFrequently:true});
  const cut=(from,i,size)=>{pen.drawImage(from,i%across*size,floor(i/across)*size,size,size,0,0,N,N);return pen.getImageData(0,0,N,N).data};
  bind();gl.texStorage3D(gl.TEXTURE_2D_ARRAY,levels,format,N,N,count);renderer.resetState();
  for(let i=0;i<count;i++){
   const pixels=new Uint8Array(cut(sheet,i,cell));
   if(alpha===0)for(let k=3;k<pixels.length;k+=4)pixels[k]=0;
   if(alpha){const mask=cut(alpha,i,alpha.naturalWidth/across);for(let k=3;k<pixels.length;k+=4)pixels[k]=mask[k-3]}
   bind();gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
   gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,N,N,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels);renderer.resetState();
   await rest()
  }
  bind();gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  for(const [k,v] of [['WRAP_S','REPEAT'],['WRAP_T','REPEAT'],['MIN_FILTER','LINEAR_MIPMAP_LINEAR'],['MAG_FILTER','LINEAR']])gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl['TEXTURE_'+k],gl[v]);
  const sharp=gl.getExtension('EXT_texture_filter_anisotropic');if(sharp)gl.texParameterf(gl.TEXTURE_2D_ARRAY,sharp.TEXTURE_MAX_ANISOTROPY_EXT,min(8,renderer.capabilities.getMaxAnisotropy()));
  renderer.resetState();
  const t=new T.DataArrayTexture(null,N,N,count),own=renderer.properties.get(t);own.__webglTexture=handle;own.__webglInit=true;return t
 }
 // ---- Vehicles ----
 // Modelled vehicles replace the simple ones once loaded. Each kind is drawn
 // in one go, with paint, wheel spin and lights set per vehicle.
 // Models are CC BY 4.0; the authors are credited in CREDITS.md and in game.
 const garage={ready:false,built:false,kinds:new Map(),meshes:[]},ROOM=48;
 const PAINTWORK=`
   // Supercar skins, drawn in body space so they stay sharp up close.
   // p: metres from the middle of the car, nose towards +z. n: body normal.
   float hash2(vec2 p){p=fract(p*vec2(127.31,311.73));p+=dot(p,p+34.23);return fract(p.x*p.y);}
   float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
   float band(float x,float a,float b){float w=fwidth(x)+1e-5;return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x));}
   float cutoff(float x){float w=fwidth(x)+1e-5;return smoothstep(-w,w,x);}
   void paintwork(int skin,vec3 p,vec3 n,float nv,vec3 own,out vec3 base,inout float rough,inout float metal){
    bool top=abs(n.y)>.62;float ax=abs(p.x),flop=pow(1.-nv,1.6);
    // Flat map of the panel: along the car, then across it or up it.
    vec2 uv=top?vec2(p.z,ax):vec2(p.z,p.y+.35);
    base=own;metal=.32;rough=.2;
    if(skin==1){base=mix(vec3(.075,.012,.21),vec3(.008,.1,.2),smoothstep(.12,.75,flop));base=mix(base,vec3(.01,.2,.13),smoothstep(.6,1.,flop));metal=.72;rough=.2;}
    else if(skin==2){
     base=vec3(.008,.045,.42);
     float s=top||abs(n.z)>.5?band(ax,.1,.34):0.;s=max(s,top||abs(n.z)>.5?band(ax,.39,.42):0.);
     s=max(s,top||abs(n.z)>.5?0.:band(p.y+.02*p.z,.36,.43));
     base=mix(base,vec3(.88,.88,.84),s);metal=mix(.35,.05,s);
    }else if(skin==3){
     vec2 w=(abs(n.x)>.6?p.zy:abs(n.y)>.5?p.xz:p.xy)/.0085;float fine=clamp(1.6-max(fwidth(w.x),fwidth(w.y))*1.3,0.,1.);
     float tow=step(.5,fract((floor(w.x)+floor(w.y))*.25)),thread=.55+.45*sin(3.1416*fract(tow>.5?w.x:w.y));
     base=mix(vec3(.011),vec3(.006+.02*tow*thread+.003*thread),fine);metal=.3;rough=.24;
     float g=top?band(ax,.42,.455)+band(ax,.475,.485):abs(n.z)>.5?0.:band(p.y-.045*p.z,.6,.632)+band(p.y-.045*p.z,.648,.657);
     g=max(g,abs(n.z)>.5&&!top?band(p.y,.3,.33):0.);
     base=mix(base,vec3(.95,.5,.1),clamp(g,0.,1.));metal=mix(metal,1.,clamp(g,0.,1.));
    }else if(skin==4){
     // Batik: medallions on indigo, with wax cracks through the dye.
     vec2 g=uv/.21,id=floor(g),c=fract(g)-.5;float odd=mod(id.x+id.y,2.),r=length(c),a=atan(c.y,c.x);
     vec3 indigo=vec3(.012,.035,.16),cream=vec3(.83,.7,.45),rust=vec3(.46,.085,.018),teal=vec3(.02,.22,.24);
     base=mix(indigo,vec3(.05,.012,.03),odd);
     float petal=.3+.1*cos(a*8.),inner=.17+.045*cos(a*8.+3.1416);
     base=mix(base,cream,cutoff(petal-r));base=mix(base,odd>.5?rust:teal*.7,cutoff(petal-.045-r));
     base=mix(base,cream,cutoff(inner-r));base=mix(base,odd>.5?indigo:rust,cutoff(inner-.035-r));base=mix(base,cream,cutoff(.045-r));
     vec2 e=.5-abs(c);float corner=length(e);base=mix(base,cream,band(corner,.09,.115));base=mix(base,cream,cutoff(.045-corner));
     float vine=abs(corner-.33);base=mix(base,cream*.8,(1.-smoothstep(.006,.012+fwidth(corner),vine))*.8);
     float crack=abs(vnoise(uv*23.)-.5)+.6*abs(vnoise(uv*61.)-.5);base=mix(base,base*.5+indigo*.4,.55*(1.-smoothstep(.02,.055,crack)));
     metal=.08;rough=.24;
    }else if(skin==5){
     // Three-wheeler: green tub, yellow belt, black hood and painted diamonds.
     base=vec3(.008,.2,.065);float y=p.y;
     if(!top){base=mix(base,vec3(1.,.55,.02),band(y,.56,.7));base=mix(base,vec3(.6,.02,.012),band(y,.53,.553)+band(y,.707,.73));
      vec2 q=vec2(abs(fract(p.z/.2)-.5)*.2,abs(y-.63));base=mix(base,vec3(.6,.02,.012),cutoff(.045-q.x-q.y)*step(.3,abs(n.x)));base=mix(base,vec3(.95,.9,.75),cutoff(.02-q.x-q.y)*step(.3,abs(n.x)));}
     else{base=mix(base,vec3(1.,.55,.02),band(ax,.3,.4));base=mix(base,vec3(.6,.02,.012),band(ax,.27,.29)+band(ax,.41,.43));}
     base=mix(base,vec3(.012),smoothstep(.985,.995,y)*step(abs(p.z+.4),1.3));metal=.12;
    }else if(skin==6){
     // Raksha flame: tongues run back from the nose.
     float s=2.3-p.z,q=top?ax*1.05+.2:p.y*1.25;q+=.05*sin(s*4.2)+.05*(vnoise(vec2(s*2.4,q*5.))-.5);
     float wave=abs(sin(q*10.2+.9*sin(s*1.7))),reach=.75+2.35*pow(wave,1.6)*(.62+.38*sin(q*5.+1.));
     float f=reach-s,t=clamp(s/max(reach,.01),0.,1.);
     vec3 fire=mix(vec3(1.,.62,.06),vec3(1.,.16,.008),smoothstep(.0,.55,t));fire=mix(fire,vec3(.42,.008,.004),smoothstep(.5,1.,t));
     base=mix(vec3(.008,.006,.007),fire,cutoff(f));base=mix(base,vec3(1.,.72,.25),band(f,-.004,.022));
     base=mix(base,vec3(.0,.33,.3),band(f,-.075,-.05)*.9);metal=mix(.4,.15,cutoff(f));
    }else if(skin==7){base=vec3(.74,.78,.83);metal=1.;rough=.07;}
    else if(skin==8){base=mix(vec3(.004,.2,.25),vec3(.02,.42,.36),smoothstep(.2,1.,p.y));base=mix(base,vec3(.8,.3,.5),smoothstep(.25,.95,flop)*.75);metal=.5;rough=.18;}
    // Metallic flake sparkles only close up.
    if(skin!=3&&skin!=4&&skin!=7){vec2 k=(top?p.xz:p.zy)*260.;float near=clamp(1.3-max(fwidth(k.x),fwidth(k.y)),0.,1.);base*=1.+near*.55*(hash2(floor(k))-.45);}
   }`;
 function rideMaterial(unit,uvs,hubs,glass,sheet,still){
  const set={...uniforms,rideSheet:sheet,unit:{value:unit},uvs:{value:uvs},hubs:{value:hubs},localLight:shared.localLight,rain:shared.rain};
  const vertex=`
   attribute vec4 pigment,make,ride;attribute float lit;
   uniform float unit,uvs;uniform vec3 hubs[7];
   varying vec2 st;varying vec3 vN,point,vPaint,vBody,vShape;varying vec4 vTone;varying vec4 vMake;varying float vLit,vHigh,vSkin;
   void main(){
    vec3 p=position*unit,n=normal;vec4 made=floor(make*255.+.5);
    int axle=int(mod(made.w,16.));
    if(axle>0){
     vec3 h=hubs[axle];float c=cos(ride.w),s=sin(ride.w);vec2 a=p.yz-h.xy;
     p.yz=h.xy+vec2(c*a.x-s*a.y,s*a.x+c*a.y);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);
    }
    // Buildings are stretched to fit their plot, so undo that for the normal.
    vec3 fit=vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz));
    n/=max(fit,vec3(1e-6));
    vHigh=p.y*sqrt(fit.y);vec4 w=modelMatrix*instanceMatrix*vec4(p,1.);
    point=w.xyz;vN=mat3(instanceMatrix)*n;st=uv*uvs;vTone=pigment;vMake=vec4(make.xy,made.z,floor(made.w/16.));vPaint=ride.rgb;vLit=mod(lit,4.);vSkin=floor(lit*.25+.01);vBody=p;vShape=normal;
    gl_Position=projectionMatrix*viewMatrix*w;
   }`;
  const mat=new T.ShaderMaterial({side:T.DoubleSide,transparent:glass,depthWrite:!glass,uniforms:set,vertexShader:vertex,fragmentShader:`
   varying vec2 st;varying vec3 vN,point,vPaint,vBody,vShape;varying vec4 vTone;varying vec4 vMake;varying float vLit,vHigh,vSkin;
   uniform highp sampler2DArray rideSheet,photoColor;uniform float photoReady,photoTone[${PHOTO.length}];uniform vec3 localLight[6];uniform vec4 roomLamps[4];uniform float rain;
   ${atmosphere}${shadowCode}${shineCode}
   float speck(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}${still?'':SHOWROOM+PAINTWORK}
   void main(){
    vec3 sight=cameraPosition-point;float reach=length(sight);sight/=reach;
    vec3 plane=normalize(cross(dFdx(point),dFdy(point)));if(dot(plane,sight)<0.)plane=-plane;
    vec3 n=dot(vN,vN)>.1?normalize(vN):plane;if(dot(n,sight)<0.)n=reflect(n,sight);if(dot(n,plane)<-.2)n=plane;
    float rough=vMake.x,metal=vMake.y,painted=vTone.a;
    vec3 base=pow(vTone.rgb,vec3(2.2));
    if(painted>.5)base=vPaint*.8;
    float lamp0=vMake.w,window=0.;vec3 fx=dFdx(point),fy=dFdy(point);
    ${still?`vec2 room=vec2(abs(plane.x)>abs(plane.z)?point.z:point.x,point.y);
    if(vMake.z>127.5){
     // Plain surfaces borrow the world's photographed plaster, tiles and wood.
     float pl=vMake.z-128.,rep=pl==6.?2.6:pl==4.?1.2:pl==7.?2.2:2.5;vec2 at,gx,gy;
     if(abs(plane.y)>.93){at=point.xz;gx=fx.xz;gy=fy.xz;}
     else{
      // On walls and roof slopes the picture's height runs uphill.
      vec3 side=normalize(vec3(plane.z,0.,-plane.x)),rise=cross(plane,side);
      at=vec2(dot(point,side),dot(point,rise));gx=vec2(dot(fx,side),dot(fx,rise));gy=vec2(dot(fy,side),dot(fy,rise));
     }
     if(painted>.5)base=vPaint*.82;
     if(photoReady>.5){vec3 ph=textureGrad(photoColor,vec3(at/rep,pl),gx/rep,gy/rep).rgb;float mark=dot(ph,vec3(.2126,.7152,.0722))/photoTone[int(pl)];
      base=pl==6.?ph:base*mix(1.,mark,pl==0.?.5:.85);}
     else if(pl==6.)base=vec3(.25,.075,.03);
     float streak=speck(vec3(floor(at.x*3.),2.,3.))*smoothstep(.3,1.,fract(at.y*.21));if(pl==0.)base*=1.-.16*streak;
     painted=0.;
    }else if(vMake.z>.5){
     base=texture(rideSheet,vec3(st,vMake.z-1.)).rgb;painted=0.;
     if(lamp0>4.5){float dark=dot(base,vec3(.3,.59,.11));window=smoothstep(.09,.03,dark)*step(abs(plane.y),.3);base*=1.35;rough=mix(rough,.12,window);}
    }
    if(lamp0>3.5&&lamp0<4.5)window=1.;`:`if(vMake.z>.5){vec4 t=texture(rideSheet,vec3(st,vMake.z-1.));base=mix(t.rgb,vPaint*min(t.r/.214,1.3)*.8,t.a);painted=t.a;rough=mix(rough+.25,rough,t.a);}
    if(vSkin>.5&&painted>.5)paintwork(int(vSkin+.5)-1,vBody,normalize(vShape),clamp(dot(n,sight),0.,1.),vPaint*.8,base,rough,metal);`}
    // Road dust collects low on the body.
    float dust=(1.-smoothstep(.1,.75,vHigh))*.22*(1.-rain*.7)*${still?'.8':'(vSkin>.5?.25:1.)'};
    base=mix(base,vec3(.19,.14,.095),dust*(.7+.3*speck(floor(point*90.))));rough=clamp(rough+dust*.8-rain*.1,.05,1.);
    float nv=max(dot(n,sight),.001);
    bool inside=abs(point.x)<2.75&&point.z>-3.36&&point.z<20.9&&point.y<3.25;
    float ndl=max(dot(n,sunBeam),0.),shade=sunLight.x+sunLight.z>.001?tapShadow(point,plane):0.;
    vec3 fill=mix(ground,zenith*.5+horizon*.62,n.y*.5+.5)*1.3;
    if(inside)fill=horizon*.16+vec3(.03);
    fill*=mix(${still?'.75':'.45'},1.,smoothstep(.0,.55,vHigh+max(n.y,0.)*.4));
    vec3 direct=sunLight*shade,f0=mix(vec3(.045),base,metal),matte=base*(1.-metal);
    vec3 mirror=reflect(-sight,n),around=inside?fill*1.4:mix(skyTone(mirror),fill,rough*rough);
    float open=mix(.3,1.,smoothstep(-.12,.3,mirror.y));
    vec3 c=matte*(direct*ndl+fill)+direct*min(gloss(n,sight,sunBeam,f0,max(rough,.09)),vec3(8.));
    c+=around*envGain(f0,rough,nv)*open;
    // Lacquer over the paint gives a second, sharper reflection.
    float coat=painted*(.04+.96*pow(1.-nv,5.))*(1.-dust*2.);
    c=mix(c,around,clamp(coat,0.,.75)*open)+direct*painted*min(gloss(n,sight,sunBeam,vec3(.04),.07),vec3(6.));
    if(eveningLamps>.01||inside)for(int i=0;i<6;i++){
     vec3 L=localLight[i]-point;float d2=dot(L,L);if(d2>260.)continue;L=normalize(L);
     c+=vec3(1.,.58,.24)*eveningLamps*5.5/(1.+d2*.55)*(matte*max(dot(n,L),0.)+min(gloss(n,sight,L,f0,max(rough,.14)),vec3(4.)));
    }
    if(inside)for(int i=0;i<4;i++){vec3 L=roomLamps[i].xyz-point;float d2=dot(L,L);L=normalize(L);c+=vec3(1.,.72,.42)*roomLamps[i].w/(1.+d2*.35)*(matte*(.35+max(dot(n,L),0.))+min(gloss(n,sight,L,f0,max(rough,.14)),vec3(3.)));}
    ${still?'':`if(inWorkshop(point)){c*=.55;for(int i=0;i<2;i++){
     vec3 L=vec3(i==0?29.6:33.4,3.,clamp(point.z,8.5,10.9))-point;float d2=dot(L,L);L=normalize(L);
     c+=vec3(1.,.91,.76)*1.7/(1.+d2*.2)*(matte*(.3+max(dot(n,L),0.))+min(gloss(n,sight,L,f0,max(rough,.14)),vec3(4.)));
    }
     {vec3 L=vec3(clamp(point.x,30.2,32.8),1.93,clamp(point.z,9.3,10.3))-point;float d2=dot(L,L);if(L.y>0.)c+=vec3(1.,.72,.92)*1.15/(1.+d2*1.1)*matte*(.35+max(dot(n,normalize(L)),0.));}}
    if(inShowroom(point))for(int i=0;i<3;i++){
     vec3 L=stripAt(i,point)-point;float d2=dot(L,L);L=normalize(L);float power=(.35+eveningLamps*1.5)/(1.+d2*.16);
     c+=vec3(1.,.9,.74)*power*(matte*(.2+max(dot(n,L),0.))+min(gloss(n,sight,L,f0,max(rough,.12)),vec3(5.)));
     // The strip itself, mirrored in the lacquer.
     vec3 up=mirror*(3.42-point.y)/max(mirror.y,.05);vec3 hit=point+up;float line=smoothstep(.2,.08,abs(hit.x-stripAt(i,point).x))*step(.05,mirror.y)*step(-32.2,hit.z)*step(hit.z,-21.8);
     c+=vec3(1.,.93,.8)*line*(.5+eveningLamps*1.1)*(painted*(.05+.6*pow(1.-nv,4.))+envGain(f0,rough,nv)*.8);
    }`}
    int lamp=int(vMake.w+.5);float on=max(vLit,0.);
    if(lamp==1)c+=vec3(1.,.91,.72)*on*5.*smoothstep(.02,.4,max(base.r,base.g));
    if(lamp==6)c+=base*2.2;
    if(lamp==2)c+=vec3(base.r,base.g*.35,base.b*.2)*on*3.;
    ${still?`if(window>.05&&eveningLamps>.05){vec2 cell=floor(vec2(room.x/2.4,room.y/3.));float home=speck(vec3(cell,floor(dot(plane.xz,vec2(3.,7.))+.5)+floor(point.x/40.)));c+=mix(vec3(1.,.66,.3),vec3(.85,.9,1.),step(.86,home))*step(.58,home)*window*eveningLamps*(.35+.5*fract(home*13.));}`:''}
    if(lamp==3)c+=vec3(1.,.83,.55)*eveningLamps*1.6;
    ${glass?'float a=mix(.5,.95,pow(1.-nv,3.));c=around*(.08+.9*pow(1.-nv,4.))+base*fill+direct*min(gloss(n,sight,sunBeam,vec3(.05),.05),vec3(8.));gl_FragColor=vec4(airlight(c,-sight,reach),a);':'gl_FragColor=vec4(airlight(c,-sight,reach),1.);'}
   }`});
  const depth=new T.ShaderMaterial({side:T.DoubleSide,uniforms:set,vertexShader:vertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'});
  return {mat,depth}
 }
 async function loadVehicles(){
  await loadModels('vehicles',true);
  garage.rides=land.list.filter(q=>q.look&&garage.kinds.has(q.look)&&q.swap!==2);garage.ready=true
  await loadModels('supercars',true,true);
  garage.rides=land.list.filter(q=>q.look&&garage.kinds.has(q.look)&&q.swap!==2);garage.supers=true;
  await loadModels('props',true,true);
  garage.rides=land.list.filter(q=>q.look&&garage.kinds.has(q.look)&&q.swap!==2);garage.props=true
  await loadModels('scenery',true,true);
  garage.rides=garage.rides.concat(land.scenery.filter(q=>garage.kinds.has(q.look)))
 }
 async function loadBuildings(){
  await loadModels('buildings',false);
  garage.homes=land.list.filter(q=>q.look&&garage.kinds.has(q.look)&&q.swap===2);garage.built=true
 }
 async function loadModels(title,moving,bare=false){
  const [file,colour,mask]=await Promise.all([fetch(title+'.bin?v=4'),picture(title+'-color'),moving&&!bare?picture(title+'-mask'):null]);
  if(!file.ok)throw Error('models are missing');
  const data=await new Response(file.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),length=new DataView(data).getUint32(4,true);
  const head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,8,length))),from=8+length,[across,,cell]=head.sheet;
  const sheet={value:await stack(colour,across,cell,head.layers,small()?cell/4:moving?cell:cell,renderer.getContext().SRGB8_ALPHA8,bare?0:mask)};
  for(const [name,m] of Object.entries(head.models)){
   const hubs=Array.from({length:7},(_,i)=>new V(...(m.hubs[i-1]||[0,0,0]))),kind={lods:[]};
   for(const l of m.lods){
    const at=(Type,offset,size)=>new T.BufferAttribute(new Type(data,from+offset,l.n*size),size,true);
    const whole=new (l.wide?Uint32Array:Uint16Array)(data,from+l.i,l.solid+l.glass);
    const paint=new T.InstancedBufferAttribute(new Float32Array(ROOM*4),4),lit=new T.InstancedBufferAttribute(new Float32Array(ROOM),1);
    const shared3={position:at(Int16Array,l.p,4),normal:at(Int8Array,l.q,4),uv:at(Int16Array,l.t,2),pigment:at(Uint8Array,l.c,4),make:at(Uint8Array,l.x,4),ride:paint,lit};
    const parts=[];
    for(const glass of [false,true]){
     const count=glass?l.glass:l.solid;if(!count)continue;
     const g=new T.BufferGeometry();for(const [k,v] of Object.entries(shared3))g.setAttribute(k,v);
     g.setIndex(new T.BufferAttribute(whole.subarray(glass?l.solid:0,(glass?l.solid:0)+count),1));
     const material=rideMaterial(l.s,l.ts,hubs,glass,sheet,!moving),mesh=new T.InstancedMesh(g,material.mat,ROOM);
     mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.renderOrder=glass?3:0;
     mesh.userData={plant:true,shadow:material.depth,noShadow:glass};parts.push(mesh);garage.meshes.push(mesh);world.add(mesh)
    }
    kind.lods.push({parts,paint,lit,count:0})
   }
   garage.kinds.set(name,kind);await rest()
  }
 }
 const tones=new Map(),lacquer=c=>{if(!tones.has(c))tones.set(c,[16,8,0].map(n=>((c>>n&255)/255)**2.2));return tones.get(c)};
 function parade(eye){
  if(!garage.ready&&!garage.built)return;
  for(const kind of garage.kinds.values())for(const l of kind.lods)l.count=0;
  const evening=uniforms.eveningLamps.value;
  for(const q of garage.homes||[]){
   if(q.skip)continue;
   const e=q.frame.elements,d=hypot(e[12]-eye.x,e[14]-eye.z),kind=garage.kinds.get(q.look);if(d>REACH+25)continue;
   const l=kind.lods[d<(q.look==='shutter'?22:62)?0:1];if(l.count>=ROOM)continue;
   const i=l.count++;placed.multiplyMatrices(q.matrix,q.frame);for(const m of l.parts)m.setMatrixAt(i,placed);
   const c=lacquer(q.tint??0xffffff);l.paint.setXYZW(i,c[0],c[1],c[2],0);l.lit.setX(i,evening)
  }
  for(const q of garage.rides||[]){
   if(q.omit||q.skip)continue;
   const kind=garage.kinds.get(q.look),e=q.matrix.elements,d=hypot(e[12]-eye.x,e[13]-eye.y,e[14]-eye.z);
   if(!kind||d>(q.far||REACH))continue;
   const l=kind.lods[d<(q.near?q.near:q.look==='bike'?13:q.look==='bus'||q.livery!==undefined?20:q.prop&&q.look!=='tow'&&q.look!=='van'?9:27)?0:1];if(l.count>=ROOM)continue;
   const i=l.count++,seat=q.size?placed.copy(q.matrix).scale(scaled.setScalar(q.size)):q.matrix;for(const m of l.parts)m.setMatrixAt(i,seat);
   const c=lacquer(q.tint??0xffffff);l.paint.setXYZW(i,c[0],c[1],c[2],(q.spin||0)%(PI*2));l.lit.setX(i,(q.lit===undefined?evening:q.lit?1:0)+(q.livery===undefined?0:4*(q.livery+1)))
  }
  for(const kind of garage.kinds.values())for(const l of kind.lods){
   for(const m of l.parts){m.count=l.count;m.visible=l.count>0;m.instanceMatrix.needsUpdate=true}
   l.paint.needsUpdate=l.lit.needsUpdate=true
  }
 }
 const placed=new T.Matrix4(),scaled=new V();
 // Sheets are cut into texture layers a few at a time to keep frames smooth.
 async function loadPhotos(){
  const [colour,surface,leaves]=await Promise.all(['materials-color','materials-surface','materials-plants'].map(picture));
  const gl=renderer.getContext(),cell=SHEET[2],N=small()?512:1024;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=N;const pen=canvas.getContext('2d',{willReadFrequently:true});
  const layers=(sheet,format)=>stack(sheet,SHEET[0],cell,PHOTO.length,N,format);
  uniforms.photoColor.value=await layers(colour,gl.SRGB8_ALPHA8);uniforms.photoSurface.value=await layers(surface,gl.RGBA8);
  if(gl.getError())throw Error('the graphics card refused the photo layers');
  uniforms.photoReady.value=1;
  // Leaves, fronds and grass: colour on the top row, cut-out below.
  const tones=[[0.108,0.1894,0.0327],[0.1263,0.2189,0.0357],[0.0638,0.1152,0.0239],[0.0511,0.0908,0.0188]];
  for(const [i,kinds] of [['leaf'],['bush'],['palm'],['tuft','lawn']].entries()){
   const M=min(N,cell),read=y=>{pen.clearRect(0,0,N,N);pen.drawImage(leaves,i*cell,y,cell,cell,0,0,M,M);return pen.getImageData(0,0,M,M).data};
   const data=new Uint8Array(read(0)),mask=read(cell);for(let k=3;k<data.length;k+=4)data[k]=mask[k-3];
   const t=new T.DataTexture(data,M,M);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
   for(const kind of kinds){growing[kind].common.map.value=t;growing[kind].common.mapTone.value.set(...tones[i]);growing[kind].common.leafGain.value=[.68,.68,.8,.95][i]}
   await rest()
  }
 }
 // ---- Plants ----
 // Leaf clump: cards spread over a unit ball, with normals facing outwards.
 function clumpGeometry(count,size){
  const p=[],n=[],u=[],idx=[],x=new V(),y=new V(),d=new V(),up=new V(0,1,0);
  for(let i=0;i<count;i++){
   const h=1-2*(i+.5)/count,a=i*2.39996,r=Math.sqrt(1-h*h);d.set(cos(a)*r,h,sin(a)*r);
   const out=rr(.62,.94),s=size*rr(.82,1.2),spin=rnd()*PI*2;
   // Keep cards fairly upright so that none lies flat on the crown.
   const face=new V(d.x+rr(-.55,.55),d.y*.35+rr(-.3,.3),d.z+rr(-.55,.55));if(hypot(face.x,face.z)<.35)face.x+=.6;face.normalize();
   x.crossVectors(Math.abs(face.y)>.9?new V(1,0,0):up,face).normalize();y.crossVectors(face,x);
   const X=x.clone().multiplyScalar(cos(spin)).addScaledVector(y,sin(spin)),Y=y.clone().multiplyScalar(cos(spin)).addScaledVector(x,-sin(spin));
   const b=p.length/3;
   for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    const q=d.clone().multiplyScalar(out).addScaledVector(X,e*s*.5).addScaledVector(Y,f*s*.5);
    p.push(q.x,q.y,q.z);const m=q.clone().normalize().lerp(d,.4).normalize();n.push(m.x,m.y,m.z);u.push((e+1)/2,(f+1)/2)
   }
   idx.push(b,b+1,b+2,b,b+2,b+3)
  }
  return geometry(p,n,u,idx)
 }
 function geometry(p,n,u,idx){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(idx);return g
 }
 function crownGeometry(count,steps,wide=.2){
  const p=[],n=[],u=[],idx=[];
  for(let i=0;i<count;i++){
   const a=i*2.39996,s=sin(a),c=cos(a),lift=[1.35,.95,.55,.12][i%4]+rr(-.12,.12),len=rr(.88,1.12);
   for(const side of [-1,1]){
    const b=p.length/3;
    for(let j=0;j<=steps;j++){
     const t=j/steps,out=len*(t-.1*t*t),h=lift*t*.72-t*t*(.92+.18*(i%3));
     for(const e of [0,1]){
      const w=side*wide*e,fold=e*wide*.42;
      p.push(out*s+w*c,h-fold,out*c-w*s);
      const m=new V(side*e*.45*c+s*.2,1,-side*e*.45*s+c*.2).normalize();n.push(m.x,m.y,m.z);
      u.push(.5+side*e*.5,t)
     }
     if(j<steps){const k=b+j*2;idx.push(k,k+1,k+3,k,k+3,k+2)}
    }
   }
  }
  return geometry(p,n,u,idx)
 }
 function tuftGeometry(cards){
  const p=[],n=[],u=[],idx=[];
  for(let i=0;i<cards;i++){
   const a=i*PI/cards+.2,c=cos(a)*.5,s=sin(a)*.5,b=p.length/3;
   for(const [e,f] of [[-1,0],[1,0],[1,1],[-1,1]]){p.push(e*c,f,e*s);n.push(e*c*.4,1,e*s*.4);u.push((e+1)/2,1-f)}
   idx.push(b,b+1,b+2,b,b+2,b+3)
  }
  return geometry(p,n,u,idx)
 }
 function plantMaterial(map,sway,nearby){
  const common={...uniforms,map:{value:map},mapTone:{value:new V(.3226,.3226,.3226)},leafGain:{value:1},localLight:shared.localLight,rain:shared.rain};
  const vertex=depth=>`
   attribute vec3 leafTint;
   varying vec2 st;varying vec3 vN,vTint,point;varying float vDeep;
   uniform float wind;
   void main(){
    vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
    vec3 root=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
    float push=${sway};
    p.xz+=vec2(sin(wind*1.35+root.x*.35+p.y*.6),cos(wind*1.1+root.z*.4+p.x*.5))*push*(.75+.5*sin(wind*.31+root.x*.05));
    p.xz+=sin(wind*4.3+p.zx*3.1)*push*.22;
    ${nearby?'float gone=1.-smoothstep(17.,25.,distance(root.xz,cameraPosition.xz));p.xyz=mix(root,p.xyz,gone);':''}
    st=uv;point=p.xyz;vTint=leafTint;vDeep=length(position);
    vN=normalize(mat3(instanceMatrix)*(normal/max(vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)),vec3(.0001))));
    gl_Position=projectionMatrix*viewMatrix*p;
   }`;
  // Branches beside the boarding house must not grow through its walls.
  const clip='if(abs(point.x)<2.86&&point.z>-3.5&&point.z<20.98&&point.y<3.28||point.x>2.6&&point.x<3.98&&point.z>4.8&&point.z<6.5&&point.y<.6)discard;float a=texture2D(map,st).a;vec2 grain=st*vec2(textureSize(map,0));float level=max(0.,.5*log2(max(dot(dFdx(grain),dFdx(grain)),dot(dFdy(grain),dFdy(grain)))));a*=1.+level*.22;';
  const mat=new T.ShaderMaterial({side:T.DoubleSide,alphaToCoverage:true,uniforms:common,vertexShader:vertex(),fragmentShader:`
   varying vec2 st;varying vec3 vN,vTint,point;varying float vDeep;
   uniform sampler2D map;uniform vec3 localLight[6],mapTone;uniform float leafGain;uniform float rain;
   ${atmosphere}${shadowCode}
   void main(){
    ${clip}
    a=clamp((a-.5)/max(fwidth(a),.0001)+.5,0.,1.);
    if(a<.05)discard;
    vec3 sight=cameraPosition-point;float reach=length(sight);sight/=reach;
    vec3 n=normalize(vN),tone=pow(texture2D(map,st).rgb,vec3(2.2));
    vec3 albedo=min(tone/mapTone,vec3(3.))*vTint*leafGain*(1.-.25*rain);
    float hollow=${nearby?'mix(.45,1.,1.-st.y)':'smoothstep(.35,1.05,vDeep)*.62+.38'};
    float shade=tapShadow(point,n*.6);
    float face=dot(n,sunBeam),wrap=max(0.,(face+.3)/1.3);
    float through=pow(max(dot(-sight,sunBeam),0.),3.)*.75+max(-face,0.)*.3;
    vec3 fill=mix(ground,zenith*.5+horizon*.62,n.y*.5+.5)*1.35;
    vec3 c=albedo*(sunLight*shade*wrap+fill*hollow);
    c+=albedo*vec3(1.05,1.15,.4)*sunLight*shade*through;
    c+=sunLight*shade*pow(max(dot(reflect(-sunBeam,n),sight),0.),18.)*.018;
    if(eveningLamps>.01){
     c+=albedo*vec3(.018,.024,.04)*eveningLamps;
     for(int i=0;i<6;i++){vec3 L=localLight[i]-point;float d2=dot(L,L);c+=albedo*vec3(1.,.58,.24)*eveningLamps*5.5/(1.+d2*.55)*(.35+.65*max(dot(n,normalize(L)),0.));}
    }
    gl_FragColor=vec4(airlight(c,-sight,reach),a);
   }`});
  const depth=new T.ShaderMaterial({side:T.DoubleSide,uniforms:common,vertexShader:vertex(),fragmentShader:`
   varying vec2 st;varying vec3 vN,vTint,point;varying float vDeep;uniform sampler2D map;
   void main(){${clip}if(a<.5)discard;gl_FragColor=vec4(1.);}`});
  return {mat,depth,common}
 }
 const shared={},plants=[],growing={};let clumps,tuftShape,lawn,turnTo;
 const cells=new Map(),matrix=new T.Matrix4(),axisY=new V(0,1,0),place=new V(),size=new V();
 const natural=(c,vary=0)=>{
  // Shift the painted greens towards real leaf colours without losing variety.
  const r=((c>>16)/255)**2.2,g=((c>>8&255)/255)**2.2,b=((c&255)/255)**2.2,y=.21*r+.72*g+.07*b,k=1+vary;
  if(r>g*1.15)return [r*.62*k,g*.42*k,b*.42*k];
  return [(.05+r*.26+y*.1)*k,(.078+g*.23+y*.08)*k,(.018+b*.11)*k]
 };
 function scatter(entries,shape,material,write,tint,userData){
  const mesh=new T.InstancedMesh(shape,material.mat,entries.length),colours=new Float32Array(entries.length*3);
  entries.forEach((e,i)=>{write(e);matrix.compose(place,turnTo,size);mesh.setMatrixAt(i,matrix);colours.set(tint(e),i*3)});
  // Geometry is shared between tiles; the tint belongs to this set of plants.
  const own=new T.BufferGeometry();own.index=shape.index;for(const [k,v] of Object.entries(shape.attributes))own.setAttribute(k,v);
  own.setAttribute('leafTint',new T.InstancedBufferAttribute(colours,3));mesh.geometry=own;
  mesh.computeBoundingSphere();mesh.matrixAutoUpdate=false;mesh.visible=false;
  mesh.userData={plant:true,shadow:material.depth,...userData};world.add(mesh);return mesh
 }
 function grow(){
  const tiles=new Map(),put=(kind,e)=>{const k=kind+floor(e[0]/45)+','+floor(e[2]/45);if(!tiles.has(k))tiles.set(k,[]);tiles.get(k).push(e)};
  for(const e of land.greenery.leaves)put(e[7]?'bush ':'leaf ',e);
  for(const e of land.greenery.palms)put('palm ',e);
  for(const e of land.greenery.tufts)put('tuft ',e);
  const leafMap=leafTexture(),leaf=plantMaterial(leafMap,'.05*smoothstep(0.,1.2,length(position))'),bush=plantMaterial(leafMap,'.05*smoothstep(0.,1.2,length(position))'),
   palm=plantMaterial(frondTexture(),'.12*dot(position.xz,position.xz)'),grassMap=grassTexture(),
   tuft=plantMaterial(grassMap,'.07*position.y*position.y');
  lawn=plantMaterial(grassMap,'.07*position.y*position.y',true);
  Object.assign(growing,{leaf,bush,palm,tuft,lawn});
  clumps={near:clumpGeometry(56,.78),mid:clumpGeometry(20,1.2),far:clumpGeometry(9,1.75)};
  const crown=crownGeometry(20,6),sparse=crownGeometry(11,3,.31);tuftShape=tuftGeometry(3);
  const spin=()=>turnTo.setFromAxisAngle(axisY,rnd()*PI*2);
  for(const [k,list] of tiles){
   const type=k.slice(0,4);
   if(type==='leaf'||type==='bush'){
    const state=seed;let pair=[];
    for(const lod of ['near','mid','far']){
     seed=state;
     pair.push(scatter(list,clumps[lod],type==='leaf'?leaf:bush,([x,y,z,w,h,d])=>{place.set(x,y,z);turnTo.identity();size.set(w*1.03,h*1.06,d*1.03)},e=>natural(e[6],rr(-.16,.2)),{lod,range:lod==='near'?75:lod==='mid'?140:REACH}))
    }
    plants.push({near:pair[0],mid:pair[1],far:pair[2],range:REACH})
   }else if(type==='palm'){const state=seed;const [mid,far]=[crown,sparse].map(shape=>{seed=state;return scatter(list,shape,palm,([x,y,z,s])=>{place.set(x,y,z);spin();size.setScalar(s*1.12)},()=>{const v=rr(.85,1.2);return [.1*v,.145*v,.036*v]})});plants.push({mid,far,range:REACH})}
   else plants.push({far:scatter(list,tuftShape,tuft,([x,y,z,s])=>{place.set(x,y-.03,z);spin();size.set(s*rr(.9,1.4),s*rr(.75,1.25),s*rr(.9,1.4))},()=>{const v=rr(.75,1.2);return [.12*v,.15*v,.034*v]}),range:75})
  }
 }
 // Loose grass is generated around the player, a couple of plots per frame.
 function mow(eye){
  const S=5,cx=floor(eye.x/S),cz=floor(eye.z/S),R=5;let budget=2;
  for(const [k,c] of cells)if(Math.abs(c.x-cx)>R+2||Math.abs(c.z-cz)>R+2){if(c.mesh){world.remove(c.mesh);c.mesh.geometry.dispose();c.mesh.dispose()}cells.delete(k)}
  for(let r=0;r<=R&&budget;r++)for(let i=-r;i<=r&&budget;i++)for(let j=-r;j<=r&&budget;j++){
   if(max(Math.abs(i),Math.abs(j))!==r||hypot(i,j)>R+.5)continue;
   const x=cx+i,z=cz+j,k=x+','+z;if(cells.has(k))continue;
   budget--;const list=[];seed=Math.imul(x+5000,73856093)^Math.imul(z+5000,19349663);
   for(let n=0;n<240;n++){
    const u=(x+rnd())*S,v=(z+rnd())*S,y=land.turf(u,v);
    if(y!==null&&rnd()<.55+.45*sin(u*.6+cos(v*.5)*2))list.push([u,y,v])
   }
   const mesh=list.length?scatter(list,tuftShape,lawn,([u,y,v])=>{place.set(u,y-.02,v);turnTo.setFromAxisAngle(axisY,rnd()*PI*2);size.set(rr(.34,.7),rr(.09,.27),rr(.34,.7))},()=>{const v=rr(.7,1.15),dry=rnd()*.05;return [(.1+dry)*v,.135*v,.034*v]},{lawn:true}):null;
   if(mesh)mesh.visible=true;
   cells.set(k,{x,z,mesh})
  }
 }
 // ---- Sky and sun ----
 const blend=(out,a,b,k)=>out.set(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k);
 const smooth=(a,b,x)=>{x=min(1,max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
 function setSky(time,day,warm,rain,elapsed){
  const angle=(time-360)*PI/720,height=sin(angle),u=uniforms;
  const up=day>.28,strength=up?smooth(.28,.75,day):1-smooth(.03,.28,day),low=warm*day,wet=rain?1:0;
  if(up)u.sunBeam.value.set(-cos(angle),max(.13,height),.26*cos(angle)+.055).normalize();
  else u.sunBeam.value.set(cos(angle),max(.3,-height),-.26*cos(angle)).normalize();
  if(up)blend(u.sunLight.value,[3.7,3.4,2.95],[4.,2.15,.95],smooth(0,.9,low)).multiplyScalar(strength*(1-.86*wet));
  else u.sunLight.value.set(.1,.135,.22).multiplyScalar(strength*(1-.7*wet));
  blend(u.zenith.value,[.01,.017,.042],[.3,.56,1.08],day);blend(u.horizon.value,[.026,.038,.078],[.95,1.1,1.28],day);
  blend(place,[.2,.27,.5],[0,0,0],0);u.zenith.value.lerp(place,low*.55);
  blend(place,[1.08,.6,.36],[0,0,0],0);u.horizon.value.lerp(place,low*.72);
  if(wet){const g=.62*day+.02;u.zenith.value.lerp(place.set(g,g*1.04,g*1.12),.86);u.horizon.value.lerp(place.set(g*1.2,g*1.24,g*1.3),.86)}
  blend(u.glowTint.value,[1.1,1,.8],[2.3,1,.34],smooth(0,.9,low)).multiplyScalar(day*(1-.95*wet));
  u.ground.value.set(.25,.225,.17).multiplyScalar(.12+day*.88).multiply(place.copy(u.horizon.value).multiplyScalar(.8).addScaledVector(u.sunLight.value,.22));
  u.overcast.value=wet;u.wind.value=elapsed;u.eveningLamps.value=1-day
 }
 return {MAT,REACH,uniforms,vertexHead,vertexBody,fragmentHead,fragmentBody,plants,setSky,
  // Called once, when High graphics is first drawn.
  prepare(links){Object.assign(shared,links);turnTo=new T.Quaternion();paintLayers();grow();loadPhotos().catch(err=>console.warn('Using generated textures:',err.message));loadVehicles().catch(err=>console.warn('Using simple vehicles:',err.message));loadBuildings().catch(err=>console.warn('Using simple buildings:',err.message))},
  visit(eye){
   for(const p of plants){
    const s=p.far.boundingSphere,d=s.center.distanceTo(eye)-s.radius;
    if(p.near)p.near.visible=d<30;if(p.mid)p.mid.visible=d<95&&!(p.near&&d<30);p.far.visible=d<p.range&&!(p.mid&&d<95)
   }
   mow(eye);parade(eye)
  },
  get rides(){return garage.ready},get supers(){return !!garage.supers},get props(){return !!garage.props},get built(){return garage.built},
  hide(){for(const m of garage.meshes)m.visible=false;for(const p of plants){p.far.visible=false;if(p.near)p.near.visible=false;if(p.mid)p.mid.visible=false}for(const c of cells.values())if(c.mesh)c.mesh.visible=false},
  // The wide shadow map only needs the outlines of trees.
  coarse(on){for(const p of plants)if(p.mid){if(on){p.was=[p.near?.visible,p.mid.visible,p.far.visible];const any=p.was.some(Boolean);if(p.near)p.near.visible=false;p.mid.visible=false;p.far.visible=any}else if(p.was){if(p.near)p.near.visible=p.was[0];p.mid.visible=p.was[1];p.far.visible=p.was[2]}}},
  // Performance mode should not even walk over the detailed plants.
  attach(on){
   const all=plants.flatMap(p=>[p.near,p.mid,p.far].filter(Boolean));for(const c of cells.values())if(c.mesh)all.push(c.mesh);all.push(...garage.meshes);
   const set=new Set(all);world.children=world.children.filter(m=>!set.has(m));for(const m of all)m.parent=null;
   if(on)for(const m of all)world.add(m)
  },
  show(){for(const c of cells.values())if(c.mesh)c.mesh.visible=true}
 }
}
if(typeof module!=='undefined'){module.exports=valleyRealism;module.exports.PHOTO_LAYERS=19}
