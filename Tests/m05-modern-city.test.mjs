import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DISTRICTS,cityRandom,districtGrid,cellPoint,planModernCity,pointSegmentDistance,roadStrip,facadeRecipe} from '../Project/Scenes/m05-modern-city.mjs';
import {skylineBuildings,cityLots,avenueX} from '../Project/Scenes/skyline-layout.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const input={landmarks:skylineBuildings,lots:cityLots,avenue:avenueX};
test('shared-corner streets form skewed, nonuniform grids, not independent building scatter',()=>{
 for(const d of DISTRICTS){
  const a=districtGrid(d),b=districtGrid(d);assert.deepEqual(a,b);assert.equal(a.cells.length,a.cols*a.rows);
  assert.equal(a.roads.length,a.cols*(a.rows+1)+a.rows*(a.cols+1));
  const nodes=new Set(a.nodes.flat().map(v=>v.join(',')));assert(a.roads.every(r=>nodes.has(r.a.join(','))&&nodes.has(r.b.join(','))&&r.width>=5.8&&r.width<=7.9));
  assert(a.cells.every(c=>{const p=cellPoint(c,.5,.5);return p.every(Number.isFinite)&&Math.hypot(...p)<500}));
  const angles=a.roads.filter(r=>r.axis==='east').map(r=>Math.atan2(r.b[1]-r.a[1],r.b[0]-r.a[0]));
  assert(Math.max(...angles)-Math.min(...angles)>.08);assert(angles.every(x=>Math.abs(x)<.45));
  const widths=a.roads.map(r=>r.width);assert(Math.max(...widths)-Math.min(...widths)>1.5);
 }
 assert.equal(cityRandom('same',1),cityRandom('same',1));assert.notEqual(cityRandom('same',1),cityRandom('same',2));
});
test('district building footprints stay away from road corridors, landmarks and adjacent lots',()=>{
 const full=planModernCity(input),web=planModernCity({...input,compat:true});
 assert(full.buildings.length>web.buildings.length&&web.buildings.length>=180);assert.deepEqual(full.roads,web.roads);assert(full.roads.length>=200);
 const roads=DISTRICTS.flatMap(d=>districtGrid(d).roads);const ids=new Set(full.buildings.map(b=>b.id));
 assert.equal(ids.size,full.buildings.length);assert(web.buildings.every(b=>ids.has(b.id)));
 for(const b of full.buildings){
  assert(b.floors>=2&&b.floors<=7);assert(b.h>=6.6&&b.h<23);assert(Math.abs(b.rot)<.45);
  for(const r of roads)assert(pointSegmentDistance([b.x,b.z],r.a,r.b)>=b.radius+r.width*.5+1.1-1e-9);
  for(const l of skylineBuildings)assert(Math.hypot(b.x-l.x,b.z-l.z)>=b.radius+12-1e-9);
  if(b.z<0)assert(Math.abs(b.x-avenueX(b.z))>=b.radius+6.8);
  for(const other of full.buildings)if(b.id!==other.id)assert(Math.hypot(b.x-other.x,b.z-other.z)>=b.radius+other.radius+.6-1e-9);
 }
});
test('road surface widths and shared junctions stay geometrically valid',()=>{
 const quad=roadStrip([0,0],[10,3],7.1);assert.equal(quad.length,4);assert(Math.abs(Math.hypot(quad[0][0]-quad[1][0],quad[0][1]-quad[1][1])-7.1)<1e-10);
 assert.throws(()=>roadStrip([0,0],[0,0],7));
});
test('all 25 landmark facades have unique deterministic story/bay occupancy recipes',()=>{
 let windows=0,lit=0;const traces=new Set();
 for(const [id,b] of Object.entries(buildings)){const r=facadeRecipe(id,b.profile[1],b.datums);assert.deepEqual(r,facadeRecipe(id,b.profile[1],b.datums));assert.equal(r.windows.length,r.stories*r.bays);assert(r.stories>=3&&r.bays>=3);assert(r.windows.every(w=>w.blind>=0&&w.blind<=.75&&w.tint>=0&&w.tint<1));windows+=r.windows.length;lit+=r.litCount;traces.add(JSON.stringify(r.windows));}
 assert.equal(traces.size,25);assert(lit/windows>.10&&lit/windows<.40);console.log('Modern landmark facade windows',windows,'occupied',lit);
});
test('integration preserves authored LODs and legacy route, bounds texture resolution and avoids extra reflection passes',()=>{
 const s=read('Providers/Browser/skyline-basin.mjs'),a=read('Providers/Browser/m05-city-appearance.mjs'),streets=read('Providers/Browser/m05-city-streets.mjs'),roof=read('Providers/Browser/rooftop-art.mjs');
 assert(s.includes('bakedGeometry(architecture.geometry.near)')&&s.includes('bakedGeometry(architecture.geometry.far)'));assert(s.includes('architectureTexture(architecture,p.id,5)'));assert(s.includes('planModernCity({landmarks,lots:cityLots'));
 assert(roof.includes("get('city')!=='legacy'")&&roof.includes("stability.platform==='quest'?768:512"));assert(a.includes('modernGlass=1.-smoothstep')&&a.includes('emissiveMap'));assert(!/new T\.(WebGLRenderTarget|PointLight|SpotLight)/.test(a+streets));assert(streets.includes('draws:3'));
});
