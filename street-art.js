"use strict";
function streetArt({plan,make,tile,box,face,ball,rod,roof,label,rr,pick,rand,block,tree,palm,shrub,floorY,road,tint,shops,lamps,animations}){
 const {abs,sin,cos,PI,hypot}=Math,tau=PI*2;
 const steel=0x39384a,alum=0x93a2a4,wall=0xd9b182,white=0xffedcd,brick=0xa55c44,timber=0x8b5335,teal=0x317774;
 const colors=[0xe14a51,0x28a892,0xffb846,0x397d9b,0x84468a];
 function light(x,y,z,w,h,d,c=0xffe098){
  const glow=make(false,false,98);box(c,x,y,z,w,h,d);
  glow.night=Uint8Array.from(glow.colors,(k,j)=>Math.min(255,k*1.27+[14,10,4][j%3]))
  tile(x,z,98)
 }
 // Front wall details and utility boxes on Boarding Lane.
 for(let z of [-.92,8.98,15.64]){
  tile(9,z,61);
  box(0x7c8588,9.42,1.064,z,.177,.488,.39);
  box(0xd9d4be,9.32,1.068,z,.105,.381,.32);
  box(steel,9.261,1.186,z,.018,.122,.25);
  rod(alum,[9.364,.79,z],[9.364,.06,z],.023)
 }
 for(let z of [7.02,10.18,14.54]){
  tile(3,z,58);
  rod(0xa57d68,[2.755,.081,z],[2.755,3.05,z],.057);
  for(let y of [.36,1.65,2.86])rod(steel,[2.755,y,z],[2.755,y+.065,z],.074)
 }
 for(let z of [5.04,6.28]){
  tile(3,z,47);box(steel,2.754,2.412,z,.127,.122,.152);
  light(2.808,2.278,z,.105,.183,.112);lamps.push([2.924,2.246,z])
 }
 for(let [x,z] of [[-21,-6],[-9,-5],[23,-5],[37,-6],[41,-5],[-27,7],[27,4]]){
  tile(x,z,89);
  for(let j=0;j<28;j++){
   let u=x+rr(-1.1,1.1),v=z+rr(-.38,.38),h=rr(.09,.38);
   face(pick([0x5a8837,0x729644,0x48875e]),[u-.046,.02,v],[u+.046,.02,v],[u+rr(-.17,.174),h,v+.043])
  }
 }
 // A tree line between the rooftops and the hills.
 for(let i=0;i<92;i++){
  let x=rr(-73,73),z=pick([rr(-49,-38),rr(15,47)]);
  if(plan.reserve(x,z)||road(x,z,3)||abs(x)<13||abs(x)<24&&z>5||floorY(x,z)<-.04)continue;
  if(rand()<.28)palm(x,z,rr(6,11));else tree(x,z,rr(4,9),rand()<.096)
 }
}
if(typeof module!=='undefined')module.exports=streetArt;

