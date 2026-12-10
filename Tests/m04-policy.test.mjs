import test from 'node:test';
import assert from 'node:assert/strict';
import {atmosphereAt,createAtmosphereClock,createHorrorEntry,horrorGameUrl,candidateCabinetRows,candidateRowRadius,candidateCabinetPitch} from '../Project/Scenes/m04-policy.mjs';
const close=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<eps,`${a} != ${b}`);
test('cycle wraps every 720 seconds and handles negative elapsed time',()=>{
 assert.deepEqual(atmosphereAt(0),atmosphereAt(720));assert.deepEqual(atmosphereAt(117),atmosphereAt(837));assert.deepEqual(atmosphereAt(-180),atmosphereAt(540));assert.throws(()=>atmosphereAt(NaN));
});
test('dawn/day/sunset/night in correct order, city and stars respond',()=>{
 const day=atmosphereAt(180),dusk=atmosphereAt(360),night=atmosphereAt(540),dawn=atmosphereAt(0);
 close(day.sunDirection[1],1);close(night.sunDirection[1],-1);close(dawn.sunDirection[0],1);close(dusk.sunDirection[0],-1);
 assert.equal(day.stars,0);assert.equal(night.stars,1);assert.equal(night.sunIntensity,0);assert(day.sunIntensity>0);assert(night.windowIntensity>day.windowIntensity);assert(night.rooftopLightIntensity>day.rooftopLightIntensity);
});
test('cycle values are finite, bounded and smooth across entire loop',()=>{
 for(let i=0;i<=7200;i++){const s=atmosphereAt(i/10),next=atmosphereAt(i/10+.1);close(Math.hypot(...s.sunDirection),1);for(const k of ['daylight','direct','twilight','night','stars']){assert(s[k]>=0&&s[k]<=1);assert(Math.abs(s[k]-next[k])<.02);}for(const k of ['hemisphere','sunIntensity','windowIntensity','rooftopLightIntensity'])assert(Number.isFinite(s[k])&&s[k]>=0);}
});
test('clock starts at dawn and uses elapsed timestamps, not frame count',()=>{
 const c=createAtmosphereClock();assert.deepEqual(c.sample(20000),atmosphereAt(0));assert.deepEqual(c.sample(200000),atmosphereAt(180));assert.deepEqual(c.sample(200001),atmosphereAt(180.001));assert.deepEqual(c.sample(100000),atmosphereAt(180.001));assert.deepEqual(c.sample(740000),atmosphereAt(0));
});
const bounds={minX:-1,maxX:1,minZ:18,maxZ:19,dwellMs:350};
const sample=(entry,x,z,nowMs,extra={})=>entry.update({x,z,nowMs,...extra});
test('horror gateway requires full interior, dwell and one launch',()=>{
 const e=createHorrorEntry(bounds);assert(!sample(e,0,17,0));assert(!sample(e,0,18.1,100));assert(!sample(e,0,18.4,200));assert(!sample(e,0,18.4,549));assert(sample(e,0,18.4,550));assert(e.launched);assert(!sample(e,0,18.4,1000));assert.equal(horrorGameUrl,'https://luminarylabs-publish.github.io/TheWrongFloor/game/');
});
test('spawn inside does not launch; leaving and reentering rearms',()=>{
 const e=createHorrorEntry(bounds);assert(!sample(e,0,18.5,0));assert(!sample(e,0,18.5,1000));assert(!sample(e,0,17,1100));assert(!sample(e,0,18.5,1200));assert(sample(e,0,18.5,1550));
});
test('disabled locomotion and hidden page reset dwell; invalid bounds rejected',()=>{
 const e=createHorrorEntry(bounds);assert(!sample(e,0,17,0));assert(!sample(e,0,18.5,50));assert(!sample(e,0,18.5,500,{visible:false}));assert(!sample(e,0,18.5,1000,{locomotion:false}));assert(!sample(e,0,18.5,1100));assert(sample(e,0,18.5,1450));assert.throws(()=>createHorrorEntry({minX:0,maxX:.1,minZ:0,maxZ:1}));
});
const existing=Array.from({length:15},(_,i)=>({id:'NXA-'+String(i+1).padStart(6,'0'),cabinetNode:'Cabinet_NXA-'+String(i+1).padStart(6,'0')}));
test('four straight rows with existing identities and inward-facing fronts',()=>{
 const r=candidateCabinetRows(existing);assert.equal(r.length,16);assert.equal(new Set(r.map(c=>c.id)).size,16);assert.equal(r[15].copyFrom,existing[2].cabinetNode);assert.equal(r[15].id,'NXA-000017');assert.equal(existing.length,15);
 for(let group=0;group<4;group++){
  const row=r.filter(c=>c.group===group);assert.equal(row.length,4);
  for(const c of row){const [x,,z]=c.position,fx=Math.sin(c.rotation),fz=Math.cos(c.rotation);close(x*fx+z*fz,-candidateRowRadius);close(Math.hypot(c.anchor[0]-x,c.anchor[2]-z),1.32);assert(Math.hypot(c.anchor[0],c.anchor[2])>3.3);assert(Math.hypot(x,z)<10.85);}
  for(let i=1;i<4;i++)close(Math.hypot(row[i].position[0]-row[i-1].position[0],row[i].position[2]-row[i-1].position[2]),candidateCabinetPitch);
 }
});
