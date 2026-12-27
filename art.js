"use strict";
function artwork(id){
 const c=document.createElement('canvas'),w=c.width=512,h=c.height=512,d=c.getContext('2d');
 let seed=643;function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const rect=(color,x=0,y=0,u=w,v=h)=>{d.fillStyle='#'+color;d.fillRect(x,y,u,v)};
 const ellipse=(color,x,y,u,v=u)=>{d.fillStyle='#'+color;d.beginPath();d.ellipse(x,y,u,v,0,0,Math.PI*2);d.fill()};
 const path=(color,...pts)=>{d.fillStyle='#'+color;d.beginPath();for(let i=0;i<pts.length;i+=2)d.lineTo(pts[i],pts[i+1]);d.closePath();d.fill()};
 const print=(color,sz,x,y,t,style='bold',family='sans-serif')=>{d.fillStyle='#'+color;d.font=style+' '+sz+'px '+family;d.fillText(t,x,y)};
 function grain(amount,variation=0){
 let a=d.getImageData(0,0,w,h),u=a.data;
 const noise=new Float32Array(4096).map(()=>rnd()-.5);
 for(let i=0;i<w*h;i++){
 let x=i%w,y=i/w|0,f=(rnd()-.5)*amount;
 if(variation)for(let j=8;j<=128;j*=4){
  let a=x/j,b=y/j,l=(a|0)+(b|0)*64;a%=1;b%=1;
  f+=variation*((1-b)*((1-a)*noise[l]+a*noise[(l+1)%4096])+b*((1-a)*noise[(l+64)%4096]+a*noise[(l+65)%4096]))
 }
 for(let k=i*4;k<i*4+3;k++)u[k]+=f
 }d.putImageData(a,0,0)
 }
 function hills(y,col){d.beginPath();d.moveTo(0,512);for(let x=0;x<=532;x+=20)d.lineTo(x,y+42*Math.sin(x*.016+y)+42*rnd());d.lineTo(512,512);d.fillStyle='#'+col;d.fill()}
 if(id==='lime'||id==='oxide'){
 let wall=id==='lime';rect(wall?'e7dfd4':'ac5b49');
 d.globalAlpha=wall?.09:.13;
 for(let j=0;j<410;j++)ellipse(j%3?'fff6cd':'553342',rnd()*512,rnd()*512,rnd()*3.5,rnd()*1.4);
 d.globalAlpha=1;grain(wall?10:21,wall?9:21)
 }else if(id==='tile'||id==='backsplash'){
 let n=id==='tile'?9:12,m=id==='tile'?8:3;
 rect('9a8377');for(let i=0;i<n;i++)for(let j=0;j<m;j++)rect(id==='tile'?'ac7160':(i+j)%2?'32525e':'394e57',i*w/n+1,j*h/m+1,w/n-2,h/m-2);grain(11)
 }else if(id==='horizon'){
 let gradient=d.createLinearGradient(0,0,0,512);
 for(const [at,color] of [[0,'#102243'],[.4,'#254880'],[.73,'#7083ab'],[1,'#d58d86']])gradient.addColorStop(at,color);
 d.fillStyle=gradient;d.fillRect(0,0,512,512);
 for(let i=0;i<119;i++)ellipse('d4ebff',rnd()*512,rnd()*306,rnd()*.67+.16);
 for(let i of [0,1]){
  d.fillStyle=i?'#16294c':'#384975';d.beginPath();d.moveTo(0,512);
  for(let ix=0;ix<=512;ix+=4){
   let a=ix*Math.PI/256;
   d.lineTo(ix,322+i*34+24*Math.sin(a*2+i)+17*Math.sin(a*4-.4)-9*rnd())
  }
  d.lineTo(512,512);d.fill()
 }
 for(let i=0;i<95;i++)rect('ffd194',rnd()*512,354+87*rnd(),1+rnd()*3,1.6);
 grain(5)
 }else if(id==='sky'){rect('102243');for(let j=0;j<109;j++)ellipse('cbefff',rnd()*w,rnd()*h,rnd()*.66+.16);
 }else if(id==='night'){
 let ramp=d.createLinearGradient(0,0,0,512);ramp.addColorStop(0,'#102243');ramp.addColorStop(.67,'#376a99');ramp.addColorStop(1,'#d38879');d.fillStyle=ramp;d.fillRect(0,0,w,h);
 for(let j=0;j<70;j++)ellipse('d4ebff',rnd()*w,rnd()*300,.9*rnd()+.35);
 hills(323,'1e3357');hills(379,'11223f');
 for(let j=0;j<64;j++)rect('f7b665',rnd()*512,346+rnd()*98,1+rnd()*5,2.4);
 for(let j of [0,1]){d.save();d.translate(j?431:91,j?154:238);path('101c34',-34,570,-18,570,3,0,-3,0);
 for(let k=0;k<9;k++){d.rotate(.71);path('111f38',0,0,29,-19,60,-25,98,-24,151,-1,82,-9,64,-6,49,2);for(let i=0;i<12;i++)path('111f38',i*9,-11,i*9+30,-19,i*9+18,32-i*2)}
 d.restore()}grain(8)
 }else if(id.startsWith('poster')){
 const i=parseInt(id.slice(6)),p=['292639','343443','394552','a54236','e1a03d','1c686b','b87844'],ink=p[i%p.length],light='f6ead0';
 rect('f6ebdd');rect(ink,15,14,482,484);
 switch(i%5){
 case 0:
 ellipse('fba744',290,238,134);hills(253,'983e3b');hills(326,'372739');
 print(light,61,47,100,'COLOMBO');print(light,22,50,465,'G A L L E   F A C E     /    0 9');break;
 case 1:
 path(light,74,384,58,87,221,183,291,183,454,85,435,392);
 ellipse(light,256,347,194,136);
 for(let s of [-1,1]){ellipse('211c2b',256+99*s,268,89,58);path('637080',256+99*s-48,234,256+99*s,234,256+99*s-35,275)}
 rect('211c2b',211,253,99,14);path('e0765f',234,335,277,335,256,356);print(light,43,37,65,'THE NIGHT SHIFT');break;
 case 2:
 for(let j=0;j<7;j++)ellipse(j%2?light:'2d2937',256,237,211-j*28);
 rect(ink,32,203,447,73);print(light,58,61,259,'OFF RECORD');print(light,23,90,478,'M I X T A P E   V O L .  2');break;
 case 3:
 ellipse('e1a252',264,219,169);path('1a1a2a',40,468,100,394,209,353,226,272,184,198,175,125,244,93,321,114,352,179,326,204,351,232,325,232,318,302,275,312,310,359,416,405,467,464);
 print(light,64,57,86,'CINEMA', 'bold','serif');break;
 default:
 for(let j=0;j<36;j++){let x=j%6,y=Math.floor(j/6);path(j%2?light:'373344',28+x*76,32+y*74,99+x*76,32+y*74,99+x*76,104+y*74)}
 rect('191d2c',31,303,448,136);print(light,92,52,403,'VOGUE','normal','serif')
 }
 grain(23)
 }else if(id==='notes'){
 rect('cde1d7');d.save();d.rotate(-.024);print('2a5e6e',48,61,92,'EXAM WEEK','bold italic');rect('2a5e6e',54,115,370,6);
 for(let [i,q] of ['Mon   Materials','Wed   Recycling','Fri      Lab report'].entries())print('395d79',35,43,204+i*71,q,'italic');
 print('b0473b',37,82,452,'Buy milk  :)','italic');d.restore();grain(8)
 }else if(id==='rug'||id==='mat'){
 rect(id==='rug'?'ab7647':'6f737f');
 for(let i of [16,34]){d.strokeStyle='#664229';d.lineWidth=5;d.strokeRect(i,i,512-2*i,512-2*i)}
 if(id==='rug')print('523526',77,51,293,'WELCOME','bold','serif');
 else for(let i=0;i<20;i++)rect('ada7aa',i*27,0,4,512);grain(62)
 }else if(id.startsWith('plate')){rect('fdf5df');print('272532',123,28,316,'WP  50'+[21,76,38,89][+id.slice(5)])}
 else if(id==='grain'||id==='cloth'||id==='cotton'||id==='towel'){
 rect('fcf9f3');for(let j=0;j<150;j++){d.globalAlpha=.083;rect('976049',rnd()*512,rnd()*512,1+rnd()*3,85+rnd()*173)}
 d.globalAlpha=1;if(id==='towel'){for(let i=0;i<8;i++)rect('c0aba1',i*68,0,21,512);rect('ae8273',0,443,512,23)}
 grain(14,8)
 }else if(id==='pillow'||id.startsWith('duvet')){
 const pat=id==='pillow'?['f6ede2','ead7b4']:id==='duvet1'?['218885','299f93','b0deb2','e6e5be']:id==='duvet0'?['932e4d','fbaf52','fdf3d8','383653']:['6f86af','fbf2d2','783754','baa186'];
 for(let i=0;i<32;i++){rect(pat[i%pat.length],0,i*16,w,16);rect('fbede0',0,i*16,w,2)}grain(15)
 }else if(id==='keys'){
 rect('353146');for(let y=0;y<6;y++)for(let x=0;x<14;x++){
 let u=6+x*36,v=15+y*53;rect('171420',u,v,32,46);rect('b9bcd3',u+11,v+12,9,4)}
 rect('605c75',163,353,185,139);rect('3d394e',166,356,179,133);rect('118f98',445,406,43,57)
 }else if(id==='paper'){
 rect('f9eed5');rect('a69c8a',254,0,4,512);
 for(let i=0;i<20;i++)rect('9dcee0',0,60+i*22,512,2);
 for(let j=0;j<2;j++)for(let i=0;i<17;i++)for(let x=23;x<194+rnd()*35;x+=10+rnd()*22)rect(i?'456392':'af483d',x+256*j,51+i*22+rnd()*3,10+rnd()*12,5);
 }else if(id==='village'||id==='rally'||id==='feed'||id==='reels'||id==='screenDesk'||id==='screen3'){
  // Original moving illustrations on the phone and the movie screens.
  c.paintFrame=(t,action)=>{
   if(id==='village'){
    rect('568445');path('81b951',0,250,253,1,511,240,279,493);
    for(let y=0;y<4;y++)for(let x=0;x<4;x++){
     const a=254+(x-y)*55,b=108+(x+y)*51;
     path('94c863',a-53,b,a,b-48,a+53,b,a,b+48);
     if((x+y)%3===1){ellipse('568445',a,b+17,32,16);rect('fcd582',a-23,b-22,46,44);path('ac4227',a-35,b-14,a,b-68,a+35,b-14);rect('84432b',a-7,b-7,15,27)}
     else{ellipse('437949',a,b,14,23);ellipse('285634',a+11,b-11,11,15)}
    }
    rect('293654',16,20,165,39);rect('eeb448',22,28,107+34*Math.sin(t),23);
    ellipse('fff976',265+123*Math.sin(t),261+98*Math.cos(t),12,19);
    rect('e69c4b',394,413,99,78);print('fff7ec',32,413,467,'GO')
   }else if(id==='rally'){
    rect('447eba');ellipse('ffbf4a',190,112,71);rect('396d44',0,185,512,340);
    path('2d3243',231,180,296,180,503,512,18,512);
    for(let j=0;j<6;j++)rect('ffffff',250,180+(j*58+t*212)%332,14,25);
    rect('fe4a33',184+Math.sin(t)*74,341,136,82);rect('243048',210+Math.sin(t)*74,315,84,49)
   }else if(id==='feed'||id==='reels'){
    rect('1a2039');rect('ffd59a',20,14,102,7);
    for(let j=0;j<4;j++){
     let y=28+j*185-185*((t/4)%1);
     ellipse('7ecbd5',58,y+13,25,13);
     rect('ffeedb',99,y+9,243,6);rect(['dc8c66','479dad','906ac1','dc8c66'][j],22,y+34,468,113);
     ellipse('ffe5b4',283,y+86,71,36);path('284467',22,y+147,185,y+78,287,y+128,388,y+91,490,y+147)
    }
   }else if(id==='screenDesk'&&action!=='movie'){
    rect('1b1d34');rect('35314d',0,0,93,512);
    for(let j=0;j<23;j++)for(let i=0;i<4;i++){
     if(j===22&&i>Math.floor(t*3)%5)break;
     rect(['e88e62','63c2c7','d3c268','cd93b6'][i],114+(j%3)*22+i*67,32+j*20,24+35*Math.abs(Math.cos(j+i)),9)
    }
   }else{
    rect('553469');rect('ba5275',0,128,512,300);ellipse('ffc37a',270,211,82,134);
    path('68385f',0,334,0,154,103,219,137,183,267,315,407,146,512,240,512,342);
    rect('362e55',0,326,512,186);
    for(let i=0;i<21;i++)rect('df756a',228+58*Math.sin(i+t),330+i*7,66,2);
    const x=(t*29)%710-94,y=339+Math.sin(t*1.8)*6;
    path('151832',x-60,y,x+57,y,x+34,y+32,x-42,y+32);
    rect('231b35',x,y-155,4,163);path('ffe1a5',x-4,y-149,x-4,y-10,x-58,y-17);
    rect('20192b',0,0,512,48);rect('20192b',0,462,512,50);rect('ff8877',18,476,476*((t/96)%1),6)
   }
  };c.paintFrame(0,'');

 }else if(id.startsWith('screen')){
 const i=+id.slice(6);
 if(i===0){rect('1c1d35');rect('34304d',0,0,95,512);
 for(let j=0;j<28;j++)for(let k=0;k<4;k++)rect(['76c7e4','efa24d','df648e','b1d17e'][k],125+Math.floor(rnd()*3)*20+k*66,32+j*17,12+rnd()*54,8)
 }else if(i===3){
 rect('242546');ellipse('ffc471',290,169,87);hills(201,'d86161');hills(279,'783357');hills(314,'372445');
 rect('e33e33',22,436,298,7);rect('fff5dc',320,436,163,7);path('ffffff',28,459,46,473,28,489)
 }else{
 rect(i===1?'e6edf2':'e0e4fd');rect('315884',0,0,512,48);rect('6482ac',0,55,84,457);rect('fffefa',123,78,352,434);
 for(let j=0;j<14;j++)rect(j?'8296aa':'34455b',145,108+26*j,j?168+118*rnd():99,j?7:13);
 if(i===1)for(let j=0;j<7;j++)rect(j%2?'2e9ea9':'ef895b',173+36*j,348-82*Math.sin(j*.5),23,87+82*Math.sin(j*.5))
 }}
 return c
}
