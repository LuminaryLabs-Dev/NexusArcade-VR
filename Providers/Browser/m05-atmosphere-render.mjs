import * as T from 'three';
import {atmosphereEAt,E_DEPTH,E_DEPTH_ORIGINAL,E_HAZE_WEIGHTS,E_START_SECONDS,phaseName} from '../../Project/Scenes/m05-atmosphere-policy.mjs';
const vec=v=>({value:new T.Vector3(...v)}),scalar=value=>({value});
const initial=atmosphereEAt(E_START_SECONDS);
// Uniform objects are shared by reference. No per-frame material creation or
// replacement texture allocation; all consumers observe the same clock sample.
export function createAtmosphereEUniforms(refined=true){
 const initial=atmosphereEAt(refined?E_START_SECONDS:0,refined);
 return {uAirRefined:scalar(refined?1:0),uAirDay:scalar(initial.daylight),uAirNight:scalar(initial.night),uAirWarm:scalar(initial.warm),uAirStars:scalar(initial.stars),uAirHaze:scalar(initial.hazeStrength),uAirSun:vec(initial.sunDirection),uAirHorizon:vec(initial.horizon),uAirZenith:vec(initial.zenith),uAirGround:vec(initial.ground),uAirSunColor:vec(initial.sunColor),uAirCloudLight:vec(initial.cloudLight),uAirCloudShadow:vec(initial.cloudShadow)};
}
export function updateAtmosphereEUniforms(u,a){
 for(const [key,name] of [['Day','daylight'],['Night','night'],['Warm','warm'],['Stars','stars'],['Haze','hazeStrength']])u['uAir'+key].value=a[name];
 for(const [key,name] of [['Sun','sunDirection'],['Horizon','horizon'],['Zenith','zenith'],['Ground','ground'],['SunColor','sunColor'],['CloudLight','cloudLight'],['CloudShadow','cloudShadow']])u['uAir'+key].value.fromArray(a[name]);
}
export const AIR_DECL='uniform float uAirRefined,uAirDay,uAirNight,uAirWarm,uAirStars,uAirHaze;uniform vec3 uAirSun,uAirHorizon,uAirZenith,uAirGround,uAirSunColor,uAirCloudLight,uAirCloudShadow;';
export const AIR_SKY=`
vec3 airSkyColor(vec3 p){
 p=normalize(p);
 float above=max(0.,p.y),up=pow(above,mix(.60,.46,uAirRefined));
 vec3 c=mix(uAirHorizon,uAirZenith,up);
 c=mix(c,uAirGround,smoothstep(.04,.42,-p.y));
 vec2 sunFlat=normalize(uAirSun.xz+vec2(.00001,0.));
 vec2 dirFlat=normalize(p.xz+vec2(.00001,0.));
 float forward=max(0.,dot(dirFlat,sunFlat));
 float glow=uAirWarm*pow(forward,5.)*(1.-smoothstep(.01,.38,abs(p.y)));
 return c+mix(vec3(.31,.095,.025),vec3(.48,.18,.038),uAirRefined)*glow;
}
`;
export function createAnalyticSkyE(u,textures=null,refined=true){
 const uniforms={...u,t:scalar(0)};if(textures){uniforms.starMap={value:textures.stars};uniforms.noiseMap={value:textures.noise};}
 return new T.ShaderMaterial({name:'M05-05E analytic infinite sky',side:T.FrontSide,depthTest:true,depthWrite:false,depthFunc:T.LessEqualDepth,uniforms,defines:{...(textures?{E_SKY_CUBES:1}:{}),...(refined?{E_REFINED:1}:{})},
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
 float skyNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(airHash(vec3(i,7.)),airHash(vec3(i+vec2(1.,0.),7.)),f.x),mix(airHash(vec3(i+vec2(0.,1.),7.)),airHash(vec3(i+vec2(1.),7.)),f.x),f.y);}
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
  #ifdef E_REFINED
  // Two broad value-noise octaves only in the sky pass. No cloud texture or
  // raymarch, with a gently drifting plane projection and soft lit edges.
  if(p.y>.04&&uAirDay>.035){
   float cycle=t*6.2831853/720.;vec2 drift=vec2(sin(cycle),cos(cycle)-1.)*.42;
   vec2 q=p.xz/max(.12,p.y)*1.40+drift;
   float n=.68*skyNoise(q)+.32*skyNoise(q*2.35+vec2(13.4,5.8));
   float cloudCoverage=smoothstep(.55,.77,n)*smoothstep(.04,.17,p.y)*(1.-smoothstep(.76,1.,p.y));
   float edge=smoothstep(.58,.84,n);
   vec3 cloud=mix(uAirCloudShadow,uAirCloudLight,.58+.42*edge);
   color=mix(color,cloud,cloudCoverage*.82*smoothstep(.035,.22,uAirDay));
  }
  #elif defined(E_SKY_CUBES)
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
 const old=material.onBeforeCompile,key=material.customProgramCacheKey(),directional=Boolean(material.userData.airDirectional),terrain=Boolean(material.userData.airTerrain);
 material.userData.airE=true;
 material.onBeforeCompile=shader=>{
  old.call(material,shader);Object.assign(shader.uniforms,u);
  if(!shader.vertexShader.includes('#include <project_vertex>')||!shader.fragmentShader.includes('#include <opaque_fragment>'))throw Error('M05 E city shader contract');
  shader.vertexShader='varying vec3 vAirView;\n'+(directional?'varying vec3 vAirNormal;\n':'')+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvAirView=mvPosition.xyz;'+(directional?'\nvAirNormal=normalize(mat3(modelMatrix)*normal);':''));
  shader.fragmentShader=(shader.fragmentShader.includes('uniform float uAirDay')?'':AIR_DECL+AIR_SKY)+'\nvarying vec3 vAirView;\n'+(directional?'varying vec3 vAirNormal;\n':'')+shader.fragmentShader.replace('#include <opaque_fragment>',`
float airDistance=length(vAirView);
float airOldFog=(smoothstep(${E_DEPTH_ORIGINAL.near.toFixed(1)},${E_DEPTH_ORIGINAL.middle.toFixed(1)},airDistance)*.11+smoothstep(${E_DEPTH_ORIGINAL.middle.toFixed(1)},${E_DEPTH_ORIGINAL.far.toFixed(1)},airDistance)*.61+smoothstep(${E_DEPTH_ORIGINAL.far.toFixed(1)},${E_DEPTH_ORIGINAL.limit.toFixed(1)},airDistance)*.22)*uAirHaze;
float airNewFog=(smoothstep(${E_DEPTH.near.toFixed(1)},${E_DEPTH.middle.toFixed(1)},airDistance)*${E_HAZE_WEIGHTS[0]}+smoothstep(${E_DEPTH.middle.toFixed(1)},${E_DEPTH.far.toFixed(1)},airDistance)*${E_HAZE_WEIGHTS[1]}+smoothstep(${E_DEPTH.far.toFixed(1)},${E_DEPTH.limit.toFixed(1)},airDistance)*${E_HAZE_WEIGHTS[2]})*uAirHaze;
float airFog=mix(airOldFog,airNewFog,uAirRefined);
vec3 airRay=vec3(dot(viewMatrix[0].xyz,vAirView),dot(viewMatrix[1].xyz,vAirView),dot(viewMatrix[2].xyz,vAirView));
vec3 airTarget=airSkyColor(airRay);
vec3 airNeutral=mix(vec3(.025,.037,.060),vec3(.64,.68,.70),uAirDay);
vec3 airGrade=mix(airTarget,airNeutral,.60*uAirDay);
${directional?'float faceSun=max(0.,dot(normalize(vAirNormal),uAirSun)); outgoingLight*=mix(vec3(1.),vec3(.76)+uAirSunColor*(.54*faceSun),uAirDay*uAirRefined);':''}
${terrain?'airFog=mix(airFog,1.,smoothstep(500.,690.,airDistance)*uAirRefined);':''}
outgoingLight=mix(outgoingLight,mix(airTarget,airGrade,uAirRefined),airFog);
${terrain?'outgoingLight=mix(outgoingLight,airTarget,smoothstep(550.,695.,airDistance)*uAirRefined);':''}
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>key+'|m05-atmosphere-E-v2|'+Number(directional)+'|'+Number(terrain);return material;
}
export function atmosphereEEvidence(a,options){
 return {enabled:true,phase:phaseName(a.seconds),seconds:a.seconds,daylight:a.daylight,night:a.night,hazeStrength:a.hazeStrength,horizon:a.horizon,zenith:a.zenith,sunDirection:a.sunDirection,solarAltitude:a.solarAltitude,depthBands:options.airRefined?E_DEPTH:E_DEPTH_ORIGINAL,refined:options.airRefined,startSeconds:options.airRefined?E_START_SECONDS:0,skyCloudOctaves:options.airRefined&&options.analyticSky?2:0,skyTriangles:options.analyticSky?1:0,compatibilityCubeTextures:options.compat?0:null,skyCubeTextures:options.analyticSky&&options.sky?2:0,extraRenderPasses:0,extraLights:0};
}
