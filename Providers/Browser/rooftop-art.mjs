import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {roofCenters,roofCabinetScale,roofRadius,roofRailRadius} from '../../Project/Scenes/rooftop-layout.mjs';
import {buildBasin} from './skyline-basin.mjs';
import {detailAquarium} from './aquarium-art.mjs';

const mat=(color,roughness=.7,metalness=.14)=>new T.MeshStandardMaterial({color,roughness,metalness});
const seam=mat(0x292f40,.95),body=mat(0x232d3b,.77);
const alloy=mat(0x7c889a,.39,.65),warm=mat(0x735748,.53,.4),concrete=mat(0x3c454f),plant=mat(0x294c43);
const cyan=new T.MeshBasicMaterial({color:0x43bcb6}),amber=new T.MeshBasicMaterial({color:0xe4b471});
const glass=new T.MeshBasicMaterial({color:0x7daeb9,transparent:true,opacity:.12,side:T.DoubleSide,depthWrite:false});
const box=(x,y,z)=>new T.BoxGeometry(x,y,z);
const capsule=(x,y,z,r=.015)=>new RoundedBoxGeometry(x,y,z,1,r);
function put(g,geo,m,x,y,z,angle=0){
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=angle;g.add(o);return o;
}
function signs(text,wide=512){
 const a=document.createElement('canvas');a.width=wide;a.height=144;
 const c=a.getContext('2d');c.fillStyle='#141e29';c.fillRect(0,0,wide,144);
 c.fillStyle='#e2b675';c.fillRect(0,0,wide,4);c.fillRect(0,140,wide,4);
 c.textAlign='center';c.font='bold 40px system-ui';c.fillStyle='#e7f3f8';c.fillText(text,wide/2,86,wide-30);
 const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,side:T.DoubleSide});
}
function sky(g){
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
function planters(g,x,z,angle){
 const o=new T.Group();o.position.set(x,0,z);o.rotation.y=angle;g.add(o);
 put(o,capsule(1.48,.40,.62,.042),concrete,0,.2,0);
 const sprig=new T.ConeGeometry(.16,.37,5);
 for(let i=0;i<6;i++)put(o,sprig,plant,(i-2.5)*.21,.47,(i%2-.5)*.20,i);
 return o;
}
function buildRoundDeck(g){
 const segments=160;
 const core=new T.CylinderGeometry(roofRadius,roofRadius,14,segments,1,true);
 put(g,core,body,0,-7.36,0);
 put(g,new T.CylinderGeometry(roofRadius,roofRadius,.42,segments,1,true),alloy,0,-.21,0);
 const tile=document.createElement('canvas');tile.width=tile.height=128;
 const c=tile.getContext('2d'),pixels=c.createImageData(128,128);
 let noise=2969;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  noise=(Math.imul(noise,1664525)+1013904223)>>>0;
  const edge=Math.min(x,y,127-x,127-y);
  const n=edge<1?0.42:edge<2?.78:.93+(noise%140)/2000;
  const at=4*(x+y*128);
  pixels.data.set([104*n,118*n,138*n,255],at);
 }
 c.putImageData(pixels,0,0);
 const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(20,20);map.anisotropy=4;
 const top=put(g,new T.CircleGeometry(roofRadius,segments),new T.MeshStandardMaterial({map,roughness:.9}),0,.001,0);
 top.rotation.x=-Math.PI/2;
 function annulus(inner,outer,y,m){const mesh=put(g,new T.RingGeometry(inner,outer,segments),m,0,y,0);mesh.rotation.x=-Math.PI/2;return mesh}
 annulus(18.98,19.86,.003,seam);
 annulus(18.90,18.96,.004,alloy);
 put(g,new T.CylinderGeometry(19.96,19.96,.45,segments,1,true),body,0,.225,0);
 put(g,new T.CylinderGeometry(19.72,19.72,.45,segments,true),new T.MeshStandardMaterial({color:0x394350,roughness:.77,side:T.BackSide}),0,.225,0);
 annulus(19.72,19.96,.45,alloy);
 put(g,new T.CylinderGeometry(roofRailRadius,roofRailRadius,.78,segments,1,true),glass,0,.84,0);
 const post=box(.068,.83,.077);
 for(let i=0;i<64;i++){
  const a=i*Math.PI/32;
  put(g,post,alloy,Math.sin(a)*roofRailRadius,.84,Math.cos(a)*roofRailRadius,a);
 }
 const cap=put(g,new T.TorusGeometry(roofRailRadius,.048,6,segments),alloy,0,1.246,0);cap.rotation.x=-Math.PI/2;
 // Thin facade ribs continue below the slab; the entire deck stays open to the sky.
 const rib=box(.118,13.5,.085);
 for(let i=0;i<80;i++){
  const a=i*Math.PI/40;
  put(g,rib,alloy,Math.sin(a)*20.02,-7.2,Math.cos(a)*20.02,a);
 }
}
export function buildRooftop(root,named,cabinets,{addObstacle,dynamic}){
 const g=new T.Group();g.name='RooftopScene';root.add(g);
 const skydome=sky(g),basin=buildBasin(g,dynamic);
 buildRoundDeck(g);
 for(let q=0;q<4;q++){
  const a=q*Math.PI/2,x=Math.sin(a),z=Math.cos(a);
  for(const r of [5.1,6.9,9.1,11.2,13.2,15.2,17.2]){
   put(g,box(.19,.016,.1),cyan,x*r,.01,z*r,a);
  }
 }
 // Benches stay on the perimeter, tangent to the new circle.
 for(const [x,z,angle] of [[-6.1,-16.4,-.36],[6.1,-16.4,.36],[-16.4,4.8,1.86],[16.4,-4.8,1.86]]){
  const b=put(g,capsule(1.75,.16,.55,.04),warm,x,.45,z,angle);addObstacle(b,'bench-'+x+'-'+z);
  const p=planters(g,x+Math.cos(angle)*1.85,z-Math.sin(angle)*1.85,angle);addObstacle(p,'planter-'+x+'-'+z);
 }
 // Elevator occupies only the arrival edge, not the roof span.
 const elevator=new T.Group();elevator.position.set(0,0,18.35);g.add(elevator);
 put(elevator,capsule(4.65,3.35,2.2,.055),body,0,1.66,0);
 for(const x of [-.76,.76])put(elevator,box(1.50,2.45,.06),alloy,x,1.23,-1.112);
 put(elevator,box(.09,2.48,.055),seam,0,1.23,-1.16);
 put(elevator,box(.17,.29,.09),concrete,1.77,1.13,-1.15);
 put(elevator,box(.046,.052,.019),amber,1.77,1.17,-1.21);
 put(elevator,box(3.02,.024,.35),alloy,0,.012,-1.26);
 put(elevator,new T.PlaneGeometry(3.92,.59),signs('NEXUS ARCADE'),0,2.96,-1.126).rotation.y=Math.PI;
 addObstacle(elevator,'elevator');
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
 for(const group of new Set(cabinets.map(c=>c.group))){
  const [x,z]=roofCenters[group],y=Math.atan2(-x,-z);
  const pool=put(g,poolGeometry,poolMaterial,x,.005,z);pool.rotation.x=-Math.PI/2;
  const sx=x*1.70,sz=z*1.70;
  const marker=new T.Group();marker.position.set(sx,0,sz);g.add(marker);
  put(marker,box(.08,1.1,.08),alloy,0,.55,0);
  put(marker,box(.54,.065,.30),body,0,.05,0,y);
  put(marker,new T.PlaneGeometry(1.45,.32),signs(names[group],384),0,1.05,0,y);
  addObstacle(marker,'cross-sign-'+group);
  const badge=put(g,new T.CircleGeometry(1.87,64),seam,x,.008,z);badge.rotation.x=-Math.PI/2;
  const trim=put(g,new T.RingGeometry(1.85,1.87,64),warm,x,.011,z);trim.rotation.x=-Math.PI/2;
 }
 for(const c of cabinets){
  const [x,,z]=c.position;
  put(g,box(.13,.024,.48),warm,x+Math.sin(c.rotation)*.82*roofCabinetScale,.014,z+Math.cos(c.rotation)*.82*roofCabinetScale,c.rotation);
 }
 const aquarium=detailAquarium(g,named);
 return {tankFittings:aquarium.fittings,skylineEvidence:()=>basin.evidence(),cityEvidence:()=>basin.cityStats(),forceSkylineTier:tier=>basin.force(tier),update(t,view){skydome.uniforms.t.value=t*.001;if(view)basin.update(view);aquarium.update(t)}};
}
