"use strict";
// One sculpted face surface, shared by the housemates and everyone in town.
// Units are twice life size: +Z is forwards and h runs from chin to crown.
const valleyFaces=(()=>{
 const {PI:pi,cos,sin,abs,min,max,pow,exp}=Math;
 const lerp=(a,b,t)=>a+(b-a)*t,sat=t=>max(0,min(1,t)),smooth=t=>sat(t)**2*(3-2*sat(t));
 const bump=(v,at,size)=>exp(-(((v-at)/size)**2));
 function interpolate(rows,y,k){
  let i=0;
  while(i<rows.length-2&&rows[i+1][0]<y)i++;
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(i+2,rows.length-1)];
  const length=c[0]-b[0],t=sat((y-b[0])/length);
  const slope1=(c[k]-a[k])/(c[0]-a[0]),slope2=(d[k]-b[k])/(d[0]-b[0]);
  return lerp(b[k],c[k],smooth(t))+t*(1-t)*length*((1-t)*slope1-t*slope2)
 }
 function sculpt({jaw:J=1,nose=.039,bridge=.04}){
  const profile=[
   [-.237,.001,.069,.069],[-.231,.055,.12,.012],[-.208,.108*J,.16,-.055],
   [-.174,.147*J,.182,-.103],[-.121,.177*J,.194,-.15],[-.059,.197,.194,-.179],
   [.001,.2,.186,-.19],[.086,.197,.189,-.193],[.157,.174,.159,-.172],
   [.211,.128,.107,-.126],[.244,.068,.048,-.072],[.255,.001,-.009,-.009]
  ];
  // Brow ridge,
  // eye sockets, nose, lips and chin all come from the profile.
  function relief(x,h){
   const k=abs(x),t=(.022-h)/.094,tip=bridge*.72+.019;
   const ridge=t<0?.009*smooth(1+t*2.6):t<1?lerp(.009,tip,pow(t,1.3)):tip*(1-smooth((t-1)/.31));
   let z=ridge*bump(x,0,lerp(.0135,nose*.46,smooth(t)));
   z+=.0165*bump(k,nose*.77,.0125)*bump(h,-.083,.0135);
   z-=.017*bump(k,.07,.041)*bump(h,-.002,.027);
   z+=.0075*bump(k,.058,.05)*bump(h,.043,.019);
   z+=.007*bump(k,0,.058)*bump(h,-.14,.032);
   z+=.009*bump(k,0,.042)*bump(h,-.207,.022)-.007*bump(k,0,.045)*bump(h,-.174,.0115);
   return z-.006*bump(k,.125,.035)*bump(h,-.125,.035)
  }
  function skin(theta,h,offset=0){
   const s=sin(theta),c=cos(theta),w=interpolate(profile,h,1),front=interpolate(profile,h,2),back=interpolate(profile,h,3);
   const cheek=.011*exp(-(((h+.057)/.061)**2+((abs(theta)-.62)/.294)**2));
   const depth=(front+back)*.5+(front-back)*.5*c+(c>0?.038*s*s*c:0),x=s*(w+offset);
   return [x,h,depth+offset*c+cheek+(c>0?relief(s*w,h)*smooth(c*2.4):0)]
  }
  // A point on the face, given its sideways position and height.
  const on=(x,h,offset=0)=>skin(Math.asin(max(-.98,min(.98,x/interpolate(profile,h,1)))),h,offset);
  return {skin,on}
 }
 // The point on the head for grid column u and row t. Columns are closest
 // together across the nose and eyes.
 const column=(u,t)=>{const q=u*2-1;return [Math.sign(q)*pow(abs(q),1.45)*pi,.009-.246*cos(pi*t)]};
 return {sculpt,column,bump,smooth}
})();
if(typeof module!=='undefined')module.exports=valleyFaces;
