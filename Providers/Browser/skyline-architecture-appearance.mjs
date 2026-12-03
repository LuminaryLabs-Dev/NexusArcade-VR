import * as T from 'three';
export function architectureTexture({profile,datums}, id, phase) {
 const [,type,, ,wall,glass,warm]=profile,[floor0,floor,bays,height]=datums;
 const a=document.createElement('canvas');a.width=1024;a.height=1024;
 const c=a.getContext('2d'), f=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}, W=760;
 const e=document.createElement('canvas');e.width=e.height=256;const ec=e.getContext('2d');ec.scale(.25,.25);
 const r=document.createElement('canvas');r.width=r.height=256;const rc=r.getContext('2d');rc.scale(.25,.25);
 const b=document.createElement('canvas');b.width=b.height=256;const bc=b.getContext('2d');bc.scale(.25,.25);
 const ef=(color,x,y,w,h)=>{ec.fillStyle=color;ec.fillRect(x,y,w,h)},rf=(color,x,y,w,h)=>{rc.fillStyle=color;rc.fillRect(x,y,w,h)},bf=(color,x,y,w,h)=>{bc.fillStyle=color;bc.fillRect(x,y,w,h)};
 const clay=phase<4, main=clay?'#b4afa4':wall, tint=clay?'#65727c':glass;
 let seed=[...id].reduce((n,x)=>Math.imul(n^x.charCodeAt(0),16777619),2166136261)>>>0;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const py=y=>Math.round(1008-y*990/height);
 f(main,0,0,1024,1024);ef('#000000',0,0,1024,1024);rf('#dddddd',0,0,1024,1024);bf('#808080',0,0,1024,1024);
 if(!clay&&id==='black-glass-slab')f('#202e42',0,0,W,1024);
 if(!clay&&id==='brick-exchange') {
  for(let y=14;y<1024;y+=12)f('#4e373720',0,y,W,2);
 }
 if(!clay&&id==='broadcast-crown')f('#9b8f84',0,0,W,1024);
 if(!clay){
  const joint=type==='brick'?5:type==='steel'||type==='glass'?25:15;
  for(let y=0;y<1024;y+=joint) {
   f('#14192328',0,y,W,1);rf('#eeeeee',0,y,W,1);bf('#686868',0,y,W,1);
   for(let x=-10+(y/joint%2)*10;x<W;x+=type==='brick'?22:97){
    f(rand()>.54?'#d6c3ab24':'#15182019',x,y,21,joint-1);bf('#858585',x,y,21,joint-1);
   }
  }
  for(let q=0;q<3890;q++) f(rand()>.5?'#fff6e626':'#10121826',rand()*W,rand()*1024,1+rand()*2,1);
 }
 if(phase>=2) {
  const steel=type==='steel'||type==='glass',sides=type==='deco'?.29:steel?.07:type==='residential'?.22:.18,bw=(W-12)/bays;
  const yn=py(floor0);f(clay?'#9e9c92':type==='brick'?'#75584d':'#6d6461',0,yn,W,1024-yn);
  f(clay?'#c9c1ae':'#c1aa8d',0,yn,W,Math.max(2,990*.14/height));
  for(let base=floor0,j=0;base+floor*.97<=height+.015;base+=floor,j++) {
   const y=py(base+floor),dy=py(base)-y;
   if(steel)f(clay?'#8d979a':'#536171',0,y,W,dy*.13);
   if(phase>=3&&!steel)f('#eee0c847',0,y+dy*.92,W,Math.max(1,dy*.045));
   for(let k=0;k<bays;k++){
    const x=12+bw*(k+sides),w=bw*(1-sides*2),uy=y+dy*(steel?.14:.19),h=dy*(steel?.72:type==='residential'?.60:.55);
    const lit=!clay&&rand()<(type==='residential'?.29:.14);
    f('#151924b3',x-2,uy-2,w+4,h+4);rf('#d8d8d8',x-2,uy-2,w+4,h+4);bf('#666666',x-2,uy-2,w+4,h+4);
    f(steel?'#88949b':'#aaa19b',x-1,uy-1,w+2,h+2);rf('#999999',x-1,uy-1,w+2,h+2);bf('#a2a2a2',x-1,uy-1,w+2,h+2);
    if(lit){const g=c.createLinearGradient(0,uy,0,uy+h);g.addColorStop(0,'#f3d399');g.addColorStop(1,warm);f(g,x,uy,w,h);
     const glow=ec.createLinearGradient(0,uy,0,uy+h);glow.addColorStop(0,'#fff0c8');glow.addColorStop(.45,'#e7b978');glow.addColorStop(1,'#9a6542');ef(glow,x,uy,w,h);rf('#606060',x,uy,w,h);
    }else{const g=c.createLinearGradient(0,uy,0,uy+h);g.addColorStop(0,tint);g.addColorStop(1,clay?'#424c56':'#27334b');f(g,x,uy,w,h);rf(steel?'#555555':'#777777',x,uy,w,h);bf('#898989',x,uy,w,h);}
    if(phase>=3){f('#cad2cf4a',x,uy,w,2);f('#17233084',x+w*.52,uy,2,h);bf('#b0b0b0',x,uy,w,2);bf('#686868',x+w*.52,uy,2,h);}
    if(!clay&&lit){f('#a77b5b9a',x+w*.08,uy,w*.15,h);f('#ebe1c288',x+w*.75,uy,w*.13,h*.93);}
    if(!steel){f(clay?'#c9c2b7':'#aaa19b',x-2,uy+h+1,w+4,Math.max(2,dy*.05));rf('#888888',x-2,uy+h+1,w+4,Math.max(2,dy*.05));bf('#a9a9a9',x-2,uy+h+1,w+4,Math.max(2,dy*.05));}
   }
  }
 }
 const roleColors=[main,clay?'#c7bdae':'#b4a397',clay?'#938e86':'#625e60',tint,clay?'#505e64':'#405669',clay?'#d0b085':warm,clay?'#ac9386':'#a46758',clay?'#b4a392':'#995958',clay?'#818d74':'#546b50',clay?'#81918c':'#528183',clay?'#d5ccb3':'#d9c691'];
 roleColors.forEach((ink,row)=>{
  const t=1024*(10-row)/11, bh=1024/11;
  f(ink,768,t,256,bh+1);const rough=[.86,.82,.70,.18,.25,.48,.55,.60,.78,.20,.34][row],gray=Math.round(rough*255);rf('rgb('+gray+','+gray+','+gray+')',768,t,256,bh+1);bf('#858585',768,t,256,bh+1);
  if([3,4,6,7,9].includes(row)){
   for(let x=784;x<1010;x+=row===3?22:48){
    f('#e3dcc039',x,t,2,bh);
    f('#18233235',x+2,t,4,bh);
   }
   f('#c6d7e75c',768,t+bh*.22,256,2);
  }
  if(!clay&&row===3&&id==='lantern-tower'){
   const focal=c.createLinearGradient(0,t,0,t+bh);focal.addColorStop(0,'#879c9d');focal.addColorStop(.45,'#cfb893');focal.addColorStop(1,'#536577');f(focal,768,t,256,bh);
   for(let x=784;x<1010;x+=22)f('#37435077',x,t,3,bh);
  }
  if(!clay&&row===9&&id==='copper-cap')for(let x=780;x<1010;x+=29)f('#acb9a852',x,t,1,bh);
  if(row===6&&phase>=3&&id==='corner-theater'){c.fillStyle=clay?'#e8d8c8':'#fff2c9';c.textAlign='center';c.font='bold 24px sans-serif';c.fillText('NEXUS CINEMA',899,t+bh*.61);if(!clay){ec.fillStyle='#ffe3a9';ec.textAlign='center';ec.font='bold 24px sans-serif';ec.fillText('NEXUS CINEMA',899,t+bh*.61);}}
  if(row===10){c.strokeStyle='#58493e';c.lineWidth=6;c.beginPath();c.arc(897,t+bh*.50,32,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(896,t+bh*.25);c.lineTo(896,t+bh*.51);c.lineTo(914,t+bh*.60);c.stroke();}
 });
 const texture=(canvas,colorSpace,anisotropy)=>{const map=new T.CanvasTexture(canvas);map.colorSpace=colorSpace;map.anisotropy=anisotropy;return map;};
 return {map:texture(a,T.SRGBColorSpace,8),emissiveMap:texture(e,T.SRGBColorSpace,4),roughnessMap:texture(r,T.NoColorSpace,4),bumpMap:texture(b,T.NoColorSpace,4)};
}
