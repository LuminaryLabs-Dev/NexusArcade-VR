import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {skylineBuildings,cityLots,avenueX,roofSkyFar} from '../../Project/Scenes/skyline-layout.mjs';
import {skylineLandmarks} from '../../Project/Scenes/skyline-landmarks.mjs';
import {skylineBlocks} from '../../Project/Scenes/skyline-blocks.mjs';
import {skylineFinalBlocks} from '../../Project/Scenes/skyline-final-blocks.mjs';
import {skylineScreenHeight,chooseSkylineLod} from '../../Project/Scenes/skyline-lod.mjs';
import {buildings as architectureData} from '../../Project/Scenes/skyline-architecture-data.mjs';
import {architectureTexture} from './skyline-architecture-appearance.mjs';
export {roofSkyFar};

function texture(style){
 const a=document.createElement('canvas');a.width=a.height=384;const c=a.getContext('2d');
 const [wall,groove,dim,warm]=[
   ['#596377','#384356','#687b8a','#c3a279'],
   ['#735951','#483b40','#80717b','#edb671'],
   ['#776a76','#4f4959','#75879e','#c9a781'],
   ['#56566b','#3e405a','#6b6c82','#b59777'],
   ['#435671','#252f43','#66849f','#cdb58b'],
   ['#596c82','#333f51','#8ba5ac','#b6af96'],
   ['#6b747d','#435467','#8f9ba4','#ccb190'],
   ['#7a6c61','#4e4950','#80747c','#d8ad78'],
   ['#333d54','#233044','#485f76','#a08c70'],
   ['#755a59','#544650','#7b6d72','#d4a77a'],
   ['#6f777b','#514f5c','#6e8a96','#d9b88c'],
   ['#67767d','#465364','#8199a8','#cfab80']][style];
 c.fillStyle=groove;c.fillRect(0,0,384,384);
 c.fillStyle=wall;c.fillRect(0,0,320,384);
 for(let x=0;x<8;x++)for(let y=0;y<22;y++){
  const px=x*40,py=y*17,r=(x*19+y*29+x*y*13+style*11)%43;
  c.fillStyle=groove;c.fillRect(px,py,39,2);
  c.fillStyle=style===2&&x%3===0?wall:groove;c.fillRect(px+4,py+4,31,9);
  c.fillStyle=r<4?warm:r<14?dim:groove;
  c.fillRect(px+6,py+5,style===2||style===5?26:style===7?8:17,style===6?3:6);
  if(![2,5,6,10].includes(style))c.fillRect(px+25,py+5,style===9?4:8,style===8?3:6);
 }
 c.fillStyle=groove;c.fillRect(330,0,54,384);
 c.fillStyle=wall;c.fillRect(330,98,54,84);
 c.fillStyle=warm;c.fillRect(330,190,54,52);
 c.fillStyle='#536274';c.fillRect(330,29,54,59);
 c.fillStyle='#52716c';c.fillRect(332,29,28,59);
 c.fillStyle='#956b55';c.fillRect(330,3,54,24);
 c.fillStyle='#663c38';c.fillRect(330,254,54,123);
 c.fillStyle='#dab090';for(let i=0;i<5;i++){c.fillRect(333,263+i*22,48,3);c.fillRect(333,268+i*22,48,1)}
 if(style===5){
  const sheen=c.createLinearGradient(330,29,384,86);
  sheen.addColorStop(0,'#536f86');sheen.addColorStop(1,'#334c69');
  c.fillStyle=sheen;c.fillRect(361,29,23,59);
  c.strokeStyle='#637b8b';c.lineWidth=1.5;
  for(let y=35;y<=85;y+=10){c.beginPath();c.moveTo(361,y);c.lineTo(383,y);c.stroke()}
 }
 const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;
}
function shapedPart(w,h,d,type){
 if(!type)return new T.BoxGeometry(w,h,d);
 // Independent hand-drawn outlines in normalized local coordinates.
 const profiles={
  'cut-corner':{axis:'y',p:[[-.5,-.5],[.5,-.5],[.5,.18],[.44,.33],[.33,.46],[.16,.5],[-.5,.5]]},
  'vault':{axis:'z',p:[[-.5,-.5],[.5,-.5],[.5,-.22],[.37,.19],[.20,.41],[0,.5],[-.20,.41],[-.37,.19],[-.5,-.22]]},
  'pitched':{axis:'z',p:[[-.5,-.5],[.5,-.5],[0,.5]]},
  'top-slope':{axis:'z',p:[[-.5,-.5],[.5,-.5],[.5,-.06],[-.24,.5],[-.5,.5]]}
 };
 const {axis,p}=profiles[type];const pos=[],uv=[],ind=[];
 function push(x,a,k){
  if(axis==='y')pos.push(x*w,k*h,a*d);else pos.push(x*w,a*h,k*d);
 }
 for(let j=0;j<p.length;j++){
  const [x,y]=p[j],[a,b]=p[(j+1)%p.length],o=pos.length/3;
  push(x,y,-.5);push(a,b,-.5);push(a,b,.5);push(x,y,.5);
  uv.push(0,0,1,0,1,1,0,1);ind.push(o,o+1,o+2,o,o+2,o+3);
 }
 for(const cap of [-.5,.5]){
  const o=pos.length/3;
  for(const [x,y] of p){push(x,y,cap);uv.push(x+.5,y+.5);}
  for(let i=1;i<p.length-1;i++)ind.push(o,o+i,o+i+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
}
function shell(parts){
 const pieces=parts.map(([x,y,z,w,h,d,kind,form])=>{
  const mesh=shapedPart(w,h,d,form),uv=mesh.attributes.uv;
  for(let i=0;i<uv.count;i++){
   const a=uv.getX(i),b=uv.getY(i),top=!form&&i>=8&&i<16;
   const bounds=kind==='glass'?[.945,.985,.77,.90]:kind==='copper'?[.875,.985,.941,.982]:kind==='plant'?[.878,.928,.80,.89]:kind==='marquee'?[.87,.99,.03,.32]:kind==='light'?[.87,.99,.38,.49]:top||kind==='trim'?[.87,.99,.54,.72]:[.005,.823,.016,.98];
   uv.setXY(i,bounds[0]+a*(bounds[1]-bounds[0]),bounds[2]+b*(bounds[3]-bounds[2]));
  }
  return mesh.translate(x,y+h/2,z);
 });
 const geo=mergeGeometries(pieces);pieces.forEach(m=>m.dispose());
 const n=geo.attributes.normal,c=[];
 for(let i=0;i<n.count;i++){
  const x=n.getX(i),y=n.getY(i),z=n.getZ(i);
  const exposure=.74+Math.max(0,-.56*x+.38*y+.55*z)*.21+Math.max(0,y)*.06;
  c.push(exposure,exposure*.99,Math.min(1,exposure*1.057));
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(c,3));return geo;
}
function bakedGeometry([p,n,u,c,i]){
 const g=new T.BufferGeometry();
 for(const [name,data,k] of [['position',p,3],['normal',n,3],['uv',u,2],['color',c,3]])
  g.setAttribute(name,new T.Float32BufferAttribute(data,k));
 g.setIndex(i);return g;
}
const box=new T.BoxGeometry(1,1,1);
const cursor=new T.Object3D();
function instances(parent,items,m,geometry=box,name=''){
 const batch=new T.InstancedMesh(geometry,m,items.length);
 items.forEach(([x,y,z,w,h,d,rot=0],i)=>{
  cursor.position.set(x,y,z);cursor.scale.set(w,h,d);cursor.rotation.set(0,rot,0);cursor.updateMatrix();batch.setMatrixAt(i,cursor.matrix);
 });
 batch.name=name;parent.add(batch);return batch;
}
const color=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
function basinAir(m){
 // Grade only the exterior/distant objects. Work in linear color before tone mapping.
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying float vBasinDepth;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBasinDepth=length(mvPosition.xyz);');
  shader.fragmentShader='varying float vBasinDepth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float basinHaze=smoothstep(44.,330.,vBasinDepth);
    diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.094,.103,.157), basinHaze*.61);`);
 };
 m.customProgramCacheKey=()=> 'rooftop-basin-haze-v1';return m;
}
const groundY=z=>-24+Math.min(0,z+26)*.045-Math.max(0,z-110)*.036;
function terrain(parent){
 // Grade one continuous ground surface instead of stacking hard bands.
 const zs=[430,315,225,125,-25,-80,-130,-190,-240,-300,-410];
 const widths=[410,420,435,450,450,435,420,430,430,440,445];
 const tones=[0x5d6178,0x555970,0x454a60,0x383d54,0x323548,0x38394c,0x414155,0x49495d,0x525269,0x5c596e,0x645f73];
 const pos=[],colors=[],ind=[];
 for(let i=0;i<zs.length;i++){
  const z=zs[i],w=widths[i];
  for(const f of [-1,-.5,0,.5,1]){
   pos.push(w*f,groundY(z),z);
   const c=new T.Color(tones[i]).lerp(new T.Color(0x47435c),Math.abs(f)*.16);colors.push(c.r,c.g,c.b);
  }
  if(i)for(let x=0;x<4;x++){const a=(i-1)*5+x,b=i*5+x;ind.push(a,b,a+1,a+1,b,b+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name='Continuous city basin';parent.add(mesh);
}
function ridge(parent,name,dist,crest,tones){
 // A broad crest and four staggered slope rows. Alternating exposed faces and
 // drainage folds provide real volume without adding a texture to the horizon.
 const p=[],rgb=[],indices=[],n=5;
 for(let i=0;i<crest.length;i++){
  const [ang,y,d]=crest[i],base=-47;
  const fade=1-Math.min(1,Math.min(i,crest.length-1-i)/5);
  for(let j=0;j<n;j++){
   const t=j/(n-1),v=(j===0||j===n-1)?0:Math.sin(t*Math.PI);
   const angle=(ang+v*(Math.sin(i*2.73)*2.6+.6))*Math.PI/180;
   const r=dist*(.82+t*.18)+d*(.28+t*.72)+v*(Math.cos(i*1.88)*14);
   const h=base+(y-base)*Math.pow(t,1.13)+v*(Math.sin(i*2.65)*8);
   p.push(Math.sin(angle)*r,h,-Math.cos(angle)*r);
   const c=new T.Color(tones[Math.min(2,Math.floor(t*2.9))]);
   const valley=new T.Color(tones[0]),lit=new T.Color(tones[2]);
   c.lerp(valley,Math.max(0,Math.sin(i*2.65))*v*.55).lerp(lit,Math.max(0,Math.cos(i*2.55))*v*.36);
   c.lerp(new T.Color(0x69667c),fade*(.26+t*.23));rgb.push(c.r,c.g,c.b);
  }
  if(i>0)for(let j=0;j<n-1;j++){
   const a=(i-1)*n+j,b=i*n+j;indices.push(a,b,a+1,b,b+1,a+1);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name=name;parent.add(mesh);
}
export function buildBasin(parent,dynamic){
 const g=new T.Group();g.name='LA Basin / P01';parent.add(g);terrain(g);
 ridge(g,'Long mountain range',430,[[-88,-45,-2],[-77,-17,5],[-65,2,-13],[-55,18,8],[-45,30,-5],[-40,24,4],[-33,41,8],[-29,59,-6],[-27,52,-8],[-24,42,-13],[-20,39,-3],[-14,28,12],[-9,36,-9],[-3,47,-17],[2,43,-7],[7,53,12],[13,47,20],[16,54,3],[18,65,-14],[20,58,-9],[22,50,-8],[29,38,7],[35,41,-12],[43,30,15],[51,25,-4],[59,14,9],[69,2,-4],[78,-14,21],[87,-45,10]],[0x4e4f68,0x575b76,0x626b89]);
 ridge(g,'Near foothills',300,[[-82,-45,8],[-73,-22,12],[-62,-10,-9],[-54,-14,5],[-43,-1,9],[-35,1,-7],[-28,-9,-13],[-20,-4,-4],[-11,7,10],[-7,10,-3],[-2,7,-8],[4,-5,5],[9,3,12],[16,1,-10],[24,9,2],[31,13,-12],[38,5,-5],[44,9,10],[51,-3,6],[61,-8,-11],[69,-17,10],[79,-45,7]],[0x3f4258,0x474a66,0x555a75]);

 const mats=Array.from({length:12},(_,i)=>basinAir(new T.MeshBasicMaterial({map:texture(i),side:T.DoubleSide,vertexColors:true})));
 const authored=[...skylineBuildings,...skylineLandmarks,...skylineBlocks,...skylineFinalBlocks];
 const models=authored.map(p=>{
  const group=new T.Group();group.name=p.id;group.position.set(p.x,p.y,p.z);group.rotation.y=p.angle??(p.z>0?Math.PI:0);g.add(group);
  const architecture=architectureData[p.id];
  if(!architecture)throw Error('Missing reviewed skyline model '+p.id);
  const m=basinAir(new T.MeshBasicMaterial({map:architectureTexture(architecture,p.id,5),side:T.DoubleSide,vertexColors:true}));
  const near=new T.Mesh(bakedGeometry(architecture.geometry.near),m);
  const far=new T.Mesh(bakedGeometry(architecture.geometry.far),m);
  near.name='authored-near';far.name='authored-far';dynamic.add(near);dynamic.add(far);group.add(near,far);near.visible=false;
  near.geometry.computeBoundingBox();far.geometry.computeBoundingBox();
  const bounds=near.geometry.boundingBox,farBounds=far.geometry.boundingBox;
  const a=bounds.getSize(new T.Vector3()),b=farBounds.getSize(new T.Vector3());
  return {p,group,near,far,height:a.y,fit:[a.x/b.x,a.y/b.y,a.z/b.z],coverage:0,level:'far'};
 });
 const occupied=new Set(authored.filter(p=>p.lot).map(p=>p.lot.join(',')));
 const mid=cityLots.filter(([x,z])=>!occupied.has([x,z].join(','))).map(([x,z,w,d,h],i)=>[x,groundY(z)-.5+h/2,z,w,h,d, i<8?0:.12*(i%3-1)]);
 instances(g,mid,mats[3],shell([[0,-.5,0,1,1,1]]),'Blockout lots');
 const archetypes=['black-glass-slab','brick-exchange','parkside-flats'];
 // District buildings are seen well beyond the foreground LOD distances.
 // Take the reviewed envelope itself, with its UVs intact; omit doors, trims,
 // and roof plant, which read as noise at this scale. The 25 foreground models
 // retain their complete individually reviewed near and far meshes.
 const districtEnvelopeTriangles=[24,12,36];
 const prototypes=archetypes.map((id,i)=>{
  const [p,n,u,c,index]=architectureData[id].geometry.far;
  const selected=index.slice(0,districtEnvelopeTriangles[i]*3);
  const g=bakedGeometry([p,n,u,c,selected]);
  // Bounds must follow the retained vertices, not the omitted detail vertices.
  const bounds=new T.Box3().makeEmpty();
  const vertex=new T.Vector3();
  for(const v of selected)bounds.expandByPoint(vertex.fromArray(p,v*3));
  g.translate(...bounds.getCenter(new T.Vector3()).negate());
  g.boundingBox=new T.Box3().setFromCenterAndSize(new T.Vector3(),bounds.getSize(new T.Vector3()));
  const dimensions=bounds.getSize(new T.Vector3());
  return {g,dimensions};

 });
 const sectors=new Map(),lanes=[],distantWindows=[],sites=[];
 let addedBlocks=0;
 const addedByArchetype=[0,0,0];
 const addedSectors=new Map();
 const infillLots=[];
 // Four truncated street grids follow different block plans. Empty lots and
 // low silhouettes let the near towers and mountain ridge carry the composition.
 const rand=(a,b,k)=>((((a+123)*67+(b+91)*109+a*b*13+k*59)%193+193)%193)/193;
 function neighborhood(k,minX,maxX,minZ,maxZ){
  for(let row=0,z=minZ;z<=maxZ;z+=12,row++)for(let col=0,x=minX;x<=maxX;x+=10,col++){
   const u=rand(col,row,k),v=rand(row,col,k+7),r=Math.hypot(x,z);
   if(r>310||u<.13+r*.0008||Math.abs(x-avenueX(z))<8.2&&z<0||x===minX||col%4===3||row%4===3)continue;
   const cx=x+(u-.5)*4,cz=z+(v-.5)*4;
   const high=r<138?7.4:4.5,h=2.4+u*high,w=4+v*4,d=4+u*4;
   const i=u<.29?2:u<.60?1:0,dim=prototypes[i].dimensions;
   const box=[cx,groundY(cz)+h/2,cz,w/dim.x,h/dim.y,d/dim.z,(k%2)*Math.PI/2];
   const inner=r<157?0:1,key=k+':'+inner+':'+i;
   if(!sectors.has(key))sectors.set(key,{k,inner,i,items:[]});
   sectors.get(key).items.push(box);sites.push([cx,cz,Math.hypot(w,d)*.5]);
   if(v>.74)distantWindows.push([cx,groundY(cz)+h*.53,cz+d*.55,.38,.22,.14]);
  }
  for(let row=3,z=minZ+36;z<=maxZ;z+=48,row+=4){
   const w=maxX-minX+7,x=(maxX+minX)/2,y=groundY(z);
   if(z<0&&minX<avenueX(z)&&maxX>avenueX(z))continue; // avoid crowding the signature avenue
   lanes.push([x,y+.10,z,w,.15,4.8]);
   for(let p=minX+5;p<maxX;p+=8.7)
    if(Math.hypot(p,z)<305)distantWindows.push([p,groundY(z)+.27,z-1.7,.56,.12,.22]);
  }
 }
 neighborhood(0,-120,128,-288,-87);
 neighborhood(1,84,264,-64,102);
 neighborhood(2,-173,178,86,280);
 neighborhood(3,-254,-84,-66,99);
 {
  // Fill deliberately vacant terrain, never the existing block outlines and road corridors.
  const added=[];
  for(let band=0;band<4;band++)for(let j=0;j<48;j++)for(let i=0;i<87;i++){
   let u=rand(i,j,band+29),v=rand(j,i,band+36),x=-365+i*8.45+(v-.5)*3,z=-310+j*12.8+(u-.5)*4;
   const r=Math.hypot(x,z);
   if(r<119||r>366||u<.21|| (z<0&&Math.abs(x-avenueX(z))<15))continue;
   if(i%6===5||j%4===3|| (z<0&&[-64,-99,-143,-192,-241,-283].some(r=>Math.abs(z-r)<4.25)))continue;
   const w=3.2+2.7*v,d=3.1+2.4*u,h=2.4+u*(r<200?5.3:3.8),radius=Math.hypot(w,d)*.5;
   if(sites.some(([a,b,t])=>Math.hypot(x-a,z-b)<radius+t+.6))continue;
   if(authored.some(p=>Math.hypot(x-p.x,z-p.z)<26)||cityLots.some(([a,b])=>Math.hypot(x-a,z-b)<17))continue;
   const rank=rand(i+band*87,j,67);
   added.push({x,z,w,d,h,radius,rank,id:added.length});sites.push([x,z,radius]);
  }
  added.sort((a,b)=>a.rank-b.rank||a.id-b.id);
  const stock=added.slice(0,300);addedBlocks=stock.length;
  if(addedBlocks!==300)throw Error('Expected exactly 300 added low city placements');
  // Keep new batches separate so their bounds cannot make the old city draw unnecessarily.
  for(const a of stock){
   const k=Math.floor((Math.atan2(a.z,a.x)+Math.PI)*4/Math.PI)%8;
   const type=rand(a.id,k,75);
   const i=type<.55?0:type<.85?1:2,key=k+':'+i,dim=prototypes[i].dimensions;
   addedByArchetype[i]++;
   infillLots.push([a.x,a.z,a.w,a.d,a.h,archetypes[i]]);
   if(!addedSectors.has(key))addedSectors.set(key,{k,i,items:[]});
   addedSectors.get(key).items.push([a.x,groundY(a.z)+a.h*.5,a.z,a.w/dim.x,a.h/dim.y,a.d/dim.z,(k%2)*Math.PI/2]);
  }
 }
 const shades=[0x53566b,0x5c5b6f,0x51596c,0x56576a,0x66667a,0x6a697c,0x626779,0x646579];
 const backgroundMaps=archetypes.map(id=>models.find(m=>m.p.id===id).far.material.map);
 const mapFor=i=>backgroundMaps[i];
 const sectorMats=shades.map((c,j)=>archetypes.map((_,i)=>basinAir(new T.MeshBasicMaterial({
  color:new T.Color(c).lerp(new T.Color(0xc0b2b7),.74),
  map:mapFor(i),side:T.DoubleSide,vertexColors:true,
 }))));
 for(const sector of sectors.values())instances(g,sector.items,sectorMats[sector.k+4*sector.inner][sector.i],prototypes[sector.i].g,'Low city sector '+sector.k);
 if(addedSectors.size){
  const fillMats=archetypes.map((_,i)=>basinAir(new T.MeshBasicMaterial({color:0x9a95a0,map:mapFor(i),side:T.DoubleSide,vertexColors:true})));
  for(const {k,i,items} of addedSectors.values())instances(g,items,fillMats[i],prototypes[i].g,'New infill '+k+' / '+archetypes[i]);
 }
 instances(g,lanes,color(0x373a49),box,'Secondary district streets');
 instances(g,distantWindows,basinAir(color(0x947f75)),box,'Distant district windows and lights');
 let secondaryBlocks=0;for(const sec of sectors.values())secondaryBlocks+=sec.items.length;
 const roads=[],bright=[],faint=[],paint=[];
 for(let z=-25;z>=-310;z-=3){
  const x=avenueX(z),y=groundY(z);
  roads.push([x,y+.13,z,7.1,.26,3.22,-.032]);
  const lamps=z>-130?bright:faint;
  for(const side of [-1,1]){
   lamps.push([x+side*2.62,y+.59,z,.58,.24,.52]);
   if(z<-92)paint.push([x+side*.48,y+.283,z,.13,.045,1.62]);
  }
 }
 const crosses=[[-64,24,35],[-99,40,25],[-143,36,56],[-192,56,39],[-241,30,70],[-283,37,61]];
 for(const [z,l,r] of crosses){
  const x0=avenueX(z),y=groundY(z);
  for(const [side,length] of [[-1,l],[1,r]]){
   roads.push([x0+side*(2+length/2),y+.15,z,length,.27,4.5]);
   for(let i=4.5;i<length;i+=4.2)faint.push([x0+side*i,y+.42,z-1.72,.28,.18,.36]);
  }
 }
 instances(g,roads,color(0x3b3a47),box,'Avenue and asymmetric cross-streets');
 instances(g,paint,color(0x8d786e),box,'Low contrast lane paint');
 instances(g,bright,color(0xd5a17a),box,'Warm avenue markers');
 instances(g,faint,basinAir(color(0xae8a77)),box,'Far avenue and cross-street markers');
 const eye=new T.Vector3();let force=null;
 return {
  cityStats:()=>({secondaryBlocks,addedBlocks,addedByArchetype,addedSectors:addedSectors.size,sectors:sectors.size,archetypes,infillLots,distantLights:distantWindows.length}),
  force(value){if(value!==null&&value!=='near'&&value!=='far')throw Error('Unknown skyline tier');force=value},
  update(camera){camera.getWorldPosition(eye);for(const m of models){
   const d=Math.hypot(eye.x-m.p.x,eye.z-m.p.z,eye.y-(m.p.y+m.height*.5));
   m.coverage=skylineScreenHeight(m.height,d,camera.fov??65);
   m.level=force??chooseSkylineLod(m.level,m.coverage);
   m.near.visible=m.level==='near';m.far.visible=!m.near.visible;
  }},
  evidence(){return models.map(m=>({id:m.p.id,level:m.level,coverage:m.coverage,fit:m.fit,attached:[m.near.parent===m.group,m.far.parent===m.group],visible:[m.near.visible&&m.near.parent===m.group,m.far.visible&&m.far.parent===m.group],near:m.near.geometry.index.count/3,far:m.far.geometry.index.count/3,position:m.group.position.toArray()}))}
 };
}
