import {test} from 'node:test';import assert from 'node:assert/strict';import {readShowroomData,readAuthoredShowroomData,readShowroomAsset,sha} from '../scripts/showroom-source.mjs';
import {createArcadeProfile} from '../Kits/Multiplayer/arcade-profile.mjs';
import {validateBindings,resolvePlayerSpawns,toWorld,isWithinRoom,isNearCabinet,keyboardActions,joystickActions,zeroActions,showroomHash,showroomBytes,compressedHash,compressedBytes,registryRef} from '../Project/Scenes/scene-contract.mjs';
const {layout,bindings}=readShowroomData();const catalog={registryRef,games:layout.cabinets.map(c=>({id:c.id,title:c.title}))};const ids=validateBindings(layout,bindings,catalog);const authored=readAuthoredShowroomData();const originalIds=validateBindings(authored.layout,authored.bindings,catalog);const {packed:buf,source:glb}=readShowroomAsset();const d=JSON.parse(glb.subarray(20,20+glb.readUInt32LE(12)).toString('utf8'));
test('exact original and compressed accepted asset',()=>{assert.equal(buf.length,compressedBytes);assert.equal(sha(buf),compressedHash);assert.equal(glb.length,showroomBytes);assert.equal(sha(glb),showroomHash);assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(8),glb.length)});
test('all physical cabinets and unique display materials resolve inside actual GLB',()=>{for(const c of originalIds){const root=d.nodes.find(n=>n.name===c.cabinetNode);assert(root,c.id);const found=[];const visit=n=>{found.push(n);for(const child of n.children??[])visit(d.nodes[child])};visit(root);const screen=found.find(n=>n.name===c.screenNode);assert(screen,c.id);assert(d.meshes[screen.mesh].primitives.some(p=>d.materials[p.material].name===c.screenMaterial));for(const s of ['M017_joystick.','M018_button_x.','M019_button_y.','M020_button_a.','M021_button_b.','joystick__01.','joystick__02.','button_a__01.','button_b__01.','button_x__01.','button_y__01.'])assert.equal(found.filter(n=>n.name.startsWith(s)).length,1,c.id+' '+s);assert(root.translation.every((x,i)=>Math.abs(x-c.position[i])<1e-5));}});
test('coordinate conversion happens exactly once, all entry anchors inside room',()=>{assert.deepEqual(toWorld([2,4,1]),[2,1,-4]);for(const c of ids){assert(isWithinRoom(c.anchor[0],c.anchor[2]));assert(isNearCabinet(c.anchor,c));assert(!isNearCabinet([0,0,100],c));}assert(isWithinRoom(7,0));assert(isWithinRoom(0,-5));assert(!isWithinRoom(0,0));assert(!isWithinRoom(0,-14.2));assert(!isWithinRoom(NaN,0))});
test('registry, duplicate and scene-revision failures are rejected',()=>{assert.throws(()=>validateBindings(layout,bindings,{...catalog,registryRef:'main'}));const b=structuredClone(bindings);b.cabinetBindings[1].screenNode=b.cabinetBindings[0].screenNode;assert.throws(()=>validateBindings(layout,b,catalog));assert.throws(()=>validateBindings(layout,bindings,{...catalog,games:catalog.games.slice(1)}))});
test('keyboard uses WASD, Enter and only right Shift',()=>{assert.deepEqual(keyboardActions(new Set(['KeyW','KeyD','Enter','ShiftRight'])),{x:1,y:-1,a:true,b:true,xButton:false,yButton:false});assert.equal(keyboardActions(new Set(['ShiftLeft'])).b,false);assert.deepEqual(keyboardActions(new Set()),zeroActions())});
test('XR gamepad mapping dead zone, A/B and independent release',()=>{const p=(handedness,axes,pressed)=>({handedness,gamepad:{axes,buttons:Array.from({length:6},(_,i)=>({pressed:pressed.includes(i)}))}});let v=joystickActions([p('left',[0,0,.12,-.8],[4]),p('right',[0,0,0,0],[4,5])]);assert.equal(v.actions.x,0);assert.equal(v.actions.y,-.8);assert(v.actions.a&&v.actions.b&&v.release);assert.equal(v.actions.xButton,false);assert.deepEqual(joystickActions([]).actions,zeroActions())});

test('authored R07 spawn and cabinet work beyond the old rectangular bounds',()=>{
 const profile=createArcadeProfile(ids,isWithinRoom),start=resolvePlayerSpawns(layout,bindings)[0].position;
 const cabinet=ids.find(c=>c.anchor[2]>4.78&&!isNearCabinet(start,c)), player='alice',avatarId='avatar:'+player;
 const payload={id:avatarId,prefabId:'arcade-avatar',values:{position:start}};
 assert(start[2]>4.78);assert(cabinet.anchor[2]>4.78);
 assert(profile.authorizeSpawn({objects:[]},player,payload));
 assert(!profile.authorizeSpawn({objects:[]},player,{...payload,values:{position:[0,0,0]}}));
 const avatar={...payload,owner:player};
 const objectId='cabinet:'+cabinet.id;
 const snapshot={objects:[avatar,{id:objectId,prefabId:'arcade-cabinet'}]};
 assert(profile.authorizePatch(snapshot,player,avatarId,{position:cabinet.anchor}));
 assert(!profile.authorizePatch(snapshot,player,avatarId,{position:[0,0,14.2]}));
 assert(!profile.authorizeAcquire(snapshot,player,objectId));
 avatar.values.position=cabinet.anchor;
 assert(profile.authorizeAcquire(snapshot,player,objectId));
});
