import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GRATE,gratePattern,underlightSignal} from '../Project/Scenes/m05-grate-policy.mjs';
import {GLASS_FLOOR,visualProfile,floorTimeline} from '../Project/Scenes/m05-visual-policy.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('world-space radial grate stays in arcade annulus, has open cells and load-bearing frame',()=>{
 const p=(r,a)=>gratePattern(r*Math.cos(a),r*Math.sin(a),GLASS_FLOOR);
 assert.equal(p(3,0).inside,false);assert.equal(p(10.71,0).inside,false);
 assert.equal(p(3.10,.1).frame,1);assert.equal(p(10.68,.1).frame,1);
 assert(p(7.2,.019).metal>.99);assert(p(7.31,0).metal>.99);
 const open=p(7.32,Math.PI/GRATE.spokes);assert(open.inside&&open.frame===0&&open.metal<.01);
 assert.equal(p(7.32,Math.PI/GRATE.spokes).unresolved,0);
 assert.equal(gratePattern(7.32,0,GLASS_FLOOR,.2).unresolved,1);
 assert.equal(GRATE.segments*2,320);assert.equal(GRATE.height,.025);
 for(let r=3.08;r<=10.7;r+=.07)for(let a=-Math.PI;a<Math.PI;a+=.051){const m=p(r,a);assert(m.metal>=0&&m.metal<=1&&m.frame<=m.metal&&m.edge>=0&&m.edge<=1);}
});
test('underlight follows source color and intensity, not constant lights',()=>{
 assert.deepEqual(underlightSignal([0,0,0]).emission,[0,0,0]);
 assert.deepEqual(underlightSignal([1,1,1],0).emission,[0,0,0]);
 const red=underlightSignal([1,0,0]);assert(red.emission[0]>0&&red.emission[1]===0&&red.emission[2]===0);
 const blue=underlightSignal([0,0,1]);assert(blue.emission[2]>0&&blue.emission[0]===0);
 assert(underlightSignal([.2,.2,.2]).luma<underlightSignal([.8,.8,.8]).luma);
 assert(underlightSignal([.2,.2,.2]).emission[0]<underlightSignal([.8,.8,.8]).emission[0]);
 assert(underlightSignal([1,1,1]).emission.every(v=>v<=GRATE.glow+1e-10));
 assert.equal(floorTimeline(294).blend,.5);assert.equal(floorTimeline(300).current,1);
});
test('one cutout draw shares existing floor uniforms; receivers remain bounded and displays excluded',()=>{
 const src=read('Providers/Browser/m05-grate.mjs'),floor=read('Providers/Browser/m05-floor.mjs'),main=read('Providers/Browser/showroom.mjs');
 assert(src.includes('new T.RingGeometry(GLASS_FLOOR.innerRadius,GLASS_FLOOR.outerRadius,GRATE.segments,1)'));assert(src.includes('alphaTest:.5,transparent:false'));assert(src.includes('uFloorA,uFloorB'));assert(src.includes('uFloorBlend'));assert(src.includes('o===model.display'));assert(src.includes('spillInside*spillHeight'));assert(src.includes('receiverCompiled'));
 assert(!/new T\.(PointLight|SpotLight|WebGLRenderTarget)/.test(src));assert(floor.includes('createIlluminatedGrate(deck,dynamic,u,glassUniforms)'));assert(main.includes('attachReceivers(models.values())'));
 assert(visualProfile().grate);assert(!visualProfile('?grate=0').grate&&visualProfile('?grate=0').floor);assert(!visualProfile('?floor=0').grate);assert(!visualProfile('?features=0').grate);assert(!visualProfile('','quest','balanced',true).grate);
});
