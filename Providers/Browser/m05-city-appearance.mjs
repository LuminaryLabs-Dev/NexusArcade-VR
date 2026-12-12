import * as T from 'three';
import {facadeRecipe,cityRandom} from '../../Project/Scenes/m05-modern-city.mjs';
const ink=(v,a)=>v+a;
export function modernArchitectureTexture({profile,datums},id,size=512,aux=true){
 const [,type]=profile,[base,story,bays,height]=datums,recipe=facadeRecipe(id,type,datums),style=recipe.family,W=760;
 const make=(n,space,anisotropy)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=n;const ctx=canvas.getContext('2d');if(!ctx)throw Error('City atlas canvas unavailable');ctx.scale(n/1024,n/1024);const tex=new T.CanvasTexture(canvas);tex.colorSpace=space;tex.anisotropy=anisotropy;return {ctx,tex};};
 const a=make(size,T.SRGBColorSpace,4),e=aux?make(256,T.SRGBColorSpace,2):null,r=aux?make(256,T.NoColorSpace,2):null,b=aux?make(256,T.NoColorSpace,2):null;
 const fill=(target,color,x,y,w,h)=>{if(!target)return;target.ctx.fillStyle=color;target.ctx.fillRect(x,y,w,h);};
 const paint=(...v)=>fill(a,...v),em=(...v)=>fill(e,...v),rough=(...v)=>fill(r,...v),bump=(...v)=>fill(b,...v);
 const grad=(target,x,y,w,h,stops,vertical=true)=>{if(!target)return;const g=target.ctx.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);for(const [n,color] of stops)g.addColorStop(n,color);fill(target,g,x,y,w,h);};
 const py=y=>1008-y*990/height;
 paint(style.wall,0,0,1024,1024);em('#000000',0,0,1024,1024);rough('#d0d0d0',0,0,1024,1024);bump('#808080',0,0,1024,1024);
 // Broad directional cladding changes: no pixel-noise speckling that shimmers in VR.
 const joint=type==='brick'?10:style.glazed?64:38;
 for(let y=0;y<1024;y+=joint){
  paint('#18222d22',0,y,W,1.3);
  for(let x=-(Math.floor(y/joint)%2)*35;x<W;x+=type==='brick'?55:126){
   const v=cityRandom(id,x,y,'cladding');paint(v>.5?'#d9e2e90d':'#15212b0e',x,y+1,type==='brick'?54:125,joint-2);
   if(!style.glazed){paint('#1d292c18',x,y,1,joint);bump('#777777',x,y,1,joint);}
  }
 }
 const ground=py(base);
 grad(a,0,ground,W,1024-ground,[[0,'#313b44'],[.65,'#59636a'],[1,'#777a77']]);
 paint(style.trim,0,ground-2,W,3);
 const bw=(W-18)/bays;
 for(const win of recipe.windows){
  const {floor,bay,lit,blind,tint,warm}=win,y=py(base+(floor+1)*story),dy=story*990/height;
  const margin=style.glazed?.045:type==='residential'?.13:.17;
  const x=9+bw*(bay+margin),w=bw*(1-2*margin),h=dy*(style.glazed?.78:type==='residential'?.69:.61),top=y+dy*.13;
  if(bay===0){
   paint(style.glazed?'#29374180':'#b9b2a54a',0,y+dy*.91,W,Math.max(1,dy*.07));
   rough('#b6b6b6',0,y+dy*.91,W,Math.max(1,dy*.07));bump('#919191',0,y+dy*.91,W,Math.max(1,dy*.07));
  }
  paint('#17242b',x-2,top-2,w+4,h+4);bump('#666666',x-2,top-2,w+4,h+4);
  paint(style.trim,x-1,top-1,w+2,h+2);rough('#aaaaaa',x-1,top-1,w+2,h+2);
  const sky=tint<.33?'#829eab':tint<.66?'#6c879c':'#95a5ae',low=tint<.5?'#283c4d':'#344c58';
  grad(a,x,top,w,h,[[0,sky],[.35,style.glass],[.68,low],[1,'#22313a']]);
  rough(style.glazed?'#414141':'#505050',x,top,w,h);bump('#858585',x,top,w,h);
  // Interior occupancy is separate from daytime albedo and has its own emissive map.
  if(lit){
   const pale=warm>.45?'#f5d2a1':'#c7d9df',dim=warm>.45?'#9a7956':'#677e87';
   paint(ink(pale,'36'),x+w*.10,top+h*.17,w*.80,h*.72);
   grad(e,x+2,top+2,w-4,h-4,[[0,pale],[.44,dim],[1,'#302b2a']]);
   em('#15191d',x+w*.16,top+h*.75,w*.68,Math.max(1,h*.10));
  }
  if(blind>0){paint('#c4c8bd80',x+1,top+1,w-2,h*blind);em('#171b1d',x+1,top+1,w-2,h*blind);for(let yy=top+3;yy<top+h*blind;yy+=Math.max(3,h*.10))paint('#4b5b6545',x+1,yy,w-2,1);}
  const mullion=Math.max(1,w*.025);paint('#1a2731',x+w*.50-mullion/2,top,mullion,h);em('#111719',x+w*.50-mullion/2,top,mullion,h);
  paint('#d6e6ed4b',x,top,w,Math.max(1,h*.035));paint('#111c26a0',x,top+h-2,w,2);
  if(type==='residential'){paint('#c2c5be',x-3,top+h+1,w+6,Math.max(2,dy*.075));paint('#1e303c80',x+1,top+h*.72,w-2,h*.22);rough('#969696',x-3,top+h+1,w+6,Math.max(2,dy*.075));}
 }
 // Preserve the authored right-hand atlas role slots: roof, cladding,
 // glazing, metal trim, podium/signage and special landmark details.
 const roles=[style.wall,style.trim,'#565c5e',style.glass,'#42616f',style.window,'#687479','#665a55','#647665','#506e70','#b6aa90'];
 const roleRough=[.86,.76,.83,.23,.28,.55,.46,.72,.86,.35,.56];
 roles.forEach((color,row)=>{
  const y=1024*(10-row)/11,h=1024/11;paint(color,768,y,256,h+1);rough('rgb('+Array(3).fill(Math.round(roleRough[row]*255)).join(',')+')',768,y,256,h+1);bump('#808080',768,y,256,h+1);
  if([3,4,9].includes(row)){grad(a,768,y,256,h,[[0,'#8ca6b2'],[.48,color],[1,'#2a3b48']]);for(let x=780;x<1022;x+=31){paint('#26343e88',x,y,2,h);paint('#d2e0e72c',x+2,y,1,h);}}
  if(row===2){for(let x=776;x<1020;x+=42){paint('#3b4547',x,y+13,28,h-26);paint('#9ca6a7',x+2,y+15,24,4);}}
  if(row===6&&id==='corner-theater'){a.ctx.textAlign='center';a.ctx.font='600 23px sans-serif';a.ctx.fillStyle='#e5ded2';a.ctx.fillText('NEXUS CINEMA',896,y+h*.62);}
  if(row===10){a.ctx.strokeStyle='#4a504d';a.ctx.lineWidth=4;a.ctx.beginPath();a.ctx.arc(896,y+h*.5,28,0,Math.PI*2);a.ctx.moveTo(896,y+h*.5);a.ctx.lineTo(906,y+h*.34);a.ctx.stroke();}
 });
 return {map:a.tex,emissiveMap:e?.tex??null,roughnessMap:r?.tex??null,bumpMap:b?.tex??null,evidence:{id,stories:recipe.stories,bays,windows:recipe.windows.length,occupied:recipe.litCount,size}};
}
// A subtle analytic reflection of the sky/horizon on low-roughness glass.
// Uses the existing material and view normal, not an environment render pass.
export function modernFacadeMaterial(material,daylight){
 const old=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  old.call(material,shader);shader.uniforms.uModernDaylight=daylight;
  shader.fragmentShader='uniform float uModernDaylight;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float modernGlass=1.-smoothstep(.26,.43,roughnessFactor);
vec3 modernRay=reflect(-normalize(vViewPosition),normal);
vec3 modernWorldRay=vec3(dot(viewMatrix[0].xyz,modernRay),dot(viewMatrix[1].xyz,modernRay),dot(viewMatrix[2].xyz,modernRay));
float modernHorizon=smoothstep(-.14,.34,modernWorldRay.y);
float modernFresnel=.06+.27*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
vec3 modernSky=mix(vec3(.10,.15,.21),vec3(.30,.45,.56),modernHorizon);
float modernStrip=smoothstep(.40,.69,sin(modernWorldRay.x*12.+modernWorldRay.z*9.))*(1.-modernHorizon)*.025;
totalEmissiveRadiance+=modernGlass*(modernSky*modernFresnel+modernStrip)*mix(.20,.75,uModernDaylight);
`);
 };
 material.customProgramCacheKey=()=> 'm05-modern-glass-basin-v1';return material;
}
