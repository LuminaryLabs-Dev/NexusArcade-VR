// Actual F evidence: before/after, sampled moving vehicles in day/night,
 // minute-scale window changes and sustained fixed-pool observation.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='validation-renders/M05-05F';
export async function captureLivingF(page,base,urban){
 await mkdir(root,{recursive:true});const records=[],state=()=>page.evaluate(()=>showroomQA.state()),read=()=>page.evaluate(()=>showroomQA.living());
 const load=async enabled=>{
  await page.goto(base+'?offline=1&roofQA=1&debug=1&architecture=0&cohesion=0'+(enabled?'':'&living=0'));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);assert(s.m04.atmosphereE?.refined);const c=await page.evaluate(()=>showroomQA.city());assert.equal(c.modern.blocks,urban.totalBuildings);assert.equal(c.modern.urbanD.network.edges,478);assert.equal(Boolean(c.modern.livingF),enabled);
  await page.evaluate(()=>showroomQA.featureTime(0));await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
  return c.modern.livingF;
 };
 const capture=async(mode,phase,seconds,view)=>{
  const frame=(await state()).render.frame;await page.evaluate(({eye,target,seconds,solar})=>{showroomQA.roofLook(eye,target);showroomQA.atmosphereTime(solar);showroomQA.livingTime(seconds);},{...view,seconds,solar:phase==='day'?108:540});
  await page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+2;},frame);
  const s=await state();assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission);assert(s.render.triangles>0&&s.render.triangles<=220000);assert(s.render.webBudget.submitted<=300000);
  const f=await read();if(mode==='F'){assert.equal(f.time,seconds);assert(f.cars===36&&f.routes.length===11&&f.suites===638&&f.triangles<=5500);assert(phase==='day'?f.lightGain<.06:f.lightGain>.95);}
  const file=mode+'-'+phase+'-'+view.id+'-'+seconds+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});
  assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty F capture');records.push({mode,phase,seconds,view:view.id,file,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,living:f,sha256:createHash('sha256').update(png).digest('hex')});
 };
 // First discover a real route, then use its location for matched views.
 const f=await load(true),route=f.routes[0],[x,z]=route.center;
 const street={id:'traffic-loop',eye:[x-20,53,z+38],target:[x,-18,z]},skyline={id:'skyline',eye:[0,13,0],target:[-34,18,-70]},arcade={id:'arcade',eye:[0,3.1,15.6],target:[0,1.35,0]};
 await load(false);for(const phase of ['day','night'])for(const view of [street,skyline,arcade])await capture('E2',phase,0,view);
 await load(true);
 for(const phase of ['day','night']){
  for(const t of [0,2,4,6])await capture('F',phase,t,street);
  await capture('F',phase,0,skyline);await capture('F',phase,0,arcade);
 }
 await capture('F','night',360,skyline);await capture('F','night',720,skyline);
 const frame0=records.find(r=>r.mode==='F'&&r.phase==='day'&&r.view===street.id&&r.seconds===0),frame6=records.find(r=>r.mode==='F'&&r.phase==='day'&&r.view===street.id&&r.seconds===6);
 assert.notDeepEqual(frame0.living.poses,frame6.living.poses);assert.notEqual(frame0.sha256,frame6.sha256);
 const old=records.find(r=>r.mode==='F'&&r.phase==='night'&&r.view==='skyline'&&r.seconds===0),later=records.find(r=>r.seconds===720);
 assert.notDeepEqual(old.living.windowKeys,later.living.windowKeys);assert(later.living.windowChanges>old.living.windowChanges);
 // Observe the actual renderer for a sustained 60-second interval after
 // warming all resources at this fixed view. Track object/resource counts,
 // not a claim of GPU frame-time or device memory.
 await page.evaluate(()=>{showroomQA.livingTime(null);showroomQA.atmosphereTime(540);});
 const before=(await state()).render.frame;await page.waitForFunction(n=>showroomQA.state().render.frame>n+2,before);
 const warm=await state(),snap0=await read(),sustained=[];
 for(let i=0;i<6;i++){await page.waitForTimeout(10000);const s=await state(),r=await read();assert(s.ready&&!s.error);assert(s.render.triangles<=300000&&s.render.webBudget?.ok);assert.equal(r.cars,snap0.cars);assert.equal(r.draws,snap0.draws);assert.equal(r.windowTemplateBytes,snap0.windowTemplateBytes);assert(s.render.textures<=warm.render.textures+3&&s.render.geometries<=warm.render.geometries+3);sustained.push({frame:s.render.frame,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,time:r.time,updates:r.updates});}
 assert(sustained.at(-1).frame>warm.render.frame);
 await page.evaluate(()=>{showroomQA.atmosphereTime(null);showroomQA.featureTime(null);});
 const card=r=>'<figure><img src="'+r.file+'"><figcaption>'+r.mode+' · '+r.phase+' · '+r.view+' · '+r.seconds+'s · '+r.triangles+' tris</figcaption></figure>';
 await writeFile(join(root,'index.html'),'<!doctype html><meta charset="utf-8"><title>M05-05F living city evidence</title><style>body{background:#141b22;color:#edf1f5;font:16px system-ui;margin:20px}section{margin:24px 0}.row{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}figure{margin:0}img{width:100%;display:block}figcaption{padding:6px;font-size:13px}</style><h1>M05-05F actual moving city frames</h1><p>Matched E2/F cameras; four sampled time steps of traffic at day and night, plus night occupancy progression and sustained runtime receipts.</p>'+['day','night'].map(p=>'<section><h2>'+p+'</h2><div class="row">'+records.filter(r=>r.phase===p).map(card).join('')+'</div></section>').join(''));
 await writeFile(join(root,'measurements.json'),JSON.stringify({records,sustained,warm:{frame:warm.render.frame,textures:warm.render.textures,geometries:warm.render.geometries}},null,2)+'\n');
 console.log('PASS M05-05F living city gallery',JSON.stringify({captures:records.length,peak:Math.max(...records.map(r=>r.triangles)),windowChanges:later.living.windowChanges,windowUploads:later.living.windowUploads,observedSeconds:60,sustained}));
}
