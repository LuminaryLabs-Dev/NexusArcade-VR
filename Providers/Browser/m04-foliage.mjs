import * as T from 'three';
import {species,placement,plantScale} from './m03-plant-policy.mjs';
import {bakeFoliageAtlas,planFoliageTiers,foliageCell,IMPOSTOR_TRIANGLES} from '../../Project/Scenes/foliage-budget.mjs';
function proxyFor(source){
 const g=source.geometry,p=g.getAttribute('position'),color=g.getAttribute('color'),positions=[],colors=[];
 for(let i=0;i<p.count;i++){positions.push(p.getX(i),p.getY(i),p.getZ(i));colors.push(color?color.getX(i):.18,color?color.getY(i):.34,color?color.getZ(i):.10);}
 const indices=Array.from({length:g.index?.count??p.count},(_,i)=>g.index?g.index.getX(i):i);
 const a=bakeFoliageAtlas(positions,colors,indices);
 if(a.coverage.some(n=>n<8))throw Error('Empty authored foliage impostor');
 const vertices=[],uv=[],ix=[];
 for(const card of a.cards){const b=vertices.length/3;vertices.push(...card.positions);uv.push(...card.uv);ix.push(b,b+1,b+2,b,b+2,b+3);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(ix);geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
 const map=new T.DataTexture(a.rgba,a.width,a.height,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.needsUpdate=true;
 const material=new T.MeshStandardMaterial({map,side:T.DoubleSide,alphaTest:.30,transparent:false,depthWrite:true,roughness:.70,metalness:0});
 return {geometry,material,triangles:IMPOSTOR_TRIANGLES};
}
export function createBudgetedLandscape(parent,assets,profile){
 const group=new T.Group();group.name='M04 budgeted native botanical landscape';group.userData.triangleCategory='foliage';parent.add(group);
 const models=new Map(),batches=new Map(),items=[],eye=new T.Vector3(),cursor=new T.Object3D();
 let last=-Infinity,finished=false,triangles=0,high=0,near=profile.plantNear,far=near+.5;
 for(const id of species){const pair=assets.plants.get(id);models.set(id,{bounds:pair.map(v=>v.bounds),tiers:[pair[1],proxyFor(pair[1])]});}
 function add(kind,id,x,z,yaw,soilY){
  if(finished)throw Error('Landscape finalized');
  for(const p of placement(kind,id)){
   const model=models.get(p.species),scale=plantScale(model.bounds,p.width,p.height),px=x+Math.cos(yaw)*p.x+Math.sin(yaw)*p.z,pz=z-Math.sin(yaw)*p.x+Math.cos(yaw)*p.z;
   cursor.position.set(px,soilY,pz);cursor.rotation.set(0,p.yaw+yaw,0);cursor.scale.setScalar(scale);cursor.updateMatrix();
   const key=p.species+'|'+foliageCell(px,pz);
   if(!batches.has(key))batches.set(key,{key,model,items:[],meshes:null});
   const item={x:px,z:pz,matrix:cursor.matrix.clone(),tier:1,nearTriangles:model.tiers[0].triangles,index:items.length};
   items.push(item);batches.get(key).items.push(item);
  }
 }
 function update(ms,view,force=false){
  if(!finished||(!force&&ms-last<180))return;last=ms;
  if(view){view.getWorldPosition(eye);group.worldToLocal(eye);}else eye.set(1e6,0,1e6);
  const plan=planFoliageTiers(items,profile.plantBudget,eye.x,eye.z,profile.proxyOnly?0:near,profile.proxyOnly?0:far);triangles=plan.triangles;high=plan.nearCount;
  for(const b of batches.values()){
   let changed=force;for(const p of b.items){const tier=plan.tiers[p.index];if(p.tier!==tier)changed=true;p.tier=tier;}if(!changed)continue;
   const counts=[0,0];for(const p of b.items)b.meshes[p.tier].setMatrixAt(counts[p.tier]++,p.matrix);
   for(let t=0;t<2;t++){const mesh=b.meshes[t];mesh.count=counts[t];mesh.visible=counts[t]>0;mesh.instanceMatrix.needsUpdate=true;if(mesh.visible)mesh.computeBoundingSphere();}
  }
 }
 function finish(){
  for(const b of batches.values()){b.meshes=b.model.tiers.map((p,i)=>{const m=new T.InstancedMesh(p.geometry,p.material,b.items.length);m.name='M04 foliage '+b.key+' LOD'+i;m.count=0;m.visible=false;m.frustumCulled=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(m);return m;});}
  finished=true;update(0,null,true);
 }
 return {add,finish,update,evidence:()=>({status:'loaded',mode:'budgeted-impostors',species:models.size,instances:items.length,high,low:items.length-high,triangles,budget:profile.plantBudget,proxyTriangles:IMPOSTOR_TRIANGLES,near,far,batches:batches.size})};
}
