import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import hashes from '../../Assets/ProductionSource/M03/asset-hashes.json';
import {species,placement,plantScale,plantLOD} from './m03-plant-policy.mjs';

const base='./assets/m03/';
const digest=async bytes=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(v=>v.toString(16).padStart(2,'0')).join('');
async function model(file,signal){
 const r=await fetch(base+file,{signal});if(!r.ok)throw Error(`M03 ${file}: HTTP ${r.status}`);
 const compressed=await r.arrayBuffer(),expected=hashes[file];if(!expected||compressed.byteLength!==expected.bytes||await digest(compressed)!==expected.sha256)throw Error('M03 asset integrity: '+file);
 const bytes=await new Response(new Blob([compressed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return new GLTFLoader().parseAsync(bytes,'');
}
export async function loadM03Environment({budgeted=false}={}){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),25000);
 try{
  const results=budgeted?[]:await Promise.all([0,1,2,3].map(i=>model(`botanical-${i}.glb.gz`,controller.signal)).concat(model('bench.glb.gz',controller.signal)));
  const plants=new Map(species.map(id=>[id,[]]));
  for(let asset=0;asset<4;asset++){const result=budgeted?await model(`botanical-${asset}.glb.gz`,controller.signal):results[asset];
   result.scene.updateMatrixWorld(true);
   result.scene.traverse(o=>{
    if(!o.isMesh)return;const m=/^plant__(.+)__LOD([01])$/.exec(o.name);if(!m||!plants.has(m[1]))throw Error('Unexpected M03 botanical mesh '+o.name);
    const pair=plants.get(m[1]),tier=Number(m[2]);if(pair[tier])throw Error('Duplicate M03 plant '+o.name);
    // Bake the GLTF node matrix; preserve Blender-authored geometry, normals and vertex pigment.
    const geometry=(budgeted&&tier===0?o.geometry:o.geometry.clone()).applyMatrix4(o.matrixWorld);geometry.computeBoundingBox();geometry.computeBoundingSphere();
    const bounds={min:geometry.boundingBox.min.toArray(),max:geometry.boundingBox.max.toArray()},triangles=(geometry.index?.count??geometry.attributes.position.count)/3;
    const material=o.material;pair[tier]=budgeted&&tier===0?{bounds,triangles}:{geometry,material,triangles,bounds};
    if(budgeted&&tier===0)geometry.dispose();
   });
  }
  for(const [id,p] of plants)if(!p[0]||!p[1]||p[1].triangles>=p[0].triangles)throw Error('Incomplete M03 plant LOD pair: '+id);
  const bench=(budgeted?await model('bench.glb.gz',controller.signal):results[4]).scene;bench.updateMatrixWorld(true);const box=new T.Box3().setFromObject(bench),size=box.getSize(new T.Vector3());
  if(box.isEmpty()||Math.abs(box.min.y)>.002||Math.abs(size.x-1.75)>.01||Math.abs(size.y-.53)>.01||Math.abs(size.z-.533)>.01)throw Error('M03 bench bounds changed');
  return {plants,bench,status:'loaded'};
 }catch(error){controller.abort();console.warn('M03 environment unavailable; retaining M02 rooftop:',error);return {status:'fallback',error:String(error?.message??error)};}
 finally{clearTimeout(timeout);}
}
export function addM03Bench(parent,assets,x,z,yaw){
 const bench=assets.bench.clone(true);bench.name='M03 Connected bench assembly';bench.position.set(x,.001,z);bench.rotation.y=yaw;parent.add(bench);return bench;
}
export function createM03Landscape(parent,assets){
 const group=new T.Group();group.name='M03 native botanical landscape';parent.add(group);
 const batches=new Map(species.map(id=>[id,{pair:assets.plants.get(id),items:[],meshes:null}]));
 const eye=new T.Vector3(),cursor=new T.Object3D();let last=-Infinity,finished=false,total=0,high=0,triangles=0;
 function add(kind,id,x,z,yaw,soilY){
  if(finished)throw Error('M03 landscape already finalized');
  for(const p of placement(kind,id)){
   const batch=batches.get(p.species),pair=batch.pair,s=plantScale(pair.map(v=>v.bounds),p.width,p.height);
   const px=x+Math.cos(yaw)*p.x+Math.sin(yaw)*p.z,pz=z-Math.sin(yaw)*p.x+Math.cos(yaw)*p.z;
   // Root sits at soil level. Same rigid transform and uniform scale for both authored representations.
   cursor.position.set(px,soilY,pz);cursor.rotation.set(0,p.yaw+yaw,0);cursor.scale.setScalar(s);cursor.updateMatrix();
   batch.items.push({x:px,z:pz,matrix:cursor.matrix.clone(),tier:1});total++;
  }
 }
 function update(ms,view,force=false){
  if(!finished||(!force&&ms-last<180))return;last=ms;
  if(view){view.getWorldPosition(eye);}else eye.set(1e6,0,1e6);
  high=0;triangles=0;
  for(const batch of batches.values()){
   if(!batch.meshes)continue;const counts=[0,0];let changed=force;
   for(const p of batch.items){const tier=plantLOD(Math.hypot(eye.x-p.x,eye.z-p.z),p.tier);if(tier!==p.tier)changed=true;p.tier=tier;counts[tier]++;}
   if(changed){const slots=[0,0];for(const p of batch.items)batch.meshes[p.tier].setMatrixAt(slots[p.tier]++,p.matrix);for(let t=0;t<2;t++){const mesh=batch.meshes[t];mesh.count=counts[t];mesh.visible=counts[t]>0;mesh.instanceMatrix.needsUpdate=true;}}
   high+=counts[0];triangles+=counts[0]*batch.pair[0].triangles+counts[1]*batch.pair[1].triangles;
  }
 }
 function finish(){
  for(const [id,batch] of batches){if(!batch.items.length)continue;batch.meshes=batch.pair.map((p,i)=>{const m=new T.InstancedMesh(p.geometry,p.material,batch.items.length);m.name=`M03 ${id} LOD${i}`;m.count=0;m.visible=false;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m;});}
  finished=true;update(0,null,true);
 }
 return {add,finish,update,evidence:()=>({status:'loaded',species:[...batches.values()].filter(b=>b.items.length).length,instances:total,high,low:total-high,triangles,near:5.5,far:6.5})};
}
