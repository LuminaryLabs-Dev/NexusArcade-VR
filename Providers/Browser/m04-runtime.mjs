import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import manifest from '../../Assets/ProductionSource/M04/asset-manifest.json';
import {createSkyData} from '../../Project/Scenes/m04-sky-cache.mjs';
import {parseM04Stability} from '../../Project/Scenes/m04-stability.mjs';
import {createAtmosphereClock,createHorrorEntry,horrorGameUrl} from '../../Project/Scenes/m04-policy.mjs';
import {atmosphereEAt,E_START_SECONDS} from '../../Project/Scenes/m05-atmosphere-policy.mjs';
import {createAtmosphereEUniforms,updateAtmosphereEUniforms,createAnalyticSkyE,atmosphereEEvidence} from './m05-atmosphere-render.mjs';
const root='./assets/m04/';
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
async function bytes(file,signal){const r=await fetch(root+file,{signal});if(!r.ok)throw Error('M04 asset HTTP '+r.status+' '+file);const b=await r.arrayBuffer(),m=manifest.files[file];if(!m||b.byteLength!==m.bytes||await digest(b)!==m.sha256)throw Error('M04 asset integrity '+file);return b;}
async function glb(file,signal){const b=await bytes(file,signal),data=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();return (await new GLTFLoader().parseAsync(data,'')).scene;}
// Allocate only when the infinite sky is enabled; do not retain raw face arrays.
function proceduralTextures(options){
 const data=createSkyData(options.starFaceSize,options.noiseFaceSize);
 const cube=(faces,size)=>{const images=faces.map(pixels=>{const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const ctx=canvas.getContext('2d');if(!ctx)throw Error('M04 procedural cube canvas unavailable');ctx.putImageData(new ImageData(pixels,size,size),0,0);return canvas;});const t=new T.CubeTexture(images);t.colorSpace=T.NoColorSpace;t.minFilter=options.skyMipmaps?T.LinearMipmapLinearFilter:T.LinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=options.skyMipmaps;t.needsUpdate=true;return t;};
 return {stars:cube(data.stars,options.starFaceSize),noise:cube(data.noise,options.noiseFaceSize)};
}
export async function loadM04(options=parseM04Stability(),stage=()=>{}){
 const c=new AbortController(),timer=setTimeout(()=>c.abort(),25000);
 try{const [elevator,skyline]=await Promise.all([glb('elevator.glb.gz',c.signal),options.skyline?glb('skyline.glb.gz',c.signal):Promise.resolve(null)]);return createM04(elevator,skyline,options,stage);}finally{c.abort();clearTimeout(timer);}
}
export function atmosphereMaterial(textures){return new T.ShaderMaterial({side:T.FrontSide,depthTest:true,depthWrite:false,depthFunc:T.LessEqualDepth,uniforms:{t:{value:0},sun:{value:new T.Vector3(1,0,0)},day:{value:0},night:{value:1},twilight:{value:0},stars:{value:1},starMap:{value:textures.stars},noiseMap:{value:textures.noise}},vertexShader:`varying vec3 dir;void main(){vec3 viewRay=vec3(0.,0.,-1.);if(projectionMatrix[3][3]<0.5){viewRay=vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);}dir=vec3(dot(viewMatrix[0].xyz,viewRay),dot(viewMatrix[1].xyz,viewRay),dot(viewMatrix[2].xyz,viewRay));gl_Position=vec4(position.xy,1.,1.);}`,fragmentShader:`
uniform float t,day,night,twilight,stars;uniform vec3 sun;uniform samplerCube starMap,noiseMap;varying vec3 dir;
void main(){vec3 p=normalize(dir);float h=max(0.,p.y),up=pow(h,.58),glow=max(0.,dot(p,normalize(vec3(sun.x,.015,sun.z+.00001))));float warm=(1.-smoothstep(0.,.40,abs(sun.y)))*(1.-smoothstep(.0,.42,h));
vec3 daytime=mix(vec3(.48,.66,.88),vec3(.055,.26,.62),up);daytime=mix(daytime,vec3(.95,.27,.09),warm*pow(glow,4.)*.75);
vec3 dark=mix(vec3(.029,.026,.043),vec3(.002,.004,.012),up);vec3 star=textureCube(starMap,p).rgb;vec3 galactic=textureCube(noiseMap,p).rgb;
vec3 color=mix(dark,daytime,day)+star*stars*mix(.08,1.,smoothstep(0.,.24,h));color+=vec3(.045,.053,.085)*galactic.g*stars*smoothstep(.03,.35,h);color+=vec3(.48,.105,.02)*warm*(.15+.55*pow(glow,8.))*(1.-night);
float disk=smoothstep(.9995,.99988,dot(p,sun))*smoothstep(-.04,.03,sun.y);float aureole=pow(max(dot(p,sun),0.),180.)*day;color+=vec3(1.,.76,.45)*(disk*5.+aureole*.16);
float a=t*.0007;float ca=cos(a),sa=sin(a);vec3 drift=vec3(ca*p.x-sa*p.z,p.y,sa*p.x+ca*p.z);float cloud=smoothstep(.56,.81,textureCube(noiseMap,drift).r)*smoothstep(.02,.16,h)*(1.-smoothstep(.44,.9,h));color=mix(color,mix(vec3(.018,.022,.04),vec3(.78,.8,.84),day),cloud*.34);gl_FragColor=vec4(color,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});}
function createM04(elevator,skyline,options,stage){
 const e=manifest.elevator,at=e.worldPosition;const [ex,,ez]=at;
 const entry=createHorrorEntry({minX:ex+e.triggerLocal.minX,maxX:ex+e.triggerLocal.maxX,minZ:ez+e.triggerLocal.minZ,maxZ:ez+e.triggerLocal.maxZ});
 const clock=createAtmosphereClock(),cityMaterials=new Map(),batches=[],air=options.atmosphereE?createAtmosphereEUniforms(options.airRefined):null;let skyMaterial=null,latest=null,launching=false,proofTime=null,skyTextures=null;
 const prototypes=new Map();if(skyline){skyline.updateMatrixWorld(true);
 skyline.traverse(o=>{if(!o.isMesh)return;const m=/^(B\d\d)_LOD([01])__/.exec(o.name);if(!m)throw Error('Unexpected M04 skyline mesh '+o.name);const pair=prototypes.get(m[1])??[[],[]];const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();pair[+m[2]].push({geometry:g,material:o.material});prototypes.set(m[1],pair);});
 if(prototypes.size!==8||[...prototypes.values()].some(p=>!p[0].length||!p[1].length))throw Error('Incomplete M04 skyline LODs');}
 const addCityMaterials=parent=>parent.traverse(o=>{if(!o.isMesh)return;for(const m of [o.material].flat()){if(!m?.color)continue;const lamp=/windows and lights|avenue markers|street markers/i.test(o.name)||m.name==='WarmWindow';const prev=cityMaterials.get(m);if(prev){prev.lamp ||= lamp;continue;}cityMaterials.set(m,{color:m.color.clone(),emission:m.emissiveIntensity??0,lamp});}});
 function mountSkyline(parent,sites,dynamic){
  // Only replace reserved lots selected by the existing city generator.
  for(const [id,pair] of prototypes){const selected=sites.filter(s=>s.type===id);if(!selected.length)continue;
   const bounds=new T.Box3().makeEmpty();for(const m of pair[0])bounds.union(m.geometry.boundingBox);const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   if(Math.min(size.x,size.y,size.z)<=0)throw Error('Empty M04 building '+id);
   const poses=selected.map(s=>{const mat=new T.Matrix4(),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),s.rot),scale=new T.Vector3(s.w/size.x,s.h/size.y,s.d/size.z);const local=new T.Vector3(-center.x*scale.x,-bounds.min.y*scale.y,-center.z*scale.z).applyQuaternion(q);return {site:s,matrix:mat.compose(new T.Vector3(s.x,s.y,s.z).add(local),q,scale),level:1};});
   const levels=pair.map((items,tier)=>items.map(({geometry,material})=>{const mesh=new T.InstancedMesh(geometry,material,poses.length);mesh.name=id+'_M04_LOD'+tier;mesh.count=0;mesh.visible=false;mesh.frustumCulled=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(mesh);dynamic.add(mesh);return mesh;}));
   batches.push({poses,levels,dirty:true});
  }addCityMaterials(parent);
 }
 function skylineUpdate(view){if(!view)return;const eye=view.getWorldPosition(new T.Vector3());for(const b of batches){for(const p of b.poses){const d=Math.hypot(eye.x-p.site.x,eye.z-p.site.z);const next=options.nearSkyline?(p.level===0?(d>145?1:0):(d<125?0:1)):1;if(next!==p.level){p.level=next;b.dirty=true;}}if(!b.dirty)continue;for(let t=0;t<2;t++){const poses=b.poses.filter(p=>p.level===t);for(const m of b.levels[t]){m.count=poses.length;m.visible=poses.length>0;poses.forEach((p,i)=>m.setMatrixAt(i,p.matrix));m.instanceMatrix.needsUpdate=true;if(m.visible)m.computeBoundingSphere();}}b.dirty=false;}}
 function mountElevator(parent,addBounds,dynamic){elevator.position.fromArray(at);parent.add(elevator);elevator.updateMatrixWorld(true);elevator.traverse(o=>{if(o.isMesh)dynamic.add(o);});for(const [id,b] of Object.entries(e.collision)){addBounds('M04-elevator-'+id,b.min.map((v,i)=>v+at[i]),b.max.map((v,i)=>v+at[i]));}}
 function update(t,view,lights){const sampled=clock.sample(options.atmosphere||options.atmosphereE?t:0);const a=latest=air?atmosphereEAt(proofTime??sampled.seconds+(options.airRefined?E_START_SECONDS:0),options.airRefined):sampled;
  if(air){
   updateAtmosphereEUniforms(air,a);
   if(skyMaterial?.uniforms.t)skyMaterial.uniforms.t.value=a.seconds;
   if(lights){const {hemi,sun,local}=lights;hemi.intensity=a.hemisphere;hemi.color.setRGB(...a.ambient);if(a.groundBounce)hemi.groundColor.setRGB(...a.groundBounce);sun.intensity=a.sunIntensity;sun.position.fromArray(a.sunDirection).multiplyScalar(32);sun.color.setRGB(...a.sunColor);for(const l of local)l.intensity=a.rooftopLightIntensity;}
   for(const [m,b] of cityMaterials){
    const gain=b.lamp?.38+.82*a.night:m.isMeshBasicMaterial?(options.airRefined?.24+.76*a.daylight+.10*a.twilight:.32+.68*a.daylight):1;
    m.color.copy(b.color).multiplyScalar(gain);
    if(m.emissive&&!m.userData.facadeC)m.emissiveIntensity=b.emission*a.windowIntensity/.28;
   }
   skylineUpdate(view);return;
  }
  if(skyMaterial){const u=skyMaterial.uniforms;u.t.value=options.atmosphere?t*.001:0;u.sun.value.fromArray(a.sunDirection);u.day.value=a.daylight;u.night.value=a.night;u.twilight.value=a.twilight;u.stars.value=a.stars;}
  if(options.atmosphere&&lights){const {hemi,sun,local}=lights;hemi.intensity=a.hemisphere;hemi.color.setRGB(.23+.43*a.daylight,.35+.39*a.daylight,.57+.38*a.daylight);sun.intensity=a.sunIntensity;sun.position.fromArray(a.sunDirection).multiplyScalar(32);sun.color.setRGB(1,.46+.48*a.direct,.23+.65*a.direct);for(const l of local)l.intensity=a.rooftopLightIntensity;}
  if(options.atmosphere)for(const [m,b] of cityMaterials){m.color.copy(b.color).multiplyScalar(b.lamp?.75+.65*a.night:.22+.78*a.daylight);if(m.emissive&&!m.userData.facadeC)m.emissiveIntensity=b.emission?b.emission*a.windowIntensity/.28:0;}
  skylineUpdate(view);
 }
 async function launch(session){if(launching)return;launching=true;const fade=document.createElement('div');fade.setAttribute('aria-hidden','true');Object.assign(fade.style,{position:'fixed',inset:'0',zIndex:'2147483647',background:'#000',opacity:'0',pointerEvents:'all',transition:'opacity 350ms ease'});document.body.append(fade);requestAnimationFrame(()=>{fade.style.opacity='1';});if(session){try{await session.end();}catch{}}await new Promise(r=>setTimeout(r,380));location.assign(horrorGameUrl);}
 return {daylight:()=>options.atmosphere||air?(latest?.daylight??.5):.62,airUniforms:()=>air,atmosphereE:()=>air?atmosphereEEvidence(latest??atmosphereEAt(options.airRefined?E_START_SECONDS:0,options.airRefined),options):null,setAtmosphereTime:value=>{if(value!==null&&(!Number.isFinite(value)||value<0))throw Error('Invalid atmosphere proof time');proofTime=value;},skyEnabled:options.sky||options.analyticSky,skylineEnabled:options.skyline,mountElevator,mountSkyline,addCityMaterials,update,entry,launch,sky(){if(options.analyticSky){if(!skyMaterial){stage('sky-cache');skyTextures=options.sky?proceduralTextures(options):null;skyMaterial=createAnalyticSkyE(air,skyTextures,options.airRefined);stage('sky-cache-ready');}return skyMaterial;}if(!options.sky)throw Error('M04 sky disabled');if(!skyMaterial){stage('sky-cache');skyTextures=proceduralTextures(options);skyMaterial=atmosphereMaterial(skyTextures);stage('sky-cache-ready');}return skyMaterial;},dispose(){skyMaterial?.dispose();skyTextures?.stars.dispose();skyTextures?.noise.dispose();},evidence(){return {stability:options,atmosphere:latest,atmosphereE:air?atmosphereEEvidence(latest??atmosphereEAt(options.airRefined?E_START_SECONDS:0,options.airRefined),options):null,skylinePlacements:batches.reduce((n,b)=>n+b.poses.length,0),skylineTiers:batches.flatMap(b=>b.poses.map(p=>p.level)),elevatorBounds:e.collision,launching};}};
}
