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
const pillar=make(0x252c36,.69,.2);
const masonry=make(0x282d34,.8,.07);
const goldline=new T.MeshBasicMaterial({color:0xb68b57});
const aqua=new T.MeshBasicMaterial({color:0x66cfbd});
const softWhite=new T.MeshBasicMaterial({color:0xf9ddb4});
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
  mesh(g,fastener,nickel,s*.279,1.151,.141).rotation.x=Math.PI/2;
  mesh(g,fastener,nickel,s*.279,1.470,.075).rotation.x=Math.PI/2;
 }
 mesh(g,gasketH,rubber,0,1.157,.129);
 mesh(g,gasketH,rubber,0,1.468,.064);
 mesh(g,bezelBottom,gunmetal,0,1.119,.135);
 mesh(g,trimAccent,brass,0,1.102,.163);
 const ring=mesh(g,collar,nickel,-.165,1.085,.255);ring.rotation.x=-Math.PI/2-.18;
 mesh(g,hardwarePanel,gunmetal,0,.584,.380);
 mesh(g,coinSlot,slot,0,.612,.401);
 mesh(g,fastener,brass,.085,.545,.406).rotation.x=Math.PI/2;
 for(let lane=0;lane<5;lane++)
  for(const side of [-1,1])mesh(g,vent,slot,side*.073,.562+lane*.012,.400);
 return g;
}
export function detailAquarium(g,named){
 const glass=named('AquariumGlassCylinder');
 if(glass?.isMesh){
  glass.material=new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.FrontSide,
   uniforms:{t:{value:0}},
   vertexShader:'varying vec3 n; varying vec3 v; varying vec3 p; void main(){ vec4 m=modelViewMatrix*vec4(position,1.0); n=normalize(normalMatrix*normal); v=normalize(-m.xyz); p=position; gl_Position=projectionMatrix*m; }',
   fragmentShader:`varying vec3 n; varying vec3 v; varying vec3 p; uniform float t;
    void main(){float fringe=pow(1.-abs(dot(normalize(n),normalize(v))),3.);
    float band=pow(max(0.,sin(atan(p.z,p.x)*4.+.45)),24.);
    float water=1.-smoothstep(3.52,3.64,p.y);
    float glint=pow(max(0.,sin(20.*p.y+.045*sin(2.*p.x+t))),18.)*.09;
    gl_FragColor=vec4(mix(vec3(.05,.28,.27),vec3(.51,.83,.77),fringe+band*.35),.025+.05*water+.30*fringe+.07*band+glint); }`
  });glass.renderOrder=5;
 }
 const water=named('AquariumWaterVolume');
 if(water?.isMesh)water.visible=false; // no second translucent wall obscuring the fish
 const top=named('AquariumWaterSurface');
 if(top?.isMesh){top.material=top.material.clone();top.material.transparent=true;top.material.opacity=.36;top.material.depthWrite=false;}
 const tankBase=named('AquariumStonePlinth');if(tankBase?.isMesh)tankBase.material=masonry;
 const hardware=box(.14,.18,.058), bolts=new T.CylinderGeometry(.016,.016,.021,8),fittings=[];
 for(let i=0;i<12;i++){
  const a=(i+.5)*Math.PI/6,x=Math.sin(a),z=Math.cos(a);
  const plate=mesh(g,hardware,gunmetal,2.684*x,.195,2.684*z);plate.rotation.y=a;
  const rivet=mesh(g,bolts,brass,2.72*x,.185,2.72*z);rivet.rotation.set(Math.PI/2,0,0);rivet.rotateOnWorldAxis(new T.Vector3(0,1,0),a);fittings.push(plate,rivet);
 }
 return {fittings,update(t){if(glass?.material?.uniforms?.t)glass.material.uniforms.t.value=t*.001;}};
}
