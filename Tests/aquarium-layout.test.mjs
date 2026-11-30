import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readShowroomData} from '../scripts/showroom-source.mjs';
import {floorPositions,aisleAngles,innerRadius,outerRadius,approachDepth} from '../Project/Scenes/aquarium-layout.mjs';
import {isWithinRoom,registryRef,validateBindings,resolvePlayerSpawns} from '../Project/Scenes/scene-contract.mjs';
const {layout,bindings}=readShowroomData();
const c=validateBindings(layout,bindings,{registryRef,games:layout.cabinets});
test('all fifteen packaged cabinet bindings form staggered inward-facing rows',()=>{
 assert.equal(floorPositions.filter(x=>x.ring==='inner').length,8);
 assert.equal(floorPositions.filter(x=>x.ring==='outer').length,7);
 for(const [i,b] of c.entries()){
  const [x,,z]=b.position,r=Math.hypot(x,z);
  assert(Math.abs(r-(i<8?innerRadius:outerRadius))<1e-8);
  assert(Math.hypot(Math.sin(b.rotation)+x/r,Math.cos(b.rotation)+z/r)<1e-8);
  assert(Math.abs(Math.hypot(...b.anchor)-(r-approachDepth))<1e-8);
  assert(isWithinRoom(b.anchor[0],b.anchor[2],.22));
 }
});
test('cardinal aisles stay clear of every cabinet and spawn count is unchanged',()=>{
 for(const deg of aisleAngles){
  const a=deg*Math.PI/180,s=Math.sin(a),co=Math.cos(a);
  for(const b of c){const [x,,z]=b.position;if(x*s+z*co>0)assert(Math.abs(x*co-z*s)>2.3);}
 }
 assert.equal(resolvePlayerSpawns(layout,bindings).length,16);
});
