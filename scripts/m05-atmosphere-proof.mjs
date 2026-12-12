// M05 E: actual integrated frame captures, fixed time of day, same camera.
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
export async function captureAtmosphereE(page,base){
 await mkdir(root,{recursive:true});const records=[],state=()=>page.evaluate(()=>showroomQA.state());
 const load=async baseline=>{
  await page.goto(base+'?offline=1&roofQA=1&debug=1'+(baseline?'&atmosphereE=0':''));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);assert.equal(Boolean(s.m04.atmosphereE),!baseline);
  const city=await page.evaluate(()=>showroomQA.city());assert.equal(city.modern.massing.heroCount,12);assert.equal(city.modern.roofKit.assetFamilies,16);assert.equal(city.modern.facadePass.families.length,8);assert(city.modern.blocks>=180);
  await page.evaluate(()=>showroomQA.featureTime(0));
  await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
 };
 const capture=async(mode,phase,seconds,view)=>{
  const frame=(await state()).render.frame;
  await page.evaluate(({eye,target,seconds})=>{showroomQA.roofLook(eye,target);showroomQA.atmosphereTime(seconds);},{...view,seconds});
  await page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+2;},frame);
  const s=await state();assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission);assert(s.render.triangles>0&&s.render.triangles<=220000);assert(s.render.webBudget.submitted<=300000);
  if(mode==='after'){const a=s.m04.atmosphereE;assert.equal(a.phase,phase);assert.equal(a.seconds,seconds);assert.equal(a.skyCubeTextures,0);assert.equal(a.skyTriangles,1);assert.equal(a.extraRenderPasses,0);}
  const file=mode+'-'+phase+'-'+view.id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});
  assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty atmosphere screenshot');
  records.push({mode,phase,seconds,view:view.id,file,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,air:s.m04.atmosphereE??null,sha256:createHash('sha256').update(png).digest('hex')});
 };
 await load(true);for(const view of views)await capture('before','day',180,view);
 await load(false);for(const [phase,seconds] of ATMOSPHERE_E_VIEWS)for(const view of views)await capture('after',phase,seconds,view);
 for(const view of views){const samples=records.filter(r=>r.mode==='after'&&r.view===view.id);assert.equal(new Set(samples.map(r=>r.sha256)).size,5);}
 await page.evaluate(()=>{showroomQA.atmosphereTime(null);showroomQA.featureTime(null);});
 const row=(phase,view,mode='after')=>{const r=records.find(r=>r.phase===phase&&r.view===view&&r.mode===mode);assert(r);return '<figure><img src="'+r.file+'"><figcaption>'+mode+' · '+phase+' · '+r.triangles+' tris · '+r.calls+' draws</figcaption></figure>';};
 const html='<!doctype html><meta charset="utf-8"><title>M05-05E atmosphere evidence</title><style>body{background:#111921;color:#edf1f5;font:16px system-ui;margin:20px}section{margin:22px 0}section div{display:flex;gap:12px;flex-wrap:wrap}figure{flex:1 1 29%;margin:0;min-width:200px}img{width:100%;display:block}figcaption{padding:7px;font-size:13px}</style><h1>M05-05E integrated atmosphere</h1><p>Actual Chromium captures; preceding C compatibility atmosphere compared with E daylight. Five fixed states at identical cameras. D must be integrated and qualified before E promotion.</p>'+views.map(v=>'<section><h2>'+v.id+'</h2><div>'+row('day',v.id,'before')+row('day',v.id)+'</div><div>'+ATMOSPHERE_E_VIEWS.filter(([p])=>p!=='day').map(([p])=>row(p,v.id)).join('')+'</div></section>').join('');
 await writeFile(join(root,'index.html'),html);await writeFile(join(root,'measurements.json'),JSON.stringify({records},null,2)+'\n');
 const before=records.filter(r=>r.mode==='before'),after=records.filter(r=>r.mode==='after');
 console.log('PASS M05-05E atmosphere gallery',JSON.stringify({captures:records.length,phases:ATMOSPHERE_E_VIEWS.length,views:views.length,baselinePeak:Math.max(...before.map(r=>r.triangles)),candidatePeak:Math.max(...after.map(r=>r.triangles)),maxTextures:Math.max(...after.map(r=>r.textures)),maxCalls:Math.max(...after.map(r=>r.calls))}));
}
