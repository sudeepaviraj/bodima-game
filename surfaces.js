"use strict";
// Surface types for the High renderer. The world is modelled with flat colours,
// so a type is inferred from the colour and size when a builder does not name one.
const valleySurfaces=(()=>{
 const id={plaster:0,asphalt:1,soil:2,turf:3,wood:4,stone:5,roof:6,water:7,metal:8,glass:9,rubber:10,paint:11,cloth:12,leaf:13,skin:14,beam:15,sky:16,cloud:17,ridge:18,smooth:19,hair:20,bark:21,palmbark:22,rock:23,shutter:24,terry:25};
 const known=new Map();
 function colour(c){
  let t=known.get(c);
  if(!t){
   const r=c>>16&255,g=c>>8&255,b=c&255,hi=Math.max(r,g,b),lo=Math.min(r,g,b);
   known.set(c,t={r,g,b,sat:hi?(hi-lo)/hi:0,lum:.3*r+.59*g+.11*b})
  }
  return t
 }
 function guess(c,moving=false,gloss=false,w=0,h=0,d=0){
  const {r,g,b,sat,lum}=colour(c);
  const brown=r>g*1.12&&g>b*1.02&&sat>.33&&sat<.8&&lum<152,thin=w?Math.min(w,h,d):1;
  if(gloss){
   if(b>r*1.25&&sat<.62&&lum>55&&lum<96)return id.glass;
   if(lum<66&&sat<.52)return id.rubber;
   return sat<.17&&lum>90?id.metal:id.paint
  }
  // People, animals and carried props.
  if(moving)return r>g*1.2&&g>b*1.1&&sat>.36&&sat<.72&&lum>70&&lum<182?id.skin:id.cloth;
  if(w&&b>r*1.18&&g>r*1.05&&lum>38&&lum<128&&sat<.6&&thin<.24&&Math.max(w,h,d)>.5&&h>.4)return id.glass;
  if(brown)return w&&Math.max(w,d)>h*1.4?id.beam:id.wood;
  if(lum<74&&sat<.45)return id.metal;
  if(sat<.2&&lum<200)return b>r+7?id.metal:id.stone;
  return w&&Math.max(w,h,d)<.5?id.smooth:id.plaster
 }
 return {id,guess}
})();
if(typeof module!=='undefined')module.exports=valleySurfaces;
