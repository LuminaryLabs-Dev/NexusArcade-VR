import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {H,H_AXES,H_WALKS,hPoint,hBoxBounds,layoutHCabinets,planArchitectureH,architectureHEnabled} from '../Project/Scenes/m05-architecture-H.mjs';
import {requestHGameLaunch} from '../scripts/m05-architecture-proof.mjs';
import {onRoof,roofSpawn} from '../Project/Scenes/rooftop-layout.mjs';
const near=(a,b)=>assert(Math.abs(a-b)<1e-8);
const games=Array.from({length:15},(_,i)=>({id:'NXA-'+String(i+1).padStart(6,'0'),cabinetNode:'Cabinet_'+i}));
test('all original cabinet identities and the shared library face inward on four railing lines',()=>{
 const c=layoutHCabinets(games),p=planArchitectureH();
 assert.equal(c.length,16);assert.equal(new Set(c.map(v=>v.id)).size,16);assert.equal(c[15].id,'NXA-000017');assert.equal(c[15].copyFrom,games[2].cabinetNode);
 for(const [j,v] of c.entries()){const r=p.rails[v.group],a=r.a,[x,,z]=v.position,[ax,,az]=v.anchor;near(x*Math.sin(a)+z*Math.cos(a),H.cabinetRadius);near(ax*Math.sin(a)+az*Math.cos(a),H.cabinetRadius-1.32);near(Math.sin(v.rotation),-Math.sin(a));near(Math.cos(v.rotation),-Math.cos(a));assert(onRoof(ax,az,.22));assert(H.railRadius-H.cabinetRadius>1);if(j%4)near(Math.hypot(x-c[j-1].position[0],z-c[j-1].position[2]),H.cabinetPitch);}
});
test('radial routes and open arch supports share one metric plan',()=>{
 const p=planArchitectureH();assert.equal(p.arches.length,8);assert.equal(p.walks.length,4);assert(H.archInnerHalf*2>=1.8);assert(H.archClearHeight>=2.4);
 for(const a of p.arches){assert(H_WALKS.includes(a.a));const t=(H.archInnerHalf+H.archOuterHalf)/2;for(const sign of [-1,1]){const b=hBoxBounds(a.a,a.r,t*sign,.34,.40,0,H.archClearHeight);const [x,z]=hPoint(a.a,a.r);assert(x+.9<=b.min[0]+1e-8||x-.9>=b.max[0]-1e-8||z+.9<=b.min[2]+1e-8||z-.9>=b.max[2]-1e-8);}}
 assert(onRoof(roofSpawn[0],roofSpawn[2],.22));assert(H.terraceWalkRadius>H.terraceInner&&H.terraceWalkRadius<H.benchRadius-1);
});
test('terrace furniture setback and independent guard remain outside promenade',()=>{
 const p=planArchitectureH();assert.equal(p.bays.length,4);assert.equal(p.beds.length,16);assert.equal(p.foliageInstances,120);
 for(const b of p.bays){near(Math.hypot(...b.bench),H.benchRadius);assert(H.guardRadius-H.benchRadius>2);for(const f of b.fixtures){assert(f.r>H.terraceWalkRadius+2&&f.r<H.guardRadius-1);assert(H.guardHeight>=1.3);}}
 assert(architectureHEnabled());assert(!architectureHEnabled('?architecture=0'));assert(!architectureHEnabled('',true));
});
test('renderer and runtime both consume H plan with a legacy escape hatch',()=>{
 const file=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),art=file('Providers/Browser/rooftop-art.mjs'),room=file('Providers/Browser/showroom.mjs'),arch=file('Providers/Browser/m05-architecture-H.mjs');
 assert(room.includes('hEnabled?layoutHCabinets:m04Mode?candidateCabinetRows:layoutRooftop'));assert(room.includes('architecture:hEnabled?planArchitectureH():null'));
 assert(art.includes('mountArchitectureH(g,architecture,addBounds,dynamic)'));assert(arch.includes("a.id+'-foot-'+side"));assert(arch.includes('new T.InstancedMesh'));assert(!/new T\.(PointLight|SpotLight|WebGLRenderTarget)/.test(arch));assert(arch.includes('triangles>10000'));
});

// H1: the exact garden geometry that caused nine blocked promenade samples.
// Decode the existing Blender-authored position buffer, rather than inventing
// a smaller collider or relaxing the browser's canStand gate.
test('authored garden footprints clear the entire terrace and the radial walks',()=>{
 const source=readFileSync(new URL('../Providers/Browser/m01-environment-meshes.mjs',import.meta.url),'utf8');
 const packed=source.match(/"?Garden_Bed"?:\["([^"]+)"/);
 assert(packed,'Missing authored Garden_Bed position buffer');
 const bytes=Buffer.from(packed[1],'base64'),xs=[],zs=[];
 for(let i=0;i<bytes.length;i+=6){xs.push(bytes.readInt16LE(i)/1000);zs.push(bytes.readInt16LE(i+4)/1000);}
 const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
 near(w,H.gardenBedWidth);near(d,H.gardenBedDepth);
 near(Math.min(...xs),-w/2);near(Math.min(...zs),-d/2);
 assert(H.gardenOuterRadius-H.gardenInnerRadius>=d+.09,'Beds must not overlap');
 const plan=planArchitectureH(),boxes=plan.beds.map(b=>hBoxBounds(b.a,b.r,0,w,d,0,.95));
 for(const b of boxes){
  const outer=Math.max(...[b.min[0],b.max[0]].flatMap(x=>[b.min[2],b.max[2]].map(z=>Math.hypot(x,z))));
  assert(outer+.22+.1<H.terraceWalkRadius-.1,'Conservative bed bounds intrude into continuous terrace');
 }
 const gap=(x,z,b)=>Math.hypot(Math.max(b.min[0]-x,0,x-b.max[0]),Math.max(b.min[2]-z,0,z-b.max[2]));
 for(const w of plan.walks)for(let r=5.4;r<=16.01;r+=.2)for(const t of [-.8,0,.8]){
  const [x,z]=hPoint(w.a,r,t);assert(boxes.every(b=>gap(x,z,b)>.22),'Garden blocks a radial walk');
 }
});

// H2: verify ordering in the test driver, including cleanup on failure.
// This is not a substitute for the mandatory real browser/game launch.
test('H launch driver holds Enter until a request is observed, then releases even on failure',async()=>{
 for(const fail of [false,true]){
  const calls=[],page={locator(sel){assert.equal(sel,'#world');return {async focus(){calls.push('focus')}}},keyboard:{async down(k){assert.equal(k,'Enter');calls.push('down')},async up(k){assert.equal(k,'Enter');calls.push('up')}},async waitForFunction(fn,g,opts){assert.equal(typeof fn,'function');assert.equal(g,7);assert.equal(opts.timeout,30000);calls.push('ack');assert.deepEqual(calls,['focus','down','ack']);if(fail)throw Error('no acknowledged request');}};
  if(fail)await assert.rejects(requestHGameLaunch(page,7),/no acknowledged request/);else await requestHGameLaunch(page,7);
  assert.deepEqual(calls,['focus','down','ack','up']);
 }
});
