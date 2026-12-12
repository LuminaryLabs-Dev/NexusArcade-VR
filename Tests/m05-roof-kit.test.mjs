import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ROOF_KIT,ROOF_KIT_BY_ID,ROOF_KIT_LIMIT,ROOF_ATLAS_SIZE,roofAtlasPixels,roofAssetGeometry,roofAssetInfo,heroRoofPlan,districtRoofRect,districtRoofPlan,trimRoofDistrict,roofPlanCost,batchRoofGeometry} from '../Project/Scenes/m05-roof-kit.mjs';
import {HERO_IDS,buildHeroArchitecture,meshBounds} from '../Project/Scenes/m05-hero-massing.mjs';
import {skylineBuildings,cityLots,avenueX} from '../Project/Scenes/skyline-layout.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
import {planModernCity} from '../Project/Scenes/m05-modern-city.mjs';
import {encodeRoofKitGLB,encodeRoofAtlasPNG} from '../scripts/export-roof-kit.mjs';
const tiers=['near','middle','far'],eps=1e-6,close=(a,b)=>Math.abs(a-b)<eps;
const heroes=()=>HERO_IDS.map(id=>buildHeroArchitecture(id,buildings[id]).hero);
const districtTypes=['black-glass-slab','brick-exchange','parkside-flats'],envelopeCounts=[24,12,36];
function plan(compat){
 const landmarks=skylineBuildings.map(m=>{const b=meshBounds(buildings[m.id].geometry.near);return {...m,radius:Math.hypot(Math.max(Math.abs(b.min[0]),Math.abs(b.max[0])),Math.max(Math.abs(b.min[2]),Math.abs(b.max[2])))+2};});
 const rects=districtTypes.map((id,i)=>districtRoofRect(buildings[id].geometry.far,envelopeCounts[i]));
 const dims=districtTypes.map((id,i)=>{const [p,,,,ix]=buildings[id].geometry.far,sel=ix.slice(0,envelopeCounts[i]*3);return [0,1,2].map(k=>Math.max(...sel.map(j=>p[j*3+k]))-Math.min(...sel.map(j=>p[j*3+k])));});
 const groundY=z=>-24+Math.min(0,z+26)*.045-Math.max(0,z-110)*.036;
 const district=planModernCity({landmarks,lots:cityLots,avenue:avenueX,compat}).buildings.filter(b=>b.roof).map(b=>{const dim=dims[b.kind];return districtRoofPlan({key:b.id,pose:[b.x,groundY(b.z)+b.h/2,b.z,b.w/dim[0],b.h/dim[1],b.d/dim[2],b.rot],rect:rects[b.kind],kind:b.kind,sector:b.district,compat});}).filter(Boolean);
 const hp=heroes().flatMap(heroRoofPlan);return {hp,district:trimRoofDistrict(hp,district)};
}
test('16 editable families generate valid grounded, footprint-bounded near/middle/far mesh data',()=>{
 assert.equal(ROOF_KIT.length,16);assert.equal(new Set(ROOF_KIT.map(a=>a.id)).size,16);
 for(const a of ROOF_KIT){const info=roofAssetInfo(a.id);assert.equal(info.min[1],0);assert(info.size.every(x=>x>0&&x<2));
  for(const tier of tiers){const [p,n,u,c,ix]=roofAssetGeometry(a.id,tier),b=meshBounds([p,n,u,c,ix]),count=p.length/3;
   assert(p.length===n.length&&p.length===c.length&&u.length===count*2&&ix.length%3===0);
   assert(p.every(Number.isFinite)&&n.every(Number.isFinite)&&u.every(x=>x>=0&&x<=1)&&c.every(x=>x>=0&&x<=1));assert(ix.every(i=>Number.isSafeInteger(i)&&i>=0&&i<count));
   assert(close(b.min[1],0));assert(b.max[1]<=info.size[1]+eps);assert(Math.max(Math.abs(b.min[0]),Math.abs(b.max[0]))<=info.size[0]/2+eps);assert(Math.max(Math.abs(b.min[2]),Math.abs(b.max[2]))<=info.size[2]/2+eps);
   for(let k=0;k<n.length;k+=3)assert(close(Math.hypot(n[k],n[k+1],n[k+2]),1));
   for(let k=0;k<ix.length;k+=3){const ia=ix[k]*3,ib=ix[k+1]*3,ic=ix[k+2]*3,x=[0,1,2].map(j=>p[ib+j]-p[ia+j]),y=[0,1,2].map(j=>p[ic+j]-p[ia+j]),cr=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]];assert(Math.hypot(...cr)>1e-8);assert(cr.reduce((s,v,j)=>s+v*n[ia+j],0)>0);}
   assert.equal(ix.length/3,info.triangles[tier]);assert(ix.length/3<=200);
  }
  assert(info.triangles.near>=info.triangles.middle&&info.triangles.middle>=info.triangles.far);
 }
});
test('hero placement stays on actual validated roof sockets, clears overlying architecture and neighboring equipment',()=>{
 for(const hero of heroes()){const ps=heroRoofPlan(hero);assert(ps.length>0,hero.id);
  for(let i=0;i<ps.length;i++){const p=ps[i],pad=hero.roofPads.find(q=>q.name===p.socket&&close(q.y,p.y));assert(pad);assert(Math.abs(p.x-pad.x)+p.w/2+.055<=pad.w/2+eps);assert(Math.abs(p.z-pad.z)+p.d/2+.055<=pad.d/2+eps);assert(p.h<=1.9);
   if(ROOF_KIT_BY_ID[p.id].edgeOnly)assert(p.edge);
   assert(!hero.parts.some(q=>q.y0<p.y+p.h-eps&&q.y1>p.y+eps&&Math.abs(q.x-p.x)<(q.w+p.w)/2&&Math.abs(q.z-p.z)<(q.d+p.d)/2),hero.id+' intersects '+p.id);
   assert(!ps.slice(i+1).some(q=>Math.abs(q.y-p.y)<.02&&Math.abs(q.x-p.x)<(q.w+p.w)/2+.16&&Math.abs(q.z-p.z)<(q.d+p.d)/2+.16));
  }
  for(const tier of tiers){const g=batchRoofGeometry(ps,tier);assert.equal(g[4].length/3,ps.reduce((n,p)=>n+roofAssetInfo(p.id).triangles[tier],0));}
 }
});
test('district roof rectangles derive from actual top-face triangles; profiles are deterministic and within 10k',()=>{
 for(let i=0;i<3;i++){const r=districtRoofRect(buildings[districtTypes[i]].geometry.far,envelopeCounts[i]);assert(r&&r.w>5&&r.d>5&&r.y>0);}
 for(const compat of [true,false]){const {hp,district}=plan(compat);assert.deepEqual(plan(compat),{hp,district});assert(hp.length>=32&&district.length>=90);assert.equal(new Set([...hp,...district].map(p=>p.id)).size,16);
  assert(district.every(p=>p.scale>=.75&&p.scale<=1&&p.w+.6<=p.roofW+eps&&p.d+.6<=p.roofD+eps&&['middle','far'].includes(p.tier)));
  const cost=roofPlanCost(hp,district);assert(cost.worst<=ROOF_KIT_LIMIT);console.log('M05-05B placement profile',JSON.stringify({compat,hero:hp.length,district:district.length,cost}));
 }
});
test('shared atlas is deterministic, portable GLB contains all 48 LOD meshes with embedded PNG',()=>{
 const pixels=roofAtlasPixels();assert.equal(pixels.length,ROOF_ATLAS_SIZE**2*4);assert.deepEqual(pixels,roofAtlasPixels());assert(pixels.every((v,i)=>i%4!==3||v===255));
 const png=encodeRoofAtlasPNG();assert.equal(png.readUInt32BE(16),ROOF_ATLAS_SIZE);assert.equal(png.readUInt32BE(20),ROOF_ATLAS_SIZE);
 const {glb,manifest}=encodeRoofKitGLB();assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(8),glb.length);assert.deepEqual(encodeRoofKitGLB().manifest,manifest);
 const j=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));assert.equal(j.meshes.length,48);assert.equal(j.nodes.length,48);assert.equal(j.scenes.length,3);assert.equal(j.materials.length,1);assert.equal(j.images[0].mimeType,'image/png');
 for(const node of j.nodes){const m=j.meshes[node.mesh].primitives[0];assert.equal(j.accessors[m.indices].count/3,roofAssetInfo(node.extras.family).triangles[node.extras.lod]);}
});
test('runtime uses shared atlas, district instancing and synchronized landmark LOD; independent comparison route',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),b=read('Providers/Browser/skyline-basin.mjs'),r=read('Providers/Browser/rooftop-art.mjs'),k=read('Providers/Browser/m05-roof-equipment.mjs');
 assert(b.includes('setRoofEquipmentTier(m,m.level)')&&b.includes('districtRoofRect(architectureData[id].geometry.far'));assert(r.includes("get('roofkit')!=='0'"));assert(k.includes('new T.InstancedMesh')&&k.includes('new T.DataTexture')&&!/new T\.(PointLight|SpotLight|WebGLRenderTarget)/.test(k));
});
