import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {planUrbanD,primaryRoads,splitStreetGraph,D_LIMITS} from '../Project/Scenes/m05-urban-density.mjs';
import {planModernCity,pointSegmentDistance} from '../Project/Scenes/m05-modern-city.mjs';
import {INFILL_FORMS,infillPrototype,infillCost,urbanStreetGeometry,urbanDetailPrototype,urbanDetailCost,URBAN_DETAIL_IDS} from '../Project/Scenes/m05-urban-geometry.mjs';
import {skylineBuildings,cityLots,avenueX} from '../Project/Scenes/skyline-layout.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
import {meshBounds} from '../Project/Scenes/m05-hero-massing.mjs';
const landmarks=skylineBuildings.map(p=>{const b=meshBounds(buildings[p.id].geometry.near);return {...p,radius:Math.hypot(Math.max(Math.abs(b.min[0]),Math.abs(b.max[0])),Math.max(Math.abs(b.min[2]),Math.abs(b.max[2])))+2};});
const args={landmarks,lots:cityLots,avenue:avenueX},full=planModernCity(args),web=planModernCity({...args,compat:true});
const plan=(compat)=>planUrbanD({...args,base:compat?web:full,full,compat}),w=plan(true),q=plan(false);
const groundY=z=>-24+Math.min(0,z+26)*.045-Math.max(0,z-110)*.036;
const eps=1e-5,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const protectedSites=[...landmarks.map(p=>({x:p.x,z:p.z,r:Math.max(12,p.radius)})),...cityLots.map(([x,z,w,d])=>({x,z,r:Math.hypot(w,d)/2+3})),...full.buildings.map(p=>({x:p.x,z:p.z,r:p.radius}))];
test('C base parcels remain intact; deterministic connected corner districts and both platform subsets',()=>{
 assert.equal(web.buildings.length,248);assert.equal(full.buildings.length,293);assert.equal(w.baseCount,248);assert.equal(q.baseCount,293);
 assert(w.infill.length>=180&&w.infill.length<=D_LIMITS.webInfill&&q.infill.length>w.infill.length&&q.infill.length<=D_LIMITS.fullInfill);
 assert.deepEqual(plan(true),w);assert.deepEqual(w.graph,q.graph);assert.deepEqual(w.plazas,q.plazas);
 const ids=new Set(q.infill.map(p=>p.id));assert(w.infill.every(p=>ids.has(p.id)));assert.equal(ids.size,q.infill.length);
 assert.equal(new Set(w.infill.map(p=>p.district)).size,8);assert.equal(new Set(w.infill.map(p=>p.form)).size,6);assert.deepEqual([...new Set(w.infill.map(p=>p.floors))].sort((a,b)=>a-b),[3,6,9]);
 const sources=new Map(w.sourceRoads.map(r=>[r.key,r]));for(const r of [...web.roads,...primaryRoads(avenueX)]){const s=sources.get(r.key);assert(s);assert.deepEqual([s.a,s.b,s.width],[r.a,r.b,r.width]);}
 assert(w.connections>=8&&w.serviceAlleys>=8&&w.extensionRoads>=60);
});
test('street crossings become shared graph nodes with no detached district network',()=>{
 assert.equal(w.graph.components.length,1);assert.equal(w.graph.components[0],w.graph.nodes.length);assert(w.graph.edges.length>=400);
 const nodes=new Map(w.graph.nodes.map(n=>[n.id,n]));const edges=new Set(),degree=new Map(w.graph.nodes.map(n=>[n.id,0]));
 for(const e of w.graph.edges){assert(nodes.has(e.from)&&nodes.has(e.to)&&e.from!==e.to);assert.deepEqual(e.a,nodes.get(e.from).p);assert.deepEqual(e.b,nodes.get(e.to).p);
  assert(Math.hypot(e.a[0]-e.b[0],e.a[1]-e.b[1])>=.015);assert(e.width>=3.2&&e.width<=8.45);const key=[e.from,e.to].sort().join('|');assert(!edges.has(key));edges.add(key);degree.set(e.from,degree.get(e.from)+1);degree.set(e.to,degree.get(e.to)+1);}
 for(const n of w.graph.nodes)assert.equal(n.degree,degree.get(n.id));
 const r=splitStreetGraph([{a:[-5,0],b:[5,0],key:'a',width:4},{a:[0,-5],b:[0,5],key:'b',width:4}]);assert.equal(r.edges.length,4);assert.equal(r.nodes.length,5);assert.equal(r.nodes.find(n=>n.id==='0,0').degree,4);
});
test('new roads, plots and public space respect the prior city and each other',()=>{
 const oldRoadKeys=new Set([...web.roads,...primaryRoads(avenueX)].map(r=>r.key));
 for(const e of q.sourceRoads.filter(e=>!oldRoadKeys.has(e.key)))for(const p of protectedSites)assert(pointSegmentDistance([p.x,p.z],e.a,e.b)>=p.r+e.width/2+1.1-eps,e.key+' original plot clearance');
 const newSites=[...q.plazas,...q.infill];
 for(let i=0;i<newSites.length;i++){const p=newSites[i];assert(Number.isFinite(p.x)&&Number.isFinite(p.z)&&p.r>0);
  for(const s of protectedSites)assert(dist(p,s)>=p.r+s.r+.65-eps,p.id+' original site');
  for(const s of newSites.slice(i+1))assert(dist(p,s)>=p.r+s.r+.65-eps,p.id+' new site');
  for(const e of q.sourceRoads)assert(pointSegmentDistance([p.x,p.z],e.a,e.b)>=p.r+e.width/2+1.1-eps,p.id+' street clearance');
  for(const e of q.driveways.filter(e=>e.lot!==p.id))assert(pointSegmentDistance([p.x,p.z],e.a,e.b)>=p.r+e.width/2+.35-eps,p.id+' driveway clearance');
 }
});
test('public-space reservations include connected parking, gardens, static cars and bounded street kit',()=>{
 assert.equal(w.plazas.length,36);assert(w.plazas.some(p=>p.kind==='garden')&&w.plazas.some(p=>p.kind==='plaza'));assert(w.driveways.length>=8);
 const lots=new Map(w.plazas.map(p=>[p.id,p])),roads=new Map(w.graph.edges.map(e=>[e.key,e]));
 for(const e of w.driveways){const lot=lots.get(e.lot),road=roads.get(e.road);assert(lot?.kind==='parking'&&road);assert(Math.abs(pointSegmentDistance(e.a,road.a,road.b)-(road.width/2-.1))<eps);assert(Math.hypot(e.b[0]-lot.x,e.b[1]-lot.z)<lot.d/2);}
 for(const c of w.cars){const p=lots.get(c.lot),dx=c.x-p.x,dz=c.z-p.z,x=Math.cos(p.rot)*dx-Math.sin(p.rot)*dz,z=Math.sin(p.rot)*dx+Math.cos(p.rot)*dz;assert(p.kind==='parking');assert(Math.abs(x)+.81<=p.w/2&&Math.abs(z)+1.65<=p.d/2);assert(Math.abs(c.yaw-p.rot)<eps);}
 assert.equal(w.cars.length,w.driveways.length*2);assert(w.trees.length>=100&&w.trees.length<=D_LIMITS.webTrees);assert(w.lamps.length>=60&&w.benches.length>0&&w.islands.length>0);assert(q.trees.length<=D_LIMITS.fullTrees);
 for(const t of w.trees)assert(t.lot?lots.has(t.lot):roads.has(t.edge));
 for(const l of w.lamps)assert(roads.has(l.edge));for(const m of w.islands)assert(roads.has(m.edge));
});
function validWinding(p,n,ix){
 for(let i=0;i<ix.length;i+=3){
  const a=ix[i]*3,b=ix[i+1]*3,c=ix[i+2]*3,x=[0,1,2].map(k=>p[b+k]-p[a+k]),y=[0,1,2].map(k=>p[c+k]-p[a+k]),z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];
  assert(Math.hypot(...z)>1e-8);assert(z.reduce((v,x,k)=>v+x*n[a+k],0)>0);
 }
}
test('six floor-accurate envelope prototypes retain normalized parcel bounds, role UVs and valid triangle winding',()=>{
 assert.equal(INFILL_FORMS.length,6);
 for(let form=0;form<6;form++)for(const floors of [3,6,9]){
  const [p,n,u,c,ix]=infillPrototype(form,floors),b=meshBounds([p,n,u,c,ix]);assert.deepEqual(b.min,[-.5,0,-.5]);assert.deepEqual(b.max,[.5,1,.5]);assert(p.length===n.length&&p.length===c.length&&u.length===p.length/3*2);
  assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(v=>v>=0&&v<=1));assert(ix.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3));assert(ix.length/3<=64);validWinding(p,n,ix);
 }
 for(const id of URBAN_DETAIL_IDS){const [p,n,c,ix]=urbanDetailPrototype(id);assert(p.length===n.length&&p.length===c.length);assert(p.every(Number.isFinite)&&n.every(Number.isFinite));assert(ix.every(i=>Number.isInteger(i)&&i>=0&&i<p.length/3));assert(ix.length/3<=64);validWinding(p,n,ix);}
});
test('street, infill and street-kit geometry remains within both all-visible budgets',()=>{
 for(const p of [w,q]){
  const s=urbanStreetGeometry(p,groundY),i=infillCost(p),d=urbanDetailCost(p);
  assert(s.stats.triangles<=D_LIMITS.streetTriangles&&i<=D_LIMITS.infillTriangles&&d<=D_LIMITS.detailTriangles);
  assert.equal(s.stats.segments,p.graph.edges.length);assert.equal(s.stats.parkingLots,p.driveways.length);assert.equal(s.stats.draws,8);assert(s.stats.crosswalks>=200&&s.stats.curbMeters>15000);
  assert.equal(s.stats.triangles,s.batches.reduce((n,b)=>n+b.i.length/3,0));
  for(const b of s.batches){assert(b.p.length===b.c.length&&b.p.every(Number.isFinite));assert(b.i.every(i=>Number.isInteger(i)&&i>=0&&i<b.p.length/3));}
  console.log('M05-05D source budget',JSON.stringify({base:p.baseCount,infill:p.infill.length,streets:s.stats,detailTriangles:d,infillTriangles:i,totalTriangles:i+d+s.stats.triangles}));
 }
});
test('D reuses C parcels and atlas count, has static instanced props and comparison route',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),b=read('Providers/Browser/skyline-basin.mjs'),r=read('Providers/Browser/rooftop-art.mjs'),d=read('Providers/Browser/m05-urban-districts.mjs');
 assert(b.includes('planUrbanD({base:modernPlan,full,landmarks')&&b.includes('mountUrbanD(g,urbanPlan')&&b.includes('urbanDistricts?.dispose()'));
 assert(r.includes("get('urban')!=='0'"));assert(d.includes('new T.InstancedMesh')&&d.includes('actual!==street.stats.triangles+infillTriangles+detailTriangles'));
 assert(!/new T\.(PointLight|SpotLight|WebGLRenderTarget|CubeCamera)/.test(d));
});
