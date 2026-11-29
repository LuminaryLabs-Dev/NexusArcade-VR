// Product-local immutable scene bindings, not an alternative scene engine.
export const engineRef='e26a7bc19cd8b91834ac7373fcd0fe6c1c27898e';
export const registryRef='bf8b7efc5edd536c978cfabe7fb4150b334a5621';
export const showroomHash='132fbd0e83f08ab0aae2738e06cbd0b348e165a88eed6eca73ca35e17087d8e0';
export const showroomBytes=6704796;
export const compressedHash='ddd159ad5ed19f316c49ce63a6a1789fc21a9510a8ea27db59c3ebdc83eadfb9';
export const compressedBytes=1999417;
export const toWorld=([x,y,z])=>[x,z,-y];
const finite3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
export function validateBindings(layout,bindings,catalog){
 if(layout.room?.join(',')!=='14,10,3.3'||!finite3(layout.spawn)||bindings.sourceSha256!==showroomHash||catalog.registryRef!==registryRef)throw Error('Wrong scene or registry revision');
 if(layout.cabinets.length!==15||bindings.cabinetBindings.length!==15||catalog.games.length!==15)throw Error('Expected fifteen cabinets');
 const unique=new Set(),nodes=new Set(),screens=new Set();
 const result=layout.cabinets.map(c=>{
  const b=bindings.cabinetBindings.find(x=>x.gameId===c.id),g=catalog.games.find(x=>x.id===c.id);
  if(!g||!b||unique.has(c.id)||nodes.has(b.cabinetNode)||screens.has(b.screenNode)||!finite3(c.position_m)||!finite3(c.interaction_anchor_m)||!Number.isFinite(c.rotation_z)||b.cabinetNode!=='Cabinet_'+c.id||b.screenMaterials?.join()!==c.id+' screen')throw Error('Invalid cabinet '+c.id);
  if(c.position_m.some((v,i)=>v!==b.positionBlenderM[i])||c.interaction_anchor_m.some((v,i)=>Math.abs(v-b.interactionAnchorBlenderM[i])>1e-8))throw Error('Binding placement mismatch '+c.id);
  unique.add(c.id);nodes.add(b.cabinetNode);screens.add(b.screenNode);
  return Object.freeze({id:c.id,title:g.title,position:toWorld(c.position_m),anchor:toWorld(c.interaction_anchor_m),rotation:c.rotation_z,cabinetNode:b.cabinetNode,screenNode:b.screenNode,screenMaterial:b.screenMaterials[0]});
 });
 return Object.freeze(result);
}
export function isWithinRoom(x,z,radius=.22){return Number.isFinite(x)&&Number.isFinite(z)&&x>=-7+radius&&x<=7-radius&&z>=-5+radius&&z<=5-radius}
export function isNearCabinet(player,cabinet,maxDistance=1.20){return Math.hypot(player[0]-cabinet.anchor[0],player[2]-cabinet.anchor[2])<=maxDistance}
export function zeroActions(){return {x:0,y:0,a:false,b:false,xButton:false,yButton:false}}
export function keyboardActions(keys){return {x:Number(keys.has('KeyD'))-Number(keys.has('KeyA')),y:Number(keys.has('KeyS'))-Number(keys.has('KeyW')),a:keys.has('Enter')||keys.has('NumpadEnter'),b:keys.has('ShiftRight'),xButton:false,yButton:false}}
export function joystickActions(sources){const out=zeroActions();let release=false,select=false;for(const source of sources){const g=source.gamepad;if(!g)continue;if(source.handedness==='left'){const i=g.axes.length>=4?2:0;for(const [k,v] of [['x',g.axes[i]],['y',g.axes[i+1]]])out[k]=Number.isFinite(v)&&Math.abs(v)>.18?Math.max(-1,Math.min(1,v)):0;release=Boolean(g.buttons[4]?.pressed);out.yButton=Boolean(g.buttons[5]?.pressed)}if(source.handedness==='right'){out.a=Boolean(g.buttons[4]?.pressed);out.b=Boolean(g.buttons[5]?.pressed);select=Boolean(g.buttons[0]?.pressed)}}return {actions:out,release,select}}
