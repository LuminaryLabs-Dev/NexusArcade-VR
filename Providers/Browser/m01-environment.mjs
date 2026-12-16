import * as T from 'three';
import {environmentGeometry} from './m01-environment-meshes.mjs';

const gardenMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,metalness:.12,side:T.DoubleSide});
const leafMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0,side:T.DoubleSide});
const fishMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.05,side:T.DoubleSide});
const turn=2*Math.PI;
const polar=(a,r)=>[Math.sin(a)*r,Math.cos(a)*r];
function item(parent,name,x,y,z,yaw=0,sx=1,sy=1,sz=1,material=gardenMaterial){
 const m=new T.Mesh(environmentGeometry(name),material);
 m.name=name;m.position.set(x,y,z);m.rotation.y=yaw;m.scale.set(sx,sy,sz);parent.add(m);return m;
}
export function addM01SignFrame(parent,x,y,z,yaw,width,height){
 return item(parent,'Sign_Frame',x-Math.sin(yaw)*.025,y,z-Math.cos(yaw)*.025,yaw,width*1.075,height/.24*1.18,1);
}
export function buildM01Gardens(parent,addObstacle,flora=null,optimizedFallback=false,social=false){
 const group=new T.Group();group.name='M01 Eight rooftop gardens';parent.add(group);
 const leaves=[],cursor=new T.Object3D();let seed=4012;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function plant(x,z,y,scale){
  leaves.push({x,z,y,s:scale,a:rand()*turn,tilt:(rand()-.5)*.22});
 }
 // Tangential ring slots between benches, planters and the eight radial paths.
 const terraceSlots=[14,24,34,55,65,120,130,174,-174,-123,-112,-64,-55,-34,-24,-14];
 let nextSlot=0;
 function plantBed(a,r,id){
  let [x,z]=polar(a,r);
  // Reserve both counters, their planters and the lounge seats before baking foliage.
  if(social&&((z>9&&z<14&&Math.abs(x)>3.5&&Math.abs(x)<11)||(Math.abs(Math.abs(x)-10.5)<2&&Math.abs(Math.abs(z)-5.5)<2))){
   a=terraceSlots[nextSlot++]*Math.PI/180;
   [x,z]=polar(a,17.05);
  }
  const b=item(group,'Garden_Bed',x,0,z,a);b.name='M01 planter '+id;addObstacle(b,'m01-bed-'+id);
  if(flora){flora.add('bed',id,x,z,a,.297);return;}
  for(let i=0;i<(optimizedFallback?8:40);i++){
   const lx=(rand()-.5)*2.09,lz=(rand()-.5)*1.48;
   plant(x+Math.cos(a)*lx+Math.sin(a)*lz,z-Math.sin(a)*lx+Math.cos(a)*lz,.31,.75+rand()*1.25);
  }
 }
 // Centers are halfway between the eight radial passage axes.
 // Beds displaced by the social area keep their original planting IDs.
 for(let sector=0;sector<8;sector++){
  const a=(sector+.5)*turn/8;
  for(let i=-1;i<=1;i++)plantBed(a+i*.178,14.7,sector+'-outer-'+i);
  for(const i of [-1,1])plantBed(a+i*.10,12.25,sector+'-inner-'+i);
  for(const i of [-1,1]){
   const ang=a+i*.107,[x,z]=polar(ang,10.85);
   if(social&&((z>7.5&&Math.abs(x)>4)||(Math.abs(x)>8&&Math.abs(z)>4)))continue;
   const r=item(group,'Garden_Rail',x,0,z,ang);r.name='M01 garden rail '+sector+' '+i;addObstacle(r,'m01-rail-'+sector+'-'+i);
  }
 }
 // Low trimmed leaf hedges just inside the original safety rail. Leave the
 // elevator opening and the two service approaches clear at the south edge.
 const count=80,radius=19.05;
 for(let i=0;i<count;i++){
  const a=(i+.5)*turn/count,arrival=Math.min(a,turn-a);
  if(arrival<.19)continue;
  const [x,z]=polar(a,radius);
  const b=item(group,'Garden_Bed',x,0,z,a,.61,.65,.37);b.name='M01 perimeter hedge '+i;
  addObstacle(b,'m01-hedge-'+i);
  if(flora){flora.add('hedge',i,x,z,a,.192);continue;}
  // Repeated native folded-leaf sprigs give a continuous clipped-bush silhouette.
  for(let n=0;n<(optimizedFallback?6:24);n++){
   const lx=(optimizedFallback?((n%3)-1)*.48:((n%8)-3.5)*.18)+(rand()-.5)*.09,lz=(optimizedFallback?(Math.floor(n/3)-.5)*.32:(Math.floor(n/8)-1)*.19)+(rand()-.5)*.08;
   plant(x+Math.cos(a)*lx+Math.sin(a)*lz,z-Math.sin(a)*lx+Math.cos(a)*lz,.19,1.0+rand()*.34);
  }
 }
 if(flora)return group;
 const foliage=new T.InstancedMesh(environmentGeometry('Hedge_LeafSprig'),leafMaterial,leaves.length);
 foliage.name='M01 folded-leaf rooftop foliage';
 for(let i=0;i<leaves.length;i++){
  const p=leaves[i];cursor.position.set(p.x,p.y,p.z);cursor.rotation.set(p.tilt,p.a,-p.tilt);
  cursor.scale.set(p.s,p.s,p.s);cursor.updateMatrix();foliage.setMatrixAt(i,cursor.matrix);
  const tint=new T.Color().setRGB(.78+rand()*.22,.86+rand()*.14,.73+rand()*.27);
  foliage.setColorAt(i,tint);
 }
 foliage.instanceMatrix.needsUpdate=true;if(foliage.instanceColor)foliage.instanceColor.needsUpdate=true;
 foliage.computeBoundingSphere();group.add(foliage);return group;
}
export function buildM01Fish(parent,dynamic,oldRoot){
 // Disable only archived fish meshes/groups, not the aquarium glass, tank or water.
 const old=[];oldRoot.traverse(o=>{
  if(/^(?:aquarium[_. -]*)?fish/i.test(o.name)&&!/fish[_. -]*tank|fishtank/i.test(o.name))old.push(o);
 });
 for(const o of old)o.visible=false;
 const group=new T.Group();group.name='M01 animated reef school';parent.add(group);
 const school=[];
 for(let i=0;i<12;i++){
  const lane=Math.floor(i/4),geometry=environmentGeometry('Fish_Reef').clone();
  const m=new T.Mesh(geometry,fishMaterial);m.name='M01 Reef swimmer '+(i+1);
  const scale=.42+.045*((i*7)%5);m.scale.setScalar(scale);
  m.frustumCulled=false;dynamic.add(m);group.add(m);
  school.push({m,base:geometry.attributes.position.array.slice(),lane,phase:(i%4)*turn/4+lane*.53});
 }
 function update(ms){
  const t=ms*.001;
  for(const {m,base,lane,phase} of school){
   const speed=[.32,.24,-.20][lane],a=phase+t*speed;
   const r=[.79,1.37,1.84][lane]+.06*Math.sin(t*.38+phase*2);
   const dr=.0228*Math.cos(t*.38+phase*2);
   const x=Math.cos(a)*r,z=Math.sin(a)*r;
   const vx=dr*Math.cos(a)-r*speed*Math.sin(a),vz=dr*Math.sin(a)+r*speed*Math.cos(a);
   m.position.set(x,[.88,1.63,2.37][lane]+.12*Math.sin(t*.55+phase),z);
   m.rotation.y=Math.atan2(-vz,vx);
   m.rotation.z=.04*Math.sin(t*.55+phase);
   const pos=m.geometry.attributes.position,arr=pos.array;
   for(let k=0;k<arr.length;k+=3){
    const x0=base[k],tail=Math.max(0,Math.min(1,(.15-x0)/.82));
    arr[k+2]=base[k+2]+.13*tail*tail*Math.sin(t*6.4+phase-x0*7.2);
   }
   pos.needsUpdate=true;m.geometry.computeVertexNormals();
  }
 }
 update(0);return {update};
}
