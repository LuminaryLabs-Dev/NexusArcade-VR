import {createEngine} from 'nexusengine';
import {advanceActionLocomotion} from 'nexusengine/domains/simulation/motion/locomotion';
import {createRealtimeLocomotion} from '../../Project/Scenes/realtime-locomotion.mjs';
import {createNetworkDomain} from 'nexusengine/domains/network';
import {createSharedMultiplayerKit} from '@luminarylabs/nexus-shared-multiplayer';
import {compositionFor,factories} from 'nexusengine/kits/simulation/configured-scene-runtime/composition';
import {createAssetRegistryKit} from 'nexusengine/domains/asset/registry';
import {createUniformGridPartition,createFlatWorldSurface} from 'nexusengine/domains/world';
import {normalizeInputIntent} from 'nexusengine/domains/interaction/input';
import {analyticShapeIntersection} from 'nexusengine/domains/physics/detection';
import {createArcadeFocusKit} from '../../Kits/Arcade/focus-kit.mjs';
import {engineRef} from '../../Project/Scenes/scene-contract.mjs';
import {originalShowroomSource} from '../../Project/Scenes/web-model-source.mjs';
import {onRoof,roofRadius} from '../../Project/Scenes/rooftop-layout.mjs';
const actorId='showroom-player';
export async function createShowroomRuntime(cabinets,{loadModel,mountModel,onEvent,start,modelSource=originalShowroomSource}={}){
 if(typeof loadModel!=='function'||typeof mountModel!=='function')throw Error('Missing browser provider');
 if(!start||!onRoof(start[0],start[2]))throw Error('Invalid starting position');
 const composition=compositionFor({player:{player:true,identity:true,character:true,camera:true,collider:true}});
 const config={'action-locomotion-kit':{actorId,speed:2.0,sprintSpeed:2.0,gravity:0,groundDrag:0,groundAcceleration:48,start:{x:start[0],y:0,z:start[2]},grounded:true},'world-contact-kit':{bounds:{minX:-roofRadius,maxX:roofRadius,minZ:-roofRadius,maxZ:roofRadius},groundOffset:0},'lifecycle-progression-kit':{items:[]}};
 const kits=composition.plan.order.filter(k=>factories[k.registryId]).map(k=>factories[k.registryId](config[k.registryId]??{}));
 const engine=createEngine({kits:[...kits,...createNetworkDomain(),createSharedMultiplayerKit(),createAssetRegistryKit(),createArcadeFocusKit({cabinetIds:cabinets.map(c=>c.id),publish:onEvent})]});
 const n=engine.n;
 for(const key of ['world','scene','asset','actionLocomotion','player','character','creature','arcadeFocus','camera','input','sharedMultiplayer','multiplayerSession','multiplayerAuthority','multiplayerReplication','multiplayerTickSync'])if(!n[key])throw Error('NexusEngine capability unavailable: '+key);
 n.world.registerWorld({id:'arcade-world',seed:0,partition:createUniformGridPartition({cellSize:14,radius:0}),surface:createFlatWorldSurface(),providers:[],metadata:{name:'Nexus Arcade Showroom'}});
 n.creature.register({id:'showroom-player-body',archetype:'static-mesh',body:{provider:'showroom-browser',descriptorId:actorId},rig:{provider:'showroom-browser',descriptorId:'unrigged'},metadata:{sceneId:'showroom',worldId:'arcade-world'}});
 n.character.create({id:actorId,creatureId:'showroom-player-body',status:'active',bindings:{motionActorId:actorId},metadata:{worldId:'arcade-world'}});
 n.player.register({id:actorId,characterId:actorId,controlStatus:'enabled',metadata:{worldId:'arcade-world'}});
 n.asset.registerProvider({id:'showroom-browser-gltf',version:'1',async load(asset,context){const value=await loadModel(asset.source,context.signal);context.updateProgress(1,1,'Decoded source GLB');return {runtimeValue:value,receipt:{bytes:modelSource.bytes,sha256:modelSource.sha256},metadata:{provider:'Three GLTFLoader'}}}});
 n.asset.registerAsset({id:'showroom-model',type:'model/gltf-binary',version:modelSource.url===originalShowroomSource.url?'R07-LOD1':'R07-web-derived',providerId:'showroom-browser-gltf',contentHash:modelSource.sha256,source:{...modelSource},cache:{enabled:false}});
 n.scene.registerScene({id:'showroom',title:'Nexus Arcade Showroom',kind:'studio',hostBinding:'showroom-browser',descriptors:{worldId:'arcade-world',assetId:'showroom-model'}});
 const sceneReceipt=await n.scene.loadScene('showroom',{reload:true,hostBinding:{id:'showroom-browser',canLoad:scene=>scene.id==='showroom',async load(transition){await n.asset.request('showroom-model');const value=n.asset.getValue('showroom-model');if(!value||n.asset.getStatus('showroom-model')!=='ready')throw Error('GLB asset not ready');await mountModel(value);return {mounted:true,sceneId:transition.toSceneId}},async unload(){}}});
 if(!sceneReceipt.accepted||n.scene.getCurrentScene()?.id!=='showroom')throw Error('Engine scene mount rejected');
 let position=[...start];const radius=.22;
 const locomotion=createRealtimeLocomotion(n.actionLocomotion,advanceActionLocomotion,config['action-locomotion-kit']);
 function overlaps(point,obstacle){return analyticShapeIntersection({shapeA:{id:'player-collider',type:'sphere',radius},poseA:{position:[point[0],.65,point[2]]},shapeB:{id:obstacle.id,type:'box',halfExtents:obstacle.halfExtents},poseB:{position:obstacle.center}})?.intersects===true}
 function setPosition(p){position=[p[0],0,p[2]];n.actionLocomotion.update({position:{x:position[0],y:0,z:position[2]},velocity:{x:0,y:0,z:0},grounded:true});return [...position]}
 function blocked(p,obstacles){return !onRoof(p[0],p[2],radius)||obstacles.some(o=>overlaps(p,o))}
 function walk(dt,x,z,obstacles){const step=Number.isFinite(dt)?Math.max(0,Math.min(dt,.05)):0;if(step===0)return [...position];const intent=normalizeInputIntent({x,y:z});if(n.player.get(actorId)?.controlStatus!=='enabled')return [...position];const f=locomotion.step(step,intent.x,intent.y);if(f.idle)return [...position];const q=[f.position.x,0,f.position.z];if(blocked(q,obstacles)){const px=[q[0],0,position[2]],pz=[position[0],0,q[2]];return setPosition(!blocked(px,obstacles)?px:!blocked(pz,obstacles)?pz:position)}position=q;return [...position]}
 function setEngaged(value){if(value){n.player.disableControl(actorId);setPosition(position)}else n.player.enableControl(actorId)}
 const controller=n.camera.smoothing;controller.createController({id:'showroom-camera'});
 let lastPose=null;
 function cameraPose(eye,target,fov){const next=[...eye,...target,fov];if(lastPose&&next.every((v,i)=>Math.abs(v-lastPose[i])<1e-6))return;lastPose=next;controller.snap('showroom-camera',{position:eye,lookPoint:target,fov});}
 return {engine,focus:n.arcadeFocus,walk,canStand:(x,z,obstacles)=>Number.isFinite(x)&&Number.isFinite(z)&&!blocked([x,0,z],obstacles),setEngaged,setPosition,cameraPose,position:()=>[...position],evidence:()=>({engineRef,sharedMultiplayer:typeof n.sharedMultiplayer.createPeerGateway==='function',scene:n.scene.getCurrentScene()?.id,asset:n.asset.getStatus('showroom-model'),player:n.player.get(actorId)?.controlStatus,locomotion:locomotion.evidence(),kits:composition.ids,focus:n.arcadeFocus.snapshot()}),tick(dt){engine.tick(Math.min(.05,Math.max(0,dt||0)))}};
}
