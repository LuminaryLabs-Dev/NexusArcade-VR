// Product-local immutable scene bindings for the R07 circular aquarium showroom.
export const engineRef='e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e';
export const registryRef='bf8b7efc5edd536c978cfabe7fb4150b334a5621';
export const showroomHash='48519a4a1b3f9c22651560d29ddd0072a890a928dd13707a6f28857b4c74cb18';
export const showroomBytes=10418436;
export const compressedHash='6e0bfbbc003975ffbac28220ec1d039c737108c8fa9e7da7282a1b3020609af2';
export const compressedBytes=2362418;
export const blenderSourceArchiveHash='a07f256c856aa2cd9f69278dae23d25e93d169f9da35521c96aba83229fe1506';
export const dataArchiveHash='c7c71585b28c0f54cbdaeed5a6336b38f65224219ef9e49ad74ff2398cec1521';
export const runtimeArchiveHash='f3b793ae5be7cb82d78866b727e7de18056b7766f76292db4a1f30d15f0a1cf7';
export const roomOuterRadius=14.2,aquariumRadius=2.42,aquariumWalkClearance=.40;
export const toWorld=([x,y,z])=>[x,z,-y];
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const nodeName=v=>typeof v==='string'?v:(v?.node??v?.name??v?.id??null);
export function validateBindings(layout,bindings,catalog){
 const room=layout.room??{};
 if(room.innerRadius!==undefined&&Math.abs(room.innerRadius-9.25)>.001)throw Error('Wrong R07 inner radius');
 if(room.outerRadius!==undefined&&Math.abs(room.outerRadius-roomOuterRadius)>.001)throw Error('Wrong R07 outer radius');
 if(room.sectorsPerRing!==undefined&&room.sectorsPerRing!==8)throw Error('Wrong R07 sector count');
 if(bindings.sourceSha256!==showroomHash||catalog.registryRef!==registryRef)throw Error('Wrong scene or registry revision');
 if(layout.cabinets?.length!==15||bindings.cabinetBindings?.length!==15||catalog.games?.length!==15)throw Error('Expected fifteen cabinets');
 if(layout.playerSpawns?.length!==16||bindings.playerSpawnBindings?.length!==16)throw Error('Expected sixteen player spawn bindings');
 const inner=bindings.moduleBindings?.inner??layout.modules?.inner,outer=bindings.moduleBindings?.outer??layout.modules?.outer;
 if(inner?.length!==8||outer?.length!==8)throw Error('Expected eight inner and eight outer modules');
 if(layout.aquarium?.fish?.length!==6||bindings.fishBindings?.length!==6||layout.aquarium?.bubbles?.length!==16)throw Error('Invalid aquarium population');
 const unique=new Set(),nodes=new Set(),screens=new Set();
 const result=layout.cabinets.map(c=>{
  const b=bindings.cabinetBindings.find(x=>x.gameId===c.id),g=catalog.games.find(x=>x.id===c.id);
  const cabinetNode=b?.cabinetNode??('Cabinet_'+c.id),screenNode=b?.screenNode??b?.displayNode;
  const materials=b?.screenMaterials??[b?.screenMaterial??b?.material],screenMaterial=Array.isArray(materials)?materials[0]:materials;
  if(!g||!b||unique.has(c.id)||nodes.has(cabinetNode)||screens.has(screenNode)||!finite3(c.position_m)||!finite3(c.interaction_anchor_m)||!Number.isFinite(c.rotation_z)||cabinetNode!=='Cabinet_'+c.id||screenMaterial!==c.id+' screen')throw Error('Invalid cabinet '+c.id);
  if(b.positionBlenderM&&c.position_m.some((v,i)=>Math.abs(v-b.positionBlenderM[i])>1e-6))throw Error('Cabinet placement mismatch '+c.id);
  if(b.interactionAnchorBlenderM&&c.interaction_anchor_m.some((v,i)=>Math.abs(v-b.interactionAnchorBlenderM[i])>1e-6))throw Error('Cabinet anchor mismatch '+c.id);
  unique.add(c.id);nodes.add(cabinetNode);screens.add(screenNode);
  return Object.freeze({id:c.id,title:g.title,position:toWorld(c.position_m),anchor:toWorld(c.interaction_anchor_m),rotation:c.rotation_z,cabinetNode,screenNode,screenMaterial});
 });
 const firstSlot=layout.playerSpawns[0]?.slot===1?1:0;
 for(let i=0;i<16;i++){
  const spawn=layout.playerSpawns.find(x=>x.slot===i+firstSlot)??layout.playerSpawns[i];
  const binding=bindings.playerSpawnBindings[i],name=nodeName(binding);
  const ring=String(spawn?.ring??(i<8?'inner':'outer')).toLowerCase();
  if(!spawn||!finite3(spawn.position_m??spawn.position)||ring!==(i<8?'inner':'outer'))throw Error('Invalid player spawn slot '+i);
  if(name&&name!=='PlayerSpawn_'+String(i+1).padStart(2,'0'))throw Error('Player spawn node mismatch '+i);
 }
 for(let i=0;i<6;i++){
  const f=layout.aquarium.fish[i],b=bindings.fishBindings[i];
  const fn=nodeName(f),bn=nodeName(b),ft=f.tailNode??f.tail,bt=b?.tailNode??b?.tail;
  if(!b||(fn&&bn&&fn!==bn)||(ft&&bt&&ft!==bt))throw Error('Fish binding mismatch '+i);
 }
 if(layout.modules)for(const ring of ['inner','outer'])if(layout.modules[ring]?.some((v,i)=>nodeName(v)!==nodeName((bindings.moduleBindings?.[ring]??layout.modules[ring])[i])))throw Error('Module binding mismatch '+ring);
 return Object.freeze(result);
}
export function resolvePlayerSpawns(layout,bindings){
 if(layout.playerSpawns?.length!==16||bindings.playerSpawnBindings?.length!==16)throw Error('Expected sixteen player spawns');
 const firstSlot=layout.playerSpawns[0]?.slot===1?1:0;
 return Object.freeze(Array.from({length:16},(_,slot)=>{
  const item=layout.playerSpawns.find(x=>x.slot===slot+firstSlot)??layout.playerSpawns[slot],binding=bindings.playerSpawnBindings[slot],name=nodeName(binding)??('PlayerSpawn_'+String(slot+1).padStart(2,'0'));
  if(!item)throw Error('Invalid spawn slot '+slot);
  const position=toWorld(item.position_m??item.position);
  if(!isWithinRoom(position[0],position[2]))throw Error('Spawn outside radial room '+slot);
  return Object.freeze({slot,ring:String(item.ring??(slot<8?'inner':'outer')).toLowerCase(),name,position:Object.freeze(position),rotation:item.rotation_z??item.rotation??0});
 }));
}
export function populationForPlayers(count){const players=Number.isFinite(count)?Math.max(1,Math.min(16,Math.floor(count))):1;return Object.freeze({players,inner:Math.min(8,players),outer:Math.max(0,players-8)});}
export function isWithinRoom(x,z,radius=.22){const d=Math.hypot(x,z);return Number.isFinite(x)&&Number.isFinite(z)&&d>=aquariumRadius+aquariumWalkClearance+radius&&d<=roomOuterRadius-radius;}
export function isNearCabinet(player,cabinet,maxDistance=1.20){return Math.hypot(player[0]-cabinet.anchor[0],player[2]-cabinet.anchor[2])<=maxDistance}
export function zeroActions(){return {x:0,y:0,a:false,b:false,xButton:false,yButton:false}}
export function keyboardActions(keys){return {x:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),y:Number(keys.has('KeyS'))-Number(keys.has('KeyW')),a:keys.has('Enter')||keys.has('NumpadEnter'),b:keys.has('ShiftRight'),xButton:false,yButton:keys.has('KeyE')}}
export function joystickActions(sources){const out=zeroActions();let release=false,select=false;for(const source of sources){const g=source.gamepad;if(!g)continue;if(source.handedness==='left'){const i=g.axes.length>=4?2:0;for(const [k,v] of [['x',g.axes[i]],['y',g.axes[i+1]]])out[k]=Number.isFinite(v)&&Math.abs(v)>.18?Math.max(-1,Math.min(1,v)):0;release=Boolean(g.buttons[4]?.pressed);out.yButton=Boolean(g.buttons[5]?.pressed)}if(source.handedness==='right'){out.a=Boolean(g.buttons[4]?.pressed);out.b=Boolean(g.buttons[5]?.pressed);select=Boolean(g.buttons[0]?.pressed)}}return {actions:out,release,select}}
