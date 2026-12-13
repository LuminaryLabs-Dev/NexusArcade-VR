import * as T from 'three';
import {H,hPoint,hBoxBounds} from '../../Project/Scenes/m05-architecture-H.mjs';
const mat=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export function mountArchitectureH(parent,layout,addBounds,dynamic){
 const group=new T.Group();group.name='H architectural promenade and terrace';group.userData.triangleCategory='architecture';parent.add(group);
 const steel=mat(0x46535e,.46,.64),trim=mat(0xa1aeb0,.36,.72),stone=mat(0x6b7070,.9,.05),path=mat(0x89918f,.84,.05),joint=mat(0x424b50,.81,.14);
 const light=new T.MeshStandardMaterial({color:0xc6ad84,emissive:0x9b743c,emissiveIntensity:.24,roughness:.45,metalness:.18});
 const geometry=new T.BoxGeometry(1,1,1),cursor=new T.Object3D(),batches=new Map(),ownedGeometries=new Set([geometry]);let triangles=0,draws=0;
 const bounds=(id,b)=>addBounds(id,b.min,b.max);
 function block(material,x,y,z,w,h,d,a=0,rx=0){
  cursor.position.set(x,y,z);cursor.rotation.set(rx,a,0,'YXZ');cursor.scale.set(w,h,d);cursor.updateMatrix();
  if(!batches.has(material))batches.set(material,[]);batches.get(material).push(cursor.matrix.clone());
 }
 function local(material,a,r,t,y,w,h,d){const [x,z]=hPoint(a,r,t);block(material,x,y,z,w,h,d,a);}
 function surface(inner,outer,y,material){
  const geo=new T.RingGeometry(inner,outer,160),m=new T.Mesh(geo,material);ownedGeometries.add(geo);m.rotation.x=-Math.PI/2;m.position.y=y;group.add(m);dynamic.add(m);triangles+=geo.index.count/3;draws++;
 }
 // Flush stone terrace; fine metal seams and four radial paving inlays.
 surface(H.terraceInner,H.terraceOuter,.0045,stone);
 surface(H.terraceInner,H.terraceInner+.035,.006,joint);
 surface(17.02,17.045,.006,joint);
 for(let i=0;i<64;i++){const a=i*Math.PI/32;local(joint,a,18.32,0,.006,.012,.001,2.55);}
 for(const w of layout.walks){
  const r=(w.inner+w.outer)/2,d=w.outer-w.inner;
  local(path,w.a,r,0,.006,w.width,.002,d);
  for(const t of [-1.15,1.15])local(trim,w.a,r,t,.008,.025,.002,d);
  for(let j=1;j<=5;j++)local(joint,w.a,w.inner+j*d/6,0,.008,w.width-.08,.001,.012);
 }
 // Four straight guard sections immediately behind the cabinets, not across the walks.
 for(const r of layout.rails){
  local(steel,r.a,r.r,0,.42,r.half*2,.075,.065);
  local(trim,r.a,r.r,0,H.railHeight-.035,r.half*2,.07,H.railDepth);
  for(let j=0;j<=6;j++){const t=-r.half+j*r.half*2/6;local(steel,r.a,r.r,t,H.railHeight/2,.075,H.railHeight,.075);local(trim,r.a,r.r,t,.025,.18,.05,.16);}
  // Small consecutive bounds approximate a diagonal solid rail without filling
  // the empty corners of one large AABB.
  for(let j=0;j<12;j++){const w=r.half*2/12,t=-r.half+(j+.5)*w;bounds(r.id+'-'+j,hBoxBounds(r.a,r.r,t,w+.012,H.railDepth,0,H.railHeight));}
 }
 // A single extruded open arch mesh with softly rounded shoulders.
 const o=H.archOuterHalf,i=H.archInnerHalf,h=H.archHeight,k=H.archClearHeight,s=new T.Shape();
 s.moveTo(-o,0);s.lineTo(-o,h-.32);s.quadraticCurveTo(-o,h,-o+.32,h);s.lineTo(o-.32,h);s.quadraticCurveTo(o,h,o,h-.32);s.lineTo(o,0);s.lineTo(i,0);s.lineTo(i,k-.19);s.quadraticCurveTo(i,k,i-.19,k);s.lineTo(-i+.19,k);s.quadraticCurveTo(-i,k,-i,k-.19);s.lineTo(-i,0);s.closePath();
 const archGeo=new T.ExtrudeGeometry(s,{depth:H.archDepth,bevelEnabled:false,curveSegments:5,steps:1});archGeo.translate(0,0,-H.archDepth/2);ownedGeometries.add(archGeo);
 const archBatch=new T.InstancedMesh(archGeo,steel,layout.arches.length);archBatch.name='H eight modern open portals';
 for(const [j,a] of layout.arches.entries()){
  const [x,z]=hPoint(a.a,a.r);cursor.position.set(x,0,z);cursor.rotation.set(0,a.a,0);cursor.scale.set(1,1,1);cursor.updateMatrix();archBatch.setMatrixAt(j,cursor.matrix);
  for(const side of [-1,1]){const t=side*(o+i)/2;local(trim,a.a,a.r,t,.045,.34,.09,.40);bounds(a.id+'-foot-'+side,hBoxBounds(a.a,a.r,t,.34,.40,0,k));}
  local(light,a.a,a.r,0,k-.008,1.55,.016,.095);
 }
 archBatch.instanceMatrix.needsUpdate=true;archBatch.computeBoundingSphere();group.add(archBatch);dynamic.add(archBatch);triangles+=(archGeo.index?.count??archGeo.attributes.position.count)/3*layout.arches.length;draws++;
 // Independent existing continuous outer glass/cap remains the safety barrier.
 // Each descending stay terminates in a grounded metal pedestal beside a planter.
 for(const bay of layout.bays)for(const f of bay.fixtures){
  const a=f.guardAngle,[x,z]=f.p,r=f.r,high=H.guardHeight,low=.70,dr=H.guardRadius-r,dy=high-low,len=Math.hypot(dr,dy);
  local(steel,a,r,0,low/2,.09,low,.09);local(trim,a,r,0,.045,.23,.09,.23);
  const [mx,mz]=hPoint(a,r+dr/2);block(trim,mx,(low+high)/2,mz,.075,.075,len,a,-Math.atan2(dy,dr));
  // Keep the whole stay outside the clear terrace circuit.
  for(let j=0;j<4;j++){const rr=r+(j+.5)*dr/4;bounds(f.id+'-stay-'+j,hBoxBounds(a,rr,0,.12,dr/4+.05,0,high));}
 }
 for(const [m,transforms] of batches){
  const mesh=new T.InstancedMesh(geometry,m,transforms.length);mesh.name='H shared architectural components';transforms.forEach((v,j)=>mesh.setMatrixAt(j,v));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();group.add(mesh);dynamic.add(mesh);triangles+=12*transforms.length;draws++;
 }
 if(triangles>10000)throw Error('H architecture triangle budget exceeded: '+triangles);
 return {evidence:()=>({enabled:true,rails:layout.rails,arches:layout.arches,walks:layout.walks,bays:layout.bays,beds:layout.beds.length,foliageInstances:layout.foliageInstances,guardHeight:H.guardHeight,terraceWalkRadius:H.terraceWalkRadius,triangles,draws,extraLights:0,extraPasses:0}),dispose(){for(const g of ownedGeometries)g.dispose();for(const m of [steel,trim,stone,path,joint,light])m.dispose();group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});group.removeFromParent();}};
}
