import * as T from 'three';
import {atmosphereEAt,E_DEPTH,phaseName} from '../../Project/Scenes/m05-atmosphere-policy.mjs';
const vec=v=>({value:new T.Vector3(...v)}),scalar=value=>({value});
const initial=atmosphereEAt(0);
// Uniform objects are shared by reference. No per-frame material creation or
// replacement texture allocation; all consumers observe the same clock sample.
export function createAtmosphereEUniforms(){
 return {uAirDay:scalar(initial.daylight),uAirNight:scalar(initial.night),uAirWarm:scalar(initial.warm),uAirStars:scalar(initial.stars),uAirHaze:scalar(initial.hazeStrength),uAirSun:vec(initial.sunDirection),uAirHorizon:vec(initial.horizon),uAirZenith:vec(initial.zenith),uAirGround:vec(initial.ground),uAirSunColor:vec(initial.sunColor),uAirCloudLight:vec(initial.cloudLight),uAirCloudShadow:vec(initial.cloudShadow)};
}
export function updateAtmosphereEUniforms(u,a){
 for(const [key,name] of [['Day','daylight'],['Night','night'],['Warm','warm'],['Stars','stars'],['Haze','hazeStrength']])u['uAir'+key].value=a[name];
 for(const [key,name] of [['Sun','sunDirection'],['Horizon','horizon'],['Zenith','zenith'],['Ground','ground'],['SunColor','sunColor'],['CloudLight','cloudLight'],['CloudShadow','cloudShadow']])u['uAir'+key].value.fromArray(a[name]);
}
export const AIR_DECL='uniform float uAirDay,uAirNight,uAirWarm,uAirStars,uAirHaze;uniform vec3 uAirSun,uAirHorizon,uAirZenith,uAirGround,uAirSunColor,uAirCloudLight,uAirCloudShadow;';
export const AIR_SKY=`
vec3 airSkyColor(vec3 p){
 p=normalize(p);
 float above=max(0.,p.y),up=pow(above,.60);
 vec3 c=mix(uAirHorizon,uAirZenith,up);
 c=mix(c,uAirGround,smoothstep(.04,.42,-p.y));
 vec2 sunFlat=normalize(uAirSun.xz+vec2(.00001,0.));
 vec2 dirFlat=normalize(p.xz+vec2(.00001,0.));
 float forward=max(0.,dot(dirFlat,sunFlat));
 float glow=uAirWarm*pow(forward,5.)*(1.-smoothstep(.01,.38,abs(p.y)));
 return c+vec3(.31,.095,.025)*glow;
}
`;
export function createAnalyticSkyE(u,textures=null){
 const uniforms={...u,t:scalar(0)};if(textures){uniforms.starMap={value:textures.stars};uniforms.noiseMap={value:textures.noise};}
 return new T.ShaderMaterial({name:'M05-05E analytic infinite sky',side:T.FrontSide,depthTest:true,depthWrite:false,depthFunc:T.LessEqualDepth,uniforms,defines:textures?{E_SKY_CUBES:1}:{},
 vertexShader:`varying vec3 vAirDir;void main(){
 vec3 ray=vec3(0.,0.,-1.);
 if(projectionMatrix[3][3]<.5)ray=vec3((position.x+projectionMatrix[2][0])/projectionMatrix[0][0],(position.y+projectionMatrix[2][1])/projectionMatrix[1][1],-1.);
 vAirDir=vec3(dot(viewMatrix[0].xyz,ray),dot(viewMatrix[1].xyz,ray),dot(viewMatrix[2].xyz,ray));
 gl_Position=vec4(position.xy,1.,1.);
 }`,
 fragmentShader:AIR_DECL+AIR_SKY+`
 uniform float t;varying vec3 vAirDir;
 #ifdef E_SKY_CUBES
 uniform samplerCube starMap,noiseMap;
 #endif
 float airHash(vec3 q){q=fract(q*.1031);q+=dot(q,q.yxz+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  vec3 p=normalize(vAirDir),color=airSkyColor(p);
  float h=max(p.y,0.),sunVis=smoothstep(-.045,.035,uAirSun.y);
  float sunDot=max(0.,dot(p,uAirSun));
  float disk=smoothstep(.99968,.99988,sunDot)*sunVis;
  float halo=pow(sunDot,96.)*sunVis*.14;
  color+=uAirSunColor*(disk*3.5+halo);
  if(uAirStars>.012&&p.y>.02){
   #ifdef E_SKY_CUBES
   vec3 star=textureCube(starMap,p).rgb;
   color+=star*uAirStars*smoothstep(.025,.30,h)*.75;
   #else
   // In compatibility mode use bounded procedural stars instead of cube maps.
   vec3 q=p*175.,cell=floor(q),local=fract(q)-.5;
   float star=smoothstep(.995,.9998,airHash(cell))*(1.-smoothstep(.08,.27,length(local)));
   color+=vec3(.72,.82,1.)*star*uAirStars*smoothstep(.08,.28,h)*.65;
   #endif
  }
  #ifdef E_SKY_CUBES
  float a=t*.00055;vec3 drift=vec3(cos(a)*p.x-sin(a)*p.z,p.y,sin(a)*p.x+cos(a)*p.z);
  float haze=smoothstep(.61,.85,textureCube(noiseMap,drift).r)*smoothstep(.045,.19,h)*(1.-smoothstep(.40,.85,h));
  color=mix(color,uAirCloudLight,haze*.19);
  #endif
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
}
// Apply distance haze after PBR or basic lighting, before tone mapping. This
// grades opaque city geometry and emissive windows together with the sky.
export function applyCityAtmosphereE(material,u){
 if(!material||material.userData.airE||(!material.isMeshStandardMaterial&&!material.isMeshBasicMaterial))return material;
 const old=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.userData.airE=true;
 material.onBeforeCompile=shader=>{
  old.call(material,shader);Object.assign(shader.uniforms,u);
  if(!shader.vertexShader.includes('#include <project_vertex>')||!shader.fragmentShader.includes('#include <opaque_fragment>'))throw Error('M05 E city shader contract');
  shader.vertexShader='varying vec3 vAirView;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvAirView=mvPosition.xyz;');
  shader.fragmentShader=(shader.fragmentShader.includes('uniform float uAirDay')?'':AIR_DECL+AIR_SKY)+'\nvarying vec3 vAirView;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
float airDistance=length(vAirView);
float airFog=(smoothstep(${E_DEPTH.near.toFixed(1)},${E_DEPTH.middle.toFixed(1)},airDistance)*.11+smoothstep(${E_DEPTH.middle.toFixed(1)},${E_DEPTH.far.toFixed(1)},airDistance)*.61+smoothstep(${E_DEPTH.far.toFixed(1)},${E_DEPTH.limit.toFixed(1)},airDistance)*.22)*uAirHaze;
vec3 airRay=vec3(dot(viewMatrix[0].xyz,vAirView),dot(viewMatrix[1].xyz,vAirView),dot(viewMatrix[2].xyz,vAirView));
outgoingLight=mix(outgoingLight,airSkyColor(airRay),airFog);
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>key+'|m05-atmosphere-E-v1';return material;
}
export function atmosphereEEvidence(a,options){
 return {enabled:true,phase:phaseName(a.seconds),seconds:a.seconds,daylight:a.daylight,night:a.night,hazeStrength:a.hazeStrength,horizon:a.horizon,zenith:a.zenith,sunDirection:a.sunDirection,solarAltitude:a.solarAltitude,depthBands:E_DEPTH,skyTriangles:options.analyticSky?1:0,compatibilityCubeTextures:options.compat?0:null,skyCubeTextures:options.analyticSky&&options.sky?2:0,extraRenderPasses:0,extraLights:0};
}
