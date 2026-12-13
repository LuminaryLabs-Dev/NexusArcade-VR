import * as T from 'three';
import {skylineBuildings,cityLots,avenueX,roofSkyFar} from '../../Project/Scenes/skyline-layout.mjs';
import {skylineScreenHeight,chooseSkylineLod} from '../../Project/Scenes/skyline-lod.mjs';
import {buildings as architectureData} from '../../Project/Scenes/skyline-architecture-data.mjs';
import {architectureTexture} from './skyline-architecture-appearance.mjs';
import {modernArchitectureTexture,modernFacadeMaterial} from './m05-city-appearance.mjs';
import {mountModernStreets} from './m05-city-streets.mjs';
import {planModernCity} from '../../Project/Scenes/m05-modern-city.mjs';
import {buildHeroArchitecture,heroRanking,chooseHeroLod,meshBounds} from '../../Project/Scenes/m05-hero-massing.mjs';
import {districtRoofRect} from '../../Project/Scenes/m05-roof-kit.mjs';
import {refineHeroFacade,facadeTextureBudget} from '../../Project/Scenes/m05-facade-policy.mjs';
import {facadeTextureC,facadeMaterialC} from './m05-facade-render.mjs';
import {applyCityAtmosphereE} from './m05-atmosphere-render.mjs';
import {terrainMeshE} from '../../Project/Scenes/m05-terrain-refinement.mjs';
import {mountLivingCity} from './m05-living-city.mjs';
import {planUrbanD} from '../../Project/Scenes/m05-urban-density.mjs';
import {mountUrbanD} from './m05-urban-districts.mjs';
import {mountRoofEquipment,setRoofEquipmentTier,addRoofEquipmentProof,roofAssemblyProof} from './m05-roof-equipment.mjs';
export {roofSkyFar};

function districtLotTexture(){
 const style=3;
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
// The generic mid-distance lot is the only box still authored by this
// provider. The landmark and district families use reviewed mesh data.
function districtLotGeometry(){
 const geo=new T.BoxGeometry(1,1,1),uv=geo.attributes.uv,n=geo.attributes.normal,c=[];
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i),top=i>=8&&i<16;
  const [x0,x1,y0,y1]=top?[.87,.99,.54,.72]:[.005,.823,.016,.98];
  uv.setXY(i,x0+u*(x1-x0),y0+v*(y1-y0));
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
function legacyBasinAir(m){
 // Grade exterior materials and emissive windows together in linear color.
 m.onBeforeCompile=shader=>{
  shader.vertexShader='varying float vBasinDepth;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvBasinDepth=length(mvPosition.xyz);');
  shader.fragmentShader='varying float vBasinDepth;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float basinHaze=smoothstep(44.,330.,vBasinDepth);
    diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.094,.103,.157), basinHaze*.61);`).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n    totalEmissiveRadiance *= (1.0 - basinHaze * .72);');
 };
 m.customProgramCacheKey=()=> 'rooftop-basin-haze-v2';return m;
}
const groundY=z=>-24+Math.min(0,z+26)*.045-Math.max(0,z-110)*.036;
function terrain(parent,urban=false,refined=false){
 if(refined){
  const {p,c,indices,triangles,extent}=terrainMeshE(groundY),g=new T.BufferGeometry(),colors=[];
  for(let i=0;i<c.length;i+=3){const col=new T.Color(c[i],c[i+1],c[i+2]).convertSRGBToLinear();colors.push(col.r,col.g,col.b);}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();
  const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});m.userData.airTerrain=true;m.userData.airDirectional=true;
  const mesh=new T.Mesh(g,m);mesh.name='E2 continuous rolling basin';parent.add(mesh);return {triangles,extent,urbanDatumPreserved:true};
 }

 // Grade one continuous ground surface instead of stacking hard bands.
 const zs=[430,315,225,125,-25,-80,-130,-190,-240,-300,-410];
 const widths=[410,420,435,450,450,435,420,430,430,440,445];
 const tones=urban?[0x788176,0x717971,0x666e65,0x656b63,0x666962,0x62675f,0x646c62,0x71796b,0x7c8374,0x7b8074,0x818677]:[0x5d6178,0x555970,0x454a60,0x383d54,0x323548,0x38394c,0x414155,0x49495d,0x525269,0x5c596e,0x645f73];
 const pos=[],colors=[],ind=[];
 for(let i=0;i<zs.length;i++){
  const z=zs[i],w=widths[i];
  for(const f of [-1,-.5,0,.5,1]){
   pos.push(w*f,groundY(z),z);
   const c=new T.Color(tones[i]).lerp(new T.Color(urban?0x74766b:0x47435c),Math.abs(f)*.16);colors.push(c.r,c.g,c.b);
  }
  if(i)for(let x=0;x<4;x++){const a=(i-1)*5+x,b=i*5+x;ind.push(a,b,a+1,a+1,b,b+1);}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name='Continuous city basin';parent.add(mesh);return {triangles:ind.length/3,extent:450,urbanDatumPreserved:true};
}
function ridge(parent,name,dist,crest,tones,refined=false){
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
   c.lerp(new T.Color(refined?0x888577:0x69667c),fade*(.26+t*.23));rgb.push(c.r,c.g,c.b);
  }
  if(i>0)for(let j=0;j<n-1;j++){
   const a=(i-1)*n+j,b=i*n+j;indices.push(a,b,a+1,b,b+1,a+1);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.setIndex(indices);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 mesh.name=name;if(refined){g.computeVertexNormals();mesh.material.userData.airTerrain=true;mesh.material.userData.airDirectional=true;}parent.add(mesh);
}
export function buildBasin(parent,dynamic,m04=null,webCompatibility=false,modern=null,atmosphere=m04){
 const air=atmosphere?.airUniforms?.()??null,refined=Boolean(air?.uAirRefined.value),airMaterials=new Set(),basinAir=air?m=>m:legacyBasinAir;
 const daylight={value:.62},facades=[],modernRoofs=[],facadeTextures=new Set(),facadeMaterials=new Set();let modernPlan=null,modernStreets=null,urbanPlan=null,urbanDistricts=null,livingCity=null,proofDaylight=null,detailTriangles=0,remappedFaces=0;
 const modernTexture=(...args)=>{const maps=modern?.facades?facadeTextureC(...args):modernArchitectureTexture(...args);if(modern?.facades)for(const key of ['map','emissiveMap','roughnessMap','bumpMap'])if(maps[key])facadeTextures.add(maps[key]);return maps;};
 const g=new T.Group();g.name='LA Basin / P01';g.userData.triangleCategory='city';parent.add(g);const terrainStats=terrain(g,Boolean(modern?.urban),refined);
 ridge(g,'Long mountain range',430,[[-88,-45,-2],[-77,-17,5],[-65,2,-13],[-55,18,8],[-45,30,-5],[-40,24,4],[-33,41,8],[-29,59,-6],[-27,52,-8],[-24,42,-13],[-20,39,-3],[-14,28,12],[-9,36,-9],[-3,47,-17],[2,43,-7],[7,53,12],[13,47,20],[16,54,3],[18,65,-14],[20,58,-9],[22,50,-8],[29,38,7],[35,41,-12],[43,30,15],[51,25,-4],[59,14,9],[69,2,-4],[78,-14,21],[87,-45,10]],refined?[0x656e65,0x818675,0x9b9b85]:[0x4e4f68,0x575b76,0x626b89],refined);
 ridge(g,'Near foothills',300,[[-82,-45,8],[-73,-22,12],[-62,-10,-9],[-54,-14,5],[-43,-1,9],[-35,1,-7],[-28,-9,-13],[-20,-4,-4],[-11,7,10],[-7,10,-3],[-2,7,-8],[4,-5,5],[9,3,12],[16,1,-10],[24,9,2],[31,13,-12],[38,5,-5],[44,9,10],[51,-3,6],[61,-8,-11],[69,-17,10],[79,-45,7]],refined?[0x536050,0x717c64,0x96947d]:[0x3f4258,0x474a66,0x555a75],refined);

 const lotMaps=modern?modernTexture({profile:['Contemporary infill','stone'],datums:[3.8,3.25,4,23.5]},'mid-rise-lot',384,false):null;
 const districtLotMaterial=basinAir(new T.MeshStandardMaterial({map:lotMaps?.map??districtLotTexture(),side:T.DoubleSide,vertexColors:true,roughness:.92,metalness:.04}));
 const authored=skylineBuildings;
 const models=authored.map(p=>{
  const group=new T.Group();group.name=p.id;group.position.set(p.x,p.y,p.z);group.rotation.y=p.angle??(p.z>0?Math.PI:0);g.add(group);
  const sourceArchitecture=architectureData[p.id];let architecture=(modern?.massing?buildHeroArchitecture(p.id,sourceArchitecture):null)??sourceArchitecture;
  if(!architecture)throw Error('Missing reviewed skyline model '+p.id);
  let detail=0,faces=0;if(modern?.facades){const refined=refineHeroFacade(architecture,p.id);architecture=refined.architecture;detail=refined.extraTriangles;faces=refined.remappedFaces;detailTriangles+=detail;remappedFaces+=faces;}
  const maps=modern?modernTexture(architecture,p.id,modern.atlasSize,true,Boolean(modern.living?.windows)):architectureTexture(architecture,p.id,5);
  if(modern)facades.push({...maps.evidence,detailTriangles:detail,remappedFaces:faces});
  const nearMaterial=basinAir(new T.MeshStandardMaterial({map:maps.map,emissiveMap:maps.emissiveMap,emissive:0xffffff,emissiveIntensity:modern?.facades?.78:.28,roughnessMap:maps.roughnessMap,roughness:modern?.facades?.88:.76,metalness:modern?.facades?.08:.16,bumpMap:maps.bumpMap,bumpScale:.012,side:T.DoubleSide,vertexColors:true}));
  const farMaterial=basinAir(new T.MeshStandardMaterial({map:maps.map,emissiveMap:maps.emissiveMap,emissive:0xffffff,emissiveIntensity:modern?.facades?.68:.18,roughnessMap:maps.roughnessMap,roughness:modern?.facades?.88:.80,metalness:modern?.facades?.06:.12,side:T.DoubleSide,vertexColors:true}));
  if(modern?.facades){facadeMaterialC(nearMaterial,daylight,air);facadeMaterialC(farMaterial,daylight,air);facadeMaterials.add(nearMaterial);facadeMaterials.add(farMaterial);}
  else if(modern){modernFacadeMaterial(nearMaterial,daylight);modernFacadeMaterial(farMaterial,daylight);}
  const near=new T.Mesh(bakedGeometry(architecture.geometry.near),nearMaterial);
  const far=new T.Mesh(bakedGeometry(architecture.geometry.far),farMaterial),middle=architecture.geometry.middle?new T.Mesh(bakedGeometry(architecture.geometry.middle),farMaterial):null;
  near.name='authored-near';far.name='authored-far';near.userData.budgetPriority=0;far.userData.budgetPriority=0;dynamic.add(near);dynamic.add(far);group.add(near,far);near.visible=false;
  if(middle){middle.name='authored-middle';middle.userData.budgetPriority=0;middle.visible=false;dynamic.add(middle);group.add(middle);middle.geometry.computeBoundingBox();}
  near.geometry.computeBoundingBox();far.geometry.computeBoundingBox();
  const bounds=near.geometry.boundingBox,farBounds=far.geometry.boundingBox;
  const a=bounds.getSize(new T.Vector3()),b=farBounds.getSize(new T.Vector3());
  return {p,group,near,middle,far,maps,hero:architecture.hero??null,height:a.y,fit:[a.x/b.x,a.y/b.y,a.z/b.z],coverage:0,level:'far'};
 });
 const occupied=new Set(authored.filter(p=>p.lot).map(p=>p.lot.join(',')));
 const mid=cityLots.filter(([x,z])=>!occupied.has([x,z].join(','))).map(([x,z,w,d,h],i)=>[x,groundY(z)-.5+h/2,z,w,h,d, i<8?0:.12*(i%3-1)]);
 instances(g,mid,districtLotMaterial,districtLotGeometry(),'Blockout lots');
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
  return {g,dimensions,roofRect:districtRoofRect(architectureData[id].geometry.far,districtEnvelopeTriangles[i])};

 });
 const sectors=new Map(),lanes=[],distantWindows=[],sites=[];
 let addedBlocks=0;
 const addedByArchetype=[0,0,0];
 const addedSectors=new Map();
 const infillLots=[],upgradeCandidates=[];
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
   const items=sectors.get(key).items;items.push(box);sites.push([cx,cz,Math.hypot(w,d)*.5]);
   if(m04&&r>=100&&r<150&&authored.every(p=>Math.hypot(cx-p.x,cz-p.z)>20)&&cityLots.every(([a,b])=>Math.hypot(cx-a,cz-b)>16))upgradeCandidates.push({k,items,box,x:cx,y:groundY(cz),z:cz,w,d,h:12+u*10,rot:box[6],rank:u});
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
 if(modern){
  // Use the original parcel envelope, so the approved street plan is invariant.
  const landmarks=models.map(m=>{const b=meshBounds(architectureData[m.p.id].geometry.near);return {...m.p,radius:Math.hypot(Math.max(Math.abs(b.min[0]),Math.abs(b.max[0])),Math.max(Math.abs(b.min[2]),Math.abs(b.max[2])))+2};});
  modernPlan=planModernCity({landmarks,lots:cityLots,avenue:avenueX,compat:webCompatibility});
  if(modern.urban){const full=webCompatibility?planModernCity({landmarks,lots:cityLots,avenue:avenueX,compat:false}):modernPlan;urbanPlan=planUrbanD({base:modernPlan,full,landmarks,lots:cityLots,avenue:avenueX,compat:webCompatibility});}
  else modernStreets=mountModernStreets(g,modernPlan.roads,groundY);
  for(const a of modernPlan.buildings){
   const r=Math.hypot(a.x,a.z),k=a.district,i=a.kind,dim=prototypes[i].dimensions,inner=r<157?0:1,key=k+':'+inner+':'+i;
   if(!sectors.has(key))sectors.set(key,{k,inner,i,items:[]});
   const items=sectors.get(key).items,pose=[a.x,groundY(a.z)+a.h/2,a.z,a.w/dim.x,a.h/dim.y,a.d/dim.z,a.rot];items.push(pose);sites.push([a.x,a.z,a.radius]);
   if(a.roof)modernRoofs.push({pose,box:[a.x,groundY(a.z)+a.h+.33,a.z,a.w*.28,.66,a.d*.34,a.rot],key:a.id,kind:i,sector:k,rect:prototypes[i].roofRect});
   if(m04&&r>=100&&r<205)upgradeCandidates.push({k,items,box:pose,x:a.x,y:groundY(a.z),z:a.z,w:a.w,d:a.d,h:Math.max(a.h,15),rot:a.rot,rank:a.rank});
  }
 }else{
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
  const stock=added.slice(0,webCompatibility?100:300);addedBlocks=stock.length;
  if(addedBlocks!==(webCompatibility?100:300))throw Error('Unexpected added low city placements');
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
 }
 const upgrades=[];if(m04){for(let k=0;k<4;k++){const candidates=upgradeCandidates.filter(s=>s.k===k).sort((a,b)=>a.rank-b.rank).slice(0,4);for(const c of candidates){const index=c.items.indexOf(c.box);if(index<0)throw Error('M04 site not reserved');c.items.splice(index,1);upgrades.push({...c,type:'B'+String((upgrades.length%8)+1).padStart(2,'0')});}}}
 const shades=[0x53566b,0x5c5b6f,0x51596c,0x56576a,0x66667a,0x6a697c,0x626779,0x646579];
 const backgroundMaps=modern?['glass','brick','residential'].map((type,i)=>modernTexture({profile:[archetypes[i],type],datums:[3.2,3.15,3,19]},'district-'+type,384,false).map):archetypes.map(id=>models.find(m=>m.p.id===id).far.material.map);
 const mapFor=i=>backgroundMaps[i];
 const sectorMats=shades.map((c,j)=>archetypes.map((_,i)=>basinAir(new T.MeshBasicMaterial({
  color:modern?new T.Color(0xc3c6c5).lerp(new T.Color(c),.13):new T.Color(c).lerp(new T.Color(0xc0b2b7),.74),
  map:mapFor(i),side:T.DoubleSide,vertexColors:true,
 }))));
 for(const sector of sectors.values()){const items=!modern&&webCompatibility&&sector.inner?sector.items.filter((_,i)=>i%2===0):sector.items;const batch=instances(g,items,sectorMats[sector.k+4*sector.inner][sector.i],prototypes[sector.i].g,'Low city sector '+sector.k);batch.userData.budgetPriority=sector.inner?3:2;}
 if(addedSectors.size){
  const fillMats=archetypes.map((_,i)=>basinAir(new T.MeshBasicMaterial({color:0x9a95a0,map:mapFor(i),side:T.DoubleSide,vertexColors:true})));
  for(const {k,i,items} of addedSectors.values())instances(g,items,fillMats[i],prototypes[i].g,'New infill '+k+' / '+archetypes[i]).userData.budgetPriority=4;
 }
 let roofKit=null;
 if(modern){const replaced=new Set(upgrades.map(s=>s.box)),sites=modernRoofs.filter(r=>!replaced.has(r.pose));
  if(modern.massing&&modern.roofkit)roofKit=mountRoofEquipment(g,models,sites,dynamic,webCompatibility,basinAir);
  else {const roofs=sites.map(r=>r.box);if(roofs.length){const m=instances(g,roofs,basinAir(new T.MeshStandardMaterial({color:0x757d7f,metalness:.30,roughness:.76})),box,'M05 district rooftop ventilation housings');m.userData.budgetPriority=3;}}
 }
 else{instances(g,lanes,color(0x373a49),box,'Secondary district streets');instances(g,distantWindows,basinAir(color(0x947f75)),box,'Distant district windows and lights');}
 let secondaryBlocks=0;for(const sec of sectors.values())secondaryBlocks+=!modern&&webCompatibility&&sec.inner?Math.ceil(sec.items.length/2):sec.items.length;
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
 if(urbanPlan){urbanDistricts=mountUrbanD(g,urbanPlan,groundY,dynamic,basinAir,modern.facades,refined);modernStreets=urbanDistricts.evidence().streets;}
 else{instances(g,roads,color(modern?0x39414a:0x3b3a47),box,'Avenue and asymmetric cross-streets');
 instances(g,paint,color(0x8d786e),box,'Low contrast lane paint');
 instances(g,bright,color(0xd5a17a),box,'Warm avenue markers');
 instances(g,faint,basinAir(color(0xae8a77)),box,'Far avenue and cross-street markers');}
 if(m04)m04.mountSkyline(g,upgrades,dynamic);
 if(atmosphere&&(m04||air))atmosphere.addCityMaterials(g);
 if(air)g.traverse(o=>{if(!o.isMesh)return;for(const m of [o.material].flat()){if(!m?.isMeshStandardMaterial&&!m?.isMeshBasicMaterial)continue;applyCityAtmosphereE(m,air);airMaterials.add(m);}});
 if(urbanPlan&&modern.living?.active)livingCity=mountLivingCity(g,models,urbanPlan,modern.living,dynamic,air?m=>applyCityAtmosphereE(m,air):basinAir,groundY);
 const eye=new T.Vector3();let force=null;
 const ranking=modern?.massing?heroRanking(authored,architectureData):[];
 return {
  cloudObstacles(){const bounds=models.map(m=>{m.group.updateWorldMatrix(true,true);const box=new T.Box3().setFromObject(m.group);return {min:box.min.toArray(),max:box.max.toArray()};});
   if(air&&modernPlan)for(const s of modernPlan.buildings){if(Math.hypot(s.x,s.z)>124)continue;const x=Math.abs(Math.cos(s.rot))*s.w/2+Math.abs(Math.sin(s.rot))*s.d/2,z=Math.abs(Math.sin(s.rot))*s.w/2+Math.abs(Math.cos(s.rot))*s.d/2,y=groundY(s.z);bounds.push({min:[s.x-x,y,s.z-z],max:[s.x+x,y+s.h+2,s.z+z]});}
   if(urbanPlan)for(const s of urbanPlan.infill){if(Math.hypot(s.x,s.z)>112)continue;const x=Math.abs(Math.cos(s.rot))*s.w/2+Math.abs(Math.sin(s.rot))*s.d/2,z=Math.abs(Math.sin(s.rot))*s.w/2+Math.abs(Math.cos(s.rot))*s.d/2,y=groundY(s.z);bounds.push({min:[s.x-x,y,s.z-z],max:[s.x+x,y+s.h,s.z+z]});}
   for(const s of upgrades){const x=Math.abs(Math.cos(s.rot))*s.w/2+Math.abs(Math.sin(s.rot))*s.d/2,z=Math.abs(Math.sin(s.rot))*s.w/2+Math.abs(Math.cos(s.rot))*s.d/2;bounds.push({min:[s.x-x,s.y,s.z-z],max:[s.x+x,s.y+s.h,s.z+z]});}return bounds;},
  cityStats:()=>({secondaryBlocks,addedBlocks,addedByArchetype,addedSectors:addedSectors.size,sectors:sectors.size,archetypes,infillLots,distantLights:distantWindows.length,modern:modernPlan?{style:'contemporary-irregular-grid',landmarks:facades.length,facades,atlasSize:modern.atlasSize,blocks:modernPlan.buildings.length+(urbanPlan?.infill.length??0),baseBlocks:modernPlan.buildings.length,cells:modernPlan.cells,gridNodes:urbanPlan?.graph.nodes.length??modernPlan.gridNodes,roadWidth:urbanPlan?[Math.min(...urbanPlan.graph.edges.map(e=>e.width)),Math.max(...urbanPlan.graph.edges.map(e=>e.width))]:modernPlan.roadWidth,roofs:modernRoofs.length,streets:modernStreets,extraReflectionPasses:0,atmosphereE:air?{gradedMaterials:airMaterials.size,sharedSky:true,postLightingHaze:true,directionalInfill:refined,terrain:terrainStats,extraPasses:0}:null,urbanD:urbanDistricts?.evidence()??null,livingF:livingCity?.evidence()??null,roofKit:roofKit?.evidence()??null,facadePass:modern.facades?{families:[...new Set(facades.map(a=>a.family))],landmarks:facades.length,windowCells:facades.reduce((n,a)=>n+a.windows,0),occupiedCells:facades.reduce((n,a)=>n+a.occupied,0),suites:facades.reduce((n,a)=>n+a.suites,0),detailTriangles,remappedFaces,textures:facadeTextureBudget(modern.atlasSize),atlasCount:facadeTextures.size,additionalLights:0,extraPasses:0}:null,massing:modern?.massing?{heroCount:models.filter(m=>m.hero).length,ranking,heroes:models.filter(m=>m.hero).map(m=>({...m.hero,triangles:{near:m.near.geometry.index.count/3,middle:m.middle.geometry.index.count/3,far:m.far.geometry.index.count/3}}))}:null}:null}),
  force(value){if(value!==null&&!['near','middle','far'].includes(value))throw Error('Unknown skyline tier');force=value},
  update(camera,now){daylight.value=proofDaylight??atmosphere?.daylight()??.62;livingCity?.update(now,camera,daylight.value);camera.getWorldPosition(eye);for(const m of models){
   const d=Math.hypot(eye.x-m.p.x,eye.z-m.p.z,eye.y-(m.p.y+m.height*.5));
   m.coverage=skylineScreenHeight(m.height,d,camera.fov??65);
   m.level=force?(force==='middle'&&!m.middle?'far':force):m.middle?chooseHeroLod(m.level,m.coverage):chooseSkylineLod(m.level,m.coverage);
   m.near.visible=m.level==='near';m.far.visible=m.level==='far';if(m.middle)m.middle.visible=m.level==='middle';setRoofEquipmentTier(m,m.level);
  }},
  heroProof(id,tier){const m=models.find(m=>m.p.id===id);if(!m||!['near','middle','far'].includes(tier))throw Error('Unknown landmark proof');const source=m[tier]??m.far,scene=new T.Scene(),camera=new T.PerspectiveCamera(42,16/9,.1,500);scene.background=new T.Color(0x899aa8);const object=new T.Mesh(source.geometry,source.material);object.rotation.y=m.group.rotation.y;scene.add(object);addRoofEquipmentProof(scene,m,tier);scene.add(new T.HemisphereLight(0xd9eaff,0x6e6357,2.1));const light=new T.DirectionalLight(0xfff2df,2.2);light.position.set(-35,70,42);scene.add(light);const h=m.height;camera.position.set(h*.85,h*.88,h*1.4);camera.lookAt(0,h*.49,0);return {scene,camera};},
  urbanGraph(){return urbanDistricts?.graph()??null;},
  setLivingTime:value=>livingCity?.setTime(value),
  livingEvidence:()=>livingCity?.evidence()??null,
  setFacadeDaylight(value){if(value!==null&&(!Number.isFinite(value)||value<0||value>1))throw Error('Invalid facade preview daylight');proofDaylight=value;},
  facadeSwatches(id){const m=models.find(x=>x.p.id===id);if(!m)throw Error('Unknown facade');return Object.fromEntries(['map','emissiveMap','roughnessMap','bumpMap'].filter(key=>m.maps[key]?.image?.toDataURL).map(key=>[key,m.maps[key].image.toDataURL('image/png')]));},
  facadeProof(id,night=false,close=false){
   const m=models.find(x=>x.p.id===id);if(!m)throw Error('Unknown facade proof');proofDaylight=night?0:1;
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,16/9,.1,500);scene.background=new T.Color(night?0x111b2c:0xa7b7c4);
   const object=new T.Mesh(m.near.geometry,m.near.material);scene.add(object);
   // Keep proof orientation fixed for matched face/height comparisons. The
   // isolated facade study intentionally excludes roof kit geometry.
   scene.add(new T.HemisphereLight(night?0x526d9e:0xe6f2ff,night?0x1e222a:0x777369,night?.30:2.0));const light=new T.DirectionalLight(night?0x9cbbf2:0xffedda,night?.16:2.25);light.position.set(-35,65,42);scene.add(light);
   const h=m.height,b=m.near.geometry.boundingBox,center=b.getCenter(new T.Vector3());
   if(close){const y=h*.53,z=b.max.z;camera.position.set(center.x+3.7,y+1.7,z+10.5);camera.lookAt(center.x,y,z);}
   else{camera.position.set(h*.64,h*.72,h*1.30);camera.lookAt(center.x,h*.50,center.z);}
   return {scene,camera};},
  roofAssetProof(id,tier){if(!roofKit)throw Error('Roof kit disabled');return roofKit.assetProof(id,tier);},
  roofAssemblyProof(id){return roofAssemblyProof(models.find(m=>m.p.id===id));},
  dispose(){livingCity?.dispose();urbanDistricts?.dispose();roofKit?.dispose();for(const t of facadeTextures)t.dispose();for(const m of facadeMaterials)m.dispose();if(modern?.facades)for(const m of models)for(const t of [m.near,m.middle,m.far])t?.geometry.dispose();},
  evidence(){return models.map(m=>({id:m.p.id,level:m.level,coverage:m.coverage,fit:m.fit,attached:[m.near.parent===m.group,m.far.parent===m.group],visible:[m.near.visible&&m.near.parent===m.group,m.far.visible&&m.far.parent===m.group],middle:m.middle?.geometry.index.count/3||null,middleVisible:m.middle?.visible??false,near:m.near.geometry.index.count/3,far:m.far.geometry.index.count/3,position:m.group.position.toArray()}))}
 };
}
