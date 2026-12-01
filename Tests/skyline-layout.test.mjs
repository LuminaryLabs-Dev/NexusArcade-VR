import assert from 'node:assert/strict';
import test from 'node:test';
import {skylineBuildings,avenueX,cityLots} from '../Project/Scenes/skyline-layout.mjs';
import {buildings} from '../Project/Scenes/skyline-architecture-data.mjs';
import {skylineScreenHeight,chooseSkylineLod} from '../Project/Scenes/skyline-lod.mjs';
const dimensions=(points,i)=>{const p=points.filter((_,n)=>n%3===i);return [Math.min(...p),Math.max(...p)]};
test('the active catalog has 25 unique positions and exactly one reviewed mesh family per lot',()=>{
 assert.equal(skylineBuildings.length,25);
 assert.equal(new Set(skylineBuildings.map(p=>p.id)).size,25);
 assert.equal(new Set(skylineBuildings.map(p=>p.x+','+p.z)).size,25);
 assert.deepEqual(Object.keys(buildings).sort(),skylineBuildings.map(p=>p.id).sort());
 for(const p of skylineBuildings){
  const near=buildings[p.id].geometry.near,far=buildings[p.id].geometry.far;
  assert(near[4].length/3<=1000&&far[4].length/3<=100&&far[4].length/3>=12,p.id);
  assert(near[4].length>far[4].length,p.id);
  assert.equal(dimensions(near[0],1)[0],0);
  assert.equal(dimensions(far[0],1)[0],0);
  assert(Math.abs(dimensions(near[0],1)[1]-dimensions(far[0],1)[1])<.45,p.id);
  const bound=Math.hypot(...[0,2].map(i=>Math.max(...dimensions(near[0],i).map(Math.abs))));
  assert(Math.hypot(p.x,p.z)-bound>20,p.id);
 }
});
test('the deep basin has a protected corridor for the avenue',()=>{
 for(const [x,z,w] of cityLots.filter(([,z])=>z<-12))assert(Math.abs(x-avenueX(z))>w/2+3.5);
 for(const {lot} of skylineBuildings.filter(o=>o.lot))assert(cityLots.some(([x,z])=>lot[0]===x&&lot[1]===z));
});
test('LOD uses projected height and does not flicker in the dead band',()=>{
 assert(skylineScreenHeight(38,50)>skylineScreenHeight(22,50));
 const sizes=[.48,.58,.64,.66,.61,.58,.60,.56,.60,.64,.67];
 const trace=sizes.reduce((a,n)=>[...a,chooseSkylineLod(a.at(-1)??'far',n)],[]);
 assert.deepEqual(trace,['far','far','far','near','near','near','near','far','far','far','near']);
});
