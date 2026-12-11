import * as T from 'three';
import common from '../../Assets/Shaders/Luminary/common.glsl';
import shader34 from '../../Assets/Shaders/Luminary/034.glsl';
import shader37 from '../../Assets/Shaders/Luminary/037.glsl';
import shader263 from '../../Assets/Shaders/Luminary/263.glsl';
import shader736 from '../../Assets/Shaders/Luminary/736.glsl';
import {floorTimeline,FLOOR_SHADER_IDS} from '../../Project/Scenes/m05-visual-policy.mjs';
const sources=[shader34,shader37,shader263,shader736],bpms=[120,114,120,120];
const headers='uniform vec2 uResolution,uStateResolution;uniform float uTime,uQuality,uBpm,uDuration;uniform int uStep;uniform sampler2D uState;\n';
export function createShaderFloor(deck,profile,dynamic){
 const size=profile.floorSize,hz=profile.floorHz;
 const slots=Array.from({length:2},()=>({target:new T.WebGLRenderTarget(size,size,{format:T.RGBAFormat,type:T.UnsignedByteType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,depthBuffer:false,stencilBuffer:false}),index:-1,stamp:-Infinity}));
 const materials=sources.map((s,i)=>new T.ShaderMaterial({uniforms:{uResolution:{value:new T.Vector2(size,size)},uStateResolution:{value:new T.Vector2(1,1)},uTime:{value:0},uQuality:{value:0},uBpm:{value:bpms[i]},uDuration:{value:32},uStep:{value:0},uState:{value:null}},depthTest:false,depthWrite:false,toneMapped:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:headers+common+'\n'+s+'\nvoid main(){mainImage(gl_FragColor,gl_FragCoord.xy);}'}));
 const scene=new T.Scene(),camera=new T.Camera(),geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const pass=new T.Mesh(geometry,materials[0]);pass.frustumCulled=false;scene.add(pass);
 const u={uFloorA:{value:slots[0].target.texture},uFloorB:{value:slots[1].target.texture},uFloorBlend:{value:0},uFloorReady:{value:0}};
 const original=deck.material,material=original.clone();deck.material=material;deck.name='M05 world-planar shader deck';deck.userData.triangleCategory='floor';dynamic.add(deck);
 material.customProgramCacheKey=()=> 'm05-luminary-planar-deck-v1';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec2 vFloorXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvFloorXZ=(modelMatrix*vec4(position,1.)).xz;');
  shader.fragmentShader='uniform sampler2D uFloorA,uFloorB;uniform float uFloorBlend,uFloorReady;varying vec2 vFloorXZ;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
vec2 deckUV=vFloorXZ/39.4+.5;
float deckRadius=length(vFloorXZ);
float deckMask=smoothstep(3.10,3.65,deckRadius)*(1.-smoothstep(19.20,19.68,deckRadius));
float cabinetQuiet=1.-.48*(smoothstep(6.4,7.6,deckRadius)*(1.-smoothstep(9.6,11.1,deckRadius)));
vec3 deckSignal=mix(texture2D(uFloorA,deckUV).rgb,texture2D(uFloorB,deckUV).rgb,uFloorBlend);
deckSignal=pow(clamp(deckSignal,0.,1.),vec3(2.2));
float deckAmount=deckMask*cabinetQuiet*uFloorReady;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.027,.038,.054)+deckSignal*.78,deckAmount*.76);`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=deckSignal*deckAmount*.16;');
 };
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
 return {update,probe,evidence:()=>({shaderIds:FLOOR_SHADER_IDS,currentId:FLOOR_SHADER_IDS[timeline.current],nextId:FLOOR_SHADER_IDS[timeline.next],displayedId:displayed<0?null:FLOOR_SHADER_IDS[displayed],blend:u.uFloorBlend.value,nextReady:Boolean(find(timeline.next)),renderedIds:[...rendered].map(i=>FLOOR_SHADER_IDS[i]),targetSize:size,maxHz:hz,updates,error:failure,ready:!!u.uFloorReady.value}),dispose(){if(disposed)return;disposed=true;deck.material=original;for(const s of slots)s.target.dispose();for(const m of materials)m.dispose();geometry.dispose();material.dispose();}};
}
