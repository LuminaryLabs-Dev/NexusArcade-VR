// Actual Chromium facade evidence using matching cameras and the preceding B
// materials for comparison. Isolated day/night studies exercise the runtime
// material and the shared daylight uniform, not a second production renderer.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root='validation-renders/M05-05C';
const examples=[['blue-office','diagonal-glass-tower'],['charcoal-office','broadcast-crown'],['green-glass','lantern-tower'],['precast','stepped-office'],['residential','twin-residential'],['hospitality','narrow-boutique-hotel'],['masonry','art-deco-apartments'],['retail-civic','corner-theater']];
const closeIds=['diagonal-glass-tower','stepped-office','twin-residential','narrow-boutique-hotel'];
const views=[{id:'southwest',eye:[0,18,0],target:[-25,21,-34]},{id:'southeast',eye:[0,18,0],target:[24,21,-48]},{id:'northeast',eye:[0,18,0],target:[43,15,38]},{id:'northwest',eye:[0,18,0],target:[-38,21,35]}];
export async function captureFacadeC(page,base,facade){
 await mkdir(root,{recursive:true});const records=[],swatches=[],state=()=>page.evaluate(()=>showroomQA.state());
 const load=async baseline=>{
  await page.goto(base+'?offline=1&roofQA=1&debug=1&living=0&atmosphereE=0&urban=0'+(baseline?'&facades=0':''));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const s=await state();assert(s.ready,s.error);const c=await page.evaluate(()=>showroomQA.city());
  assert.equal(c.modern.massing.heroCount,12);assert.equal(c.modern.blocks,248);assert.equal(c.modern.streets.segments,259);assert.equal(c.modern.roofKit.assetFamilies,16);assert.equal(c.modern.roofKit.heroPlacements,39);assert.equal(c.modern.roofKit.districtPlacements,111);assert.equal(c.modern.facadePass?.families.length??0,baseline?0:8);
  await page.evaluate(()=>showroomQA.featureTime(0));await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
  return c;
 };
 const capture=async(mode,id,pose)=>{
  const before=(await state()).render.frame;
  if(pose.facade)await page.evaluate(p=>showroomQA.facadeProof(p.facade,Boolean(p.night),Boolean(p.close)),pose);
  else await page.evaluate(p=>{showroomQA.roofLook(p.eye,p.target);showroomQA.facadeDaylight(1);},pose);
  await page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+1;},before);
  const s=await state();assert(s.ready,s.error);assert(s.render.triangles>0&&s.render.triangles<=300000,JSON.stringify(s.render));
  let browserFrameMs=null;
  if(!pose.facade){assert(s.render.webBudget?.ok&&s.render.triangles<=260000);assert(s.render.triangles<=220000,'Facade comparison view over normal target');
   // Browser RAF intervals on the CI software renderer; not GPU timing.
   browserFrameMs=await page.evaluate(async()=>{const times=[];for(let i=0;i<6;i++)times.push(await new Promise(r=>requestAnimationFrame(r)));return (times[5]-times[0])/5;});
   assert(Number.isFinite(browserFrameMs)&&browserFrameMs>=0);
  }
  const file=mode+'-'+id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});
  assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360,'Empty capture '+file);
  records.push({mode,id,file,pose,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,browserFrameMs,sha256:createHash('sha256').update(png).digest('hex')});
 };
 for(const baseline of [true,false]){
  const c=await load(baseline),mode=baseline?'before':'after';
  for(const {id,...pose} of views)await capture(mode,id,pose);
  for(const id of closeIds)await capture(mode,'close-'+id,{facade:id,close:true});
  if(!baseline){
   for(const [family,id] of examples){
    const row=c.modern.facades.find(x=>x.id===id);assert.equal(row.family,family);
    await capture('day',family,{facade:id});await capture('night',family,{facade:id,night:true});
    const maps=await page.evaluate(id=>showroomQA.facadeSwatches(id),id);
    assert.deepEqual(Object.keys(maps).sort(),['bumpMap','emissiveMap','map','roughnessMap']);
    for(const [channel,url] of Object.entries(maps)){
     assert(url.startsWith('data:image/png;base64,'));const png=Buffer.from(url.slice('data:image/png;base64,'.length),'base64'),size=channel==='map'?512:256;
     assert(png.length>128&&png.readUInt32BE(16)===size&&png.readUInt32BE(20)===size,'Invalid swatch '+family+' '+channel);
     const file=family+'-'+channel+'.png';await writeFile(join(root,file),png);swatches.push({family,id,channel,file,size,sha256:createHash('sha256').update(png).digest('hex')});
    }
   }
  }
 }
 await page.evaluate(()=>showroomQA.heroProof(null));
 const pairs=[...views.map(v=>v.id),...closeIds.map(id=>'close-'+id)];
 const row=(id,mode)=>{const r=records.find(x=>x.id===id&&x.mode===mode);assert(r);return '<figure><img src="'+r.file+'"><figcaption>'+mode+' · '+r.triangles+' triangles · '+r.calls+' draws</figcaption></figure>';};
 const html='<!doctype html><meta charset="utf-8"><title>M05-05C facade evidence</title><style>body{background:#141b22;color:#edf1f5;font:16px system-ui;margin:20px}section{margin:22px 0}section div{display:flex;gap:12px}figure{flex:1;min-width:0;margin:0}img{width:100%;display:block}figcaption{padding:7px;font-size:13px}</style><h1>M05-05C facade material evidence</h1><p>Actual browser renders. B baseline toggled via facades=0; identical comparison cameras. Day/night images are isolated facade-lighting studies, not a new full-scene atmosphere mode.</p>'+pairs.map(id=>'<section><h2>'+id+'</h2><div>'+row(id,'before')+row(id,'after')+'</div></section>').join('')+'<h1>Eight facade systems</h1>'+examples.map(([family])=>'<section><h2>'+family+'</h2><div>'+row(family,'day')+row(family,'night')+'</div><div>'+swatches.filter(s=>s.family===family).map(s=>'<figure><img src="'+s.file+'"><figcaption>'+s.channel+' · '+s.size+'px</figcaption></figure>').join('')+'</div></section>').join('');
 await writeFile(join(root,'index.html'),html);await writeFile(join(root,'measurements.json'),JSON.stringify({facade,records,swatches},null,2)+'\n');
 const before=records.filter(r=>r.mode==='before'&&!r.pose.facade),after=records.filter(r=>r.mode==='after'&&!r.pose.facade),median=xs=>{const a=[...xs].sort((a,b)=>a-b);return(a[(a.length-1)>>1]+a[a.length>>1])/2;};
 console.log('PASS M05-05C render gallery',JSON.stringify({captures:records.length,swatches:swatches.length,pairedViews:pairs.length,dayNightStudies:examples.length,baselinePeak:Math.max(...before.map(r=>r.triangles)),candidatePeak:Math.max(...after.map(r=>r.triangles)),baselineMaxTextures:Math.max(...before.map(r=>r.textures)),candidateMaxTextures:Math.max(...after.map(r=>r.textures)),baselineMaxCalls:Math.max(...before.map(r=>r.calls)),candidateMaxCalls:Math.max(...after.map(r=>r.calls)),baselineMedianBrowserFrameMs:median(before.map(r=>r.browserFrameMs)),candidateMedianBrowserFrameMs:median(after.map(r=>r.browserFrameMs))}));
}
