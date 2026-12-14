import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {H,hPoint} from '../Project/Scenes/m05-architecture-H.mjs';
const root='validation-renders/M05-05H';
const phases=[['day',180],['sunset',350],['night',540]];
const views=[{id:'overhead',eye:[0,43,18],target:[0,0,0],stress:true},{id:'arrival',eye:[0,1.65,16.25],target:[0,1.4,0]},{id:'arch',eye:[0,1.65,-8.4],target:[0,1.6,-16]},{id:'terrace',eye:[-12,1.65,-12],target:[-45,1,-48]},{id:'guard-fixture',eye:[-10.9,2.2,-14.1],target:[-13.7,.9,-13.7]},{id:'stage-skyline',eye:[0,2.2,4.2],target:[-24,4,-40]},...Array.from({length:4},(_,i)=>{const a=[Math.PI/4,-3*Math.PI/4,3*Math.PI/4,-Math.PI/4][i],[x,z]=hPoint(a,5.1),[tx,tz]=hPoint(a,9.45);return {id:'cabinet-row-'+i,eye:[x,1.8,z],target:[tx,1.2,tz]};})];
// Run the same strict geometry and collision gate before expensive galleries.
export async function verifyArchitectureH(page){
 const first=await page.evaluate(()=>showroomQA.state()),arch=await page.evaluate(()=>showroomQA.architecture());
 assert(first.ready,first.error);assert(arch?.enabled,'H architecture is not active');
   assert.equal(arch.rails.length,4);assert.equal(arch.arches.length,8);assert.equal(arch.bays.length,4);assert.equal(first.botanical.instances,120);assert(arch.triangles<=10000);assert.equal(arch.extraLights,0);assert.equal(arch.extraPasses,0);assert.equal(first.features.floor.grate.triangles,320);
   const city=await page.evaluate(()=>showroomQA.city());assert.equal(city.modern.blocks,444);assert.equal(city.modern.livingF.cars,36);assert.equal(city.modern.livingF.routes.length,11);
   // Actual visible cabinet vertices: radial rear clearance and containment.
   const geometry=await page.evaluate(()=>showroomQA.roofGeometry());assert.equal(geometry.cabinets.length,16);
   for(const c of first.cabinetLayout){const r=arch.rails[c.group],m=geometry.cabinets.find(v=>v.id===c.id);assert(m&&m.hull.length>2);const rear=Math.max(...m.hull.map(([x,z])=>x*Math.sin(r.a)+z*Math.cos(r.a)));const clearance=H.railRadius-H.railDepth/2-rear;assert(clearance>=.05&&clearance<=.8,c.id+' rear clearance '+clearance);assert(m.hull.every(([x,z])=>Math.hypot(x,z)<10.7),c.id+' outside glass');}
   // Real collision queries, not just the authored plan. Sample the clear loop,
   // the centerline of each route and the whole cabinet engagement approach.
   const collisions=await page.evaluate(({walks,cabinets,arches,ring})=>{
    const clear=(x,z)=>showroomQA.canStand(x,z),bad=[];
    for(const w of walks)for(let r=5.4;r<=16.01;r+=.20){for(const t of [-.80,0,.80]){const x=Math.sin(w.a)*r+Math.cos(w.a)*t,z=Math.cos(w.a)*r-Math.sin(w.a)*t;if(!clear(x,z))bad.push(['walk',w.id,r,t]);}}
    for(const rr of [ring-.1,ring,ring+.1])for(let a=0;a<Math.PI*2;a+=.025){if(!clear(Math.sin(a)*rr,Math.cos(a)*rr))bad.push(['terrace',a,rr]);}
    for(const c of cabinets){for(const d of [0,.15,.45])if(!clear(c.anchor[0]+Math.sin(c.yaw)*d,c.anchor[2]+Math.cos(c.yaw)*d))bad.push(['cabinet',c.id,d]);}
    for(const a of arches){for(const t of [-1.29,1.29])if(clear(Math.sin(a.a)*a.r+Math.cos(a.a)*t,Math.cos(a.a)*a.r-Math.sin(a.a)*t))bad.push(['arch-support',a.id,t]);}
    for(let a=0;a<Math.PI*2;a+=.1)if(clear(Math.sin(a)*19.9,Math.cos(a)*19.9))bad.push(['edge',a]);
    if(!clear(0,16.25))bad.push(['arrival']);return bad;
   },{walks:arch.walks,cabinets:first.cabinetLayout,arches:arch.arches,ring:H.terraceWalkRadius});assert.deepEqual(collisions,[],'H collision connectivity');
 console.log('PASS H geometry and collision preflight',JSON.stringify({cabinetCount:first.cabinetLayout.length,terraceRadii:[H.terraceWalkRadius-.1,H.terraceWalkRadius,H.terraceWalkRadius+.1],blocked:collisions.length}));
}
export async function captureArchitectureH(page,base){
 await mkdir(root,{recursive:true});
 const state=()=>page.evaluate(()=>showroomQA.state()),records=[],sustained=[],interaction=[];
 const waitFrame=async n=>page.waitForFunction(n=>{const s=showroomQA.state();return s.error||s.render.frame>n+2;},n);
 const check=(s,limit)=>{assert(s.ready,s.error);assert(s.render.webBudget?.ok&&!s.render.webBudget.transmission);assert(s.features.floor.ready&&!s.features.floor.error);assert(s.features.cohesion.enabled);assert(s.render.triangles>0&&s.render.triangles<=limit,JSON.stringify(s.render));assert(s.render.webBudget.submitted<=300000);};
 for(const enabled of [false,true]){
  await page.goto(base+'?offline=1&roofQA=1&debug=1'+(enabled?'':'&architecture=0'));
  await page.waitForFunction(()=>{const s=window.showroomQA?.state();return s?.error||(s?.ready&&s.render.frame>2&&s.features?.floor?.ready);});
  const first=await state();check(first,220000);assert.equal(first.bindings,16);
  const arch=await page.evaluate(()=>showroomQA.architecture());assert.equal(Boolean(arch),enabled);
  if(enabled)await verifyArchitectureH(page);
  await page.evaluate(()=>{showroomQA.featureTime(0);showroomQA.livingTime(0);});
  const css=await page.addStyleTag({content:'header,footer,#directory,#loading,#hint,#status,#engage,#network-status,#gameui,#xr,#directory-button {visibility:hidden!important}'});
  for(const [phase,solar] of phases)for(const view of views){
   const n=(await state()).render.frame;await page.evaluate(({eye,target,solar})=>{showroomQA.roofLook(eye,target);showroomQA.atmosphereTime(solar);},{...view,solar});await waitFrame(n);
   const s=await state();check(s,view.stress?260000:220000);const mode=enabled?'H':'G',file=mode+'-'+phase+'-'+view.id+'.png',png=await page.locator('#world').screenshot({path:join(root,file),timeout:90000});assert(png.length>3000&&png.readUInt32BE(16)>=640&&png.readUInt32BE(20)>=360);
   records.push({mode,phase,view:view.id,file,triangles:s.render.triangles,calls:s.render.calls,textures:s.render.textures,geometries:s.render.geometries,sha256:createHash('sha256').update(png).digest('hex')});
  }
  await css.evaluate(el=>el.remove());
  if(enabled){
   // Return from proof camera to the actual player camera; exercise all 16
   // directory approaches and genuine exclusive cabinet focus transitions.
   await page.evaluate(()=>{showroomQA.overview(false);showroomQA.featureTime(null);showroomQA.livingTime(null);showroomQA.atmosphereTime(null);});
   await page.waitForFunction(()=>showroomQA.state().host.count>0,undefined,{timeout:120000});
   for(const c of first.cabinetLayout){
    await page.locator('#directory-button').click();await page.locator('[data-game="'+c.id+'"]').click();await page.waitForFunction(id=>showroomQA.state().selected===id,c.id);
    await page.locator('#engage').click();await page.waitForFunction(id=>{const s=showroomQA.state();return s.active===id&&s.engine.focus.phase==='library'&&!s.engine.focus.awaitNeutral;},c.id);
    assert.equal((await state()).engine.player,'disabled');
    // The same verified live library is available on each machine. Launch
    // its selected game on the first station; every other station tests focus.
    if(interaction.length===0){await page.locator('#world').focus();await page.keyboard.press('Enter');await page.waitForFunction(()=>{const s=showroomQA.state();return s.engine.focus.phase==='playing'&&s.host.canvasReady;},undefined,{timeout:120000});assert.equal((await state()).activeFrames,1);await page.keyboard.press('Escape');await page.waitForFunction(()=>showroomQA.state().engine.focus.phase==='library');}
    await page.keyboard.press('Escape');await page.waitForFunction(()=>{const s=showroomQA.state();return !s.active&&s.activeFrames===0&&s.engine.focus.phase==='explore';});assert.equal((await state()).engine.player,'enabled');interaction.push({id:c.id,engagement:true,gameLaunch:interaction.length===0});
   }
   const n=(await state()).render.frame;await page.evaluate(()=>showroomQA.roofLook([0,3.1,15.6],[0,1.35,0]));await waitFrame(n);const warm=await state();check(warm,260000);
   for(let i=0;i<6;i++){await page.waitForTimeout(15000);const s=await state();check(s,260000);assert(s.render.frame>(sustained.at(-1)?.frame??warm.render.frame));assert(s.render.textures<=warm.render.textures+3&&s.render.geometries<=warm.render.geometries+3);sustained.push({seconds:(i+1)*15,...s.render});}
  }
 }
 assert.equal(interaction.length,16);assert.equal(records.length,60);
 for(const a of records.filter(r=>r.mode==='H')){const b=records.find(r=>r.mode==='G'&&r.phase===a.phase&&r.view===a.view);assert(b);assert(a.triangles-b.triangles<=10000,'Net visible triangle delta exceeded '+a.view);}
 const card=r=>'<figure><img src="'+r.file+'"><figcaption>'+r.mode+' · '+r.phase+' · '+r.view+' · '+r.triangles+' tris</figcaption></figure>';
 await writeFile(join(root,'index.html'),'<!doctype html><meta charset="utf-8"><title>G/H architectural comparison</title><style>body{background:#182026;color:#edf1f5;font:16px system-ui;margin:20px}.row{display:grid;grid-template-columns:1fr 1fr;gap:12px}figure{margin:0}img{width:100%;display:block}figcaption{padding:6px}</style><h1>Matched G / H rooftop views</h1>'+phases.map(([p])=>'<h2>'+p+'</h2><div class="row">'+views.map(v=>['G','H'].map(m=>card(records.find(r=>r.mode===m&&r.phase===p&&r.view===v.id))).join('')).join('')+'</div>').join(''));
 await writeFile(join(root,'measurements.json'),JSON.stringify({records,sustained,interaction,headsetQualified:false,visualReview:'pending'},null,2)+'\n');
 console.log('PASS M05-05H architecture evidence',JSON.stringify({captures:records.length,peak:Math.max(...records.filter(r=>r.mode==='H').map(r=>r.triangles)),engagements:interaction.length,sustainedSeconds:90}));
}
