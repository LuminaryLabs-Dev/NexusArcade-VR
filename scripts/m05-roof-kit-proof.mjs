// Real browser evidence, not generated concept images.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='validation-renders/M05-05B';
export async function captureRoofKit(page,base,kit){
 await mkdir(root,{recursive:true});const records=[],state=()=>page.evaluate(()=>showroomQA.state());
 const load=async baseline=>{
  await page.goto(base+'?offline=1&roofQA=1&debug=1&living=0&atmosphereE=0&urban=0&facades=0'+(baseline?'&roofkit=0':''));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);const c=await page.evaluate(()=>showroomQA.city());assert.equal(c.modern.massing.heroCount,12);assert.equal(c.modern.blocks,248);assert.equal(c.modern.streets.segments,259);assert.equal(c.modern.roofKit?.assetFamilies??0,baseline?0:16);
  await page.evaluate(()=>showroomQA.featureTime(0));await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
 };
 const capture=async (mode,id,pose)=>{
  const before=(await state()).render.frame;
  if(pose.asset)await page.evaluate(p=>showroomQA.roofAssetProof(p.asset,p.tier),pose);
  else if(pose.assembly)await page.evaluate(p=>showroomQA.roofAssemblyProof(p.assembly),pose);
  else await page.evaluate(p=>showroomQA.roofLook(p.eye,p.target),pose);
  await page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+1;},before);
  const s=await state();assert(s.ready,s.error);assert(s.render.triangles>0&&s.render.triangles<=300000,JSON.stringify(s.render));if(!pose.asset&&!pose.assembly){assert(s.render.webBudget?.ok&&s.render.triangles<=260000);}
  const file=mode+'-'+id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty capture '+file);
  records.push({mode,id,file,pose,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,sha256:createHash('sha256').update(png).digest('hex')});
 };
 const views=[{id:'southwest',eye:[0,30,0],target:[-25,27,-34]},{id:'southeast',eye:[0,30,0],target:[24,26,-48]},{id:'northeast',eye:[0,30,0],target:[43,17,38]},{id:'northwest',eye:[0,30,0],target:[-38,30,35]}];
 const assemblies=['stepped-office','twin-residential','lantern-tower','terraced-residences'];
 for(const baseline of [true,false]){
  await load(baseline);const mode=baseline?'before':'after';for(const {id,...pose} of views)await capture(mode,id,pose);
  for(const id of assemblies)await capture(mode,'roof-'+id,{assembly:id});
 }
 for(const a of kit.inventory)await capture('isolated',a.id,{asset:a.id,tier:'near'});
 await page.evaluate(()=>showroomQA.heroProof(null));
 const pairs=[...views.map(v=>v.id),...assemblies.map(id=>'roof-'+id)],row=(id,mode)=>{const r=records.find(x=>x.id===id&&x.mode===mode);assert(r);return '<figure><img src="'+r.file+'"><figcaption>'+mode+' · '+r.triangles+' tris · '+r.calls+' draws</figcaption></figure>';};
 const html='<!doctype html><meta charset="utf-8"><title>M05-05B roof equipment render evidence</title><style>body{background:#131a21;color:#eef4f8;font:16px system-ui;margin:20px}section{margin:20px 0}section div{display:flex;gap:10px}figure{flex:1;min-width:0;margin:0}img{width:100%;display:block}figcaption{padding:6px;font-size:13px}.grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}</style><h1>M05-05B roof equipment</h1><p>Actual Chromium screenshots. A baseline toggled by roofkit=0. Review before acceptance.</p>'+pairs.map(id=>'<section><h2>'+id+'</h2><div>'+row(id,'before')+row(id,'after')+'</div></section>').join('')+'<h1>Individual equipment families</h1><div class="grid">'+kit.inventory.map(a=>'<article><h3>'+a.label+'</h3>'+row(a.id,'isolated')+'</article>').join('')+'</div>';
 await writeFile(join(root,'index.html'),html);await writeFile(join(root,'measurements.json'),JSON.stringify({kit,records},null,2)+'\n');
 const before=records.filter(r=>r.mode==='before'&&!r.pose.assembly),after=records.filter(r=>r.mode==='after'&&!r.pose.assembly);
 console.log('PASS M05-05B render gallery',JSON.stringify({captures:records.length,pairedViews:pairs.length,isolated:kit.inventory.length,baselinePeak:Math.max(...before.map(r=>r.triangles)),candidatePeak:Math.max(...after.map(r=>r.triangles)),candidateMaxCalls:Math.max(...after.map(r=>r.calls)),candidateMaxTextures:Math.max(...after.map(r=>r.textures))}));
}
