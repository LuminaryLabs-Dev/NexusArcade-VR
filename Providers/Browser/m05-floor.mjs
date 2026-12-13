import * as T from 'three';
import common from '../../Assets/Shaders/Luminary/common.glsl';
import shader34 from '../../Assets/Shaders/Luminary/034.glsl';
import shader37 from '../../Assets/Shaders/Luminary/037.glsl';
import shader263 from '../../Assets/Shaders/Luminary/263.glsl';
import shader736 from '../../Assets/Shaders/Luminary/736.glsl';
import {floorTimeline,FLOOR_SHADER_IDS,GLASS_FLOOR} from '../../Project/Scenes/m05-visual-policy.mjs';
import {createIlluminatedGrate} from './m05-grate.mjs';
const sources=[shader34,shader37,shader263,shader736],bpms=[120,114,120,120];
const headers='uniform vec2 uResolution,uStateResolution;uniform float uTime,uQuality,uBpm,uDuration;uniform int uStep;uniform sampler2D uState;\n';
export function createShaderFloor(deck,profile,dynamic){
 const size=profile.floorSize,hz=profile.floorHz;
 const slots=Array.from({length:2},()=>({target:new T.WebGLRenderTarget(size,size,{format:T.RGBAFormat,type:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false,stencilBuffer:false}),index:-1,stamp:-Infinity}));
 const materials=sources.map((s,i)=>new T.ShaderMaterial({uniforms:{uResolution:{value:new T.Vector2(size,size)},uStateResolution:{value:new T.Vector2(1,1)},uTime:{value:0},uQuality:{value:0},uBpm:{value:bpms[i]},uDuration:{value:32},uStep:{value:0},uState:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:headers+common+'\n'+s+'\nvoid main(){mainImage(gl_FragColor,gl_FragCoord.xy);}'}));
 const scene=new T.Scene(),camera=new T.Camera(),geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const pass=new T.Mesh(geometry,materials[0]);pass.frustumCulled=false;scene.add(pass);
 const u={uFloorA:{value:slots[0].target.texture},uFloorB:{value:slots[1].target.texture},uFloorBlend:{value:0},uFloorReady:{value:0},uGFloorGain:{value:1},uGSpillGain:{value:1},uGGlassTint:{value:new T.Vector3(.24,.47,.67)}};
 const original=deck.material,material=original.clone();deck.material=material;deck.name='M05 inset optical glass arcade floor';deck.userData.triangleCategory='floor';dynamic.add(deck);
 // Opaque optical glass over a luminous display: no transmission buffer, extra
 // transparent surface, duplicated geometry, or additional scene render.
 const glassUniforms={uGlassInner:{value:GLASS_FLOOR.innerRadius},uGlassOuter:{value:GLASS_FLOOR.outerRadius},uGlassRim:{value:GLASS_FLOOR.rimWidth},uGlassParallax:{value:GLASS_FLOOR.parallaxDepth}};
 material.customProgramCacheKey=()=> 'm05-luminary-inset-glass-v3';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u,glassUniforms);
  shader.vertexShader='varying vec2 vFloorXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFloorXZ=(modelMatrix*vec4(position,1.)).xz;');
  shader.fragmentShader='uniform sampler2D uFloorA,uFloorB;uniform float uFloorBlend,uFloorReady,uGlassInner,uGlassOuter,uGlassRim,uGlassParallax,uGFloorGain;uniform vec3 uGGlassTint;varying vec2 vFloorXZ;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float deckRadius=length(vFloorXZ);
float edgeAA=clamp(fwidth(deckRadius),${GLASS_FLOOR.minEdgeAA.toFixed(3)},${GLASS_FLOOR.maxEdgeAA.toFixed(3)});
float glassCoverage=smoothstep(uGlassInner,uGlassInner+edgeAA,deckRadius)*(1.-smoothstep(uGlassOuter-edgeAA,uGlassOuter,deckRadius));
float glassCore=smoothstep(uGlassInner+uGlassRim,uGlassInner+uGlassRim+edgeAA,deckRadius)*(1.-smoothstep(uGlassOuter-uGlassRim-edgeAA,uGlassOuter-uGlassRim,deckRadius));
float glassRim=max(0.,glassCoverage-glassCore);
vec3 glassEye=cameraPosition-vec3(vFloorXZ.x,.001,vFloorXZ.y);
vec3 glassV=glassEye/max(length(glassEye),.001);
float glassFresnel=pow(1.-clamp(glassV.y,0.,1.),4.);
vec2 glassOffset=clamp(glassEye.xz/max(.35,glassEye.y),vec2(-1.),vec2(1.))*uGlassParallax;
vec2 deckUV=clamp((vFloorXZ-glassOffset)/(2.*uGlassOuter)+.5,0.,1.);
vec3 deckSignal=mix(texture2D(uFloorA,deckUV).rgb,texture2D(uFloorB,deckUV).rgb,uFloorBlend);
deckSignal=pow(clamp(deckSignal,0.,1.),vec3(2.2))*uGFloorGain;
float cabinetQuiet=1.-.18*(smoothstep(6.4,7.6,deckRadius)*(1.-smoothstep(9.6,10.5,deckRadius)));
float deckAmount=glassCore*cabinetQuiet*uFloorReady;
// Simulated polished optical cover: dark substrate, mild reflected sky tint
// at grazing angles and a restrained broad specular highlight.
vec3 reflected=reflect(-glassV,vec3(0.,1.,0.));
float skySheen=smoothstep(.18,.85,reflected.y)*.025+glassFresnel*.065;
float highlight=pow(max(0.,dot(reflected,normalize(vec3(-.45,.72,.53)))),18.)*.09;
vec3 glassColor=vec3(.014,.027,.041)+deckSignal*.91*cabinetQuiet+uGGlassTint*(skySheen+highlight);
// Thin dark gasket, satin metal bezel, and narrow turquoise edge highlight.
float edgeDistance=min(deckRadius-uGlassInner,uGlassOuter-deckRadius);
float gasket=1.-smoothstep(.015,.038,edgeDistance);
float bevel=smoothstep(.028,.051,edgeDistance)*(1.-smoothstep(.080,.106,edgeDistance));
float rimLine=(1.-smoothstep(.010,.025,abs(edgeDistance-.086)))*glassRim;
vec3 rimColor=mix(vec3(.018,.025,.034),vec3(.32,.40,.47),bevel)*(1.-.65*gasket);
rimColor+=vec3(.10,.32,.38)*rimLine;
diffuseColor.rgb=mix(diffuseColor.rgb,glassColor,glassCore*uFloorReady);
diffuseColor.rgb=mix(diffuseColor.rgb,rimColor,glassRim*uFloorReady);
`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.14,glassCore*uFloorReady);roughnessFactor=mix(roughnessFactor,.32,glassRim*uFloorReady);')
  .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,.035,glassCore*uFloorReady);metalnessFactor=mix(metalnessFactor,.58,glassRim*uFloorReady);')
  .replace('#include <normal_fragment_maps>','vec3 m05FlatNormal=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,m05FlatNormal,glassCoverage*uFloorReady));')
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=deckSignal*deckAmount*.25+vec3(.045,.15,.19)*rimLine*uFloorReady;');
 };
 const grate=profile.grate?createIlluminatedGrate(deck,dynamic,u,glassUniforms):null;
 let last=-Infinity,updates=0,timeline=floorTimeline(0),displayed=-1,rendered=new Set(),failure=null,disposed=false;
 const find=i=>slots.find(s=>s.index===i);
 function draw(renderer,slot,index,seconds,now){
  const prev=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel(),xr=renderer.xr.enabled,autoClear=renderer.autoClear;
  try{renderer.xr.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(slot.target);pass.material=materials[index];pass.material.uniforms.uTime.value=seconds;renderer.render(scene,camera);slot.index=index;slot.stamp=now;rendered.add(index);updates++;}
  finally{renderer.setRenderTarget(prev,face,level);renderer.autoClear=autoClear;renderer.xr.enabled=xr;}
 }
 function update(now,seconds,renderer,animationSeconds=seconds){
  if(disposed||failure)return 0;const before=updates;timeline=floorTimeline(seconds);
  try{
   if(now-last>=1000/hz-.5){
    const a=find(timeline.current),b=find(timeline.next);let dest,index;
    if(!a){dest=slots.find(s=>s!==b)??slots[0];index=timeline.current;}
    else if(!b&&(timeline.blend>0||updates>10)){dest=slots.find(s=>s!==a);index=timeline.next;}
    else if(timeline.blend>0&&b&&b.stamp<a.stamp){dest=b;index=timeline.next;}
    else {dest=a;index=timeline.current;}
    draw(renderer,dest,index,animationSeconds,now);last=now;
   }
   const a=find(timeline.current),b=find(timeline.next);
   if(a){u.uFloorA.value=a.target.texture;u.uFloorB.value=(b??a).target.texture;u.uFloorBlend.value=b?timeline.blend:0;u.uFloorReady.value=1;displayed=a.index;}
  }catch(e){failure=String(e?.message??e);u.uFloorReady.value=0;console.error('M05 floor update:',e);}
  return updates-before;
 }
 function probe(renderer){const a=find(timeline.current);if(!a)return null;const pixels=new Uint8Array(16*16*4),off=Math.floor(size/2)-8;renderer.readRenderTargetPixels(a.target,off,off,16,16,pixels);let sum=0,signature=2166136261;for(let i=0;i<pixels.length;i++){if(i%4!==3)sum+=pixels[i];signature=Math.imul(signature^pixels[i],16777619)>>>0;}return {sum,signature};}
 return {update,probe,setCohesion(grade,air){u.uGFloorGain.value=grade.floorGain;u.uGSpillGain.value=grade.spillGain;u.uGGlassTint.value.set(.24,.47,.67);if(air?.uAirHorizon?.value)u.uGGlassTint.value.lerp(air.uAirHorizon.value,grade.skyMix);},attachReceivers:models=>grate?.attachReceivers(models),evidence:()=>({shaderIds:FLOOR_SHADER_IDS,currentId:FLOOR_SHADER_IDS[timeline.current],nextId:FLOOR_SHADER_IDS[timeline.next],displayedId:displayed<0?null:FLOOR_SHADER_IDS[displayed],blend:u.uFloorBlend.value,nextReady:Boolean(find(timeline.next)),renderedIds:[...rendered].map(i=>FLOOR_SHADER_IDS[i]),targetSize:size,maxHz:hz,updates,error:failure,ready:!!u.uFloorReady.value,surface:{kind:'flush-optical-glass',...GLASS_FLOOR,additionalGeometry:0,transmission:false},grate:grate?.evidence()??null}),dispose(){if(disposed)return;disposed=true;grate?.dispose();deck.material=original;for(const s of slots)s.target.dispose();for(const m of materials)m.dispose();geometry.dispose();material.dispose();}};
}
