import {rooftopSocial} from './rooftop-social.mjs';
let social=null;
import {roofSkyFar} from './skyline-basin.mjs';
import {buildRooftop} from './rooftop-art.mjs';
import {loadM03Environment} from './m03-environment.mjs';
import {loadM04} from './m04-runtime.mjs';
import {parseM04Stability,desktopPixelRatio} from '../../Project/Scenes/m04-stability.mjs';
import {candidateCabinetRows} from '../../Project/Scenes/m04-policy.mjs';
import {layoutRooftop,onRoof,roofSpawn,roofCabinetScale} from '../../Project/Scenes/rooftop-layout.mjs';
import {createCabinetLods,markCabinetFineDetails} from './cabinet-lod.mjs';
import {createWebTriangleGovernor} from './web-triangle-governor.mjs';
import {originalShowroomSource,validateWebModelSource} from '../../Project/Scenes/web-model-source.mjs';
import {detailCabinet} from './aquarium-art.mjs';
import * as THREE from 'three';
import {Peer} from 'peerjs';
import {connectShowroom} from '../../Kits/Multiplayer/showroom-bridge.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createLiveMarquee} from './live-marquee.mjs';
import {createArcadeHost} from '../../arcade-host.mjs';
import {createShowroomRuntime} from './engine-runtime.mjs';
import {validateBindings,showroomHash,showroomBytes,compressedHash,compressedBytes,isNearCabinet,keyboardActions,joystickActions,zeroActions} from '../../Project/Scenes/scene-contract.mjs';
const roofQA=new URLSearchParams(location.search).get('roofQA')==='1';
const m04Mode=new URLSearchParams(location.search).get('m04')!=='0';
const stability=parseM04Stability(location.search,navigator.userAgent);
let webGovernor=null,modelSource=originalShowroomSource;
let m04=null,m04Lights=null;
let proofCamera=null,proofScene=null,roofMetrics=null;
function convexFootprint(points){
 const pts=points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const half=seq=>{
  const out=[];for(const p of seq){while(out.length>=2&&cross(out.at(-2),out.at(-1),p)<=1e-10)out.pop();out.push(p);}
  out.pop();return out;
 };
 return half(pts).concat(half(pts.reverse()));
}
// Measure the visible hero meshes, before static batching and before LOD substitution.
function roofGeometry(cabinet){
 const v=new THREE.Vector3(),pts=[];let best=Infinity,point=null;
 const update=(x,z)=>{const r=Math.hypot(x,z);if(r<best){best=r;point=[x,z]}};
 cabinet.traverse(o=>{
  if(!o.isMesh||!o.visible)return;
  const p=o.geometry.getAttribute('position'),idx=o.geometry.index,buffer=[];
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);const p2=[v.x,v.z];buffer.push(p2);pts.push(p2);}
  for(let i=0;i<(idx?.count??buffer.length);i+=3){
   const a=buffer[idx?idx.getX(i):i],b=buffer[idx?idx.getX(i+1):i+1],c=buffer[idx?idx.getX(i+2):i+2];
   for(const [u,w] of [[a,b],[b,c],[c,a]]){
    const dx=w[0]-u[0],dz=w[1]-u[1],den=dx*dx+dz*dz;
    const t=den?Math.max(0,Math.min(1,-(u[0]*dx+u[1]*dz)/den)):0;
    update(u[0]+t*dx,u[1]+t*dz);
   }
  }
 });
 const world=new THREE.Box3().setFromObject(cabinet,true);
 return {point,radius:best,hull:convexFootprint(pts),scale:cabinet.scale.toArray(),height:world.max.y-world.min.y};
}
function outerRadius(items){
 const v=new THREE.Vector3();let r=0;
 for(const o of items){const p=o.geometry.getAttribute('position');
  for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);r=Math.max(r,Math.hypot(v.x,v.z));}}
 return r;
}
const $=s=>document.querySelector(s),canvas=$('#world'),status=$('#status'),hint=$('#hint'),loading=$('#loading'),engageButton=$('#engage'),directory=$('#directory'),directoryButton=$('#directory-button'),gameUI=$('#gameui'),xrButton=$('#xr');
const keys=new Set(),accepted=new Set(['KeyW','KeyA','KeyS','KeyD','KeyE','Enter','NumpadEnter','ShiftRight','Escape']);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const vec=a=>new THREE.Vector3(...a);
let roomFinish=null,runtime=null,renderer=null,scene=null,rig=null,camera=null,host=null,models=new Map(),obstacles=[],cabinets=[],spawnPosition=null,session=null,selected=null,active=null,awaiting=null,beganLoad=0,launchError='',lastFrame=0,lastPaint=0,yaw=0,pitch=-.06,zoom=1.0,drag=null,error='',ready=false,lastXRRelease=false,frameCount=0,renderStats={},geometryStats={},touchPointer=null;
let multiplayer=null,netState='connecting',engagePending=false,engageGeneration=0,networkClosed=false;const remoteAvatars=new Map(),occupied=new Set();
const netLabel=$('#network-status'),soloButton=$('#network-solo'),retryButton=$('#network-retry');
function netStatus(state,message){netState=state;netLabel.textContent=message;soloButton.hidden=state!=='failed';retryButton.hidden=state!=='failed';if(ready)syncUI()}
function applyRemote(avatars){const wanted=new Set(avatars.map(a=>a.id));for(const [id,mesh] of remoteAvatars)if(!wanted.has(id)){scene.remove(mesh);mesh.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});remoteAvatars.delete(id)}for(const a of avatars){const state=a.state;if(!state||!Array.isArray(state.position))continue;let mesh=remoteAvatars.get(a.id);if(!mesh){mesh=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.18,.65,4,8),new THREE.MeshStandardMaterial({color:0x6f8da0}));body.position.y=.85;mesh.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.13,12,8),new THREE.MeshStandardMaterial({color:0xd9ae76}));head.position.y=1.55;mesh.add(head);mesh.userData.head=head;mesh.userData.hands=['left','right'].map(()=>{const hand=new THREE.Mesh(new THREE.SphereGeometry(.075,8,6),new THREE.MeshStandardMaterial({color:0xd9ae76}));mesh.add(hand);return hand});scene.add(mesh);remoteAvatars.set(a.id,mesh)}mesh.position.fromArray(state.position);mesh.quaternion.fromArray(state.rotation);const local=v=>vec(v).sub(mesh.position).applyQuaternion(mesh.quaternion.clone().invert());const head=mesh.userData.head;head.position.copy(state.headPosition?.some(v=>v!==0)?local(state.headPosition):new THREE.Vector3(0,1.55,0));if(state.headRotation)head.quaternion.copy(mesh.quaternion.clone().invert().multiply(new THREE.Quaternion(...state.headRotation)));mesh.userData.hands.forEach((hand,i)=>{const key=i===0?'leftHandPosition':'rightHandPosition';hand.visible=state.xr===true&&state[key]?.some(v=>v!==0);if(hand.visible)hand.position.copy(local(state[key]));});}}
function applyOccupancy(records){const next=new Set(records.filter(r=>r.owner&&!r.local).map(r=>r.id));const changed=next.size!==occupied.size||[...next].some(id=>!occupied.has(id));occupied.clear();for(const id of next)occupied.add(id);for(const entry of records){const model=models.get(entry.id);if(model&&model!==active){const bits=entry.controls.buttons;animateModel(model,{x:entry.controls.joystick[0],y:entry.controls.joystick[1],a:!!(bits&1),b:!!(bits&2),xButton:!!(bits&4),yButton:!!(bits&8)})}}if(changed&&ready){for(const c of cabinets){const b=document.querySelector('[data-game="'+c.id+'"]');if(b)b.textContent=c.title+(occupied.has(c.id)?' · occupied':'');}syncUI();}}
function netLost(reason){engageGeneration++;if(active)release('network-authority-lost');applyRemote([]);applyOccupancy([]);for(const m of models.values())if(m!==active)animateModel(m);netStatus('failed','Room interrupted · '+reason);}
async function startNetwork(){if(m04Mode||new URLSearchParams(location.search).get('offline')==='1'){netStatus('solo',m04Mode?'M04 · solo mode':'Solo mode');return;}netStatus('connecting','Finding shared arcade room…');try{const configuration=await json('./multiplayer-config.json');const joined=await connectShowroom({service:runtime.engine.n.sharedMultiplayer,configuration,Peer,cabinets,spawnPosition,isWalkable:onRoof,onStatus:message=>{if(netState!=='failed'&&netState!=='solo')netLabel.textContent=message;},onOccupancy:applyOccupancy,onRemoteState:applyRemote,onLost:netLost});if(networkClosed||netState==='failed'||netState==='solo'){await joined?.close().catch(()=>{});return;}if(!joined)throw Error('Networking disabled');multiplayer=joined;const s=joined.state();netStatus('joined',`Room ${String(s.room.index).padStart(4,'0')} · ${s.room.count}/16`);}catch(e){if(!networkClosed&&netState!=='solo')netLost(String(e.message??e));}}
soloButton.onclick=()=>{const old=multiplayer;multiplayer=null;void old?.close().catch(()=>{});applyRemote([]);applyOccupancy([]);netStatus('solo','Solo mode · multiplayer unavailable');};retryButton.onclick=()=>location.reload();
const screenCanvas=document.createElement('canvas');screenCanvas.width=1920;screenCanvas.height=1080;
const screen=screenCanvas.getContext('2d',{alpha:false});
const liveTexture=new THREE.CanvasTexture(screenCanvas);liveTexture.colorSpace=THREE.SRGBColorSpace;liveTexture.flipY=false;liveTexture.generateMipmaps=false;liveTexture.minFilter=THREE.LinearFilter;liveTexture.magFilter=THREE.LinearFilter;
const liveMarquee=createLiveMarquee(THREE);
const liveMaterial=new THREE.MeshBasicMaterial({map:liveTexture,toneMapped:false});
const forward=new THREE.Vector3(),right=new THREE.Vector3(),lookTarget=new THREE.Vector3();
const ray=new THREE.Ray(),lodEye=new THREE.Vector3();let forcedLod=null;const xrPointers=new Set(),cabinetArt=new Map();
// Local checkpoints are not crash telemetry and can also describe ordinary reloads.
const checkpointKey='nexus-arcade-vr:m04:last-stage:v1';
let previousCheckpoint=null,checkpoint='boot',contextLost=false,firstRendered=false,debugLast=0,debugFrames=0,debugLine=null,lastProximity=null,lastMotionCheckpoint=-Infinity;
if(m04Mode){try{previousCheckpoint=JSON.parse(localStorage.getItem(checkpointKey)||'null')}catch{}}
if(m04Mode&&stability.debug){debugLine=document.createElement('span');debugLine.id='stability-debug';document.querySelector('footer').append(debugLine);}
function markStage(stage,extra={}){checkpoint=stage;if(!m04Mode)return;try{localStorage.setItem(checkpointKey,JSON.stringify({stage,quality:stability.quality,sky:stability.sky,skyline:stability.skyline,atmosphere:stability.atmosphere,cabinetLod:stability.cabinetLod,proxyOnly:stability.proxyOnly,at:new Date().toISOString(),...extra}))}catch{}if(debugLine)debugLine.textContent='M04 '+stability.quality+' · '+stage+' · previous '+(previousCheckpoint?.stage??'none');}
function recoveryLinks(){if(!m04Mode||$('#stability-recovery'))return;const box=document.createElement('div');box.id='stability-recovery';for(const [label,href] of [['Reload in M04 safe mode','./?safe=1&debug=1'],['Return to M03 solo','./?m04=0&offline=1']]){const a=document.createElement('a');a.textContent=label;a.href=href;a.style.margin='0 10px';box.append(a);}loading.append(box);}
function fail(e){error=String(e?.message??e);$('#load-detail').textContent=error;loading.hidden=false;status.textContent='Showroom unavailable';recoveryLinks();console.error(e)}
function stopRendering(reason,e){ready=false;markStage(reason);try{renderer?.setAnimationLoop(null);resetInput();if(active)release(reason)}catch{}if(session)void session.end().catch(()=>{});fail(e)}
function installContextDiagnostics(){
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextLost=true;stopRendering('context-lost',new Error('Graphics context lost. Reload in safe mode or return to M03.'));});
 canvas.addEventListener('webglcontextrestored',()=>{if(contextLost)$('#load-detail').textContent='Graphics context restored. Reload to rebuild scene resources safely.';});
}
markStage('boot');
async function json(url){const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('Cannot load '+url);return r.json()}
async function digest(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('')}
async function loadModel(source,signal){
 const r=await fetch(source.url,{signal,cache:'no-cache'});if(!r.ok)throw Error('Showroom download failed');const compressed=await r.arrayBuffer();if(source.url!==modelSource.url||source.sha256!==modelSource.sha256||compressed.byteLength!==modelSource.compressedBytes||await digest(compressed)!==modelSource.compressedSha256)throw Error('Compressed showroom integrity failure');
 const bytes=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();if(bytes.byteLength!==modelSource.bytes||await digest(bytes)!==modelSource.sha256)throw Error('Showroom source integrity failure');
 return new GLTFLoader().parseAsync(bytes,'');
}
function originalName(gltf,o){const index=gltf.parser.associations.get(o)?.nodes;return Number.isInteger(index)?gltf.parser.json.nodes[index]?.name??o.name:o.name}
function named(gltf,root,name){let found=null;root.traverse(o=>{if(originalName(gltf,o)===name){if(found)throw Error('Duplicate imported node '+name);found=o}});return found}
function prefix(gltf,root,name){let found=null;root.traverse(o=>{if(originalName(gltf,o).startsWith(name)){if(found)throw Error('Duplicate imported control '+name);found=o}});return found}
function addObstacle(root,id){const box=new THREE.Box3().setFromObject(root);if(box.isEmpty())throw Error('Invalid collision bounds '+id);obstacles.push({id,center:box.getCenter(new THREE.Vector3()).toArray(),halfExtents:box.getSize(new THREE.Vector3()).multiplyScalar(.5).toArray()});return box}
function addBounds(id,min,max){const box=new THREE.Box3(new THREE.Vector3(...min),new THREE.Vector3(...max));if(box.isEmpty())throw Error('Invalid authored bounds '+id);obstacles.push({id,center:box.getCenter(new THREE.Vector3()).toArray(),halfExtents:box.getSize(new THREE.Vector3()).multiplyScalar(.5).toArray()});return box;}
function materialMatches(mesh,name){return mesh.isMesh&&[mesh.material].flat().some(m=>m?.name===name)}
function triangleCategory(o){
 for(let p=o;p;p=p.parent){
  if(p.userData.triangleCategory)return p.userData.triangleCategory;
  if(/reef school|service panel fasteners|perimeter handrail light|floor caustics/i.test(p.name))return 'decoration';
  if(/^Cabinet_NXA/i.test(p.name))return 'cabinets';
  if(/botanical|foliage|leafsprig/i.test(p.name))return 'foliage';
  if(/LA Basin|skyline/i.test(p.name))return 'city';
  if(/aquarium|reef school/i.test(p.name))return 'aquarium';
  if(/InfiniteSky|skydome/i.test(p.name))return 'sky';
 }return 'other';
}
let categoryTriangles={};
function installTriangleDiagnostics(){
 scene.traverse(o=>{if(!o.isMesh)return;const category=triangleCategory(o),before=o.onBeforeRender,after=o.onAfterRender;let count=0;
  o.onBeforeRender=function(...args){before.apply(this,args);count=args[0].info.render.triangles;};
  o.onAfterRender=function(...args){after.apply(this,args);const n=Math.max(0,args[0].info.render.triangles-count);categoryTriangles[category]=(categoryTriangles[category]??0)+n;};
 });
}
function mergeStatic(root,dynamic,target=scene){
 // Preserve the accepted scene's exact vertices, UVs and materials. Only combine
 // compatible static draw submissions. Dynamic screen and controls stay separate.
 const groups=new Map();let before=0,merged=0;root.updateMatrixWorld(true);target.updateMatrixWorld(true);const inverse=target.matrixWorld.clone().invert(),spatial=m04Mode&&target===scene,center=new THREE.Vector3();
 root.traverse(o=>{if(!o.isMesh)return;for(let node=o;node;node=node.parent)if(!node.visible)return;before++;if(dynamic.has(o)||o.isSkinnedMesh||o.isInstancedMesh||Array.isArray(o.material)||o.material.transparent||o.geometry.morphAttributes.position?.length)return;const g=o.geometry;let scope='';if(spatial){if(!g.boundingBox)g.computeBoundingBox();g.boundingBox.getCenter(center).applyMatrix4(o.matrixWorld);scope=triangleCategory(o)+'|'+Math.floor(center.x/12)+':'+Math.floor(center.z/12)+'|';}const key=scope+(o.userData.cabinetFineDetail===true?'fine|':'base|')+o.material.uuid+'|'+Object.keys(g.attributes).sort().map(k=>k+':'+g.attributes[k].itemSize+':'+g.attributes[k].array.constructor.name+':'+g.attributes[k].normalized).join(',')+'|'+Boolean(g.index);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o)});
 for(const items of groups.values()){if(items.length<2)continue;const parts=items.map(o=>o.geometry.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld)));let combined;try{combined=mergeGeometries(parts,false)}catch{}for(const p of parts)p.dispose();if(!combined)continue;const mesh=new THREE.Mesh(combined,items[0].material);mesh.name='StaticBatch_'+merged;if(spatial)mesh.userData.triangleCategory=triangleCategory(items[0]);if(items[0].userData.cabinetFineDetail===true)mesh.userData.cabinetFineDetail=true;mesh.castShadow=false;mesh.receiveShadow=false;target.add(mesh);for(const item of items)item.removeFromParent();merged+=items.length-1;}
 return {originalMeshes:before,mergedDrawsSaved:merged,remainingMeshes:before-merged};
}
async function mountModel(gltf){
 const root=gltf.scene;root.updateMatrixWorld(true);scene.add(root);const dynamic=new Set();
 const original=n=>named(gltf,root,n);const lodBatches=[];
 {
  original('NexusArcadeCircularRoom')?.removeFromParent();
  original('NexusArcadeWordmark.001')?.removeFromParent();
  for(const c of cabinets.filter(c=>c.copyFrom)){
   const source=original(c.copyFrom);if(!source)throw Error('Missing shared-library cabinet model');
   const clone=source.clone(true);
   const map=(a,b)=>{
    const association=gltf.parser.associations.get(a);
    if(association)gltf.parser.associations.set(b,association);
    a.children.forEach((child,i)=>map(child,b.children[i]));
   };
   map(source,clone);gltf.parser.associations.delete(clone);
   clone.name=c.cabinetNode;root.add(clone);
  }
  const eligible=new Set(cabinets.map(c=>c.cabinetNode));
  for(const o of [...root.children])if(/^Cabinet_NXA-/.test(originalName(gltf,o))&&!eligible.has(originalName(gltf,o)))o.removeFromParent();
  markStage('m03-assets');const environment=await loadM03Environment({budgeted:m04Mode});
  if(m04Mode){markStage('m04-assets');m04=await loadM04(stability,markStage);}
  markStage('rooftop-mount');roomFinish=buildRooftop(root,original,cabinets,{addObstacle,addBounds,dynamic,environment,m04,stability:m04Mode?stability:null,search:location.search});
  if(roofQA){
   root.updateMatrixWorld(true);
   roofMetrics={tankRadius:outerRadius([original('AquariumStonePlinth'),...roomFinish.tankFittings]),cabinets:[]};
  }
 }
 for(const c of cabinets){const cabinet=named(gltf,root,c.cabinetNode);if(!cabinet)throw Error('Missing cabinet '+c.id);
  cabinet.userData.triangleCategory='cabinets';cabinet.position.fromArray(c.position);cabinet.rotation.set(0,c.rotation,0);
  cabinet.scale.multiplyScalar(roofCabinetScale);
  if(!m04Mode)detailCabinet(cabinet);cabinet.updateMatrixWorld(true);
  if(roofMetrics){
   const m=roofGeometry(cabinet);
   roofMetrics.cabinets.push({id:c.id,...m,clearance:m.radius-roofMetrics.tankRadius});
  }
  const halo=original('CabinetFloorHalo_'+c.id),mark=original('CabinetApproachMarker_'+c.id);
  if(halo)halo.position.set(c.position[0],halo.position.y,c.position[2]);
  if(mark){mark.position.set(c.anchor[0],mark.position.y,c.anchor[2]);mark.rotation.set(0,c.rotation,0);}
  const s=named(gltf,cabinet,c.screenNode);if(!s)throw Error('Missing screen '+c.id);let display=null;s.traverse(o=>{if(materialMatches(o,c.screenMaterial)){if(display)throw Error('Duplicate display '+c.id);display=o}});if(!display)throw Error('Wrong display material '+c.id);dynamic.add(display);
  const bounds=addObstacle(cabinet,c.id),screenBounds=new THREE.Box3().setFromObject(display),center=screenBounds.getCenter(new THREE.Vector3());
  const joy=prefix(gltf,cabinet,'M017_joystick.');const shaft=joy&&prefix(gltf,joy,'joystick__01.'),ball=joy&&prefix(gltf,joy,'joystick__02.');if(!joy||!shaft||!ball)throw Error('Missing joystick assembly '+c.id);const tilt=new THREE.Group();tilt.name='AnimatedJoystick';joy.add(tilt);tilt.attach(shaft);tilt.attach(ball);tilt.traverse(o=>{if(o.isMesh)dynamic.add(o)});
  const buttons={};for(const [label,id] of Object.entries({a:'M020_button_a.',b:'M021_button_b.',xButton:'M018_button_x.',yButton:'M019_button_y.'})){const group=prefix(gltf,cabinet,id),cap=group&&prefix(gltf,group,'button_'+(label.length===1?label:label[0])+'__01.');if(!cap)throw Error('Missing button '+label+' '+c.id);cap.traverse(o=>{if(o.isMesh)dynamic.add(o)});buttons[label]={cap,home:cap.position.clone()}}
  const marquee=prefix(gltf,cabinet,'MarqueeArtwork.');
  const art=marquee?.material?.map?.image??marquee?.material?.emissiveMap?.image;
  if(marquee?.isMesh)dynamic.add(marquee);
  if(art)cabinetArt.set(c.id,art);
  markCabinetFineDetails(cabinet,o=>originalName(gltf,o),dynamic);
  lodBatches.push(mergeStatic(cabinet,dynamic,cabinet));
  cabinet.traverse(o=>{if(o.isMesh)dynamic.add(o)});
  const lod=createCabinetLods(cabinet,m04Mode?stability.cabinetLod:'dynamic');
  models.set(c.id,{c,cabinet,display,lod,marquee:marquee?.isMesh?marquee:null,attract:display.material,tilt,buttons,bounds,center,front:vec(c.anchor).sub(vec(c.position)).setY(0).normalize()});
 }
 for(const o of root.children){const name=originalName(gltf,o);if(/^(Stool_|Lounge bench|Lounge table|Planter|Reception|Queue barrier|Alcove_|Open entrance door)/.test(name))addObstacle(o,'obstacle-'+obstacles.length)}
 markStage('geometry-merge');geometryStats={...mergeStatic(root,dynamic),cabinetBatches:lodBatches.reduce((n,m)=>n+m.mergedDrawsSaved,0)};if(models.size!==cabinets.length)throw Error('Not all cabinet bindings resolved');
}
function animateModel(m,a=zeroActions()){if(!m)return;m.tilt.rotation.x=a.y*.20;m.tilt.rotation.z=-a.x*.20;for(const [k,v] of Object.entries(m.buttons)){v.cap.position.copy(v.home);if(a[k])v.cap.position.y-=.0045}}
function cameraLookAt(point,lift=0){const d=vec(point).sub(camera.getWorldPosition(new THREE.Vector3()));yaw=Math.atan2(-d.x,-d.z);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))+lift;camera.rotation.set(pitch,yaw,0,'YXZ')}
function resetInput(){keys.clear();host?.release();animateModel(active);}
function syncUI(){
 const m=active??selected,phase=runtime?.focus.snapshot().phase;
 engageButton.disabled=!ready||engagePending||(!active&&(!['joined','solo'].includes(netState)||!selected||occupied.has(selected.c.id)||!isNearCabinet(runtime.position(),selected.c)));
 engageButton.textContent=active?(phase==='library'?'LEAVE CABINET':'BACK TO LIBRARY'):'OPEN CABINET';
 engageButton.setAttribute('aria-pressed',String(Boolean(active)));
 if(!active&&ready){hint.textContent='WASD walk · drag to look · click nearby cabinet';status.textContent=m?'Cabinet '+(cabinets.indexOf(m.c)+1)+' · all games available':'Open rooftop · '+cabinets.length+' cabinets'}
 else if(phase==='library'){hint.textContent='W/S browse · Enter play · Esc leave cabinet';status.textContent=launchError||'Choose a game on the cabinet screen'}
 else if(active)hint.textContent='WASD joystick · Enter A · Right Shift B · Esc back to library · Scroll zoom';
}
function resetAttract(){if(!active)return;if(!session)cameraLookAt(active.center.toArray());liveMarquee.restore();active.display.material=active.attract;animateModel(active);active=null;awaiting=null;launchError=''}
function release(reason='manual'){xrPointers.clear();engageGeneration++;if(!runtime||!active){if(ready)syncUI();return;}if(multiplayer)void multiplayer.release().catch(()=>{});runtime.focus.release(reason);host.library();resetAttract();runtime.setEngaged(false);zoom=1;camera.fov=65;camera.updateProjectionMatrix();syncUI();canvas.focus({preventScroll:true})}
function back(){
 xrPointers.clear();
 if(!active){if(engagePending)release('cancel');else if(!directory.hidden)directoryToggle();return;}
 if(!runtime.focus.backToLibrary()){release();return;}
 awaiting=null;launchError='';liveMarquee.restore();host.library();animateModel(active);syncUI();
}
function play(gameId){
 if(!active||!gameId)return;
 const next=runtime.focus.play(gameId);if(!next)return;
 awaiting=next;beganLoad=performance.now();launchError='';if(m04Mode)markStage('game-launch',{cabinet:active.c.id,gameId});host.launch(gameId);syncUI();
}
function choose(m){if(!m||active||!isNearCabinet(runtime.position(),m.c))return false;selected=m;syncUI();return true}
function engage(m){if(!ready||active||engagePending||!m||occupied.has(m.c.id)||!['joined','solo'].includes(netState)||!isNearCabinet(runtime.position(),m.c)||!host.state().count)return false;if(!multiplayer)return engageLocal(m);engagePending=true;const ticket=++engageGeneration;syncUI();void multiplayer.acquire(m.c.id,runtime.position()).then(()=>{if(ticket!==engageGeneration||netState!=='joined'||!engageLocal(m))return multiplayer?.release()}).catch(e=>{status.textContent='Cabinet unavailable: '+e.message}).finally(()=>{engagePending=false;syncUI();});return true}
function engageLocal(m){if(!ready||active||!m||!isNearCabinet(runtime.position(),m.c)||!host.state().count)return false;if(m04Mode)markStage('cabinet-engage',{cabinet:m.c.id,position:runtime.position()});selected=m;runtime.focus.engage(m.c.id,{selected:true,inRange:true,library:true});runtime.setEngaged(true);active=m;m.display.material=liveMaterial;host.library();if(!session){cameraLookAt(m.center.toArray(),.082);camera.fov=32;camera.updateProjectionMatrix()}syncUI();canvas.focus({preventScroll:true});return true}
function selectRay(origin,direction){ray.set(origin,direction);let best=null,dist=Infinity;for(const m of models.values()){const hit=ray.intersectBox(m.bounds,new THREE.Vector3());if(!hit)continue;const d=hit.distanceTo(origin);if(d<dist){best=m;dist=d}}return best&&isNearCabinet(runtime.position(),best.c)&&dist<2.5?best:null}
function clickCabinet(clientX,clientY){const bounds=canvas.getBoundingClientRect();const p=new THREE.Vector2((clientX-bounds.left)/bounds.width*2-1,1-(clientY-bounds.top)/bounds.height*2),r=new THREE.Raycaster();r.setFromCamera(p,camera);const m=selectRay(r.ray.origin,r.ray.direction);if(m&&choose(m))engage(m);}
function approach(m){if(session||active)return;const p=vec(m.c.anchor).addScaledVector(m.front,.15);if(!onRoof(p.x,p.z)||!runtime.canStand(p.x,p.z,obstacles))return;social?.finish();const newPosition=runtime.setPosition(p.toArray());rig.position.fromArray(newPosition);cameraLookAt(m.center.toArray());choose(m);directory.hidden=true;directoryButton.setAttribute('aria-expanded','false');canvas.focus({preventScroll:true})}
function directoryToggle(){if(active)release('directory');directory.hidden=!directory.hidden;directoryButton.setAttribute('aria-expanded',String(!directory.hidden))}
function sendScreenPointer(origin,direction,type){
 if(!active)return;
 const r=new THREE.Raycaster(origin,direction,0,3);
 const hit=r.intersectObject(active.display,true)[0];
 if(!hit?.uv)return;
 const phase=runtime.focus.snapshot().phase;
 if(phase==='library'){
  if(type==='pointerdown')play(host.selectLibraryRow(hit.uv.x,hit.uv.y));
  return;
 }
 if(phase!=='playing')return;
 const f=host.frame();
 if(!f?.contentDocument)return;
 const pt=host.screenPoint(hit.uv.x,hit.uv.y);
 if(!pt)return;
 const w=f.contentWindow,{target,clientX,clientY}=pt;
 try{
  target.dispatchEvent(new w.PointerEvent(type,{bubbles:true,cancelable:true,pointerId:1,pointerType:'mouse',isPrimary:true,clientX,clientY,button:0,buttons:type==='pointerup'?0:1}));
  if(type==='pointerdown')target.dispatchEvent(new w.MouseEvent('mousedown',{bubbles:true,clientX,clientY,button:0,buttons:1}));
  if(type==='pointerup')target.dispatchEvent(new w.MouseEvent('click',{bubbles:true,clientX,clientY,button:0}));
 }catch{}
}
function inputs(){if(session){const v=joystickActions(session.inputSources);if(v.release&&!lastXRRelease&&active)back();lastXRRelease=v.release;return v.actions}return keyboardActions(keys)}
function update(t){if(!runtime||!ready)return;const dt=lastFrame?Math.min(.05,Math.max(0,(t-lastFrame)/1000)):0;lastFrame=t;frameCount++;
 if(active&&awaiting){const h=host.state();if(h.mode==='error'||t-beganLoad>90000){launchError=h.error||'No game screen. Try again or choose another game.';runtime.focus.failed(active.c.id,awaiting.generation,launchError);awaiting=null;host.library(launchError);syncUI()}else if(h.mode==='playing'&&h.canvasReady){runtime.focus.ready(active.c.id,awaiting.generation);awaiting=null;syncUI()}}
 const a=host.isGameUI()?zeroActions():inputs();const routed=runtime.focus.route(a);
 if(active){if(routed.target==='cabinet'&&routed.cabinetId===active.c.id){host.tick({...routed.actions,library:false});animateModel(active,routed.actions)}else{if(routed.target==='library')play(host.browse(routed.actions));animateModel(active)}}
 else if(routed.target==='locomotion'&&dt>0){const view=session?renderer.xr.getCamera(camera):camera;view.getWorldDirection(forward);forward.setY(0);if(forward.lengthSq()<1e-8)forward.set(0,0,-1);forward.normalize();right.crossVectors(forward,new THREE.Vector3(0,1,0)).normalize();const x=right.x*a.x-forward.x*a.y,z=right.z*a.x-forward.z*a.y;if(Math.hypot(x,z)>.05)social?.finish();const pos=runtime.walk(dt,x,z,obstacles);rig.position.fromArray(pos);if(!session){camera.getWorldDirection(forward);const pos=camera.getWorldPosition(new THREE.Vector3());const m=selectRay(pos,forward);if(m!==selected){selected=m;syncUI()}}}
 if(active&&t-lastPaint>=1000/30){host.paint(t);liveMarquee.sync(active.marquee,host.playingTitle());liveTexture.needsUpdate=true;lastPaint=t}
 if(multiplayer&&netState==='joined'){const view=session?renderer.xr.getCamera(camera):camera;const pose={position:runtime.position(),rotation:new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),yaw).toArray(),headPosition:view.getWorldPosition(new THREE.Vector3()).toArray(),headRotation:view.getWorldQuaternion(new THREE.Quaternion()).toArray(),xr:!!session};for(let i=0;i<2;i++){const g=renderer.xr.getController(i),src=session?.inputSources?.[i];if(src?.handedness==='left'||src?.handedness==='right'){const hand=src.handedness;pose[hand+'HandPosition']=g.getWorldPosition(new THREE.Vector3()).toArray();pose[hand+'HandRotation']=g.getWorldQuaternion(new THREE.Quaternion()).toArray()}}const action=routed.target==='cabinet'?routed.actions:zeroActions();multiplayer.frame(t,pose,active?{x:action.x,y:action.y,buttons:Number(action.a)+2*Number(action.b)+4*Number(action.xButton)+8*Number(action.yButton)}:null)}
 runtime.tick(dt);
 if(!session){const eye=camera.getWorldPosition(new THREE.Vector3()),target=eye.clone().add(camera.getWorldDirection(forward));runtime.cameraPose(eye.toArray(),target.toArray(),camera.fov)}
 const view=session?renderer.xr.getCamera(camera):camera;(proofCamera??view).getWorldPosition(lodEye);
 let nearest=null,nearestDistance=Infinity;for(const m of models.values()){const distance=lodEye.distanceTo(m.center);if(distance<nearestDistance){nearest=m;nearestDistance=distance;}const old=m.lod.level();m.lod.update(distance,m===active,forcedLod,t);if(m04Mode&&firstRendered&&m.lod.level()!==old)markStage('cabinet-lod',{cabinet:m.c.id,from:old,to:m.lod.level(),distance});}
 if(m04Mode&&firstRendered&&!active&&nearest){const proximity=nearestDistance<4?nearest.c.id:null;if(proximity!==lastProximity){lastProximity=proximity;markStage(proximity?'cabinet-near':'cabinet-away',{cabinet:proximity,position:runtime.position(),distance:nearestDistance});}else if(t-lastMotionCheckpoint>=5000){lastMotionCheckpoint=t;markStage(proximity?'cabinet-near':'exploring',{cabinet:proximity,position:runtime.position(),distance:nearestDistance,triangles:renderStats.triangles,operationReceipts:runtime.evidence().locomotion.operationReceipts});}}
 if(m04){m04.update(t,proofCamera??view,m04Lights);const [x,,z]=runtime.position();if(m04.entry.update({x,z,nowMs:performance.now(),locomotion:!active&&!engagePending&&!host.isGameUI()&&directory.hidden,visible:!document.hidden&&(!session||session.visibilityState==='visible')})){runtime.setEngaged(true);resetInput();void m04.launch(session).catch(fail);}}roomFinish?.update(t,proofCamera??view);social?.update(performance.now(),proofCamera??view,active?.c);const renderCamera=proofCamera??camera,auxiliary=roomFinish?.features?.update(t,proofCamera??view,renderer,m04?.daylight()??.62,m04?.airUniforms?.()??null)??0;if(m04Mode&&!firstRendered)markStage('first-render');if(debugLine)categoryTriangles={};if(proofScene)renderer.render(proofScene,renderCamera);else if(webGovernor&&!session)webGovernor.render(renderer,renderCamera,()=>renderer.render(scene,renderCamera),auxiliary);else renderer.render(scene,renderCamera);renderStats={calls:renderer.info.render.calls+auxiliary,triangles:renderer.info.render.triangles+auxiliary,auxiliaryTriangles:auxiliary,frame:frameCount,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,categoryTriangles:debugLine?{...categoryTriangles}:null,webBudget:session?null:webGovernor?.evidence()??null};if(m04Mode&&!firstRendered){firstRendered=true;markStage('first-frame');}if(debugLine){if(!debugLast)debugLast=t;debugFrames++;if(t-debugLast>=1000){const fps=Math.round(debugFrames*1000/(t-debugLast));debugLine.textContent='M04 '+stability.quality+' · '+fps+' FPS · '+renderStats.calls+' calls · '+renderStats.triangles+' tris · '+renderStats.textures+' textures · foliage '+(categoryTriangles.foliage??0)+' tris · city '+(categoryTriangles.city??0)+' tris · '+(session?'XR native scale':webGovernor?'web cap 300k':'legacy')+' · receipts '+runtime.evidence().locomotion.operationReceipts+' · previous '+(previousCheckpoint?.stage??'none');debugLast=t;debugFrames=0;}}
}
function resize(){if(!renderer||session||contextLost)return;const w=innerWidth,h=innerHeight;renderer.setPixelRatio(m04Mode?desktopPixelRatio(stability,w,h,devicePixelRatio||1):Math.min(devicePixelRatio||1,1.5,2560/Math.max(1,w),1440/Math.max(1,h)));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
async function startXR(){if(!ready||!navigator.xr||session)return;release('enter-xr');resetInput();try{const xr=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['bounded-floor']});session=xr;xr.addEventListener('end',()=>{release('xr-end');session=null;lastXRRelease=false;camera.position.set(0,1.55,0);camera.rotation.set(pitch,yaw,0,'YXZ');rig.rotation.set(0,0,0);resetInput();resize();syncUI()},{once:true});xr.addEventListener('visibilitychange',()=>{if(xr.visibilityState!=='visible'){release('xr-visibility');resetInput()}});camera.position.set(0,0,0);camera.rotation.set(0,0,0);rig.rotation.y=yaw;renderer.xr.setReferenceSpaceType('local-floor');if(m04Mode)renderer.xr.setFramebufferScaleFactor(stability.xrScale);await renderer.xr.setSession(xr);directory.hidden=true;status.textContent='WebXR · native framebuffer scale · point and trigger to engage · left X to leave'}catch(e){status.textContent='VR unavailable: '+e.message;if(session)await session.end().catch(()=>{});session=null;camera.position.set(0,1.55,0);camera.rotation.set(pitch,yaw,0,'YXZ');rig.rotation.set(0,0,0);resize()}}
async function start(){markStage('catalog');if(m04Mode)modelSource=validateWebModelSource(await json('./showroom-web-model.json'));const [layout,bindings,catalog]=await Promise.all([json('./showroom-layout.json'),json('./showroom-bindings.json'),json('./catalog.json')]);cabinets=(m04Mode?candidateCabinetRows:layoutRooftop)(validateBindings(layout,bindings,catalog));spawnPosition=roofSpawn;
 markStage('renderer-create');renderer=new THREE.WebGLRenderer({canvas,antialias:m04Mode?stability.antialias:true,preserveDrawingBuffer:false});if(m04Mode)installContextDiagnostics();markStage('renderer-created');renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;renderer.xr.enabled=true;scene=new THREE.Scene();scene.background=new THREE.Color(0x11151b);rig=new THREE.Group();camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.025,roofSkyFar);camera.position.set(0,1.55,0);camera.rotation.set(pitch,yaw,0,'YXZ');rig.add(camera);scene.add(rig);
 document.querySelector('header small').textContent='ROOFTOP ARCADE';
 const hemi=new THREE.HemisphereLight(0xa5c1f5,0x73747e,2.32);scene.add(hemi);const fill=new THREE.DirectionalLight(0xffd0a4,2.07);fill.position.set(-21,16,-14);scene.add(fill);const local=[];for(const x of [-4,0,4]){const l=new THREE.PointLight(0xffd7a3,26,8,2);l.position.set(x,2.9,-1);scene.add(l);local.push(l);}m04Lights={hemi,sun:fill,local};
 host=createArcadeHost({canvas,screen,status,libraryButton:$('#library'),uiButton:gameUI,onBack:back,artFor:id=>cabinetArt.get(id)});runtime=await createShowroomRuntime(cabinets,{loadModel,mountModel,start:spawnPosition,modelSource});rig.position.fromArray(runtime.position());
 for(const c of cabinets){const button=document.createElement('button');button.textContent=c.title;button.dataset.game=c.id;button.onclick=()=>approach(models.get(c.id));$('#game-list').append(button)}
 for(let i=0;i<2;i++){const c=renderer.xr.getController(i);rig.add(c);c.addEventListener('selectstart',()=>{social?.finish();const o=c.getWorldPosition(new THREE.Vector3()),d=new THREE.Vector3(0,0,-1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion()));if(active){if(runtime.focus.snapshot().phase==='playing')xrPointers.add(c);sendScreenPointer(o,d,'pointerdown')}else{const m=selectRay(o,d);if(m)engage(m)}});c.addEventListener('selectend',()=>{if(xrPointers.delete(c)&&active&&runtime.focus.snapshot().phase==='playing')sendScreenPointer(c.getWorldPosition(new THREE.Vector3()),new THREE.Vector3(0,0,-1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())),'pointerup')})}
 if(contextLost)throw Error('Graphics context lost during scene startup');if(m04Mode){scene.traverse(o=>{if(!o.isMesh)return;for(const m of [o.material].flat())if(m?.transmission>0){m.transmission=0;m.transparent=true;m.opacity=Math.min(m.opacity??1,.16);m.depthWrite=false;m.forceSinglePass=true;m.needsUpdate=true;}});roomFinish?.features?.attachReceivers(models.values());if(!stability.safe)social=rooftopSocial(scene,cabinets,addBounds,roofQA||new URLSearchParams(location.search).get('intro')==='0');webGovernor=createWebTriangleGovernor(scene,triangleCategory);}if(debugLine)installTriangleDiagnostics();ready=true;markStage('scene-ready');loading.hidden=true;directoryButton.disabled=false;resize();syncUI();renderer.setAnimationLoop(m04Mode?(t=>{try{update(t)}catch(e){stopRendering('render-error',e)}}):update);void startNetwork();if(navigator.xr)navigator.xr.isSessionSupported('immersive-vr').then(ok=>xrButton.disabled=!ok).catch(()=>{});window.addEventListener('resize',resize);
}
engageButton.onclick=()=>active?back():engage(selected);directoryButton.onclick=directoryToggle;xrButton.onclick=startXR;
function key(e,down){if(!ready||!accepted.has(e.code)||(host.isGameUI()&&e.code!=='Escape'))return;if(e.target?.tagName==='BUTTON'&&e.code!=='Escape')return;e.preventDefault();if(e.code==='Escape'){if(down&&!e.repeat){back()}return}if(down)keys.add(e.code);else keys.delete(e.code)}
addEventListener('keydown',e=>key(e,true),true);addEventListener('keyup',e=>key(e,false),true);addEventListener('blur',()=>setTimeout(()=>{if(document.hidden||!document.hasFocus()){resetInput();if(active)release('focus-loss')}},0));document.addEventListener('visibilitychange',()=>{if(document.hidden){resetInput();if(active)release('hidden')}});
canvas.addEventListener('pointerdown',e=>{
 if(!ready||e.button!==0||session)return;
 drag={x:e.clientX,y:e.clientY,moved:false};
 canvas.setPointerCapture(e.pointerId);
 // The game may focus its own controls on the first hit. Stealing focus on
 // the next press sends blur and pauses it before the next hit reaches it.
 if(active&&host.frame()===document.activeElement)e.preventDefault();
 else canvas.focus({preventScroll:true});
});
canvas.addEventListener('pointermove',e=>{if(!drag||session)return;if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;if(drag.moved&&!active){yaw-=e.movementX*.003;pitch=clamp(pitch-e.movementY*.003,-1.1,1.1);camera.rotation.set(pitch,yaw,0,'YXZ')}});canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved&&!session){if(!active)clickCabinet(e.clientX,e.clientY);else{const b=canvas.getBoundingClientRect(),r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);sendScreenPointer(r.ray.origin,r.ray.direction,'pointerdown');sendScreenPointer(r.ray.origin,r.ray.direction,'pointerup')}}drag=null});canvas.addEventListener('pointercancel',()=>drag=null);
canvas.addEventListener('wheel',e=>{if(!active||session)return;e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0012),.65,1.75);cameraLookAt(active.center.toArray(),.082*clamp(3-2*zoom,0,1));camera.fov=clamp(32/zoom,22,58);camera.updateProjectionMatrix()},{passive:false});
window.addEventListener('pagehide',()=>{if(m04Mode&&ready)markStage('closed');networkClosed=true;if(active||engagePending)release('pagehide');void multiplayer?.close().catch(()=>{});renderer?.setAnimationLoop(null);roomFinish?.features?.dispose();roomFinish?.dispose?.();m04?.dispose?.();liveMarquee.dispose();renderer?.dispose()});
if(m04Mode)window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
window.showroomQA={canStand:(x,z)=>Boolean(runtime?.canStand(x,z,obstacles)),state:()=>({ready,error,stability:m04Mode?{profile:stability,checkpoint,previousCheckpoint,contextLost,pixelRatio:renderer?.getPixelRatio()??null,webBudget:session?null:webGovernor?.evidence()??null,modelSource:modelSource.url}:null,network:{status:netState,count:multiplayer?.state()?.room.count??0,room:multiplayer?.state()?.room.id??null,avatars:remoteAvatars.size,occupied:[...occupied]},selected:selected?.c.id??null,active:active?.c.id??null,bindings:models.size,lods:[...models.values()].map(m=>({id:m.c.id,level:m.lod.level(),triangles:m.lod.triangles()})),cabinetLayout:cabinets.map(c=>({id:c.id,position:c.position,anchor:c.anchor,yaw:c.rotation,group:c.group,slot:c.slot})),engine:runtime?.evidence(),position:runtime?.position(),texture:[screenCanvas.width,screenCanvas.height],host:host?.state(),marquee:liveMarquee.current(),geometry:geometryStats,botanical:roomFinish?.botanicalEvidence(),m04:m04?.evidence()??null,features:roomFinish?.features?.evidence()??null,render:renderStats,zoom,cameraFov:camera?.fov,buttons:active?Object.fromEntries(Object.entries(active.buttons).map(([k,v])=>[k,v.cap.position.y-v.home.y])):null,joystick:active?[active.tilt.rotation.x,active.tilt.rotation.z]:[0,0],xr:!!session,activeFrames:document.querySelectorAll('iframe.arcade-game').length})};
if(roofQA){
 window.showroomQA.forceSkylineTier=tier=>roomFinish?.forceSkylineTier(tier);
 window.showroomQA.city=()=>roomFinish?.cityEvidence();
 window.showroomQA.urbanGraph=()=>roomFinish?.urbanGraph();
 window.showroomQA.skyline=()=>roomFinish?.skylineEvidence();
 window.showroomQA.roofGeometry=()=>roofMetrics;
 window.showroomQA.heroProof=(id,tier='near')=>{roomFinish?.setFacadeDaylight(null);if(id===null){proofScene=null;proofCamera=null;return;}const p=roomFinish.heroProof(id,tier);proofScene=p.scene;proofCamera=p.camera;proofCamera.aspect=camera.aspect;proofCamera.updateProjectionMatrix();};
 const setRoofProof=p=>{proofScene=p.scene;proofCamera=p.camera;proofCamera.aspect=camera.aspect;proofCamera.updateProjectionMatrix();};
 window.showroomQA.roofAssetProof=(id,tier='near')=>{roomFinish.setFacadeDaylight(null);setRoofProof(roomFinish.roofAssetProof(id,tier));};
 window.showroomQA.facadeProof=(id,night=false,close=false)=>setRoofProof(roomFinish.facadeProof(id,night,close));
 window.showroomQA.facadeSwatches=id=>roomFinish.facadeSwatches(id);
 window.showroomQA.facadeDaylight=value=>roomFinish.setFacadeDaylight(value);
 window.showroomQA.atmosphereTime=value=>m04?.setAtmosphereTime(value);
 window.showroomQA.roofAssemblyProof=id=>{roomFinish.setFacadeDaylight(null);setRoofProof(roomFinish.roofAssemblyProof(id));};
 window.showroomQA.overview=(on,tight=false)=>{roomFinish?.setFacadeDaylight(null);proofScene=null;
  if(!on){proofCamera=null;return;}
  const r=tight?9.5:25;proofCamera=new THREE.OrthographicCamera(-r*camera.aspect,r*camera.aspect,r,-r,.05,100);
  proofCamera.position.set(0,48,0);proofCamera.up.set(0,0,-1);proofCamera.lookAt(0,0,0);
 };
 window.showroomQA.featureTime=seconds=>roomFinish?.features?.setTime(seconds);
 window.showroomQA.featureProbe=()=>roomFinish?.features?.probe(renderer)??null;
 window.showroomQA.roofLook=(eye,target)=>{roomFinish?.setFacadeDaylight(null);proofScene=null;
  proofCamera=new THREE.PerspectiveCamera(65,camera.aspect,.5,roofSkyFar);
  proofCamera.position.fromArray(eye);proofCamera.lookAt(...target);
 };
}
if(new URLSearchParams(location.search).get('lodQA')==='1'){
 window.showroomQA.forceLod=level=>{if(level!==null&&(!Number.isInteger(level)||level<0||level>1))throw Error('Invalid comparison LOD');forcedLod=level;};
}
start().catch(e=>{if(m04Mode&&!contextLost)markStage('startup-error');fail(e)});
