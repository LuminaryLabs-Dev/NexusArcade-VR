import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {floorTimeline,FLOOR_SHADER_IDS,GLASS_FLOOR,glassFloorMasks,genreSign,signPlacement,visualProfile,cloudBankAt,bakeCloudObstacles,cloudNoise} from '../Project/Scenes/m05-visual-policy.mjs';
import {candidateCabinetRows,candidateRowRadius} from '../Project/Scenes/m04-policy.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
test('exact five-minute sequence, twelve-second smooth crossfade and wrap',()=>{
 assert.deepEqual(floorTimeline(0),{current:0,next:1,blend:0,phase:0});assert.equal(floorTimeline(288).blend,0);assert.equal(floorTimeline(294).blend,.5);assert(floorTimeline(299.999).blend>.999);
 assert.deepEqual(floorTimeline(300),{current:1,next:2,blend:0,phase:0});assert.equal(floorTimeline(600).current,2);assert.equal(floorTimeline(900).current,3);assert.equal(floorTimeline(1200).current,0);assert.throws(()=>floorTimeline(NaN));
});
test('website shader source files match immutable upstream Git blob IDs',()=>{
 const lock=JSON.parse(read('Assets/Shaders/Luminary/source-lock.json'));assert.equal(lock.repository,'LuminaryLabs-Dev/Website');assert.equal(lock.revision,'99f2240c213dc4d6c4cd67f7e566bd887bb0f708');assert.deepEqual(lock.shaders.map(s=>s.id),FLOOR_SHADER_IDS);
 for(const r of [lock.common,...lock.shaders]){const b=read('Assets/Shaders/Luminary/'+r.path.split('/').pop());assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),r.gitBlob,r.path);}
});
test('signs distinguish 15 original genres and shared cabinet; mounting stays behind machine',()=>{
 const ids=[1,2,3,4,5,6,7,8,9,10,11,13,14,15,16,17];const s=ids.map(i=>genreSign({id:'NXA-'+String(i).padStart(6,'0'),title:'Test'}));assert.equal(new Set(s.map(r=>r.genre)).size,16);assert.equal(s[9].genre,'HORROR');assert.equal(s[15].genre,'ALL GAMES');
 for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]){const c={position:[5,0,7],rotation:yaw},p=signPlacement(c);assert(Math.abs((p.x-5)*Math.sin(yaw)+(p.z-7)*Math.cos(yaw)+.28)<1e-10);assert.equal(p.y,2.55);}
});
test('web and Quest profiles have bounded pass rates and cloud slice budgets; independent isolation',()=>{
 const w=visualProfile(),q=visualProfile('','quest'),l=visualProfile('','web','low');assert(w.floor&&w.signs&&w.clouds);assert.equal(w.floorSize,384);assert.equal(w.floorHz,12);assert.equal(w.cloudBanks*w.cloudSlices*2,30);assert.equal(q.floorSize,512);assert.equal(q.floorHz,15);assert.equal(q.cloudBanks*q.cloudSlices*2,64);assert.equal(l.floorSize,256);
 for(const field of ['signs','floor','clouds']){const p=visualProfile('?'+field+'=0');assert(!p[field]);for(const other of ['signs','floor','clouds'].filter(x=>x!==field))assert(p[other]);}assert(!visualProfile('?features=0').floor);assert(w.grate&&q.grate);assert(!visualProfile('?grate=0').grate&&visualProfile('?grate=0').floor);assert(!visualProfile('?floor=0').grate);assert(!visualProfile('','quest','high',true).grate);assert(!visualProfile('','quest','high',true).clouds);
});
test('cloud obstacle map encodes solid footprint and building top, with soft edge and clear exterior',()=>{
 const m=bakeCloudObstacles([{min:[-8,-20,-8],max:[8,15,8]}],64,32),at=(x,z)=>{const i=4*(Math.floor((z/64+.5)*64)*64+Math.floor((x/64+.5)*64));return [...m.rgba.slice(i,i+4)];};
 assert.equal(at(0,0)[1],255);assert(Math.abs(at(0,0)[0]/255*112-48-15)<.5);assert(at(9,0)[1]>0&&at(9,0)[1]<255);assert.equal(at(15,0)[1],0);
 const n=cloudNoise();assert.deepEqual(n,cloudNoise());assert(n.some((v,i)=>i%4===0&&v<100));assert(n.some((v,i)=>i%4===0&&v>120));
 for(let i=0;i<4;i++)for(const t of [0,30,300,1200]){const b=cloudBankAt(i,t);assert(Object.values(b).every(Number.isFinite));assert(Math.hypot(b.x,b.z)>32);assert(b.rx>0&&b.ry>0);}
});
test('flush glass is bounded inside garden rails and outside the aquarium; all cabinet stations fit',()=>{
 const g=GLASS_FLOOR;assert.equal(g.innerRadius,3.08);assert.equal(g.outerRadius,10.7);assert(g.outerRadius<10.85&&g.outerRadius>candidateRowRadius+1.72);
 const cabinets=candidateCabinetRows([1,2,3,4,5,6,7,8,9,10,11,13,14,15,16].map(i=>{const id='NXA-'+String(i).padStart(6,'0');return {id,cabinetNode:'Cabinet_'+id,title:id};}));
 for(const c of cabinets){for(const v of [c.position,c.anchor])assert.equal(glassFloorMasks(Math.hypot(v[0],v[2])).glass,1);}
 for(const r of [0,3.079,3.08,10.7,10.701,12.25,14.7,16.25,19.84,20])assert.deepEqual(glassFloorMasks(r),{coverage:0,glass:0,rim:0});
 assert.equal(glassFloorMasks(5).glass,1);assert.equal(glassFloorMasks(8.8).glass,1);
 assert(glassFloorMasks(g.innerRadius+.05).rim>.9);assert(glassFloorMasks(g.outerRadius-.05).rim>.9);
 for(let r=0;r<=20;r+=.001){const m=glassFloorMasks(r,.035);assert(m.glass>=0&&m.rim>=0&&m.coverage<=1);assert(Math.abs(m.coverage-m.glass-m.rim)<1e-9);if(r<g.innerRadius||r>=g.outerRadius)assert.equal(m.coverage,0);}
});
test('renderer integrates physical deck material, one offscreen pass and geometry-aware depth-tested volumes',()=>{
 const floor=read('Providers/Browser/m05-floor.mjs').toString(),cloud=read('Providers/Browser/m05-clouds.mjs').toString(),showroom=read('Providers/Browser/showroom.mjs').toString();
 assert(floor.includes('depthBuffer:false,stencilBuffer:false'));assert(floor.includes('vFloorXZ=(modelMatrix*vec4(position,1.)).xz'));assert(floor.includes('1.-smoothstep(uGlassOuter-edgeAA,uGlassOuter,deckRadius)'));assert(floor.includes('m05FlatNormal'));assert(floor.includes('glassFresnel'));assert(!floor.includes('\\\\n'),'GLSL snippets must contain actual newline escapes');assert(floor.includes('additionalGeometry:0,transmission:false'));
 const art=read('Providers/Browser/rooftop-art.mjs').toString();assert(art.includes('if(!glassFloorActive)'));
 assert(cloud.includes('depthWrite:false,depthTest:true'));assert(cloud.includes('smoothstep(21.,26.,length(p.xz))'));assert(cloud.includes('float avoid=1.-solid.g'));assert(showroom.includes('renderer.render(scene,renderCamera),auxiliary)'));
});
