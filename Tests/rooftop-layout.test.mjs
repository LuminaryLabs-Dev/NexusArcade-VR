import {test} from 'node:test';
import assert from 'node:assert/strict';
import {layoutRooftop,onRoof,roofSpawn,roofCenters,roofCabinetScale,roofRadius} from '../Project/Scenes/rooftop-layout.mjs';
import {readShowroomData} from '../scripts/showroom-source.mjs';
import {registryRef,validateBindings} from '../Project/Scenes/scene-contract.mjs';
const {layout,bindings}=readShowroomData();
const base=validateBindings(layout,bindings,{registryRef,games:layout.cabinets});
test('sandbox rooftop adds one cabinet identity, not a sixteenth title',()=>{
 const seats=layoutRooftop(base);
 assert.equal(base.length,15);assert.equal(seats.length,16);
 assert.equal(new Set(seats.map(c=>c.id)).size,16);
 assert.equal(seats[15].copyFrom,'Cabinet_NXA-000003');
});
test('staggered groups contain an opposite rear pair and two staggered side positions',()=>{
 const seats=layoutRooftop(base);
 assert(onRoof(roofSpawn[0],roofSpawn[2],.22));
 for(const [i,center] of roofCenters.entries()){
  const group=seats.filter(c=>c.group===i);assert.equal(group.length,4);
  const [a,b,c,d]=group;
  assert.deepEqual(group.map(x=>x.slot),['pair-inner','side-right','pair-outer','side-left']);
  const dot=(p,q)=>Math.sin(p.rotation)*Math.sin(q.rotation)+Math.cos(p.rotation)*Math.cos(q.rotation);
  assert(Math.abs(dot(a,c)+1)<1e-9);
  assert(Math.abs(dot(b,d)+1)<1e-9);
  assert(Math.abs(dot(a,b))<1e-9);
  assert(Math.abs(Math.hypot(a.position[0]-c.position[0],a.position[2]-c.position[2])-1.214)<.00001);
  for(const v of group){
   const [x,,z]=v.position,dx=x-center[0],dz=z-center[1];
   assert(Math.sin(v.rotation)*dx+Math.cos(v.rotation)*dz>0);
   assert(onRoof(v.anchor[0],v.anchor[2],.22));
  }
 }
 for(const [x,z] of [[0,0],[19.55,0],[-19.55,0],[0,19.55],[0,-19.55],[NaN,4]])assert(!onRoof(x,z,.22));
});

test('compact rooftop retains 16 outward-facing cabinets at 1.90 m with room to approach',()=>{
 const seats=layoutRooftop(base);
 assert.equal(roofCabinetScale,1.085);
 assert.equal(roofRadius,20);
 assert(onRoof(13,13,.22));
 assert(!onRoof(14,14,.22));
 assert(!onRoof(-14,14,.22));
 for(const {anchor,position} of seats){
  assert(Math.abs(Math.hypot(anchor[0]-position[0],anchor[2]-position[2])-1.32)<1e-8);
  assert(onRoof(anchor[0],anchor[2],.22));
 }
});

test('shared rooftop has authority for every cabinet, including the shared library',async()=>{
 const {createArcadeProfile,cabinetIds}=await import('../Kits/Multiplayer/arcade-profile.mjs');
 const {roofSpawn}=await import('../Project/Scenes/rooftop-layout.mjs');
 const roof=layoutRooftop(cabinetIds.map(id=>({id,cabinetNode:'Cabinet_'+id})));
 const network=createArcadeProfile(roof,onRoof);
 assert.equal(network.sceneObjects.length,16);
 const o=network.sceneObjects.at(-1);
 const player='rooftop-player',anchor=roof.at(-1).anchor;
 assert.equal(o.id,'cabinet:NXA-000017');
 assert.ok(network.authorizeSpawn({objects:[]},player,{id:'avatar:'+player,prefabId:'arcade-avatar',values:{position:roofSpawn}}));
 assert.equal(network.authorizeSpawn({objects:[]},player,{id:'avatar:'+player,prefabId:'arcade-avatar',values:{position:[0,0,0]}}),false);
 const avatar={id:'avatar:'+player,prefabId:'arcade-avatar',owner:player,values:{position:anchor}};
 assert.ok(network.authorizeAcquire({objects:[o,avatar]},player,o.id));
 assert.equal(network.authorizeAcquire({objects:[o,{...avatar,values:{position:roofSpawn}}]},player,o.id),false);
});
