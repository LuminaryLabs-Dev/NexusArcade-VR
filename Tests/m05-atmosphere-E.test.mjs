import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atmosphereEAt,depthHazeE,depthBand,phaseName,ATMOSPHERE_E_VIEWS,E_DEPTH,E_START_SECONDS,atmosphereEOriginalAt} from '../Project/Scenes/m05-atmosphere-policy.mjs';
import {parseM04Stability} from '../Project/Scenes/m04-stability.mjs';
import {bakeCloudObstacles} from '../Project/Scenes/m05-visual-policy.mjs';
import {terrainHeightE,terrainToneE,terrainMeshE,TERRAIN_E_AXIS} from '../Project/Scenes/m05-terrain-refinement.mjs';
const close=(a,b,eps=1e-8)=>Math.abs(a-b)<eps;
test('E keeps 720s M04 clock and five natural phase samples with continuous color/light values',()=>{
 assert.deepEqual(atmosphereEAt(0),atmosphereEAt(720));assert.deepEqual(atmosphereEAt(-180),atmosphereEAt(540));
 const day=atmosphereEAt(180),night=atmosphereEAt(540),blue=atmosphereEAt(378),sunset=atmosphereEAt(350);
 assert.equal(day.daylight,1);assert.equal(night.daylight,0);assert(night.windowIntensity>day.windowIntensity);assert(night.rooftopLightIntensity>day.rooftopLightIntensity);assert(day.sunIntensity>sunset.sunIntensity&&sunset.sunIntensity>=0);assert(blue.daylight>night.daylight&&blue.daylight<day.daylight);
 assert.deepEqual(ATMOSPHERE_E_VIEWS.map(([name,s])=>phaseName(s)),ATMOSPHERE_E_VIEWS.map(([name])=>name));
 for(let i=0;i<7200;i++){
  const a=atmosphereEAt(i/10),b=atmosphereEAt((i+1)/10);
  for(const key of ['daylight','night','warm','stars','hazeStrength'])assert(a[key]>=0&&a[key]<=1&&Math.abs(a[key]-b[key])<.02,key);
  for(const key of ['horizon','zenith','ground','sunColor','ambient','cloudLight','cloudShadow'])for(let k=0;k<3;k++)assert(Number.isFinite(a[key][k])&&a[key][k]>=0&&a[key][k]<=1&&Math.abs(a[key][k]-b[key][k])<.02,key);
  assert(close(Math.hypot(...a.sunDirection),1));
 }
});
test('three depth bands smoothly attenuate foreground and separate middle and horizon without opaque fog',()=>{
 assert.deepEqual([20,160,500].map(depthBand),['foreground','middle','far']);
 for(const day of [0,.25,.5,1]){
  let last=0;for(let d=0;d<=600;d++){const h=depthHazeE(d,day);assert(h>=last-1e-10&&h<=.74);last=h;}
  assert.equal(depthHazeE(E_DEPTH.near,day),0);assert(depthHazeE(100,day)<.10);assert(depthHazeE(355,day)>.28&&depthHazeE(355,day)<.33);assert(depthHazeE(320,day)<.32);
 }
});
test('compatibility analytic sky uses no cube allocations while Quest retains prior resolution and safe isolation',()=>{
 const web=parseM04Stability(),quest=parseM04Stability('?platform=quest'),safe=parseM04Stability('?safe=1');
 assert(web.compat&&web.analyticSky&&web.atmosphereE&&!web.sky&&!web.skyline&&web.xrScale===1);
 assert(quest.analyticSky&&quest.atmosphereE&&quest.sky&&quest.skyline&&quest.xrScale===1);
 assert(!safe.atmosphereE&&!safe.analyticSky);assert(!parseM04Stability('?atmosphereE=0').analyticSky);assert(!parseM04Stability('?atmosphere=0').atmosphereE);assert(!parseM04Stability('?city=legacy').atmosphereE);assert(!parseM04Stability('?sky=0').analyticSky);
});
test('enhanced cloud obstacle range retains tall building heights with bounded texture dimensions',()=>{
 const box={min:[-8,-24,-8],max:[8,82,8]},m=bakeCloudObstacles([box],64,64,[-48,96]),i=4*(32*64+32);
 assert.equal(m.rgba[i+1],255);assert(Math.abs(m.heightMin+m.rgba[i]/255*m.heightSpan-82)<.6);
 assert.equal(m.heightMin,-48);assert.equal(m.heightSpan,144);assert.equal(m.rgba.length,64*64*4);
 const legacy=bakeCloudObstacles([{min:[-8,-20,-8],max:[8,15,8]}],64,64);assert.equal(legacy.heightSpan,112);assert(Math.abs(legacy.rgba[i]/255*112-48-15)<.6);
});
test('E uses the same shared uniforms for sky, post-lighting city fog, reflection and clouds; no extra render pass',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),r=read('Providers/Browser/m05-atmosphere-render.mjs'),runtime=read('Providers/Browser/m04-runtime.mjs'),basin=read('Providers/Browser/skyline-basin.mjs'),facade=read('Providers/Browser/m05-facade-render.mjs'),cloud=read('Providers/Browser/m05-clouds.mjs'),show=read('Providers/Browser/showroom.mjs');
 assert(r.includes('outgoingLight=mix(outgoingLight,mix(airTarget,airGrade,uAirRefined),airFog)')&&r.includes('gl_Position=vec4(position.xy,1.,1.)'));
 assert(!/new T\.(WebGLRenderTarget|PointLight|SpotLight|CubeCamera)/.test(r));
 assert(runtime.includes('options.sky?proceduralTextures(options):null')&&runtime.includes('updateAtmosphereEUniforms(air,a)'));
 assert(basin.includes('applyCityAtmosphereE(m,air)')&&facade.includes('airSkyColor(facadeWorldRay)')&&cloud.includes('uAirCloudLight'));
 assert(show.includes('window.showroomQA.atmosphereTime')&&show.includes('m04?.airUniforms?.()??null'));
});

test('E2 begins in clear morning, balances warm sun and preserves normalized tilted solar path',()=>{
 const morning=atmosphereEAt(E_START_SECONDS),day=atmosphereEAt(180),old=atmosphereEOriginalAt(180);
 assert(morning.daylight>.98&&morning.sunIntensity>2.5);assert(day.sunDirection[1]===.8&&day.sunDirection[2]===-.6);
 assert(day.zenith[2]/day.zenith[0]>12);assert(day.horizon[2]>day.horizon[0]*2);assert(day.sunColor[0]>day.sunColor[1]&&day.sunColor[1]>day.sunColor[2]);
 assert(day.sunIntensity>old.sunIntensity);assert(depthHazeE(320,1)<.32);assert(parseM04Stability().airRefined);assert(!parseM04Stability('?airgrade=original').airRefined);assert(parseM04Stability('?airgrade=original').atmosphereE);
});

test('E2 outer terrain expands and grades the basin without changing the city ground datum',()=>{
 const groundY=z=>-24+Math.min(0,z+26)*.045-Math.max(0,z-110)*.036;
 const m=terrainMeshE(groundY),axis=TERRAIN_E_AXIS;assert.equal(m.extent,690);assert.equal(m.triangles,2*(axis.length-1)**2);assert(m.triangles<2000);assert(m.p.length===m.c.length&&m.p.every(Number.isFinite)&&m.c.every(v=>v>=0&&v<=1));
 // The city sits within radius 365. All neighboring mesh vertices that can
 // interpolate the city terrain remain in the invariant radius 450.
 for(let x=-365;x<=365;x+=5)for(let z=-365;z<=365;z+=5){if(Math.hypot(x,z)>365)continue;assert(close(terrainHeightE(x,z,groundY),groundY(z)));
  const j=axis.findIndex(t=>t>=x),k=axis.findIndex(t=>t>=z);for(const a of [axis[j-1],axis[j]])for(const b of [axis[k-1],axis[k]])assert(Math.hypot(a,b)<=450,'outer grading could affect urban foundation');
 }
 for(const z of [-690,-550,-400,0,400,550,690])assert(terrainToneE(600,z).every(v=>v>=0&&v<=1));
 assert(!close(terrainHeightE(650,0,groundY),groundY(0)));
});

test('E2 sky uses non-reserved GLSL identifiers',()=>{const s=readFileSync(new URL('../Providers/Browser/m05-atmosphere-render.mjs',import.meta.url),'utf8');assert(!/\bfloat\s+patch\b/.test(s));assert(s.includes('float cloudCoverage='));});
