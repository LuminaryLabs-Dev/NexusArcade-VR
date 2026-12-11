import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseM04Stability,desktopPixelRatio,perspectiveViewRay} from '../Project/Scenes/m04-stability.mjs';
import {createSkyData} from '../Project/Scenes/m04-sky-cache.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('balanced default retains M04 features with bounded graphics allocations',()=>{
 const p=parseM04Stability('?platform=quest');assert.equal(p.quality,'balanced');assert(p.sky&&p.skyline&&p.atmosphere);
 assert.equal(p.starFaceSize,512);assert.equal(p.noiseFaceSize,128);assert(!p.skyMipmaps&&p.antialias&&!p.nearSkyline);assert.equal(p.xrScale,1);assert.equal(p.maxWidth,2560);assert.equal(p.maxHeight,1440);assert.equal(p.maxDpr,1.5);assert.equal(p.plantBudget,55000);
 const d=createSkyData(p.starFaceSize,p.noiseFaceSize);assert.equal(d.stars.length,6);assert.equal(d.noise.length,6);
 assert(d.stars.concat(d.noise).reduce((n,f)=>n+f.byteLength,0)<7*1024*1024);
});
test('safe mode overrides conflicting flags; individual switches isolate subsystems',()=>{
 const s=parseM04Stability('?safe=1&quality=high&sky=1&skyline=1&atmosphere=1&debug=1');assert(s.safe&&s.debug);assert(!s.sky&&!s.skyline&&!s.atmosphere&&!s.antialias);assert.equal(s.quality,'low');
 for(const field of ['sky','skyline','atmosphere']){const p=parseM04Stability('?platform=quest&'+field+'=0');assert.equal(p[field],false);for(const other of ['sky','skyline','atmosphere'].filter(x=>x!==field))assert(p[other]);}
});
test('high quality opt-in and bounded overrides',()=>{
 const h=parseM04Stability('?platform=quest&quality=high');assert(h.antialias&&h.nearSkyline&&h.skyMipmaps);assert.equal(h.starFaceSize,1024);
 assert.equal(parseM04Stability('?platform=quest&quality=high&skyQuality=low').starFaceSize,512);assert.equal(parseM04Stability('?platform=quest&quality=low&skyQuality=high').starFaceSize,512);assert.equal(parseM04Stability('?quality=bogus').quality,'balanced');
});
test('desktop resolution respects dimensions and DPR',()=>{
 for(const query of ['', '?safe=1','?quality=high']){const p=parseM04Stability(query);for(const [w,h,d] of [[3840,2160,2],[3440,1440,2],[640,480,1],[1280,720,.75]]){const r=desktopPixelRatio(p,w,h,d);assert(r>0&&r<=d&&r<=p.maxDpr);assert(w*r<=p.maxWidth+1e-8&&h*r<=p.maxHeight+1e-8);}}
 assert(Number.isFinite(desktopPixelRatio(parseM04Stability(),0,NaN,NaN)));
});
test('analytic per-eye rays project to input NDC for asymmetric perspective',()=>{
 for(const eye of [-.21,0,.17])for(const x of [-1,0,.5,1])for(const y of [-1,0,1]){const a=1.4,b=1.8,c=eye,d=.12;const [vx,vy,vz]=perspectiveViewRay(x,y,a,b,c,d);assert.equal(vz,-1);assert(Math.abs((a*vx+c*vz)/-vz-x)<1e-12);assert(Math.abs((b*vy+d*vz)/-vz-y)<1e-12);}
});
test('isolation avoids disabled allocations and preserves game and scene routes',()=>{
 const r=read('Providers/Browser/m04-runtime.mjs'),art=read('Providers/Browser/rooftop-art.mjs'),s=read('Providers/Browser/showroom.mjs');
 assert(r.includes("options.skyline?glb('skyline.glb.gz'"));assert(r.includes("if(!options.sky)throw Error('M04 sky disabled')"));assert(art.includes('if(m04&&m04.skyEnabled)'));assert(art.includes('m04?.skylineEnabled?m04:null'));
 assert(r.includes('mesh.visible=false'));assert(r.includes('m.visible=poses.length>0'));assert(r.includes('if(options.atmosphere&&lights)'));
 assert(s.includes("canvas.addEventListener('webglcontextlost'"));assert(s.includes("markStage('first-render')"));assert(s.includes("markStage('first-frame')"));assert(s.includes('m04Mode?stability.antialias:true'));assert(s.includes('m04Mode?desktopPixelRatio'));assert(s.includes('candidateCabinetRows:layoutRooftop'));assert(s.includes('host.launch(gameId)'));
});
