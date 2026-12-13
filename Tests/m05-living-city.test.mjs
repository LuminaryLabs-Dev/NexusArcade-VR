import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LIVING_LIMITS,livingProfile,buildTrafficRoutes,routePoint,routePose,trafficDistance,windowSuiteState,activityLight,beaconPulse,aircraftAt} from '../Project/Scenes/m05-living-policy.mjs';
import {planModernCity,pointSegmentDistance} from '../Project/Scenes/m05-modern-city.mjs';
import {planUrbanD} from '../Project/Scenes/m05-urban-density.mjs';
import {urbanDetailPrototype} from '../Project/Scenes/m05-urban-geometry.mjs';
import {skylineBuildings,cityLots,avenueX} from '../Project/Scenes/skyline-layout.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
import {meshBounds,buildHeroArchitecture} from '../Project/Scenes/m05-hero-massing.mjs';
import {facadeRecipeC,refineHeroFacade} from '../Project/Scenes/m05-facade-policy.mjs';
import {livingWindows} from '../Providers/Browser/m05-living-windows.mjs';
const landmarks=skylineBuildings.map(m=>{const b=meshBounds(buildings[m.id].geometry.near);return {...m,radius:Math.hypot(Math.max(Math.abs(b.min[0]),Math.abs(b.max[0])),Math.max(Math.abs(b.min[2]),Math.abs(b.max[2])))+2};});
const inp={landmarks,lots:cityLots,avenue:avenueX},full=planModernCity(inp),web=planModernCity({...inp,compat:true}),D=planUrbanD({base:web,full,...inp,compat:true});
const w=buildTrafficRoutes(D.graph,true),q=buildTrafficRoutes(D.graph,false),len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('F uses deterministic bounded closed loops on the accepted connected D graph',()=>{
 assert.equal(D.graph.edges.length,478);assert.equal(D.graph.components.length,1);
 assert.deepEqual(buildTrafficRoutes(D.graph,true),w);
 for(const [routes,compat] of [[w,true],[q,false]]){
  assert.equal(routes.length,compat?11:17);assert.equal(routes.reduce((n,r)=>n+r.count,0),compat?36:56);
  const nodes=new Set(),edges=new Map(D.graph.edges.map(e=>[e.key,e]));
  for(const r of routes){
   assert(r.length>=65&&r.length<=250&&r.speed>=5&&r.speed<=8);assert(r.count>=2&&r.count<=4&&r.length/r.count>=30);
   assert.equal(r.nodeIds.length,r.edgeKeys.length);assert(r.lengths.every((v,i)=>i===0||v>r.lengths[i-1]));
   for(let i=0;i<r.nodeIds.length;i++){const a=r.nodeIds[i],b=r.nodeIds[(i+1)%r.nodeIds.length],e=edges.get(r.edgeKeys[i]);assert(e&&((e.from===a&&e.to===b)||(e.from===b&&e.to===a)));assert(!nodes.has(a));nodes.add(a);}
   assert.deepEqual(routePoint(r,0),routePoint(r,r.length));assert.deepEqual(routePoint(r,-r.length),routePoint(r,0));
  }
  for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++)assert(!routes[i].points.some(a=>routes[j].points.some(b=>len(a,b)<5.2)));
 }
});
test('sampled moving vehicle footprints clear road edges and median islands, turns stay continuous',()=>{
 let samples=0;for(const r of q){
  const roads=D.graph.edges.filter(e=>r.points.some(p=>pointSegmentDistance(p,e.a,e.b)<e.width/2+5));
  for(let d=0;d<r.length;d+=.65){
   const p=routePose(r,d),a=routePose(r,d-.10),b=routePose(r,d+.10),sx=Math.sin(p.yaw),cz=Math.cos(p.yaw);
   assert(Math.hypot(a.x-b.x,a.z-b.z)<=.201);assert(Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw)))<.35);
   for(const [x,z] of [[-.81,-1.65],[-.81,1.65],[.81,-1.65],[.81,1.65],[0,0]]){
    const v=[p.x+cz*x+sx*z,p.z-sx*x+cz*z];assert(roads.some(e=>pointSegmentDistance(v,e.a,e.b)<=e.width/2-.065),r.id+' vehicle outside street');
   }
   for(const m of D.islands){const dx=p.x-m.x,dz=p.z-m.z,s=Math.sin(m.yaw),c=Math.cos(m.yaw),x=c*dx-s*dz,z=s*dx+c*dz,ang=p.yaw-m.yaw,hx=Math.abs(Math.cos(ang))*.81+Math.abs(Math.sin(ang))*1.65,hz=Math.abs(Math.sin(ang))*.81+Math.abs(Math.cos(ang))*1.65;assert(Math.abs(x)>=hx+m.w/2||Math.abs(z)>=hz+m.d/2,r.id+' median overlap');}
   samples++;
  }
 }
 console.log('M05-05F sampled vehicle footprint and turn checks',samples);
});
test('traffic and aircraft remain bounded across repeated cycles without route mutation or time resets',()=>{
 const r=w[0],before=JSON.stringify(r);for(let s=0;s<=86400;s+=17){const p=routePose(r,trafficDistance(r,0,s));assert([p.x,p.z,p.yaw].every(Number.isFinite));const a=aircraftAt(s);assert(Math.hypot(a.x,a.z)>250&&a.y>=106&&a.y<=118);}
 assert.equal(JSON.stringify(r),before);const car=urbanDetailPrototype('car-4')[3].length/3;assert((car+8)*LIVING_LIMITS.fullCars+LIVING_LIMITS.fullBeacons*36+8+60<LIVING_LIMITS.triangles);
});
test('window suites preserve C at arrival, then change at minute-scale deterministic intervals',()=>{
 let suites=0,changes=0,windowCount=0;for(const {id} of skylineBuildings){const a=refineHeroFacade(buildHeroArchitecture(id,buildings[id])??buildings[id],id).architecture,r=facadeRecipeC(id,a.profile[1],a.datums),groups=new Map();
  windowCount+=r.windows.length;for(const w of r.windows)groups.set(w.suite,w.lit);
  for(const [suite,lit] of groups){suites++;assert.equal(windowSuiteState(id,suite,r.style.use,lit,0),lit);assert.equal(windowSuiteState(id,suite,r.style.use,lit,89),lit);
   let prior=lit,last=-Infinity;for(let s=90;s<1800;s++){const v=windowSuiteState(id,suite,r.style.use,lit,s);if(v!==prior){assert(s-last>=180);last=s;changes++;prior=v;}assert.equal(v,windowSuiteState(id,suite,r.style.use,lit,s));}
  }
 }
 assert.equal(windowCount,1180);assert.equal(suites,638);assert(changes>400);
});
test('emission controller keeps one CPU template and only marks the existing texture dirty on change',()=>{
 const rects=[{suite:'0:0',lit:true,x:4,y:5,w:10,h:8},{suite:'0:1',lit:false,x:24,y:5,w:10,h:8}];let reads=0,writes=0,dirty=0;
 const ctx={getImageData(){reads++;return {data:new Uint8Array(256*256*4)}},save(){},setTransform(){},restore(){},putImageData(){writes++},fillRect(){writes++}};
 const tex={image:{width:256},set needsUpdate(v){if(v)dirty++}},controller=livingWindows('test',{style:{use:'residential'}},{ctx,tex},rects);
 assert.equal(reads,1);assert.equal(controller.evidence().occupied,1);const first=dirty;for(let t=0;t<90;t++)controller.update(t);assert.equal(dirty,first);
 for(let t=100;t<2000;t+=25)controller.update(t);assert(writes>1&&dirty>first&&reads===1);assert.equal(controller.evidence().templateBytes,262144);controller.dispose();assert.equal(controller.evidence().suites,0);
});
test('day/night lamps, staggered beacons and independent switches are bounded',()=>{
 assert(activityLight(0)>.99&&activityLight(1)<.04);for(let i=0;i<8;i++)for(let t=0;t<300;t+=.17){const v=beaconPulse(t,i);assert(v>=0&&v<=1);}
 assert.notEqual(beaconPulse(.23,0),beaconPulse(.23,1));const normal=livingProfile();assert(normal.active&&normal.traffic&&normal.windows&&normal.beacons&&normal.signs&&normal.aircraft);
 for(const [flag,field] of [['traffic','traffic'],['windows','windows'],['beacons','beacons'],['citysigns','signs'],['aircraft','aircraft']]){const p=livingProfile('?'+flag+'=0');assert(!p[field]);for(const other of ['traffic','windows','beacons','signs','aircraft'].filter(x=>x!==field))assert(p[other]);}
 assert(!livingProfile('?living=0').active&&!livingProfile('?urban=0').active&&!livingProfile('?city=legacy').active&&!livingProfile('','quest',true).active);
});
test('runtime uses fixed instance pools, stable loop bounds and existing C emission atlases; no new scene lights',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),r=read('Providers/Browser/m05-living-city.mjs'),f=read('Providers/Browser/m05-facade-render.mjs'),b=read('Providers/Browser/skyline-basin.mjs'),s=read('Providers/Browser/showroom.mjs');
 assert(r.includes('new T.InstancedMesh(body,vehicleMat,route.count)')&&r.includes('mesh.boundingSphere=new T.Sphere')&&r.includes('nextWindow=now+500')&&r.includes('dynamic.delete(m)'));
 assert(!/new T\.(PointLight|SpotLight|WebGLRenderTarget|CubeCamera)/.test(r));assert(f.includes('livingWindows(id,recipe,e,rectangles)'));assert(b.includes('livingCity?.dispose()')&&b.includes('mountLivingCity(g,models,urbanPlan'));assert(s.includes('window.showroomQA.livingTime'));
});
