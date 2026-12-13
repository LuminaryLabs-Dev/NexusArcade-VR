import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {roofCenters,roofCabinetScale,roofRadius,roofRailRadius} from '../../Project/Scenes/rooftop-layout.mjs';
import {buildBasin} from './skyline-basin.mjs';
import {livingProfile} from '../../Project/Scenes/m05-living-policy.mjs';
import {detailAquarium} from './aquarium-art.mjs';
import {buildM01Gardens,buildM01Fish} from './m01-environment.mjs';
import {addGroundedBench,addMountedSign} from './m02-environment-meshes.mjs';
import {addM03Bench,createM03Landscape} from './m03-environment.mjs';
import {createBudgetedLandscape} from './m04-foliage.mjs';
import {createM05Features} from './m05-features.mjs';
import {visualProfile} from '../../Project/Scenes/m05-visual-policy.mjs';
import {H,hPoint} from '../../Project/Scenes/m05-architecture-H.mjs';
import {mountArchitectureH} from './m05-architecture-H.mjs';
import {GRATE} from '../../Project/Scenes/m05-grate-policy.mjs';

const mat=(color,roughness=.7,metalness=.14)=>new T.MeshStandardMaterial({color,roughness,metalness});
const seam=mat(0x292f40,.95),body=mat(0x232d3b,.77);
const alloy=mat(0x7c889a,.39,.65),warm=mat(0x735748,.53,.4),concrete=mat(0x3c454f),plant=mat(0x294c43);
const cyan=new T.MeshStandardMaterial({color:0x43bcb6,emissive:0x1c6f71,emissiveIntensity:.42,roughness:.32,metalness:.4}),amber=new T.MeshStandardMaterial({color:0xe4b471,emissive:0x8a4e1c,emissiveIntensity:.24,roughness:.38,metalness:.42});
const glass=new T.MeshPhysicalMaterial({color:0x7daeb9,transparent:true,opacity:.16,roughness:.12,metalness:.08,clearcoat:.9,clearcoatRoughness:.08,side:T.DoubleSide,depthWrite:false});
const box=(x,y,z)=>new T.BoxGeometry(x,y,z);
const capsule=(x,y,z,r=.015)=>new RoundedBoxGeometry(x,y,z,1,r);
function put(g,geo,m,x,y,z,angle=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=angle;g.add(o);return o;
}
function signs(text,wide=512){
 // Keep the existing sign meshes and match the artwork to their physical aspect ratios.
 const primary=text==='NEXUS ARCADE';
 const a=document.createElement('canvas');a.height=256;a.width=Math.round(a.height*(primary?3.92/.59:1.45/.32));
 const c=a.getContext('2d'),w=a.width,h=a.height;
 const finish=c.createLinearGradient(0,0,0,h);
 finish.addColorStop(0,'#233845');finish.addColorStop(.48,'#111e2a');finish.addColorStop(1,'#101822');
 c.fillStyle=finish;c.fillRect(0,0,w,h);
 c.strokeStyle='#617783';c.lineWidth=3;c.strokeRect(9,9,w-18,h-18);
 c.fillStyle='#d6ad72';c.fillRect(22,23,w-44,5);c.fillRect(22,h-28,w-44,5);
 c.fillStyle='#61c5bd';c.fillRect(38,44,7,h-88);c.fillRect(w-45,44,7,h-88);
 c.textAlign='center';c.textBaseline='middle';
 if(primary){
  c.font='700 27px system-ui, sans-serif';c.fillStyle='#91c9c9';c.fillText('LUMINARY LABS  /  ROOFTOP SHOWROOM',w/2,63,w-160);
  c.font='800 104px system-ui, sans-serif';c.fillStyle='#f3f5f3';c.fillText(text,w/2,155,w-180);
 }else{
  c.font='700 25px system-ui, sans-serif';c.fillStyle='#91c9c9';c.fillText('ARCADE QUADRANT',w/2,67,w-128);
  c.font='800 87px system-ui, sans-serif';c.fillStyle='#f3f5f3';c.fillText(text,w/2,157,w-128);
 }
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
function sky(g,m04,dynamic){
 if(m04&&m04.skyEnabled){
  // One clip-space triangle covers each eye's viewport; it is not a world-space sky object.
  const m=m04.sky(),geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const screen=new T.Mesh(geometry,m);screen.name='M04InfiniteSky';
  screen.frustumCulled=false;screen.renderOrder=-10000;screen.raycast=()=>{};
  g.add(screen);dynamic.add(screen);return m;
 }
 // M03 compatibility sky, also used for M04 crash isolation.
 const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{t:{value:0}},
 vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform float t; varying vec3 dir;
 float hash(vec3 n){return fract(sin(dot(n,vec3(127.1,311.7,74.7)))*43758.5453);}
 float noise3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vec3 p=normalize(dir);float h=p.y;
 vec3 horizon=mix(vec3(.385,.416,.565),vec3(.84,.54,.38),pow(max(0.,dot(p,normalize(vec3(-.18,.015,-1.)))),8.)*(1.-smoothstep(.020,.205,abs(h))));
 vec3 color=mix(horizon,vec3(.045,.101,.23),pow(clamp(h*1.4,0.,1.),.6));
 color=mix(color,vec3(.14,.17,.24),(1.-smoothstep(-.46,-.15,h)));
 vec3 q=p*vec3(8.,18.,8.)+vec3(t*.009,0.,0.);
 float n=noise3(q)*.7+noise3(q*2.25)*.3;
 float cloud=smoothstep(.53,.80,n)*smoothstep(.025,.16,h)*(1.-smoothstep(.34,.84,h));
 gl_FragColor=vec4(mix(color,vec3(.49,.52,.65),cloud*.30),1.);
 }`});
 const dome=put(g,new T.SphereGeometry(730,48,24),m,0,0,0);dome.renderOrder=-10;dome.frustumCulled=false;
 return m;
}
function planters(g,x,z,angle,flora){
 const o=new T.Group();o.position.set(x,0,z);o.rotation.y=angle;g.add(o);
 put(o,capsule(1.48,.40,.62,.042),concrete,0,.2,0);
 detailPlanter(g,x,z,angle,flora);
 return o;
}
function deckSurfaceMaterial(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;const c=canvas.getContext('2d');
 const roughCanvas=document.createElement('canvas');roughCanvas.width=roughCanvas.height=256;const r=roughCanvas.getContext('2d');
 const bumpCanvas=document.createElement('canvas');bumpCanvas.width=bumpCanvas.height=256;const b=bumpCanvas.getContext('2d');
 const palette=['#6c7987','#74818d','#697684','#7b8792','#707d89'];let seed=2969;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 c.fillStyle='#65717f';c.fillRect(0,0,512,512);r.fillStyle='#d7d7d7';r.fillRect(0,0,256,256);b.fillStyle='#808080';b.fillRect(0,0,256,256);
 for(let row=0;row<4;row++)for(let col=0;col<4;col++){
  const x=col*128,y=row*128,g=c.createLinearGradient(x,y,x+128,y+128);g.addColorStop(0,palette[(row*3+col*2)%palette.length]);g.addColorStop(.55,'#687785');g.addColorStop(1,'#566575');
  c.fillStyle=g;c.fillRect(x+2,y+2,124,124);c.strokeStyle='#283542';c.lineWidth=3;c.strokeRect(x+1.5,y+1.5,125,125);c.strokeStyle='#a7b2bd';c.lineWidth=1;c.strokeRect(x+5,y+5,118,118);
  c.strokeStyle='#9aa6b0';c.globalAlpha=.16;for(let line=0;line<12;line++){const yy=y+12+line*8+rand()*2;c.beginPath();c.moveTo(x+9,yy);c.lineTo(x+118,yy+(rand()-.5)*2);c.stroke();}c.globalAlpha=1;
  r.fillStyle='#d0d0d0';r.fillRect(col*64+1,row*64+1,62,62);r.fillStyle='#f0f0f0';r.fillRect(col*64,row*64,64,1);r.fillRect(col*64,row*64,1,64);
  b.fillStyle='#686868';b.fillRect(col*64,row*64,64,1);b.fillRect(col*64,row*64,1,64);b.fillStyle='#999999';b.fillRect(col*64+2,row*64+2,60,1);
 }
 for(let i=0;i<1800;i++){const x=rand()*512,y=rand()*512;c.fillStyle=rand()>.5?'#d7e0e91a':'#202a341c';c.fillRect(x,y,1+rand()*2,1);}
 const map=new T.CanvasTexture(canvas),roughnessMap=new T.CanvasTexture(roughCanvas),bumpMap=new T.CanvasTexture(bumpCanvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;roughnessMap.anisotropy=bumpMap.anisotropy=4;
 for(const t of [map,roughnessMap,bumpMap]){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(8,8);}
 return new T.MeshStandardMaterial({map,roughnessMap,bumpMap,roughness:.78,metalness:.18,bumpScale:.012});
}
function buildDeckDetails(g,architecture=null){
 const panelMaterial=mat(0x3b4855,.46,.62),insetMaterial=mat(0x202c37,.56,.48),screwMaterial=mat(0xaab4bf,.28,.82);
 const panels=new T.InstancedMesh(capsule(.46,.018,.28,.018),panelMaterial,16),insets=new T.InstancedMesh(box(.24,.004,.012),insetMaterial,16),screws=new T.InstancedMesh(new T.CylinderGeometry(.008,.008,.008,8),screwMaterial,64);
 const cursor=new T.Object3D(),axis=new T.Vector3(0,1,0);
 for(let i=0;i<16;i++){const a=(i+.5)*Math.PI*2/16,r=18.08,x=Math.sin(a)*r,z=Math.cos(a)*r;cursor.position.set(x,.014,z);cursor.rotation.set(0,a,0);cursor.updateMatrix();panels.setMatrixAt(i,cursor.matrix);cursor.position.set(x,.025,z);cursor.updateMatrix();insets.setMatrixAt(i,cursor.matrix);let k=i*4;
  for(const sx of [-.17,.17])for(const sz of [-.085,.085]){const p=new T.Vector3(sx,.025,sz).applyAxisAngle(axis,a).add(new T.Vector3(x,0,z));cursor.position.copy(p);cursor.rotation.set(0,0,0);cursor.updateMatrix();screws.setMatrixAt(k++,cursor.matrix);}
 }
 panels.instanceMatrix.needsUpdate=true;insets.instanceMatrix.needsUpdate=true;screws.instanceMatrix.needsUpdate=true;panels.name='Flush rooftop service panels';insets.name='Recessed service slots';screws.name='Service panel fasteners';g.add(panels,insets,screws);
 const railGlow=put(g,new T.TorusGeometry(roofRailRadius,.012,5,160),new T.MeshStandardMaterial({color:0x2b7377,emissive:0x1c7a80,emissiveIntensity:.32,roughness:.34,metalness:.38}),0,architecture?H.guardHeight-.075:1.17,0);railGlow.rotation.x=-Math.PI/2;railGlow.name='Subtle perimeter handrail light';
 const ringMaterial=mat(0x687888,.42,.62);for(const [inner,outer] of [[17.18,17.205],[14.92,14.945]]){const ring=put(g,new T.RingGeometry(inner,outer,160),ringMaterial,0,.006,0);ring.rotation.x=-Math.PI/2;}
}
function detailPlanter(g,x,z,angle,flora){
 const foliage=new T.Group();foliage.position.set(x,0,z);foliage.rotation.y=angle;g.add(foliage);
 put(foliage,capsule(1.54,.045,.68,.025),mat(0x77828b,.42,.52),0,.405,0);put(foliage,capsule(1.34,.026,.48,.02),mat(0x342f2a,.96,.01),0,.438,0);
 if(flora){flora.add('planter',`${x}:${z}`,x,z,angle,.448);}else{
 const leaves=new T.InstancedMesh(new T.SphereGeometry(1,8,6),new T.MeshStandardMaterial({color:0xffffff,roughness:.84,vertexColors:true}),14),cursor=new T.Object3D(),colors=[0x315a4b,0x426e57,0x66836a,0x244a40],variant=Math.abs(Math.round(x*17+z*11))%4;
 for(let i=0;i<14;i++){const a=i*2.3999632297+variant*.43,rad=.08+(i%4)*.055,h=.22+((i+variant)%4)*.065;cursor.position.set(Math.cos(a)*rad,.46+h*.48,Math.sin(a)*rad*.42);cursor.scale.set(.058+(i%3)*.008,h,.022+(i%2)*.005);cursor.rotation.set(Math.cos(a)*.34,a,Math.sin(a)*.28);cursor.updateMatrix();leaves.setMatrixAt(i,cursor.matrix);leaves.setColorAt(i,new T.Color(colors[(i+variant)%colors.length]));}
 leaves.instanceMatrix.needsUpdate=true;if(leaves.instanceColor)leaves.instanceColor.needsUpdate=true;leaves.name='Varied broad-leaf planter foliage';foliage.add(leaves);
 }
 const uplight=mat(0x8a6846,.38,.55);uplight.emissive.setHex(0x8c5525);uplight.emissiveIntensity=.28;const geo=new T.CylinderGeometry(.028,.036,.026,8);for(const sx of [-.56,.56])for(const sz of [-.19,.19])put(foliage,geo,uplight,sx,.455,sz);
}
function buildRoundDeck(g,architecture=null){
 const segments=160;
 const core=new T.CylinderGeometry(roofRadius,roofRadius,14,segments,1,true);
 put(g,core,body,0,-7.36,0);
 put(g,new T.CylinderGeometry(roofRadius,roofRadius,.42,segments,1,true),alloy,0,-.21,0);
 const top=put(g,new T.CircleGeometry(roofRadius,segments),deckSurfaceMaterial(),0,.001,0);
 top.rotation.x=-Math.PI/2;
 function annulus(inner,outer,y,m){const mesh=put(g,new T.RingGeometry(inner,outer,segments),m,0,y,0);mesh.rotation.x=-Math.PI/2;return mesh}
 annulus(18.98,19.86,.003,seam);
 annulus(18.90,18.96,.004,alloy);
 put(g,new T.CylinderGeometry(19.96,19.96,.45,segments,1,true),body,0,.225,0);
 put(g,new T.CylinderGeometry(19.72,19.72,.45,segments,true),new T.MeshStandardMaterial({color:0x394350,roughness:.77,side:T.BackSide}),0,.225,0);
 annulus(19.72,19.96,.45,alloy);
 const guardTop=architecture?H.guardHeight:1.246,glassHeight=architecture?guardTop-.45-.025:.78;
 put(g,new T.CylinderGeometry(roofRailRadius,roofRailRadius,glassHeight,segments,1,true),glass,0,.45+glassHeight/2,0);
 const post=box(.068,architecture?guardTop-.41:.83,.077);
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32;
  put(g,post,alloy,Math.sin(a)*roofRailRadius,architecture?(.41+guardTop)/2:.84,Math.cos(a)*roofRailRadius,a);
 }
 const cap=put(g,new T.TorusGeometry(roofRailRadius,.048,6,segments),alloy,0,guardTop,0);cap.rotation.x=-Math.PI/2;
 // Thin facade ribs continue below the slab; the entire deck stays open to the sky.
 const rib=box(.118,13.5,.085);
 for(let i=0;i<80;i++){
  const a=i*Math.PI/40;
  put(g,rib,alloy,Math.sin(a)*20.02,-7.2,Math.cos(a)*20.02,a);
 }
 return top;
}
export function buildRooftop(root,named,cabinets,{addObstacle,addBounds,dynamic,environment=null,m04=null,stability=null,search='',architecture=null}){
 const g=new T.Group();g.name='RooftopScene';root.add(g);
 const modernCity=stability&&!stability.safe&&new URLSearchParams(search).get('city')!=='legacy'?{atlasSize:stability.platform==='quest'?768:512,massing:new URLSearchParams(search).get('massing')!=='0',roofkit:new URLSearchParams(search).get('roofkit')!=='0',facades:new URLSearchParams(search).get('facades')!=='0',urban:new URLSearchParams(search).get('urban')!=='0',living:livingProfile(search,stability.platform,stability.safe)}:null;
 const skydome=sky(g,m04,dynamic),basin=buildBasin(g,dynamic,m04?.skylineEnabled?m04:null,Boolean(stability?.compat),modernCity,m04);
 const deck=buildRoundDeck(g,architecture),artProfile=stability?visualProfile(search,stability.platform,stability.quality,stability.safe):null,glassFloorActive=Boolean(artProfile?.floor),grateActive=Boolean(artProfile?.grate);
 buildDeckDetails(g,architecture);
 const architectural=architecture?mountArchitectureH(g,architecture,addBounds,dynamic):null;
 const flora=environment?.status==='loaded'?(stability?createBudgetedLandscape(g,environment,stability):createM03Landscape(g,environment)):null;
 buildM01Gardens(g,addObstacle,flora,Boolean(stability),architecture,addBounds);
 if(!architecture)for(let q=0;q<4;q++){
  const a=q*Math.PI/2,x=Math.sin(a),z=Math.cos(a);
  for(const r of [5.1,6.9,9.1,11.2,13.2,15.2,17.2]){
   put(g,box(.19,.016,.1),cyan,x*r,.01,z*r,a);
  }
 }
 // H terrace bays: bench setback and fixture ties share the architectural policy.
 if(architecture){for(const bay of architecture.bays){const [x,z]=bay.bench;const b=flora?addM03Bench(g,environment,x,z,bay.a):addGroundedBench(g,x,z,bay.a);addObstacle(b,bay.id+'-bench');for(const f of bay.fixtures){const p=planters(g,f.p[0],f.p[1],f.a,flora);p.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(p);addBounds(f.id+'-planter',[b.min.x,0,b.min.z],[b.max.x,.95,b.max.z]);}}}
 else for(const [x,z,angle] of [[-6.1,-16.4,-.36],[6.1,-16.4,.36],[-16.4,4.8,1.86],[16.4,-4.8,1.86]]){
  const b=flora?addM03Bench(g,environment,x,z,angle):addGroundedBench(g,x,z,angle);addObstacle(b,'bench-'+x+'-'+z);
  const p=planters(g,x+Math.cos(angle)*1.85,z-Math.sin(angle)*1.85,angle,flora);addObstacle(p,'planter-'+x+'-'+z);
 }
 // Elevator occupies only the arrival edge, not the roof span.
 if(m04){m04.mountElevator(g,addBounds,dynamic);}else{
 const elevator=new T.Group();elevator.position.set(0,0,18.35);g.add(elevator);
 put(elevator,capsule(4.65,3.35,2.2,.055),body,0,1.66,0);
 for(const x of [-.76,.76])put(elevator,box(1.50,2.45,.06),alloy,x,1.23,-1.112);
 put(elevator,box(.09,2.48,.055),seam,0,1.23,-1.16);
 put(elevator,box(.17,.29,.09),concrete,1.77,1.13,-1.15);
 put(elevator,box(.046,.052,.019),amber,1.77,1.17,-1.21);
 put(elevator,box(3.02,.024,.35),alloy,0,.012,-1.26);
 addMountedSign(elevator,0,2.96,-1.101,Math.PI,3.92,.59,signs('NEXUS ARCADE'));
 addObstacle(elevator,'elevator');
 }
 const drainRim=box(.54,.012,.52),drainSlat=box(.026,.016,.45);
 for(const [x,z] of [[-3.5,16.8],[3.5,16.8],[-15,0],[15,0],[0,-15]]){
  put(g,drainRim,body,x,.01,z);
  for(let n=-4;n<=4;n++)put(g,drainSlat,alloy,x+n*.048,.021,z);
 }
 const service=new T.Group();service.position.set(4.65,0,17.14);g.add(service);
 put(service,capsule(.85,1.09,.61,.04),alloy,0,.55,0);
 put(service,box(.59,.94,.035),body,0,.56,-.32);
 put(service,box(.045,.19,.025),warm,.22,.53,-.35);
 put(service,capsule(.65,.32,.53,.025),concrete,1.12,.16,0);
 for(let n=-3;n<=3;n++)put(service,box(.46,.017,.023),body,1.12,.17+n*.025,-.273);
 addObstacle(service,'roof-service');
 put(g,box(1.05,.026,.85),concrete,0,.016,-4.3);
 put(g,box(.34,.028,.054),warm,0,.032,-4.03);
 const poolCanvas=document.createElement('canvas');poolCanvas.width=poolCanvas.height=128;
 const pool2=poolCanvas.getContext('2d'),poolGradient=pool2.createRadialGradient(64,64,4,64,64,63);
 poolGradient.addColorStop(0,'#d99e4628');poolGradient.addColorStop(.46,'#d99e4617');poolGradient.addColorStop(1,'#d99e4600');
 pool2.fillStyle=poolGradient;pool2.fillRect(0,0,128,128);
 const poolTexture=new T.CanvasTexture(poolCanvas);poolTexture.colorSpace=T.SRGBColorSpace;
 const poolMaterial=new T.MeshBasicMaterial({map:poolTexture,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const poolGeometry=new T.PlaneGeometry(4.6,4.6);
 const names=['SOUTHEAST','NORTHWEST','NORTHEAST','SOUTHWEST'];
 if(!architecture)for(const group of new Set(cabinets.map(c=>c.group))){
  const members=cabinets.filter(c=>c.group===group);const [x,z]=m04?[members.reduce((n,c)=>n+c.position[0],0)/members.length,members.reduce((n,c)=>n+c.position[2],0)/members.length]:roofCenters[group],y=Math.atan2(-x,-z);
  if(!grateActive){const pool=put(g,poolGeometry,poolMaterial,x,.005,z);pool.rotation.x=-Math.PI/2;}
  const markerRadius=m04?10.15/Math.hypot(x,z):1.70;const sx=x*markerRadius,sz=z*markerRadius;
  const marker=new T.Group();marker.position.set(sx,0,sz);g.add(marker);
  put(marker,box(.08,1.1,.08),alloy,0,.55,0);
  put(marker,box(.54,.065,.30),body,0,.05,0,y);
  const postFace=.04*(Math.abs(Math.sin(y))+Math.abs(Math.cos(y)));
  addMountedSign(marker,Math.sin(y)*postFace,1.05,Math.cos(y)*postFace,y,1.45,.32,signs(names[group],384));
  addObstacle(marker,'cross-sign-'+group);
  // Keep the station marker trim, but let the continuous glass show beneath every cabinet.
  if(!glassFloorActive){const badge=put(g,new T.CircleGeometry(1.87,64),seam,x,.008,z);badge.rotation.x=-Math.PI/2;}
  const trim=put(g,new T.RingGeometry(glassFloorActive?1.70:1.85,glassFloorActive?1.72:1.87,64),warm,x,grateActive?deck.position.y+GRATE.height+.002:.011,z);trim.rotation.x=-Math.PI/2;
 }
 for(const c of cabinets){
  const [x,,z]=c.position;
  put(g,box(.13,.024,.48),warm,x+Math.sin(c.rotation)*.82*roofCabinetScale,.014,z+Math.cos(c.rotation)*.82*roofCabinetScale,c.rotation);
 }
 flora?.finish();
 const aquarium=detailAquarium(g,named),fish=buildM01Fish(g,dynamic,root);
 const features=stability?createM05Features(g,deck,cabinets,basin.cloudObstacles(),dynamic,stability,search):null;
 return {features,architectureEvidence:()=>architectural?.evidence()??null,tankFittings:aquarium.fittings,skylineEvidence:()=>basin.evidence(),cityEvidence:()=>basin.cityStats(),urbanGraph:()=>basin.urbanGraph(),livingEvidence:()=>basin.livingEvidence(),setLivingTime:value=>basin.setLivingTime(value),forceSkylineTier:tier=>basin.force(tier),heroProof:(id,tier)=>basin.heroProof(id,tier),roofAssetProof:(id,tier)=>basin.roofAssetProof(id,tier),roofAssemblyProof:id=>basin.roofAssemblyProof(id),facadeProof:(id,night,close)=>basin.facadeProof(id,night,close),facadeSwatches:id=>basin.facadeSwatches(id),setFacadeDaylight:value=>basin.setFacadeDaylight(value),dispose:()=>{architectural?.dispose();basin.dispose();},botanicalEvidence:()=>flora?.evidence()??{status:'fallback',error:environment?.error??'M03 unavailable'},update(t,view){flora?.update(t,view);if(!m04?.airUniforms?.()||!m04.skyEnabled)skydome.uniforms.t.value=t*.001;if(view)basin.update(view,t);aquarium.update(t);fish.update(t)}};
}
