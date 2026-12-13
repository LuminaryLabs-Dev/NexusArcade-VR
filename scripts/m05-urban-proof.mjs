// Actual matched before/after views of the integrated D city, not concept art.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='validation-renders/M05-05D';
const views=[];
for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.sin(a),z=Math.cos(a);views.push({id:'roof-'+i,eye:[x*15,1.55,z*15],target:[x*135,-3,z*135],normal:true});}
for(const [id,x,z] of [['northwest',-180,-150],['northeast',184,-152],['southeast',190,155],['southwest',-192,155]]){
 views.push({id:'elevated-'+id,eye:[0,28,0],target:[x,-17,z],normal:true});
 views.push({id:'plan-'+id,eye:[x,150,z+1],target:[x,-18,z],normal:false});
}
views.push({id:'city-overview',eye:[0,435,1],target:[0,-18,0],normal:false});
export async function captureUrbanD(page,base,expected){
 await mkdir(root,{recursive:true});const records=[],state=()=>page.evaluate(()=>showroomQA.state());
 const load=async baseline=>{
  await page.goto(base+'?offline=1&roofQA=1&debug=1&living=0&atmosphereE=0'+(baseline?'&urban=0':''));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);const c=await page.evaluate(()=>showroomQA.city());
  assert.equal(c.modern.massing.heroCount,12);assert.equal(c.modern.roofKit.heroPlacements,39);assert.equal(c.modern.roofKit.districtPlacements,111);assert.equal(c.modern.facadePass.families.length,8);
  assert.equal(c.modern.blocks,baseline?248:expected.totalBuildings);
  assert.equal(c.modern.streets.segments,baseline?259:expected.network.edges);
  if(!baseline){const graph=await page.evaluate(()=>showroomQA.urbanGraph());assert.equal(graph.nodes.length,expected.network.nodes);assert.equal(graph.edges.length,expected.network.edges);assert.equal(graph.components.length,1);await writeFile(join(root,'road-graph.json'),JSON.stringify(graph,null,2)+'\n');}
  await page.evaluate(()=>showroomQA.featureTime(0));await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
 };
 const capture=async(mode,v)=>{
  const frame=(await state()).render.frame;
  await page.evaluate(({eye,target})=>showroomQA.roofLook(eye,target),v);
  await page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+1;},frame);
  const s=await state();assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission);assert(s.render.triangles>0&&s.render.triangles<=300000);assert(s.render.webBudget.submitted<=300000);
  if(mode==='after')assert(s.render.triangles<=(v.normal?220000:260000),'D view target exceeded: '+v.id+' '+s.render.triangles);
  const file=mode+'-'+v.id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});
  assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty render '+file);
  records.push({mode,id:v.id,file,eye:v.eye,target:v.target,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,cityTriangles:s.render.categoryTriangles?.city??null,sha256:createHash('sha256').update(png).digest('hex')});
 };
 for(const baseline of [true,false]){await load(baseline);for(const v of views)await capture(baseline?'before':'after',v);}
 const rows=views.map(v=>'<section><h2>'+v.id+'</h2><div>'+['before','after'].map(mode=>{const r=records.find(x=>x.mode===mode&&x.id===v.id);assert(r);return '<figure><img src="'+r.file+'"><figcaption>'+mode+' · '+r.triangles+' triangles · '+r.calls+' draws</figcaption></figure>';}).join('')+'</div></section>').join('');
 await writeFile(join(root,'index.html'),'<!doctype html><meta charset="utf-8"><title>M05-05D urban density</title><style>body{background:#151b20;color:#edf1f4;font:16px system-ui;margin:20px}section{margin:22px 0}section div{display:flex;gap:12px}figure{flex:1;min-width:0;margin:0}img{width:100%;display:block}figcaption{padding:8px;font-size:13px}</style><h1>M05-05D actual city renders</h1><p>17 matched views from the actual browser. C baseline selected using urban=0. Review before accepting D. Atmosphere E remains a separate milestone.</p>'+rows);
 await writeFile(join(root,'measurements.json'),JSON.stringify({urban:expected,records},null,2)+'\n');
 const before=records.filter(r=>r.mode==='before'),after=records.filter(r=>r.mode==='after');
 console.log('PASS M05-05D render gallery',JSON.stringify({captures:records.length,pairedViews:views.length,baselinePeak:Math.max(...before.map(r=>r.triangles)),candidatePeak:Math.max(...after.map(r=>r.triangles)),candidateMaxCalls:Math.max(...after.map(r=>r.calls)),candidateMaxTextures:Math.max(...after.map(r=>r.textures)),candidatePeakCity:Math.max(...after.map(r=>r.cityTriangles??0))}));
}
