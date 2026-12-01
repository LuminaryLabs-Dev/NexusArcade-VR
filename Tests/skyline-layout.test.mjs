import assert from 'node:assert/strict';
import test from 'node:test';
import {skylineBuildings,avenueX,cityLots} from '../Project/Scenes/skyline-layout.mjs';

test('three individually authored proof assets and independent tiers fit the strict triangle budgets',()=>{
 assert.deepEqual(skylineBuildings.map(p=>p.id),['stepped-office','corner-theater','twin-residential']);
 for(const p of skylineBuildings){
  assert(p.near.length*12<=1000 && p.far.length*12>=12 && p.far.length*12<=100);
  assert(p.near.length>p.far.length);
  assert(Math.hypot(p.x,p.z)>26);
 }
});
test('twin masses keep the same four-metre negative space and unequal heights in both tiers',()=>{
 const twins=skylineBuildings[2];
 for(const tier of [twins.near,twins.far]){
  const [l,r]=tier.slice(1,3);
  assert.equal(r[0]-r[3]/2-(l[0]+l[3]/2),4);
  assert(l[1]+l[4]>r[1]+r[4]);
 }
});
test('the deep basin has a protected corridor for the avenue',()=>{
 for(const [x,z,w] of cityLots.filter(([,z])=>z<-12))assert(Math.abs(x-avenueX(z))>w/2+3.5);
});

import {skylineLandmarks} from '../Project/Scenes/skyline-landmarks.mjs';
test('seven landmarks replace distinct blockout lots and have separate in-budget authored geometry',()=>{
 const cost=part=>part[7]?4*({ 'cut-corner':7, vault:9, 'top-slope':5 }[part[7]])-4:12;
 assert.equal(skylineLandmarks.length,7);
 assert.equal(new Set(skylineLandmarks.map(p=>p.lot.join(','))).size,7);
 for(const p of skylineLandmarks){
  assert(cityLots.some(([x,z])=>p.lot[0]===x&&p.lot[1]===z));
  const measured=lp=>lp.reduce((n,v)=>n+cost(v),0);
  assert(measured(p.near)<=1000);
  assert(measured(p.far)>=12 && measured(p.far)<=100);
  assert(measured(p.near)>measured(p.far));
 }
});

import {skylineBlocks} from '../Project/Scenes/skyline-blocks.mjs';
test('eight distinct surrounding blocks fit both mesh budgets and do not site on the avenue',()=>{
 const cost=v=>v[7]?4*({pitched:3}[v[7]])-4:12;
 assert.equal(skylineBlocks.length,8);
 const all=[...skylineBuildings,...skylineLandmarks,...skylineBlocks];
 assert.equal(new Set(all.map(p=>p.id)).size,18);
 for(const p of skylineBlocks){
  const tris=ss=>ss.reduce((n,v)=>n+cost(v),0);
  assert(tris(p.near)<=1000 && tris(p.far)<=100 && tris(p.far)>=12);
  if(p.z<-25)assert(Math.abs(p.x-avenueX(p.z))>9);
 }
});

import {skylineFinalBlocks} from '../Project/Scenes/skyline-final-blocks.mjs';
test('full downtown has 25 unique authored assets and both tiers use the same coordinates',()=>{
 const all=[...skylineBuildings,...skylineLandmarks,...skylineBlocks,...skylineFinalBlocks];
 assert.equal(all.length,25);
 assert.equal(new Set(all.map(p=>p.id)).size,25);
 assert.equal(new Set(all.map(p=>p.x+','+p.z)).size,25);
 for(const p of all){
  assert.notEqual(p.near,p.far);
  assert.equal(p.near[0][1],p.far[0][1]);
  const roof=ss=>Math.max(...ss.map(([,y,,w,h])=>y+h));
  assert(Math.abs(roof(p.near)-roof(p.far))<.4);
 }
});

import {skylineScreenHeight,chooseSkylineLod} from '../Project/Scenes/skyline-lod.mjs';
test('LOD uses projected height and does not flicker in the dead band',()=>{
 assert(skylineScreenHeight(38,50)>skylineScreenHeight(22,50));
 const sizes=[.48,.58,.64,.66,.61,.58,.60,.56,.60,.64,.67];
 const trace=sizes.reduce((a,n)=>[...a,chooseSkylineLod(a.at(-1)??'far',n)],[]);
 assert.deepEqual(trace,['far','far','far','near','near','near','near','far','far','far','near']);
});

test('city model does not enter the playable deck or block either view origin',()=>{
 const all=[...skylineBuildings,...skylineLandmarks,...skylineBlocks,...skylineFinalBlocks];
 for(const b of all){
  const bound=Math.max(...b.near.map(([x,,z,w,,d])=>Math.hypot(Math.abs(x)+w/2,Math.abs(z)+d/2)));
  assert(Math.hypot(b.x,b.z)-bound>20,b.id);
 }
});
