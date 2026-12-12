import * as T from 'three';
import {cityRandom} from '../../Project/Scenes/m05-modern-city.mjs';
import {D_LIMITS} from '../../Project/Scenes/m05-urban-density.mjs';
import {INFILL_FORMS,infillPrototype,infillCost,urbanStreetGeometry,urbanDetailPrototype,urbanDetailCost} from '../../Project/Scenes/m05-urban-geometry.mjs';
import {facadeTextureC} from './m05-facade-render.mjs';
import {modernArchitectureTexture} from './m05-city-appearance.mjs';
const styles=['glass','brick','residential'],tints=[0xa7bbc3,0xc6b5a5,0xc6c2ad];
function atlas(kind,facades){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const ctx=canvas.getContext('2d');if(!ctx)throw Error('D facade atlas canvas');
 for(const [floors,x,y] of [[3,0,256],[6,256,256],[9,0,0]]){
  const fn=facades?facadeTextureC:modernArchitectureTexture,type=styles[kind],maps=fn({profile:['D '+type,type],datums:[3.6,3.12,3,3.12*floors+1]},'district-'+type,256,false);
  ctx.drawImage(maps.map.image,x,y,256,256);if(floors===6)ctx.drawImage(maps.map.image,256,0,256,256);maps.map.dispose();
 }
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function geometry(p,c,i,n=null,u=null){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));if(n)g.setAttribute('normal',new T.Float32BufferAttribute(n,3));if(u)g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(i);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function mergedInfill(placements,groundY,cache){
 const p=[],n=[],u=[],c=[],ix=[];
 for(const a of placements){
  const key=a.form+':'+a.floors;if(!cache.has(key))cache.set(key,infillPrototype(a.form,a.floors));const g=cache.get(key),off=p.length/3,cs=Math.cos(a.rot),sn=Math.sin(a.rot),base=groundY(a.z),tone=.91+.17*cityRandom(a.id,'D facade tone');
  const tint=new T.Color(tints[a.kind]).lerp(new T.Color(0xffffff),.72).multiplyScalar(tone);
  for(let i=0;i<g[0].length;i+=3){
   const x=g[0][i]*a.w,z=g[0][i+2]*a.d;
   p.push(a.x+cs*x+sn*z,base+g[0][i+1]*a.h,a.z-sn*x+cs*z);
   const nx=g[1][i]/a.w,ny=g[1][i+1]/a.h,nz=g[1][i+2]/a.d,nn=Math.hypot(nx,ny,nz);
   n.push((cs*nx+sn*nz)/nn,ny/nn,(-sn*nx+cs*nz)/nn);c.push(g[3][i]*tint.r,g[3][i+1]*tint.g,g[3][i+2]*tint.b);
  }
  u.push(...g[2]);for(const v of g[4])ix.push(off+v);
 }
 return geometry(p,c,ix,n,u);
}
export function mountUrbanD(parent,plan,groundY,dynamic,hazeMaterial,facades=true,directional=false){
 const group=new T.Group();group.name='M05-05D urban districts';group.userData.triangleCategory='city';parent.add(group);
 const textures=styles.map((_,i)=>atlas(i,facades)),materials=textures.map(map=>hazeMaterial(new T.MeshBasicMaterial({map,vertexColors:true,side:T.FrontSide})));
 if(directional)for(const m of materials)m.userData.airDirectional=true;
 const streetMaterial=hazeMaterial(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})),detailMaterial=hazeMaterial(new T.MeshBasicMaterial({vertexColors:true,side:T.FrontSide}));
 const street=urbanStreetGeometry(plan,groundY),infillTriangles=infillCost(plan),detailTriangles=urbanDetailCost(plan);
 if(street.stats.triangles>D_LIMITS.streetTriangles||infillTriangles>D_LIMITS.infillTriangles||detailTriangles>D_LIMITS.detailTriangles)throw Error('D exceeds urban geometry budget');
 const owned=new Set(),meshes=[],add=(mesh,priority)=>{mesh.userData.budgetPriority=priority;group.add(mesh);dynamic.add(mesh);meshes.push(mesh);return mesh;};
 const spatial=new Map(),cache=new Map();for(const a of plan.infill){const key=a.district+':'+a.kind;if(!spatial.has(key))spatial.set(key,[]);spatial.get(key).push(a);}
 for(const [key,items] of spatial){const g=mergedInfill(items,groundY,cache);owned.add(g);const mesh=new T.Mesh(g,materials[items[0].kind]);mesh.name='D infill '+key;add(mesh,2);}
 for(const b of street.batches){const g=geometry(b.p,b.c,b.i);owned.add(g);const mesh=new T.Mesh(g,streetMaterial);mesh.name='D connected streets '+b.district;add(mesh,1);}
 const props=new Map(),propGeometry=new Map(),cursor=new T.Object3D();
 const addProp=(id,p,offset,sx=1,sy=1,sz=1)=>{const sector=Math.floor((Math.atan2(p.z,p.x)+Math.PI)*4/Math.PI)%8,key=sector+':'+id;if(!props.has(key))props.set(key,{id,list:[]});props.get(key).list.push({...p,offset,sx,sy,sz});};
 for(const p of plan.trees)addProp(p.edge?'street-tree':'tree',p,p.edge?.245:.225,p.scale,p.scale,p.scale);
 for(const p of plan.lamps)addProp('lamp',p,.245);
 for(const p of plan.cars)addProp('car-'+p.kind,p,.225);
 for(const p of plan.benches)addProp('bench',p,.235);
 for(const p of plan.islands)addProp('island',p,.184,p.w,1,p.d);
 for(const [key,{id,list}] of props){if(!propGeometry.has(id)){const [p,n,c,ix]=urbanDetailPrototype(id),g=geometry(p,c,ix,n);propGeometry.set(id,g);owned.add(g);}
  const m=new T.InstancedMesh(propGeometry.get(id),detailMaterial,list.length);m.name='D street furniture '+key;
  for(let i=0;i<list.length;i++){const p=list[i];cursor.position.set(p.x,groundY(p.z)+p.offset,p.z);cursor.rotation.set(0,p.yaw??cityRandom(p.x,p.z,'D tree rotation')*Math.PI*2,0);cursor.scale.set(p.sx,p.sy,p.sz);cursor.updateMatrix();m.setMatrixAt(i,cursor.matrix);}
  m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();add(m,3);
 }
 const actual=meshes.reduce((n,m)=>n+(m.geometry.index.count/3)*(m.isInstancedMesh?m.count:1),0);
 if(actual!==street.stats.triangles+infillTriangles+detailTriangles)throw Error('D actual geometry receipt mismatch');
 const byDistrict=Array.from({length:8},(_,district)=>({district,buildings:plan.infill.filter(p=>p.district===district).length,spaces:plan.plazas.filter(p=>p.district===district).length}));
 const stats={baseBuildings:plan.baseCount,infillBuildings:plan.infill.length,totalBuildings:plan.baseCount+plan.infill.length,forms:INFILL_FORMS,storyCounts:[3,6,9],byDistrict,
  network:{sourceRoads:plan.sourceRoads.length,edges:plan.graph.edges.length,nodes:plan.graph.nodes.length,components:plan.graph.components,connections:plan.connections,serviceAlleys:plan.serviceAlleys,extensionRoads:plan.extensionRoads},
  publicSpaces:plan.plazas.length,plazas:plan.plazas.filter(p=>p.kind==='plaza').length,gardens:plan.plazas.filter(p=>p.kind==='garden').length,parkingLots:plan.driveways.length,trees:plan.trees.length,parkedCars:plan.cars.length,streetlights:plan.lamps.length,benches:plan.benches.length,medians:plan.islands.length,
  streets:street.stats,triangles:{infill:infillTriangles,streets:street.stats.triangles,details:detailTriangles,total:actual},draws:{infill:spatial.size,streets:street.stats.draws,details:props.size,total:meshes.length},extraAtlasCount:textures.length,atlasSize:512,extraAtlasBytesMipEstimate:Math.ceil(512*512*4*4/3)*3,extraLights:0,extraPasses:0};
 return {evidence:()=>stats,graph:()=>plan.graph,dispose(){for(const m of meshes){if(m.isInstancedMesh)m.dispose();m.removeFromParent();}for(const g of owned)g.dispose();for(const m of [...materials,streetMaterial,detailMaterial])m.dispose();for(const t of textures)t.dispose();group.removeFromParent();}};
}
