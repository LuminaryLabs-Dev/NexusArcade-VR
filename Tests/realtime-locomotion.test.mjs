import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRealtimeLocomotion} from '../Project/Scenes/realtime-locomotion.mjs';
import {parseM04Stability} from '../Project/Scenes/m04-stability.mjs';
import {createCabinetLods} from '../Providers/Browser/cabinet-lod.mjs';
test('10000 transient frames keep the command receipt ledger empty and state bounded',()=>{
 let state={position:{x:0,y:0,z:0},velocity:{x:0,y:0,z:0},grounded:true,sequence:0,operationReceipts:{},transitions:[]},events=0,updates=0;
 const api={getState:()=>structuredClone(state),update(p){state={...state,...structuredClone(p)};updates++;},emit(){events++;}};
 const kernel=(s,c)=>{const velocity={x:c.input.x*2,y:0,z:c.input.z*2};return {position:{x:s.position.x+velocity.x*c.delta,y:0,z:s.position.z+velocity.z*c.delta},velocity,facing:{x:1,y:0,z:0},grounded:true,jumping:false,dashing:false,gliding:false,sequence:s.sequence+1,recoveryRequired:null,intent:{mode:c.input.x||c.input.z?'move':'idle'},transitions:['landed']};};
 const a=createRealtimeLocomotion(api,kernel,{speed:2});
 for(let i=0;i<10000;i++)a.step(1/60,1,0);
 assert(Math.abs(state.position.x-10000/30)<1e-8);assert.equal(Object.keys(state.operationReceipts).length,0);assert.equal(state.transitions.length,128);assert.equal(events,10000);
 a.step(1/60,0,0);const before=updates;for(let i=0;i<1000;i++)assert(a.step(1/60,0,0).idle);
 assert.equal(updates,before);assert.deepEqual(a.evidence(),{steps:10001,idleSkips:1000,operationReceipts:0});
});
test('cabinet reduced policy does not introduce new geometry on approach or engagement; QA can override',()=>{
 const part={name:'bolt',visible:true,userData:{cabinetFineDetail:true},isMesh:true,geometry:{attributes:{position:{count:30}}},parent:null};
 const root={visible:true,traverse(fn){fn(this);fn(part);}};part.parent=root;
 const lod=createCabinetLods(root,'reduced');for(const [d,engaged,t] of [[10,false,0],[2,false,200],[1,true,400],[8,false,600]]){lod.update(d,engaged,null,t);assert.equal(lod.level(),1);assert.equal(part.visible,false);}
 lod.update(1,false,0,800);assert.equal(lod.level(),0);assert(part.visible);lod.update(1,false,null,1000);assert.equal(lod.level(),1);
});
test('web compatibility isolates MSAA, sky, skyline, dynamic lighting and foliage/cabinet transitions',()=>{
 const p=parseM04Stability('?compat=1');assert.equal(p.quality,'balanced');assert.equal(p.maxWidth,1920);assert.equal(p.maxHeight,1080);assert.equal(p.maxDpr,1);assert.equal(p.xrScale,1);assert(!p.antialias&&!p.sky&&!p.skyline&&!p.atmosphere);assert(p.proxyOnly);assert.equal(p.cabinetLod,'reduced');
 assert.equal(parseM04Stability().cabinetLod,'reduced');assert.equal(parseM04Stability('?compat=0&cabinetLod=dynamic').cabinetLod,'dynamic');assert.equal(parseM04Stability('?platform=quest&quality=high').cabinetLod,'dynamic');assert(!parseM04Stability('?msaa=0').antialias);
});
test('showroom connects pinned engine kernel to bounded realtime state, logs approach separately from launch',()=>{
 const s=readFileSync(new URL('../Providers/Browser/engine-runtime.mjs',import.meta.url),'utf8'),r=readFileSync(new URL('../Providers/Browser/showroom.mjs',import.meta.url),'utf8');
 assert(s.includes("from 'nexusengine/domains/simulation/motion/locomotion'"));assert(s.includes('createRealtimeLocomotion(n.actionLocomotion,advanceActionLocomotion'));assert(!s.includes('n.actionLocomotion.step('));assert(r.includes("markStage('cabinet-engage'")&&r.includes("markStage('game-launch'")&&r.includes("'cabinet-near'"));
});
