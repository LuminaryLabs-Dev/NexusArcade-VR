import * as T from 'three';
import {LIVING_LIMITS,buildTrafficRoutes,trafficDistance,routePose,activityLight,beaconPulse,aircraftAt} from '../../Project/Scenes/m05-living-policy.mjs';
import {urbanDetailPrototype} from '../../Project/Scenes/m05-urban-geometry.mjs';
const palette=[0xb0b8bd,0x6c829d,0xbaa48d,0x758485,0xffffff];
function indexed([p,n,c,i]){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeBoundingSphere();return g;}
function vehicleLamps(){
 const p=[],c=[],i=[];for(const side of [-1,1])for(const front of [true,false]){
  const x=side*.51,y=.47,z=front?1.658:-1.658,w=.22,h=.14,off=p.length/3,col=new T.Color(front?0xffe8b9:0xf54835);
  p.push(x-w/2,y-h/2,z,x+w/2,y-h/2,z,x+w/2,y+h/2,z,x-w/2,y+h/2,z);for(let k=0;k<4;k++)c.push(col.r,col.g,col.b);i.push(off,off+1,off+2,off,off+2,off+3);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeBoundingSphere();return g;
}
function beaconSites(models,cap){
 const out=[];
 for(const model of models.filter(m=>m.hero).sort((a,b)=>b.p.y+b.height-a.p.y-a.height||a.p.id.localeCompare(b.p.id))){
  if(out.length>=cap)break;
  const parts=[...model.hero.parts].sort((a,b)=>b.y1-a.y1),part=parts[0],w=part.w*part.taper,d=part.d*part.taper,pads=model.roofEquipment?.placements??[];
  const positions=/mast/.test(part.name)?[[0,0]]:[[.29,.29],[-.29,.29],[.29,-.29],[-.29,-.29],[0,0]];
  for(const [u,v] of positions){
   const x=part.x+w*u,z=part.z+d*v;
   if(w<.16||d<.16||pads.some(p=>Math.abs(p.y-part.y1)<.03&&Math.abs(x-p.x)<p.w/2+.16&&Math.abs(z-p.z)<p.d/2+.16))continue;
   model.group.updateWorldMatrix(true,false);const point=model.group.localToWorld(new T.Vector3(x,part.y1+.035,z));out.push({id:model.p.id,x:point.x,y:point.y,z:point.z});break;
  }
 }
 return out;
}
const SIGN_SPECS=[['corner-theater','NEXUS CINEMA'],['narrow-boutique-hotel','HORIZON HOTEL'],['broadcast-crown','METRO MEDIA'],['stepped-office','CIVIC PLAZA']];
function makeCitySigns(models,group,dynamic,haze,owned,materials){
 const chosen=[];
 for(const [id,label] of SIGN_SPECS){
  const model=models.find(m=>m.p.id===id&&m.hero);if(!model)continue;
  const parts=[...model.hero.parts].sort((a,b)=>b.y1-a.y1),part=id==='corner-theater'?parts.find(p=>p.name==='upper mixed-use wing'):parts.find(p=>p.role==='crown'&&p.y1-p.y0>.7&&Math.min(p.w*p.taper,p.d*p.taper)>2.0);
  if(!part)continue;const y=part.y1-Math.min(.34,(part.y1-part.y0)*.34),h=Math.min(.50,(part.y1-part.y0)*.46),v=(y-part.y0)/(part.y1-part.y0),scale=1+(part.taper-1)*v;
  model.group.updateWorldMatrix(true,false);
  const dirs=[[0,1],[0,-1],[1,0],[-1,0]].map(([x,z])=>{const n=new T.Vector3(x,0,z).transformDirection(model.group.matrixWorld),center=model.group.localToWorld(new T.Vector3(part.x,y,part.z));return {x,z,score:n.x*-center.x+n.z*-center.z};}).sort((a,b)=>b.score-a.score);
  const {x:nx,z:nz}=dirs[0],w=Math.min(3.6,(nx?part.d:part.w)*scale*.68),edge=(nx?part.w:part.d)*Math.max(scale,1+(part.taper-1)*(v-h*.5/(part.y1-part.y0)))*.5+.05;
  const center=[part.x+nx*edge,y,part.z+nz*edge],right=[nz,0,-nx],verts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>model.group.localToWorld(new T.Vector3(center[0]+right[0]*u*w/2,center[1]+v*h/2,center[2]+right[2]*u*w/2)).toArray());
  chosen.push({id,label,verts});
 }
 if(!chosen.length)return null;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=128;const ctx=canvas.getContext('2d');if(!ctx)throw Error('F sign atlas');
 const colors=['#c8e4f2','#e8d1a9','#d4e1df','#cfdae1'];for(let k=0;k<chosen.length;k++){const y=k*32;ctx.fillStyle='#18222a';ctx.fillRect(0,y,512,32);ctx.strokeStyle='#70828d';ctx.strokeRect(2,y+2,508,28);ctx.fillStyle=colors[k];ctx.font='600 22px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(chosen[k].label,256,y+16);}
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=2;
 const pos=[],uv=[],indices=[];chosen.forEach((s,k)=>{const off=pos.length/3;for(const v of s.verts)pos.push(...v);const low=1-(k+1)/4+.014,high=1-k/4-.014;uv.push(.008,low,.992,low,.992,high,.008,high);indices.push(off,off+1,off+2,off,off+2,off+3);});
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeBoundingSphere();owned.add(geo);
 const time={value:0},night={value:0},mat=new T.MeshBasicMaterial({map:texture,side:T.DoubleSide,toneMapped:false});mat.customProgramCacheKey=()=> 'm05-living-signs-v1';mat.onBeforeCompile=shader=>{Object.assign(shader.uniforms,{uLivingSignTime:time,uLivingSignNight:night});shader.fragmentShader='uniform float uLivingSignTime,uLivingSignNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight*= (.68+.32*uLivingSignNight)*(.93+.07*sin(uLivingSignTime*.075+floor(vMapUv.y*4.)*1.7));\n#include <opaque_fragment>');};
 haze(mat);materials.add(mat);const mesh=new T.Mesh(geo,mat);mesh.name='F architectural digital signs';mesh.userData.budgetPriority=2;group.add(mesh);dynamic.add(mesh);
 return {mesh,texture,count:chosen.length,update(t,day){time.value=t;night.value=activityLight(day);},ids:chosen.map(s=>s.id)};
}
export function mountLivingCity(parent,models,urbanPlan,profile,dynamic,haze,groundY){
 if(!profile.active)return null;
 const group=new T.Group();group.name='M05-05F living city';group.userData.triangleCategory='city';parent.add(group);
 const owned=new Set(),materials=new Set(),meshes=[],routes=profile.traffic?buildTrafficRoutes(urbanPlan.graph,profile.compat):[],batches=[],cursor=new T.Object3D(),eye=new T.Vector3(),pose={x:0,z:0,yaw:0},scratch=[[0,0],[0,0],[0,0]],windowControllers=profile.windows?models.filter(m=>m.maps.living).map(m=>({model:m,controller:m.maps.living})):[],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const material=m=>{haze(m);materials.add(m);return m;};
 const add=(m,priority=2)=>{m.userData.budgetPriority=priority;group.add(m);dynamic.add(m);meshes.push(m);return m;};
 const own=g=>{owned.add(g);return g;};
 const transform=(m,index,x,y,z,yaw,scale=1)=>{cursor.position.set(x,y,z);cursor.rotation.set(0,yaw,0);cursor.scale.setScalar(scale);cursor.updateMatrix();m.setMatrixAt(index,cursor.matrix);};
 let vehicleMat=null,lampMat=null;
 if(routes.length){
  const body=own(indexed(urbanDetailPrototype('car-4'))),lamps=own(vehicleLamps());
  vehicleMat=material(new T.MeshStandardMaterial({vertexColors:true,metalness:.16,roughness:.62}));lampMat=material(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  for(const route of routes){
   const cars=add(new T.InstancedMesh(body,vehicleMat,route.count)),lights=add(new T.InstancedMesh(lamps,lampMat,route.count));cars.name='F traffic '+route.id;lights.name='F vehicle lamps '+route.id;
   cars.instanceMatrix.setUsage(T.DynamicDrawUsage);lights.instanceMatrix.setUsage(T.DynamicDrawUsage);
   // Conservative stable bounds of the entire loop; no per-frame sphere
   // rebuild, no disappearing instances as they move between intersections.
   const [cx,cz]=route.center,cy=groundY(cz)+.6,rad=Math.max(...route.points.map(p=>Math.hypot(p[0]-cx,p[1]-cz,groundY(p[1])-cy)))+5;
   for(const mesh of [cars,lights])mesh.boundingSphere=new T.Sphere(new T.Vector3(cx,cy,cz),rad);
   for(let i=0;i<route.count;i++)cars.setColorAt(i,new T.Color(palette[(i+route.sector)%palette.length]));
   cars.instanceColor.needsUpdate=true;batches.push({route,cars,lights,last:-Infinity});
  }
 }
 const beacon=profile.beacons?beaconSites(models,profile.compat?LIVING_LIMITS.webBeacons:LIVING_LIMITS.fullBeacons):[];
 let beaconPosts=null,beaconCaps=null;
 if(beacon.length){
  const postGeo=own(new T.CylinderGeometry(.055,.075,.22,6)),capGeo=own(new T.BoxGeometry(.18,.13,.18)),postMat=material(new T.MeshStandardMaterial({color:0x67727b,roughness:.65,metalness:.35})),capMat=material(new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
  beaconPosts=add(new T.InstancedMesh(postGeo,postMat,beacon.length),1);beaconCaps=add(new T.InstancedMesh(capGeo,capMat,beacon.length),1);beaconPosts.name='F rooftop beacon mounts';beaconCaps.name='F rooftop warning lights';
  for(let i=0;i<beacon.length;i++){const p=beacon[i];transform(beaconPosts,i,p.x,p.y+.11,p.z,0);transform(beaconCaps,i,p.x,p.y+.27,p.z,0);beaconCaps.setColorAt(i,new T.Color(0x6d1110));}
  beaconPosts.instanceMatrix.needsUpdate=true;beaconCaps.instanceMatrix.needsUpdate=true;beaconPosts.computeBoundingSphere();beaconCaps.computeBoundingSphere();beaconCaps.instanceColor.setUsage(T.DynamicDrawUsage);
 }
 const signs=profile.signs?makeCitySigns(models,group,dynamic,haze,owned,materials):null;if(signs)meshes.push(signs.mesh);
 let aircraft=null,aircraftLamp=null;const aircraftPose={x:0,y:0,z:0,yaw:0};
 if(profile.aircraft){
  // A tiny distant silhouette, using a merged body/wing geometry and one nav
  // light. It travels continuously around the scene at altitude.
  const p=[],ix=[],addBox=(x,y,z,w,h,d)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);const off=p.length/3;p.push(...g.attributes.position.array);for(const j of g.index.array)ix.push(j+off);g.dispose();};
  addBox(0,0,0,.72,.63,5.8);addBox(0,0,-.2,5.8,.14,1.28);addBox(0,.38,-2.12,.15,.82,1.05);addBox(0,.14,-2.18,2.4,.10,.70);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(ix);geo.computeVertexNormals();geo.computeBoundingSphere();own(geo);
  aircraft=add(new T.Mesh(geo,material(new T.MeshStandardMaterial({color:0xd4dce0,metalness:.09,roughness:.62}))),3);aircraft.name='F distant aircraft';
  aircraftLamp=add(new T.Mesh(own(new T.BoxGeometry(.21,.21,.21)),material(new T.MeshBasicMaterial({color:0xd1e6ff,toneMapped:false}))),3);aircraftLamp.name='F aircraft navigation light';
 }
 let start=null,lastNow=0,time=0,override=null,forced=true,windowCursor=0,nextWindow=-Infinity,lastAir=-Infinity,disposed=false,updates=0;const capColor=new T.Color(),lampColor=new T.Color();
 function update(now,camera,day){
  if(disposed)return;start??=now;lastNow=now;const next=override??(reduced.matches?0:Math.max(0,(now-start)*.001)),force=forced;forced=false;time=next;camera.getWorldPosition(eye);
  for(const b of batches){const r=b.route,hz=Math.hypot(eye.x-r.center[0],eye.z-r.center[1])<155?LIVING_LIMITS.nearHz:LIVING_LIMITS.farHz;if(!force&&now-b.last<1000/hz)continue;b.last=now;
   for(let i=0;i<r.count;i++){routePose(r,trafficDistance(r,i,time),pose,...scratch);const y=groundY(pose.z)+.184;transform(b.cars,i,pose.x,y,pose.z,pose.yaw);transform(b.lights,i,pose.x,y,pose.z,pose.yaw);}
   b.cars.instanceMatrix.needsUpdate=true;b.lights.instanceMatrix.needsUpdate=true;
  }
  const gain=activityLight(day);if(lampMat)lampMat.color.setRGB(gain*1.25,gain*1.25,gain*1.25);
  if(beaconCaps){for(let i=0;i<beacon.length;i++){const v=.045+(.14+.86*gain)*beaconPulse(time,i);capColor.setRGB(v,.012+.048*v,.007+.014*v);beaconCaps.setColorAt(i,capColor);}beaconCaps.instanceColor.needsUpdate=true;}
  if(signs)signs.update(time,day);
  if(aircraft&&(force||now-lastAir>=1000/LIVING_LIMITS.farHz)){lastAir=now;aircraftAt(time,0,aircraftPose);const a=aircraftPose;aircraft.position.set(a.x,a.y,a.z);aircraft.rotation.y=a.yaw;aircraftLamp.position.set(a.x,a.y+.38,a.z);aircraftLamp.material.color.setRGB(.11+gain*.6*beaconPulse(time,2),.14+gain*.6*beaconPulse(time,2),.2+gain*.7*beaconPulse(time,2));}
  if(force){for(const w of windowControllers)w.controller.update(time);nextWindow=now+500;}
  else if(windowControllers.length&&now>=nextWindow){const w=windowControllers[windowCursor];windowCursor=(windowCursor+1)%windowControllers.length;w.controller.update(time);nextWindow=now+500;}
  updates=Math.min(Number.MAX_SAFE_INTEGER,updates+1);
 }
 const triangles=meshes.reduce((n,m)=>n+m.geometry.index.count/3*(m.isInstancedMesh?m.count:1),0);if(triangles>LIVING_LIMITS.triangles)throw Error('F living city geometry ceiling '+triangles);
 return {update,setTime(value){if(value!==null&&(!Number.isFinite(value)||value<0))throw Error('Invalid living city time');override=value;forced=true;},
  evidence(){const windows=windowControllers.map(w=>w.controller.evidence());return {enabled:true,profile,time,updates,routes:routes.map(r=>({id:r.id,center:r.center,length:r.length,count:r.count,speed:r.speed,edgeKeys:r.edgeKeys})),cars:routes.reduce((n,r)=>n+r.count,0),beacons:beacon.length,beaconSites:beacon,signs:signs?.count??0,signIds:signs?.ids??[],aircraft:aircraft?1:0,windowBuildings:windows.length,windows:windows.reduce((n,w)=>n+w.windows,0),suites:windows.reduce((n,w)=>n+w.suites,0),windowChanges:windows.reduce((n,w)=>n+w.changes,0),windowUploads:windows.reduce((n,w)=>n+w.uploads,0),windowKeys:windows.map(w=>w.key),windowTemplateBytes:windows.reduce((n,w)=>n+w.templateBytes,0),triangles,draws:meshes.length,extraTextures:signs?1:0,extraLights:0,extraPasses:0,lightGain:lampMat?.color.r/1.25||0,poses:routes.slice(0,8).map(r=>{const p=routePose(r,trafficDistance(r,0,time));return {id:r.id,...p};})};},
  dispose(){if(disposed)return;disposed=true;for(const w of windowControllers)w.controller.dispose();for(const m of meshes){if(m.isInstancedMesh)m.dispose();dynamic.delete(m);m.removeFromParent();}for(const g of owned)g.dispose();for(const m of materials)m.dispose();signs?.texture.dispose();group.removeFromParent();}
 };
}
