import test from 'node:test';
import assert from 'node:assert/strict';
import {parseM04Stability,desktopPixelRatio} from '../Project/Scenes/m04-stability.mjs';
import {meshTriangleCost,selectWebSubmissions,WEB_TRIANGLE_TARGET,WEB_TRIANGLE_LIMIT} from '../Project/Scenes/web-triangle-budget.mjs';
test('desktop defaults to compatibility and Quest is automatically identified',()=>{
 const w=parseM04Stability();assert.equal(w.platform,'web');assert(w.compat&&w.proxyOnly);assert(!w.antialias&&!w.sky&&!w.skyline&&!w.atmosphere);assert.equal(w.cabinetLod,'reduced');assert.equal(w.maxWidth,1920);assert.equal(w.maxHeight,1080);assert.equal(desktopPixelRatio(w,3840,2160,2),.5);
 const q=parseM04Stability('','Mozilla/5.0 OculusBrowser/36.0');assert.equal(q.platform,'quest');assert(!q.compat&&!q.proxyOnly);assert(q.sky&&q.skyline&&q.atmosphere&&q.antialias);assert.equal(q.xrScale,1);
 assert.equal(parseM04Stability('?platform=web','OculusBrowser').platform,'web');assert.equal(parseM04Stability('?platform=quest').platform,'quest');assert.equal(parseM04Stability('?quality=low').xrScale,1);assert.equal(parseM04Stability('?safe=1').xrScale,.7);
});
test('triangle accounting includes index ranges, grouped materials, instance count and double-sided transparency',()=>{
 const m={isInstancedMesh:true,count:12,geometry:{index:{count:90},drawRange:{start:6,count:60},groups:[{start:0,count:30,materialIndex:0},{start:30,count:60,materialIndex:1}]},material:[{visible:true},{visible:true,transparent:true,side:2}]};
 assert.equal(meshTriangleCost(m),(8+12*2)*12);
 m.material[1].forceSinglePass=true;assert.equal(meshTriangleCost(m),20*12);
 m.material[0].visible=false;assert.equal(meshTriangleCost(m),12*12);m.count=0;assert.equal(meshTriangleCost(m),0);
 assert.equal(meshTriangleCost({geometry:{attributes:{position:{count:300}}},material:{}}),100);
});
test('reserve required geometry before decoration, even when the soft target is exceeded',()=>{
 const required={id:0,cost:220000,required:true,priority:0,distance:0};
 const p=selectWebSubmissions([required,{id:1,cost:40000,priority:1,distance:1},{id:2,cost:2000000,priority:2,distance:0},{id:3,cost:6000,priority:3,distance:2}]);
 assert(p.ok);assert.equal(p.submitted,WEB_TRIANGLE_TARGET);assert.deepEqual([...p.chosen],[0,1]);assert.equal(p.omitted,2006000);
 const over=selectWebSubmissions([{...required,cost:280000},{id:1,cost:1,priority:1,distance:1}]);assert(over.ok);assert.equal(over.submitted,280000);
 assert(!selectWebSubmissions([{...required,cost:WEB_TRIANGLE_LIMIT+1}]).ok);
});
test('500 synthetic frame loads never exceed cap and never omit required geometry',()=>{
 let seed=42;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let frame=0;frame<500;frame++){const e=Array.from({length:200},(_,id)=>({id,cost:Math.floor(rand()*8000),required:id<30,priority:Math.floor(rand()*4),distance:rand()*100}));const p=selectWebSubmissions(e);assert(p.ok&&p.submitted<=WEB_TRIANGLE_LIMIT);for(const v of e)if(v.required)assert(p.chosen.has(v.id));assert.equal(p.submitted,e.filter(v=>p.chosen.has(v.id)).reduce((n,v)=>n+v.cost,0));}
});
