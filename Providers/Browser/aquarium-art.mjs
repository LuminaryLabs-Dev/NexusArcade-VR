import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// One set of shared, low-segment materials and parts for all 15 shell assemblies.
const make=(color,roughness=.5,metalness=.1)=>new T.MeshStandardMaterial({color,roughness,metalness});
const gunmetal=make(0x303540,.35,.52);
const edge=make(0x191e27,.45,.35);
const rubber=make(0x0b0e14,.85,.02);
const nickel=make(0xaca49a,.33,.74);
const brass=make(0xa78049,.33,.62);
const slot=make(0x101017,.75,.05);
const masonry=make(0x282d34,.8,.07);
const aqua=new T.MeshBasicMaterial({color:0x66cfbd});
const fastener=new T.CylinderGeometry(.010,.010,.014,8);
const deck=new RoundedBoxGeometry(.61,.048,.235,1,.015);
const rounded=(w,h,d,r=.016)=>new RoundedBoxGeometry(w,h,d,1,r);
const box=(w,h,d)=>new T.BoxGeometry(w,h,d);
const gasketH=box(.54,.023,.020),gasketV=box(.024,.293,.020);
const bezelBottom=rounded(.64,.056,.053,.016),bezelSide=rounded(.054,.342,.056,.016);
const trimAccent=box(.48,.009,.012);
const hardwarePanel=rounded(.24,.19,.035,.013);
const coinSlot=box(.059,.017,.006),vent=box(.021,.006,.007);
const collar=new T.TorusGeometry(.048,.006,5,16);
const foot=rounded(.093,.034,.083,.012);
function mesh(parent,geometry,material,x,y,z){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
function fine(o){o.userData.cabinetFineDetail=true;return o;}
export function detailCabinet(cabinet){
 const g=new T.Group();g.name='DetailedCabinetHardware';cabinet.add(g);
 // Keep the molded shell, UV-mapped display and animated control assemblies intact.
 // These gaskets sit outside the live image. The face plate and trim are physical geometry.
 const consoleDeck=mesh(g,deck,edge,0,1.035,.295);consoleDeck.rotation.x=-.18;
 for(const s of [-1,1]){
  mesh(g,gasketV,rubber,s*.271,1.31,.106).rotation.x=-.24;
  mesh(g,bezelSide,gunmetal,s*.303,1.31,.123).rotation.x=-.24;
  mesh(g,foot,rubber,s*.25,.025,.28);
  mesh(g,foot,rubber,s*.25,.025,-.27);
  fine(mesh(g,fastener,nickel,s*.279,1.151,.141)).rotation.x=Math.PI/2;
  fine(mesh(g,fastener,nickel,s*.279,1.470,.075)).rotation.x=Math.PI/2;
 }
 mesh(g,gasketH,rubber,0,1.157,.129);
 mesh(g,gasketH,rubber,0,1.468,.064);
 mesh(g,bezelBottom,gunmetal,0,1.119,.135);
 mesh(g,trimAccent,brass,0,1.102,.163);
 const ring=mesh(g,collar,nickel,-.165,1.085,.255);ring.rotation.x=-Math.PI/2-.18;
 mesh(g,hardwarePanel,gunmetal,0,.584,.380);
 mesh(g,coinSlot,slot,0,.612,.401);
 fine(mesh(g,fastener,brass,.085,.545,.406)).rotation.x=Math.PI/2;
 for(let lane=0;lane<5;lane++)
  for(const side of [-1,1])fine(mesh(g,vent,slot,side*.073,.562+lane*.012,.400));
 return g;
}
export function detailAquarium(g,named){
 const glass=named('AquariumGlassCylinder');
 if(glass?.isMesh){glass.material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,uniforms:{t:{value:0}},
  vertexShader:'varying vec3 n;varying vec3 v;varying vec3 p;void main(){vec4 m=modelViewMatrix*vec4(position,1.0);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);p=position;gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying vec3 n;varying vec3 v;varying vec3 p;uniform float t;void main(){vec3 N=normalize(n),V=normalize(v);float facing=clamp(abs(dot(N,V)),0.,1.);float fresnel=pow(1.-facing,4.);float band=pow(max(0.,sin(atan(p.z,p.x)*6.+.45)),28.);float vertical=1.-smoothstep(3.48,3.66,p.y);float sweep=pow(max(0.,sin(18.*p.y+.055*sin(2.2*p.x+t*.8))),20.)*.055;float reflection=pow(max(0.,dot(V,normalize(vec3(-.42,.72,.55)))),12.)*.035;vec3 tint=mix(vec3(.025,.12,.16),vec3(.50,.82,.79),clamp(fresnel*.82+band*.16,0.,1.));float alpha=.026+fresnel*.27+band*.055+vertical*.018+sweep+reflection;gl_FragColor=vec4(tint,clamp(alpha,.02,.39));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}'
 });glass.renderOrder=5;}
 const waterVolume=named('AquariumWaterVolume');if(waterVolume?.isMesh)waterVolume.visible=false;
 let waterMaterial=null;const top=named('AquariumWaterSurface');
 if(top?.isMesh){waterMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{t:{value:0}},
  vertexShader:'varying vec3 vWorldPosition;varying vec3 vWorldNormal;void main(){vec4 world=modelMatrix*vec4(position,1.0);vWorldPosition=world.xyz;vWorldNormal=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*world;}',
  fragmentShader:'uniform float t;varying vec3 vWorldPosition;varying vec3 vWorldNormal;void main(){vec2 p=vWorldPosition.xz;float wave=sin(p.x*2.8+t*.46)*sin(p.y*3.6-t*.34);float ripple=pow(max(0.,sin(length(p)*7.2-t*1.1)),16.);float caustic=pow(max(0.,sin(p.x*5.4+sin(p.y*3.1+t)*.8+t*.72)*sin(p.y*6.1-p.x*2.7-t*.58)),7.);float fresnel=pow(1.-abs(dot(normalize(vWorldNormal),normalize(cameraPosition-vWorldPosition))),4.);vec3 color=mix(vec3(.018,.14,.17),vec3(.22,.62,.62),clamp(.22+wave*.055+caustic*.24+ripple*.08+fresnel*.32,0.,1.));float alpha=clamp(.18+fresnel*.22+caustic*.09,.16,.48);gl_FragColor=vec4(color,alpha);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}'
 });top.material=waterMaterial;top.renderOrder=4;}
 const causticMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{t:{value:0}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform float t;varying vec2 vUv;void main(){vec2 p=(vUv-.5)*2.;float edge=1.-smoothstep(.72,1.,length(p));float a=sin(vUv.x*38.+sin(vUv.y*23.+t*.55)*1.7+t*.72);float b=sin(vUv.y*33.-vUv.x*9.-t*.48);float pattern=pow(max(0.,a*b),8.);float streak=pow(max(0.,sin(vUv.x*17.-vUv.y*21.+t*.34)),12.);float alpha=(pattern*.12+streak*.035)*edge;gl_FragColor=vec4(vec3(.26,.72,.68),alpha);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>}'
 });
 const caustics=mesh(g,new T.CircleGeometry(2.34,64),causticMaterial,0,.232,0);caustics.rotation.x=-Math.PI/2;caustics.name='Animated aquarium floor caustics';caustics.renderOrder=2;
 const tankBase=named('AquariumStonePlinth');if(tankBase?.isMesh)tankBase.material=masonry;
 const hardware=box(.14,.18,.058), bolts=new T.CylinderGeometry(.016,.016,.021,8),fittings=[];
 for(let i=0;i<12;i++){
  const a=(i+.5)*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
  const plate=mesh(g,hardware,gunmetal,2.684*x,.195,2.684*z);plate.rotation.y=a;
  const rivet=mesh(g,bolts,brass,2.72*x,.185,2.72*z);rivet.rotation.set(Math.PI/2,0,0);rivet.rotateOnWorldAxis(new T.Vector3(0,1,0),a);fittings.push(plate,rivet);
 }
 return {fittings,update(t){const time=t*.001;if(glass?.material?.uniforms?.t)glass.material.uniforms.t.value=time;if(waterMaterial?.uniforms?.t)waterMaterial.uniforms.t.value=time;causticMaterial.uniforms.t.value=time;}};
}
