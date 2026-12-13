import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {H,H_AXES,H_WALKS,hPoint,hBoxBounds,layoutHCabinets,planArchitectureH,architectureHEnabled} from '../Project/Scenes/m05-architecture-H.mjs';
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
