import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cohesionAt} from '../Project/Scenes/m05-cohesion-policy.mjs';
import {selectWebSubmissions,WEB_TRIANGLE_TARGET,WEB_TRIANGLE_LIMIT} from '../Project/Scenes/web-triangle-budget.mjs';
test('G grade is continuous, bounded and neutral when disabled',()=>{
 assert.deepEqual(cohesionAt(.5,false),{floorGain:1,spillGain:1,signGain:1,skyMix:0});
 assert.deepEqual(cohesionAt(0),{floorGain:1,spillGain:1,signGain:.72,skyMix:.35});
 assert.deepEqual(cohesionAt(1),{floorGain:.78,spillGain:.6,signGain:1,skyMix:.35});
 assert.deepEqual(cohesionAt(-1),cohesionAt(0));assert.deepEqual(cohesionAt(2),cohesionAt(1));
 assert.throws(()=>cohesionAt(NaN));let old=cohesionAt(0);
 for(let i=1;i<=100;i++){const next=cohesionAt(i/100);assert(next.floorGain<=old.floorGain&&next.spillGain<=old.spillGain&&next.signGain>=old.signGain);assert(Math.abs(next.spillGain-old.spillGain)<.01);old=next;}
});
test('under-budget frames retain every draw; overloaded frames retain mandatory and prioritize optional',()=>{
 const items=[{id:0,cost:120000,required:true},{id:1,cost:1000,required:false,priority:4,distance:9},{id:2,cost:1000,required:false,priority:2,distance:1}];
 const fit=selectWebSubmissions(items);assert.equal(fit.submitted,122000);assert.equal(fit.omitted,0);assert.deepEqual([...fit.chosen].sort(),[0,1,2]);
 const crowded=selectWebSubmissions([{...items[0],cost:240000},{...items[1],cost:30000},{...items[2],cost:10000}]);assert(crowded.ok);assert.deepEqual([...crowded.chosen],[0,2]);assert.equal(crowded.submitted,250000);assert.equal(WEB_TRIANGLE_TARGET,260000);assert.equal(WEB_TRIANGLE_LIMIT,300000);
 assert(!selectWebSubmissions([{...items[0],cost:300001}]).ok);
});
test('G uses the shared existing floor and sign shader uniforms',()=>{
 const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const features=source('Providers/Browser/m05-features.mjs'),floor=source('Providers/Browser/m05-floor.mjs'),grate=source('Providers/Browser/m05-grate.mjs'),signs=source('Providers/Browser/m05-signage.mjs');
 assert(features.includes('floor?.setCohesion(grade,air)'));assert(features.includes('signs?.update(animated,grade.signGain)'));assert(features.includes("get('cohesion')!=='0'"));
 for(const key of ['uGFloorGain','uGSpillGain','uGGlassTint'])assert(floor.includes(key));assert(grate.includes('*uFloorReady*uGSpillGain'));assert(signs.includes('uGSignGain'));
 assert(source('Providers/Browser/web-triangle-governor.mjs').includes('if(needsRanking)'));
});
