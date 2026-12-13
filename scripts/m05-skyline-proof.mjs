// Actual Chromium compositor output: matched cameras in the same packed build.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='validation-renders/M05-05A',limit=300000;
export async function captureSkylineMassing(page,base,heroes){
 await mkdir(root,{recursive:true});const records=[],state=()=>page.evaluate(()=>showroomQA.state());
 const waitFrame=async before=>page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+1;},before);
 const load=async baseline=>{
  await page.goto(base+'?offline=1&roofQA=1&debug=1&living=0&atmosphereE=0&urban=0&facades=0&roofkit=0'+(baseline?'&massing=0':''));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);
  await page.evaluate(()=>showroomQA.featureTime(0));
  await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
  return s;
 };
 const capture=async (mode,id,pose,isolate=false)=>{
  const before=(await state()).render.frame;
  if(isolate)await page.evaluate(({id,tier})=>showroomQA.heroProof(id,tier),pose);
  else await page.evaluate(({eye,target})=>showroomQA.roofLook(eye,target),pose);
  await waitFrame(before);const s=await state();assert(s.ready,s.error);assert(s.render.triangles>0&&s.render.triangles<=limit,JSON.stringify(s.render));
  if(!isolate){assert(s.render.webBudget?.ok);assert(s.render.triangles<=260000,'M05-05A stress-view target exceeded: '+s.render.triangles);if(mode==='after'&&id!=='overview')assert(s.render.triangles<=220000,'Normal-view target exceeded: '+s.render.triangles);}
  const name=mode+'-'+id+'.png',png=await page.locator('#world').screenshot({path:join(root,name),timeout:90000});
  assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty render '+name);
  records.push({mode,id,file:name,pose,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,cityTriangles:s.render.categoryTriangles?.city??null,sha256:createHash('sha256').update(png).digest('hex')});
 };
 const views=[];
 for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.sin(a),dz=Math.cos(a);views.push({id:'outward-'+i,eye:[dx*13,1.55,dz*13],target:[dx*92,10,dz*92]});}
 views.push({id:'overview',eye:[0,35,29],target:[0,0,0]});
 for(const baseline of [true,false]){
  const s=await load(baseline),city=await page.evaluate(()=>showroomQA.city());
  assert.equal(city.modern.massing?.heroCount??0,baseline?0:12);assert.equal(city.modern.blocks,248);assert.equal(city.modern.streets.segments,259);
  if(baseline)for(const c of [s.cabinetLayout[0],s.cabinetLayout[4],s.cabinetLayout[8],s.cabinetLayout[12]])views.push({id:'cabinet-'+c.id,eye:[c.anchor[0],1.55,c.anchor[2]],target:[c.position[0],1.25,c.position[2]]});
  for(const {id,eye,target} of views)await capture(baseline?'before':'after',id,{eye,target});
 }
 for(const h of heroes)for(const tier of ['near','middle','far'])await capture('isolated',h.id+'-'+tier,{id:h.id,tier},true);
 await page.evaluate(()=>showroomQA.heroProof(null));
 for(const v of views){const before=records.find(x=>x.mode==='before'&&x.id===v.id),after=records.find(x=>x.mode==='after'&&x.id===v.id);assert(before&&after);}
 const pairRows=views.map(v=>'<section><h2>'+v.id+'</h2><div>'+['before','after'].map(mode=>{const r=records.find(r=>r.mode===mode&&r.id===v.id);return '<figure><img src="'+r.file+'"><figcaption>'+mode+' · '+r.triangles+' triangles · '+r.calls+' draws</figcaption></figure>';}).join('')+'</div></section>').join('');
 const heroRows=heroes.map(h=>'<section><h2>'+h.id+' · '+h.height.toFixed(1)+' m</h2><div>'+['near','middle','far'].map(tier=>{const r=records.find(x=>x.id===h.id+'-'+tier&&x.mode==='isolated');return '<figure><img src="'+r.file+'"><figcaption>'+tier+' · '+r.triangles+' triangles</figcaption></figure>';}).join('')+'</div></section>').join('');
 await writeFile(join(root,'index.html'),'<!doctype html><meta charset="utf-8"><title>M05-05A — Actual render comparison</title><style>body{background:#121820;color:#e8eef4;font:16px system-ui;margin:24px}section{margin:24px 0}section div{display:flex;gap:12px}figure{flex:1;min-width:0;margin:0}img{width:100%;display:block}figcaption{font-size:13px;padding:6px}h2{font-size:18px}</style><h1>M05-05A Skyline massing</h1><p>Actual Chromium renders; matching cameras, previous massing toggled for baseline. Review visually before acceptance.</p>'+pairRows+'<h1>Isolated LODs</h1>'+heroRows);
 await writeFile(join(root,'measurements.json'),JSON.stringify({views,heroes,records},null,2)+'\n');
 const after=records.filter(r=>r.mode==='after'),before=records.filter(r=>r.mode==='before');
 console.log('PASS M05-05A real render gallery',JSON.stringify({captures:records.length,pairedViews:views.length,isolated:heroes.length*3,baselinePeak:Math.max(...before.map(r=>r.triangles)),candidatePeak:Math.max(...after.map(r=>r.triangles)),candidateMaxCalls:Math.max(...after.map(r=>r.calls)),candidateMaxTextures:Math.max(...after.map(r=>r.textures))}));
}
