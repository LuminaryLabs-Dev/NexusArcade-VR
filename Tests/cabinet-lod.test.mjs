import assert from 'node:assert/strict';
import {test} from 'node:test';
import {cabinetLodDistance,cabinetLodDwellMs,selectCabinetLod,markCabinetFineDetails,createCabinetLods} from '../Providers/Browser/cabinet-lod.mjs';
function node(name,triangles=0,children=[]){
 const o={name,visible:true,userData:{},isMesh:triangles>0,geometry:{attributes:{position:{count:triangles*3}}},children,parent:null,traverse(fn){fn(this);for(const c of this.children)c.traverse(fn);}};
 for(const c of children)c.parent=o;return o;
}
function fixture(){
 const shell=node('M001_left_side_panel',120),screen=node('LiveScreen',2),controls=node('M017_joystick',40),gaiter=node('M034_JoystickDustGaiter',20),vent=node('VentMesh',12),bolt=node('Fastener',8),protectedPart=node('M033_protected',4),hidden=node('Hidden',3);
 bolt.userData.cabinetFineDetail=true;protectedPart.userData.cabinetFineDetail=true;hidden.visible=false;hidden.userData.cabinetFineDetail=true;
 const cabinet=node('Cabinet',0,[shell,screen,controls,gaiter,node('M029_VentAssembly',0,[vent]),bolt,protectedPart,hidden]);
 markCabinetFineDetails(cabinet,o=>o.name,new Set([screen,controls,protectedPart]));
 return {cabinet,shell,screen,controls,gaiter,vent,bolt,protectedPart,hidden,lod:createCabinetLods(cabinet)};
}
test('exact nominal 4 m boundary and only two levels',()=>{
 assert.equal(cabinetLodDistance,4);
 for(const [distance,want] of [[0,0],[3.999,0],[4,1],[4.001,1],[1000,1]])assert.equal(selectCabinetLod(distance),want);
 assert.equal(selectCabinetLod(20,1,true),0);assert.equal(selectCabinetLod(NaN,1),1);
});
test('stable 180 ms dwell suppresses threshold flutter',()=>{
 const {lod}=fixture();lod.update(3.5,false,null,0);assert.equal(lod.level(),0);
 lod.update(4.01,false,null,10);lod.update(3.99,false,null,80);lod.update(4.01,false,null,90);lod.update(4.01,false,null,90+cabinetLodDwellMs-1);assert.equal(lod.level(),0);
 lod.update(4.01,false,null,90+cabinetLodDwellMs);assert.equal(lod.level(),1);
 lod.update(3.99,false,null,400);lod.update(3.99,false,null,400+cabinetLodDwellMs);assert.equal(lod.level(),0);
});
test('far tier retains real shell, screen, controls and previously hidden objects',()=>{
 const {cabinet,shell,screen,controls,gaiter,vent,bolt,protectedPart,hidden,lod}=fixture();lod.update(4,false,null,0);
 assert.equal(lod.level(),1);assert.deepEqual(lod.triangles(),[206,186]);
 for(const mesh of [cabinet,shell,screen,controls,gaiter,protectedPart])assert.equal(mesh.visible,true);
 for(const mesh of [vent,bolt,hidden])assert.equal(mesh.visible,false);
 lod.update(20,true,null,1);assert.equal(lod.level(),0);assert.equal(vent.visible,true);assert.equal(bolt.visible,true);assert.equal(hidden.visible,false);
});
test('explicit comparison supports levels 0 and 1, engagement wins',()=>{
 const {lod}=fixture();lod.update(20,false,0,0);assert.equal(lod.level(),0);lod.update(1,false,1,1);assert.equal(lod.level(),1);lod.update(20,true,1,2);assert.equal(lod.level(),0);
});
