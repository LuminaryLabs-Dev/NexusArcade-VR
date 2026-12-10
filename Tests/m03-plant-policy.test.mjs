import test from 'node:test';
import assert from 'node:assert/strict';
import {species,placement,plantScale,plantLOD} from '../Providers/Browser/m03-plant-policy.mjs';
import {readFileSync} from 'node:fs';
const manifest=JSON.parse(readFileSync(process.argv[2]||new URL('../Assets/ProductionSource/M03/plant-manifest.json',import.meta.url),'utf8'));
const spec=new Map(manifest.map(m=>[m.id,m]));
const bounds=m=>m.lods.map(l=>({min:[l.bounds[0][0],l.bounds[0][2],-l.bounds[1][1]],max:[l.bounds[1][0],l.bounds[1][2],-l.bounds[0][1]]}));
const items=[];
for(let s=0;s<8;s++){
 for(let i=-1;i<=1;i++)items.push(['bed',`${s}-outer-${i}`]);
 for(let i of [-1,1])items.push(['bed',`${s}-inner-${i}`]);
}
for(let i=0;i<80;i++){let a=(i+.5)*Math.PI*2/80;if(Math.min(a,Math.PI*2-a)>=.19)items.push(['hedge',String(i)]);}
for(let i=0;i<4;i++)items.push(['planter',String(i)]);
test('40 native tiers for 20 unique species within the proposed budgets or below',()=>{assert.equal(new Set(species).size,20);assert.equal(manifest.length,20);for(const m of manifest){assert.ok(m.lods[0].triangles<=25000);assert.ok(m.lods[1].triangles<=2500);assert.ok(m.lods[1].triangles<m.lods[0].triangles);assert.ok(m.lods[0].triangles>=4000);}});
test('eight sector palettes and exact M01 planting positions are deterministic, all 20 species present',()=>{let used=new Set();for(const [kind,id] of items){const p=placement(kind,id);assert.deepEqual(p,placement(kind,id));assert.equal(p.length,kind==='bed'?6:3);for(const i of p){assert.ok(spec.has(i.species));used.add(i.species);}}assert.equal(used.size,20);assert.equal(items.filter(x=>x[0]==='bed').length,40);assert.equal(items.filter(x=>x[0]==='hedge').length,76);});
test('scaled canopies fit bed or planter envelope and height cap',()=>{for(const [kind,id] of items){const limit=kind==='bed'?[1.13,.83]:kind==='hedge'?[.733,.333]:[.67,.24];for(const p of placement(kind,id)){const b=bounds(spec.get(p.species)),s=plantScale(b,p.width,p.height);for(const bb of b){const radius=Math.hypot(Math.max(Math.abs(bb.min[0]),Math.abs(bb.max[0])),Math.max(Math.abs(bb.min[2]),Math.abs(bb.max[2])))*s;assert.ok(Math.abs(p.x)+radius<=limit[0]+1e-9);assert.ok(Math.abs(p.z)+radius<=limit[1]+1e-9);assert.ok(bb.max[1]*s<=p.height+1e-9);assert.ok(bb.min[1]>=-1e-5);}}}});
test('distance hysteresis prevents LOD flutter',()=>{assert.equal(plantLOD(5.4,1),0);assert.equal(plantLOD(6,0),0);assert.equal(plantLOD(6,1),1);assert.equal(plantLOD(6.6,0),1);assert.equal(plantLOD(NaN,0),1);});
let count=0,high=0,low=0;for(const [kind,id] of items)for(const p of placement(kind,id)){count++;high+=spec.get(p.species).lods[0].triangles;low+=spec.get(p.species).lods[1].triangles;}
console.log(JSON.stringify({instances:count,allHighTriangles:high,allLowTriangles:low,assets:20}));
