// G browser acceptance: actual matched canvases, not illustrative renders.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const root='validation-renders/M05-05G';
const phases=[['dawn',0],['day',180],['dusk',350],['blue-hour',378],['night',540]];
const views=[{id:'arcade',eye:[0,3.1,15.6],target:[0,1.35,0],limit:220000},{id:'glass-and-grate',eye:[0,23,15],target:[0,0,0],limit:260000},{id:'skyline',eye:[0,13,0],target:[-34,18,-70],limit:220000}];
export async function captureCohesionG(page,base){
 await mkdir(root,{recursive:true});const state=()=>page.evaluate(()=>showroomQA.state()),living=()=>page.evaluate(()=>showroomQA.living()),records=[],sustained=[];
 const waitFrame=async n=>page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+2;},n);
 const check=(s,limit)=>{assert(s.ready,s.error);assert(s.features.floor.ready&&!s.features.floor.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission);assert(s.render.triangles>0&&s.render.triangles<=limit,JSON.stringify(s.render));assert(s.render.webBudget.submitted<=300000);};
 for(const enabled of [false,true]){
  await page.goto(base+'?offline=1&roofQA=1&debug=1&architecture=0'+(enabled?'':'&cohesion=0'));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const first=await state();check(first,260000);assert.equal(first.features.cohesion.enabled,enabled);
  await page.evaluate(()=>{showroomQA.featureTime(0);showroomQA.livingTime(0);});
  await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
  for(const [phase,solar] of phases)for(const view of views){
   const before=(await state()).render.frame;
   await page.evaluate(({eye,target,solar})=>{showroomQA.roofLook(eye,target);showroomQA.atmosphereTime(solar);},{...view,solar});await waitFrame(before);
   const s=await state();check(s,view.limit);const grade=s.features.cohesion;assert.equal(grade.enabled,enabled);assert.equal(grade.extraLights,0);assert.equal(grade.extraPasses,0);
   assert(grade.floorGain>=.78&&grade.floorGain<=1&&grade.spillGain>=.6&&grade.spillGain<=1&&grade.signGain>=.72&&grade.signGain<=1);
   const f=await living();assert.equal(f.cars,36);assert.equal(f.routes.length,11);assert.equal(f.suites,638);
   const mode=enabled?'G':'F',file=mode+'-'+phase+'-'+view.id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});
   assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Missing G canvas');
   records.push({mode,phase,solar,view:view.id,file,triangles:s.render.triangles,submitted:s.render.webBudget.submitted,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,distanceRanked:s.render.webBudget.distanceRanked,grade,sha256:createHash('sha256').update(png).digest('hex')});
  }
 }
 const day=records.find(r=>r.mode==='G'&&r.phase==='day'),night=records.find(r=>r.mode==='G'&&r.phase==='night');assert(day.grade.floorGain<night.grade.floorGain);assert(day.grade.spillGain<night.grade.spillGain);assert(day.grade.signGain>night.grade.signGain);
 assert(records.some(r=>r.mode==='G'&&records.find(f=>f.mode==='F'&&f.phase===r.phase&&f.view===r.view)?.sha256!==r.sha256),'No difference between matched F/G captures');
 // Unfreeze time and sample a warmed, fixed arcade view for 90 seconds.
 const before=(await state()).render.frame;await page.evaluate(()=>{showroomQA.roofLook([0,3.1,15.6],[0,1.35,0]);showroomQA.livingTime(null);showroomQA.atmosphereTime(null);showroomQA.featureTime(null);});await waitFrame(before);
 const warm=await state(),pool=await living();check(warm,260000);
 for(let i=0;i<6;i++){await page.waitForTimeout(15000);const s=await state(),f=await living();check(s,260000);assert.equal(f.cars,pool.cars);assert.equal(f.draws,pool.draws);assert.equal(f.windowTemplateBytes,pool.windowTemplateBytes);assert(s.render.textures<=warm.render.textures+3&&s.render.geometries<=warm.render.geometries+3);assert(s.render.frame>(sustained.at(-1)?.frame??warm.render.frame));sustained.push({seconds:15*(i+1),frame:s.render.frame,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries});}
 const card=r=>'<figure><img src="'+r.file+'"><figcaption>'+r.mode+' · '+r.phase+' · '+r.view+' · '+r.triangles+' triangles</figcaption></figure>';
 await writeFile(join(root,'index.html'),'<!doctype html><meta charset="utf-8"><title>M05-05G final cohesion review</title><style>body{background:#141b22;color:#edf1f5;font:16px system-ui;margin:20px}.row{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}figure{margin:0}img{width:100%;display:block}figcaption{padding:6px}</style><h1>F / G matched browser renders</h1><p>Same cameras and solar clock. F left, G right. Device performance and human visual approval remain separate.</p>'+phases.map(([phase])=>'<h2>'+phase+'</h2><div class="row">'+views.map(v=>['F','G'].map(m=>card(records.find(r=>r.mode===m&&r.phase===phase&&r.view===v.id))).join('')).join('')+'</div>').join(''));
 await writeFile(join(root,'measurements.json'),JSON.stringify({records,sustained,warm:warm.render,headsetQualified:false,visualReview:'pending'},null,2)+'\n');
 console.log('PASS M05-05G browser evidence',JSON.stringify({captures:records.length,peak:Math.max(...records.map(r=>r.triangles)),sustainedSeconds:90,sustained}));
}
