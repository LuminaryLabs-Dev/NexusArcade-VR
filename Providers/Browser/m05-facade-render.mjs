import * as T from 'three';
import {facadeRecipeC} from '../../Project/Scenes/m05-facade-policy.mjs';
import {cityRandom} from '../../Project/Scenes/m05-modern-city.mjs';
import {livingWindows} from './m05-living-windows.mjs';
// Preserve all eleven authored role cells and the original facade height
// datum. Use broad architectural rhythms, not random high-frequency noise.
export function facadeTextureC({profile,datums},id,size=512,aux=true,living=false){
 const rectangles=[];
 const [,type]=profile,[base,story,bays,height]=datums,recipe=facadeRecipeC(id,type,datums),s=recipe.style,W=760,glazed=s.detail==='fins';
 const make=(n,space,anisotropy)=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=n;const ctx=canvas.getContext('2d');if(!ctx)throw Error('Facade canvas unavailable');ctx.scale(n/1024,n/1024);const tex=new T.CanvasTexture(canvas);tex.colorSpace=space;tex.anisotropy=anisotropy;return {ctx,tex};};
 const a=make(size,T.SRGBColorSpace,4),e=aux?make(256,T.SRGBColorSpace,2):null,r=aux?make(256,T.NoColorSpace,2):null,b=aux?make(256,T.NoColorSpace,2):null;
 const fill=(target,color,x,y,w,h)=>{if(!target||w<=0||h<=0)return;target.ctx.fillStyle=color;target.ctx.fillRect(x,y,w,h);};
 const paint=(...v)=>fill(a,...v),em=(...v)=>fill(e,...v),rough=(...v)=>fill(r,...v),bump=(...v)=>fill(b,...v);
 const gray=v=>'rgb('+Array(3).fill(Math.round(v*255)).join(',')+')';
 const grad=(target,x,y,w,h,stops,vertical=true)=>{if(!target||w<=0||h<=0)return;const g=target.ctx.createLinearGradient(x,y,vertical?x:x+w,vertical?y+h:y);for(const [n,color] of stops)g.addColorStop(n,color);fill(target,g,x,y,w,h);};
 const py=y=>1008-y*990/height,bw=736/bays;
 paint(s.wall,0,0,1024,1024);em('#000000',0,0,1024,1024);rough(gray(.86),0,0,1024,1024);bump(gray(.5),0,0,1024,1024);
 // Building-specific, subdued panel variation. Real floor datums determine
 // every structural slab and continuous horizontal/vertical division.
 const joint=recipe.key==='masonry'?15:recipe.key==='precast'?42:64;
 for(let y=0;y<1024;y+=joint){
  if(!glazed){paint('#222f3724',0,y,W,1.25);bump('#717171',0,y,W,1.6);}
  for(let x=-(Math.floor(y/joint)%2)*34;x<W;x+=recipe.key==='masonry'?70:122){
   const v=cityRandom(id,x,y,'clad C');paint(v>.66?'#d8dfd71a':v<.25?'#26303916':'#a7a8a00c',x,y+1,recipe.key==='masonry'?68:120,joint-2);
  }
 }
 // Taller ground floor with recessed shopfronts / lobby glazing.
 const ground=py(base),gh=1024-ground;
 grad(a,0,ground,W,gh,[[0,s.wall],[.12,s.trim],[.18,'#343d42'],[1,'#666d6e']]);
 paint(s.trim,0,ground,W,Math.max(3,gh*.085));rough(gray(.70),0,ground,W,gh);
 for(let bay=0;bay<bays;bay++){
  const x=12+bw*bay,px=x+bw*.12,w=bw*.76,top=ground+gh*.19,h=gh*.64;
  paint('#1b2830',px-2,top-2,w+4,h+4);paint(s.trim,px-1,top-1,w+2,h+2);
  grad(a,px,top,w,h,[[0,s.sky],[.33,s.glass],[1,s.low]]);
  rough(gray(s.rough),px,top,w,h);bump(gray(.37),px,top,w,h);
  paint('#26343c',px+w*.48,top,Math.max(2,w*.055),h);paint('#c1c6bd6b',px,top+h*.88,w,2);
  if(recipe.style.use==='retail'||bay%3===1){em('#6a5137',px+2,top+h*.18,w-4,h*.60);em('#211e1b',px+w*.48,top,3,h);}
  if(recipe.style.use==='retail')paint(s.trim,x+bw*.07,top-4,bw*.86,Math.max(3,gh*.04));
 }
 for(const win of recipe.windows){
  const {floor,bay,lit,blind,tint,warm,level,curtain}=win,y=py(base+(floor+1)*story),dy=story*990/height,x0=12+bw*bay;
  const x=x0+bw*(1-s.opening)*.5,w=bw*s.opening,top=y+dy*s.head,h=dy*s.height;
  if(bay===0){
   const bandH=Math.max(2,dy*(glazed?.105:.087));
   paint(glazed?s.low:s.trim,0,y+dy*.90,W,bandH);paint('#17242b42',0,y+dy*.90+bandH,W,Math.max(1,dy*.027));rough(gray(.83),0,y+dy*.90,W,bandH);bump(gray(.65),0,y+dy*.90,W,bandH);
  }
  if(!glazed){
   // Readable piers, inset openings, sill and shadow; avoid overly black
   // outlines by using the family's wall/trim colors.
   paint('#20282e32',x0+bw*.04,y+dy*.04,bw*.07,dy*.86);
   paint(s.trim,x-2,top-2,w+4,h+4);
  }
  paint('#1c2b33',x-1.4,top-1.4,w+2.8,h+2.8);bump(gray(.33),x-1.5,top-1.5,w+3,h+3);
  grad(a,x,top,w,h,[[0,s.sky],[.24,s.glass],[.68,s.glass],[1,s.low]]);
  if(tint<.33)paint('#8bafc01b',x,top,w,h);else if(tint>.70)paint('#25394328',x,top,w,h);
  rough(gray(s.rough),x,top,w,h);bump(gray(.43),x,top,w,h);
  // Albedo never depends on occupancy. Warm/cool interior color is baked
  // only into emission, which the runtime daylight uniform attenuates.
  if(lit||(living&&aux)){
   const high=warm?'#f5d6ab':'#c4d9e6',mid=warm?'#af8a65':'#7c99a9',low=warm?'#634d3e':'#3e545f';
   grad(e,x+1,top+1,w-2,h-2,[[0,high],[.27,mid],[1,low]]);
   em('rgba(0,0,0,'+(1-level).toFixed(3)+')',x+1,top+1,w-2,h-2);
   // Ceilings and a quiet furniture silhouette create believable depth.
   em(warm?'#dbc39b':'#bfd4df',x+w*.10,top+h*.10,w*.80,Math.max(1,h*.055));
   em('#252c30',x+w*.11,top+h*.77,w*.72,h*.14);
  }
  if(blind>0){
   paint('#c7c8bd9a',x+1,top+1,w-2,h*blind);em('#141b20',x+1,top+1,w-2,h*blind);
   paint('#64737b75',x+1,top+h*blind-1,w-2,1.5);
  }
  if(curtain>.57){
   const side=curtain>.81?1:0,ww=w*(curtain>.81?.19:.12),xx=side?x+w-ww:x;
   paint('#b9b2a78c',xx,top,ww,h);em('#292a29',xx,top,ww,h);
  }
  if(living&&aux){const px=Math.floor(x*.25),py0=Math.floor(top*.25),right=Math.ceil((x+w)*.25),bottom=Math.ceil((top+h)*.25);rectangles.push({suite:win.suite,lit,x:px,y:py0,w:right-px,h:bottom-py0});}
  const mull=Math.max(1.4,w*.028),count=glazed?2:1;
  for(let j=1;j<=count;j++){const xx=x+w*j/(count+1)-mull*.5;paint('#26343e',xx,top,mull,h);em('#0d151a',xx,top,mull,h);rough(gray(.68),xx,top,mull,h);}
  paint('#dce7e76b',x,top,w,Math.max(1,h*.035));paint('#17242b74',x,top+h-1.5,w,1.5);
  if(s.detail==='balcony'){
   const slab=Math.max(2,dy*.075);paint(s.trim,x0+bw*.06,top+h+1,bw*.88,slab);paint('#1d303a68',x0+bw*.08,top+h*.70,bw*.84,h*.29);
   paint('#acbcc1a4',x0+bw*.08,top+h*.70,bw*.84,Math.max(1,h*.04));
   for(const k of [.12,.5,.88])paint('#26343b91',x0+bw*k,top+h*.70,1.3,h*.29);
   em('#10191d60',x0+bw*.08,top+h*.71,bw*.84,h*.29);rough(gray(.72),x0+bw*.06,top+h+1,bw*.88,slab);bump(gray(.65),x0+bw*.06,top+h+1,bw*.88,slab);
  }else if(!glazed){paint(s.trim,x-2,top+h+1,w+4,Math.max(2,dy*.045));bump(gray(.64),x-2,top+h+1,w+4,Math.max(2,dy*.045));}
 }
 // Preserve the authored role lookup used by A/B meshes and their trim.
 const roleColors=[s.wall,s.trim,'#61696b',s.glass,'#526b70','#c6b9a0','#7a8280','#6e675d','#64736a','#526d70','#c1b298'];
 const roleRough=[.86,.67,.82,s.rough,.34,.64,.56,.78,.87,.34,.62];
 roleColors.forEach((color,row)=>{
  const y=1024*(10-row)/11,h=1024/11;paint(color,768,y,256,h+1);rough(gray(roleRough[row]),768,y,256,h+1);bump(gray(.50),768,y,256,h+1);
  if(row===1){grad(a,768,y,256,h,[[0,s.trim],[.60,s.trim],[1,'#7e8a8d']]);}
  if([3,4,9].includes(row)){grad(a,768,y,256,h,[[0,s.sky],[.48,color],[1,s.low]]);for(let x=785;x<1020;x+=42){paint('#26343d80',x,y,2,h);paint('#e0e7e137',x+2,y,1,h);}}
  if(row===2){for(let x=778;x<1019;x+=46){paint('#39484a',x,y+13,31,h-26);paint('#b1b7b1',x+2,y+15,27,3);}}
  if(row===6&&id==='corner-theater'){a.ctx.textAlign='center';a.ctx.font='600 22px sans-serif';a.ctx.fillStyle='#f2e5d0';a.ctx.fillText('NEXUS CINEMA',896,y+h*.61);if(e){e.ctx.fillStyle='#dfc39b';e.ctx.textAlign='center';e.ctx.font='600 22px sans-serif';e.ctx.fillText('NEXUS CINEMA',896,y+h*.61);}}
  if(row===10){a.ctx.strokeStyle='#4a504d';a.ctx.lineWidth=4;a.ctx.beginPath();a.ctx.arc(896,y+h*.5,27,0,Math.PI*2);a.ctx.moveTo(896,y+h*.5);a.ctx.lineTo(906,y+h*.34);a.ctx.stroke();}
 });
 const controller=living&&e?livingWindows(id,recipe,e,rectangles):null;
 return {map:a.tex,emissiveMap:e?.tex??null,roughnessMap:r?.tex??null,bumpMap:b?.tex??null,living:controller,evidence:{id,family:recipe.key,use:s.use,stories:recipe.stories,bays,windows:recipe.windows.length,occupied:recipe.litCount,suites:recipe.suites,size}};
}
// Opaque analytic glazing. The emissive map contains only occupied suites,
// while normal direction, roughness and Fresnel govern reflected sky.
export function facadeMaterialC(material,daylight,air=null){
 const old=material.onBeforeCompile;material.userData.facadeC=true;
 material.onBeforeCompile=shader=>{
  old.call(material,shader);shader.uniforms.uFacadeDay=daylight;
  shader.fragmentShader='uniform float uFacadeDay;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float facadeDay=clamp(uFacadeDay,0.,1.);
float facadeNight=.008+.992*pow(1.-smoothstep(.12,.88,facadeDay),1.3);
totalEmissiveRadiance*=facadeNight;
float facadeGlazing=1.-smoothstep(.27,.48,roughnessFactor);
vec3 facadeView=normalize(vViewPosition);
vec3 facadeRay=reflect(-facadeView,normal);
vec3 facadeWorldRay=vec3(dot(viewMatrix[0].xyz,facadeRay),dot(viewMatrix[1].xyz,facadeRay),dot(viewMatrix[2].xyz,facadeRay));
float facadeHorizon=smoothstep(-.14,.28,facadeWorldRay.y),facadeZenith=smoothstep(.20,.95,facadeWorldRay.y);
vec3 facadeSky=mix(vec3(.15,.17,.18),vec3(.57,.68,.77),facadeHorizon);
facadeSky=mix(facadeSky,vec3(.27,.43,.59),facadeZenith);
float fresnel=.045+.34*pow(1.-clamp(dot(normal,facadeView),0.,1.),5.);
vec3 reflectionTint=mix(vec3(1.),clamp(diffuseColor.rgb*2.4,vec3(.38),vec3(1.)),.40);
totalEmissiveRadiance+=facadeGlazing*facadeSky*reflectionTint*fresnel*mix(.075,.64,facadeDay);
`);
 };
 if(air){const prior=material.onBeforeCompile;material.onBeforeCompile=shader=>{prior.call(material,shader);shader.fragmentShader=shader.fragmentShader.replace('vec3 facadeSky=mix(vec3(.15,.17,.18),vec3(.57,.68,.77),facadeHorizon);\nfacadeSky=mix(facadeSky,vec3(.27,.43,.59),facadeZenith);','vec3 facadeSky=airSkyColor(facadeWorldRay);');};}
 material.customProgramCacheKey=()=> air?'m05-facade-C-air-E':'m05-facade-C-v1';return material;
}
