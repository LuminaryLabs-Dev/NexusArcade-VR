// Actual matched renderer evidence for the D city, E1 grade and E2 refinement.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {ATMOSPHERE_E_VIEWS} from '../Project/Scenes/m05-atmosphere-policy.mjs';
const root='validation-renders/M05-05E';
const views=[
 {id:'skyline',eye:[0,13,0],target:[-34,18,-70]},
 {id:'horizon',eye:[0,19,0],target:[100,-8,-200]},
 {id:'arcade',eye:[0,3.1,15.6],target:[0,1.35,0]}
];
export async function captureAtmosphereE(page,base,urban){
 await mkdir(root,{recursive:true});const records=[],state=()=>page.evaluate(()=>showroomQA.state());
 const load=async mode=>{
  const suffix=mode==='D'?'&atmosphereE=0':mode==='E1'?'&airgrade=original':'';
  await page.goto(base+'?offline=1&roofQA=1&debug=1&living=0'+suffix);
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);assert.equal(Boolean(s.m04.atmosphereE),mode!=='D');if(mode!=='D')assert.equal(s.m04.atmosphereE.refined,mode==='E2');
  const c=await page.evaluate(()=>showroomQA.city());assert.equal(c.modern.blocks,urban.totalBuildings);assert.equal(c.modern.urbanD.network.edges,urban.network.edges);assert.equal(c.modern.massing.heroCount,12);assert.equal(c.modern.roofKit.assetFamilies,16);assert.equal(c.modern.facadePass.families.length,8);
  await page.evaluate(()=>showroomQA.featureTime(0));
  await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
 };
 const capture=async(mode,phase,seconds,view)=>{
  const frame=(await state()).render.frame;
  await page.evaluate(({eye,target,seconds})=>{showroomQA.roofLook(eye,target);showroomQA.atmosphereTime(seconds);},{...view,seconds});
  await page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+2;},frame);
  const s=await state();assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission);assert(s.render.triangles>0&&s.render.triangles<=220000);assert(s.render.webBudget.submitted<=300000);
  if(mode!=='D'){const a=s.m04.atmosphereE;assert.equal(a.phase,phase);assert.equal(a.seconds,seconds);assert.equal(a.refined,mode==='E2');assert.equal(a.skyCubeTextures,0);assert.equal(a.skyTriangles,1);assert.equal(a.extraRenderPasses,0);}
  const file=mode+'-'+phase+'-'+view.id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});
  assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty atmosphere screenshot');
  records.push({mode,phase,seconds,view:view.id,file,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,air:s.m04.atmosphereE??null,sha256:createHash('sha256').update(png).digest('hex')});
 };
 // D's static atmosphere is captured once. Both E grades use identical
 // five-phase timings and cameras, so the palette refinement is reviewable.
 await load('D');for(const view of views)await capture('D','day',180,view);
 for(const mode of ['E1','E2']){await load(mode);for(const [phase,seconds] of ATMOSPHERE_E_VIEWS)for(const view of views)await capture(mode,phase,seconds,view);}
 for(const view of views){const samples=records.filter(r=>r.mode==='E2'&&r.view===view.id);assert.equal(new Set(samples.map(r=>r.sha256)).size,5);}
 await page.evaluate(()=>{showroomQA.atmosphereTime(null);showroomQA.featureTime(null);});
 const row=(phase,view,mode)=>{const r=records.find(r=>r.phase===phase&&r.view===view&&r.mode===mode);assert(r);return '<figure><img src="'+r.file+'"><figcaption>'+mode+' · '+phase+' · '+r.triangles+' triangles · '+r.calls+' draws</figcaption></figure>';};
 const html='<!doctype html><meta charset="utf-8"><title>M05-05E refined atmosphere evidence</title><style>body{background:#111921;color:#edf1f5;font:16px system-ui;margin:20px}section{margin:24px 0}section div{display:flex;gap:12px}figure{flex:1;min-width:0;margin:0}img{width:100%;display:block}figcaption{padding:7px;font-size:13px}</style><h1>M05-05E — clear morning and atmospheric depth</h1><p>Actual matched Chromium captures on the same expanded D city. D is static; E1 is the original atmosphere grade, E2 is the refinement.</p>'+views.map(v=>'<section><h2>'+v.id+'</h2><div>'+row('day',v.id,'D')+row('day',v.id,'E1')+row('day',v.id,'E2')+'</div>'+ATMOSPHERE_E_VIEWS.filter(([p])=>p!=='day').map(([p])=>'<div>'+row(p,v.id,'E1')+row(p,v.id,'E2')+'</div>').join('')+'</section>').join('');
 await writeFile(join(root,'index.html'),html);await writeFile(join(root,'measurements.json'),JSON.stringify({urban,records},null,2)+'\n');
 const stats=mode=>{const s=records.filter(r=>r.mode===mode);return {peak:Math.max(...s.map(r=>r.triangles)),maxCalls:Math.max(...s.map(r=>r.calls)),maxTextures:Math.max(...s.map(r=>r.textures))};};
 console.log('PASS M05-05E refined atmosphere gallery',JSON.stringify({captures:records.length,phases:ATMOSPHERE_E_VIEWS.length,views:views.length,D:stats('D'),E1:stats('E1'),E2:stats('E2')}));
}
