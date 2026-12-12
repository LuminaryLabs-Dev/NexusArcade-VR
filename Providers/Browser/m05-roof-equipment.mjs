import * as T from 'three';
import {ROOF_KIT,ROOF_ATLAS_SIZE,roofAtlasPixels,roofAssetGeometry,roofAssetInfo,heroRoofPlan,districtRoofPlan,trimRoofDistrict,roofPlanCost,batchRoofGeometry} from '../../Project/Scenes/m05-roof-kit.mjs';
const tiers=['near','middle','far'];
function geometry([p,n,u,c,i]){
 const g=new T.BufferGeometry();for(const [name,data,k] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,k));g.setIndex(i);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function roofProofScene(){
 const scene=new T.Scene();scene.background=new T.Color(0x93a3af);
 scene.add(new T.HemisphereLight(0xe5f2ff,0x74706b,2.0));const light=new T.DirectionalLight(0xffefd9,2.5);light.position.set(-35,70,42);scene.add(light);
 return scene;
}
export function mountRoofEquipment(parent,models,districtSites,dynamic,compatibility,hazeMaterial){
 const atlas=new T.DataTexture(roofAtlasPixels(),ROOF_ATLAS_SIZE,ROOF_ATLAS_SIZE,T.RGBAFormat);atlas.colorSpace=T.SRGBColorSpace;atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.generateMipmaps=true;atlas.anisotropy=4;atlas.needsUpdate=true;
 const material=hazeMaterial(new T.MeshStandardMaterial({name:'M05 shared roof equipment atlas',map:atlas,vertexColors:true,metalness:.20,roughness:.74}));
 const heroPlans=models.filter(m=>m.hero).flatMap(m=>heroRoofPlan(m.hero));
 const district=trimRoofDistrict(heroPlans,districtSites.map(s=>districtRoofPlan({...s,compat:compatibility})).filter(Boolean));
 const cost=roofPlanCost(heroPlans,district),geometryCache=new Map(),owned=new Set();
 const asset=(id,tier)=>{const key=id+':'+tier;if(!geometryCache.has(key)){const g=geometry(roofAssetGeometry(id,tier));geometryCache.set(key,g);owned.add(g);}return geometryCache.get(key);};
 for(const model of models){
  if(!model.hero)continue;const placements=heroPlans.filter(p=>p.building===model.p.id);model.roofEquipment={placements,meshes:{}};
  for(const tier of tiers){
   const g=geometry(batchRoofGeometry(placements,tier));owned.add(g);const mesh=new T.Mesh(g,material);
   mesh.name='M05 roof equipment '+model.p.id+' '+tier;mesh.userData.budgetPriority=1;mesh.visible=tier==='far';model.group.add(mesh);dynamic.add(mesh);model.roofEquipment.meshes[tier]=mesh;
  }
 }
 const batches=new Map(),pose=new T.Object3D();
 for(const p of district){const key=[p.sector,p.tier,p.id].join(':');if(!batches.has(key))batches.set(key,[]);batches.get(key).push(p);}
 for(const [key,list] of batches){
  const first=list[0],mesh=new T.InstancedMesh(asset(first.id,first.tier),material,list.length);
  for(let i=0;i<list.length;i++){const p=list[i];pose.position.set(p.x,p.y,p.z);pose.rotation.set(0,p.yaw,0);pose.scale.setScalar(p.scale);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);}
  mesh.name='M05 district roof equipment '+key;mesh.userData.budgetPriority=3;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);dynamic.add(mesh);
 }
 const inventory=ROOF_KIT.map(a=>({id:a.id,label:a.label,dimensions:roofAssetInfo(a.id).size,triangles:roofAssetInfo(a.id).triangles,placed:heroPlans.filter(p=>p.id===a.id).length+district.filter(p=>p.id===a.id).length}));
 return {assetProof(id,tier='near'){const info=roofAssetInfo(id);if(!info||!tiers.includes(tier))throw Error('Unknown roof equipment proof');const scene=roofProofScene(),mesh=new T.Mesh(asset(id,tier),material);scene.add(mesh);
   const size=Math.max(...info.size),camera=new T.PerspectiveCamera(36,16/9,.03,100);camera.position.set(size*1.60,size*1.25,size*2.30);camera.lookAt(0,info.size[1]*.48,0);return {scene,camera};},
  evidence:()=>({schemaVersion:1,assetFamilies:inventory.length,inventory,heroPlacements:heroPlans.length,districtPlacements:district.length,cost,atlasSize:ROOF_ATLAS_SIZE,atlasBytes:ROOF_ATLAS_SIZE**2*4,districtDraws:batches.size,heroMaxDraws:models.filter(m=>m.roofEquipment).length,extraLights:0,extraPasses:0,heroPlans,district}),
  dispose(){for(const g of owned)g.dispose();atlas.dispose();material.dispose();}
 };
}
export function setRoofEquipmentTier(model,tier){if(model.roofEquipment)for(const t of tiers)model.roofEquipment.meshes[t].visible=t===tier;}
export function addRoofEquipmentProof(scene,model,tier){const source=model.roofEquipment?.meshes[tier];if(source){const mesh=new T.Mesh(source.geometry,source.material);mesh.rotation.y=model.group.rotation.y;scene.add(mesh);}}
export function roofAssemblyProof(model){
 if(!model?.hero)throw Error('Unknown hero roof');
 const scene=roofProofScene(),mesh=new T.Mesh(model.near.geometry,model.near.material);mesh.rotation.y=model.group.rotation.y;scene.add(mesh);addRoofEquipmentProof(scene,model,'near');
 const pad=[...model.hero.roofPads].sort((a,b)=>b.y-a.y||a.name.localeCompare(b.name))[0],q=new T.Vector3(pad.x,pad.y,pad.z).applyAxisAngle(new T.Vector3(0,1,0),model.group.rotation.y);
 const span=Math.max(5,pad.w*2.2,pad.d*2.2),camera=new T.PerspectiveCamera(42,16/9,.1,500);camera.position.set(q.x+span*.9,q.y+span*.75,q.z+span*1.35);camera.lookAt(q.x,q.y+.42,q.z);return {scene,camera};
}
