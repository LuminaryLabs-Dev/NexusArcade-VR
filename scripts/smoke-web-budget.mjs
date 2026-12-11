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
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('crash',()=>errors.push('page crashed'));
 await page.goto('http://127.0.0.1:'+server.address().port+'/?offline=1&roofQA=1&debug=1');
 await page.waitForFunction(()=>window.showroomQA?.state().render.frame>2||window.showroomQA?.state().error);
 const state=()=>page.evaluate(()=>showroomQA.state());const first=await state();
 assert(first.ready,first.error);assert.equal(first.stability.profile.platform,'web');assert(first.stability.profile.compat);assert.equal(first.stability.modelSource,'./assets/showroom-web.glb.gz');assert.equal(first.bindings,16);assert(first.lods.every(l=>l.triangles[0]<=9500),JSON.stringify(first.lods));assert.equal(first.botanical.instances,480);assert.deepEqual(first.texture,[1920,1080]);
 let peak=0;const samples=[];
 const sample=(s,label)=>{assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission,JSON.stringify(s.render));assert(s.render.triangles>0&&s.render.triangles<=300000,label+' '+JSON.stringify(s.render));assert(s.render.webBudget.submitted<=300000);peak=Math.max(peak,s.render.triangles);samples.push({label,triangles:s.render.triangles,budget:s.render.webBudget.submitted,omitted:s.render.webBudget.omitted});};
 sample(first,'spawn');
 for(const c of first.cabinetLayout){const before=(await state()).render.frame;await page.evaluate(({anchor,position})=>showroomQA.roofLook([anchor[0],1.55,anchor[2]],[position[0],1.25,position[2]]),c);await page.waitForFunction(n=>showroomQA.state().render.frame>n+1||showroomQA.state().error,before);sample(await state(),c.id);}
 for(const p of [[0,0],[10,0],[-10,0],[0,10],[0,-10]]){const before=(await state()).render.frame;await page.evaluate(([x,z])=>showroomQA.roofLook([x,1.55,z],[x,1.55,z-10]),p);await page.waitForFunction(n=>showroomQA.state().render.frame>n+1||showroomQA.state().error,before);sample(await state(),'walk '+p);}
 assert.deepEqual(errors,[]);console.log('PASS web triangle cap',JSON.stringify({peak,samples}));
}catch(e){if(page)console.error('WEB BUDGET STATE',JSON.stringify(await page.evaluate(()=>window.showroomQA?.state()).catch(()=>null)));throw e;}finally{await browser?.close();await new Promise(r=>server.close(r));}
