// Actual packaged-site browser qualification; no physical headset is inferred.
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('dist'),mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.css':'text/css','.png':'image/png','.webp':'image/webp','.wasm':'application/wasm'};
const server=createServer(async(req,res)=>{try{const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname),f=resolve(root,'.'+(p.endsWith('/')?p+'index.html':p));if(!f.startsWith(root+'/'))throw Error('path');res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream'});res.end(await readFile(f));}catch{if(!res.headersSent)res.writeHead(404);res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser,page;
try{
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 page=await browser.newPage({viewport:{width:1280,height:720}});page.setDefaultTimeout(90000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('page crashed'));page.on('console',m=>{if(m.type()==='error'&&/WebGLProgram|Shader Error|M05 floor update|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text().slice(0,2000));});
 await page.goto('http://127.0.0.1:'+server.address().port+'/?offline=1&roofQA=1&debug=1');
 await page.waitForFunction(()=>window.showroomQA?.state().render.frame>2||window.showroomQA?.state().error);
 const state=()=>page.evaluate(()=>showroomQA.state());const first=await state();
 assert(first.ready,first.error);assert.equal(first.stability.profile.platform,'web');assert(first.stability.profile.compat);assert.equal(first.stability.modelSource,'./assets/showroom-web.glb.gz');assert.equal(first.bindings,16);assert(first.lods.every(l=>l.triangles[0]<=9500),JSON.stringify(first.lods));assert.equal(first.botanical.instances,480);assert.deepEqual(first.texture,[1920,1080]);assert.equal(first.features.signs.count,16);assert.equal(first.features.signs.draws,3);assert.equal(first.features.floor.targetSize,384);assert.deepEqual({kind:first.features.floor.surface.kind,inner:first.features.floor.surface.innerRadius,outer:first.features.floor.surface.outerRadius,extra:first.features.floor.surface.additionalGeometry,transmission:first.features.floor.surface.transmission},{kind:'flush-optical-glass',inner:3.08,outer:10.7,extra:0,transmission:false});const grate=first.features.floor.grate;assert.equal(grate.kind,'raised-radial-cutout');assert.equal(grate.height,.025);assert.equal(grate.triangles,320);assert.equal(grate.draws,1);assert.equal(grate.extraLights,0);assert.equal(grate.extraPasses,0);assert(grate.receiverMeshes>0&&grate.receiverMaterials>0,JSON.stringify(grate));assert.equal(first.features.clouds.banks,3);assert.equal(first.features.clouds.slicesPerBank,5);assert(first.features.clouds.obstacleCount>=25);
 let peak=0;const samples=[];
 const sample=(s,label)=>{assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission,JSON.stringify(s.render));assert(s.render.triangles>0&&s.render.triangles<=300000,label+' '+JSON.stringify(s.render));assert(s.render.webBudget.submitted<=300000);peak=Math.max(peak,s.render.triangles);samples.push({label,triangles:s.render.triangles,budget:s.render.webBudget.submitted,omitted:s.render.webBudget.omitted});};
 sample(first,'spawn');
 const city=await page.evaluate(()=>showroomQA.city());assert.equal(city.modern.style,'contemporary-irregular-grid');assert.equal(city.modern.landmarks,25);assert.equal(city.modern.atlasSize,512);assert(city.modern.blocks>=180);assert(city.modern.streets.segments>=200&&city.modern.streets.triangles<15000);assert.equal(city.modern.streets.draws,3);assert.equal(city.modern.extraReflectionPasses,0);
 for(const [i,target] of [[0,[-90,-12,-95]],[1,[110,-16,-35]],[2,[0,-18,150]],[3,[-150,-15,10]]]){const frame=(await state()).render.frame;await page.evaluate(target=>showroomQA.roofLook([0,14,0],target),target);await page.waitForFunction(n=>showroomQA.state().render.frame>n+1||showroomQA.state().error,frame);sample(await state(),'modern district '+i);}
 await page.evaluate(()=>showroomQA.roofLook([0,1.55,16.25],[0,1.2,0]));console.log('PASS M05 modern city',JSON.stringify({...city.modern,facades:city.modern.facades.map(x=>({id:x.id,windows:x.windows,occupied:x.occupied}))}));
 const shaderSamples=[];
 for(const [time,id] of [[0,34],[300,37],[600,263],[900,736],[1200,34]]){
  await page.evaluate(t=>showroomQA.featureTime(t),time);
  await page.waitForFunction(id=>{const s=showroomQA.state();return s.error||s.features?.floor?.error||(s.features?.floor?.displayedId===id&&s.features.floor.ready);},id);
  const s=await state();assert(s.ready,s.error);assert.equal(s.features.floor.error,null);assert.equal(s.features.floor.displayedId,id);const probe=await page.evaluate(()=>showroomQA.featureProbe());assert(probe?.sum>0,JSON.stringify(probe));shaderSamples.push({time,id,probe});sample(s,'floor '+id);
 }
 assert.equal(new Set(shaderSamples.slice(0,4).map(s=>s.probe.signature)).size,4);
 await page.evaluate(()=>showroomQA.featureTime(294));await page.waitForFunction(()=>{const s=showroomQA.state();return s.error||s.features?.floor?.error||(s.features?.floor?.displayedId===34&&s.features.floor.nextReady&&Math.abs(s.features.floor.blend-.5)<.01);});
 const fade=await state();assert(fade.ready,fade.error);assert.equal(fade.features.floor.error,null);assert(Math.abs(fade.features.floor.blend-.5)<.01);sample(fade,'floor crossfade');
 const rimFrame=(await state()).render.frame;await page.evaluate(()=>showroomQA.roofLook([0,23,15],[0,0,0]));await page.waitForFunction(n=>showroomQA.state().render.frame>n+1||showroomQA.state().error,rimFrame);const overview=await state();sample(overview,'grate and glass overview');assert.equal(overview.render.categoryTriangles.grate,320,JSON.stringify(overview.render));assert(overview.features.floor.grate.grateCompiled>0&&overview.features.floor.grate.receiverCompiled>0);
 await page.evaluate(()=>showroomQA.featureTime(null));console.log('PASS M05 floor sources and crossfade',JSON.stringify({shaderSamples,fade:fade.features.floor}));
 for(const c of first.cabinetLayout){const before=(await state()).render.frame;await page.evaluate(({anchor,position})=>showroomQA.roofLook([anchor[0],1.55,anchor[2]],[position[0],1.25,position[2]]),c);await page.waitForFunction(n=>showroomQA.state().render.frame>n+1||showroomQA.state().error,before);sample(await state(),c.id);}
 for(const p of [[0,0],[10,0],[-10,0],[0,10],[0,-10]]){const before=(await state()).render.frame;await page.evaluate(([x,z])=>showroomQA.roofLook([x,1.55,z],[x,1.55,z-10]),p);await page.waitForFunction(n=>showroomQA.state().render.frame>n+1||showroomQA.state().error,before);sample(await state(),'walk '+p);}
 console.log('PASS M05 illuminated grate',JSON.stringify((await state()).features.floor.grate));assert.deepEqual(errors,[]);console.log('PASS web triangle cap',JSON.stringify({peak,samples}));
}catch(e){if(page)console.error('WEB BUDGET STATE',JSON.stringify(await page.evaluate(()=>window.showroomQA?.state()).catch(()=>null)));throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
