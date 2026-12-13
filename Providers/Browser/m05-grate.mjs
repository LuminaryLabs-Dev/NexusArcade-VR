import * as T from 'three';
import {GLASS_FLOOR} from '../../Project/Scenes/m05-visual-policy.mjs';
import {GRATE} from '../../Project/Scenes/m05-grate-policy.mjs';
// One annulus, one opaque alpha-tested draw. Pattern is evaluated in world
// meters, not screen coordinates; no geometry per individual bar.
const signalHeader='uniform sampler2D uFloorA,uFloorB;uniform float uFloorBlend,uFloorReady,uGlassInner,uGlassOuter,uGlassRim,uGSpillGain;';
const signalFunction=`
vec3 grateSignal(vec2 worldXZ){
 vec2 coord=clamp(worldXZ/(2.*uGlassOuter)+.5,0.,1.);
 vec3 raw=mix(texture2D(uFloorA,coord).rgb,texture2D(uFloorB,coord).rgb,uFloorBlend);
 return pow(clamp(raw,0.,1.),vec3(2.2))*uFloorReady*uGSpillGain;
}
float grateLuma(vec3 rgb){return dot(rgb,vec3(.2126,.7152,.0722));}
`;
const inject=(source,anchor,code)=>{if(!source.includes(anchor))throw Error('M05 grate missing shader chunk '+anchor);return source.replace(anchor,code);};
const gl=n=>Number(n).toFixed(5);
export function createIlluminatedGrate(deck,dynamic,floorUniforms,glassUniforms){
 const shared={...floorUniforms,...glassUniforms},geometry=new T.RingGeometry(GLASS_FLOOR.innerRadius,GLASS_FLOOR.outerRadius,GRATE.segments,1);
 const material=new T.MeshStandardMaterial({color:0x343c45,metalness:.66,roughness:.39,alphaTest:.5,transparent:false,side:T.FrontSide,depthWrite:true,depthTest:true});
 let grateCompiled=0,disposed=false;
 material.customProgramCacheKey=()=> 'm05-grate-underlight-v2';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,shared);grateCompiled++;
  shader.vertexShader='varying vec2 vGrateXZ;\n'+inject(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvGrateXZ=(modelMatrix*vec4(position,1.)).xz;');
  shader.fragmentShader=signalHeader+'\nvarying vec2 vGrateXZ;\n'+signalFunction+'\n'+inject(shader.fragmentShader,'#include <map_fragment>',`#include <map_fragment>
float grateRadius=length(vGrateXZ);
float grateFootprint=max(length(dFdx(vGrateXZ)),length(dFdy(vGrateXZ)));
float grateHalf=${gl(GRATE.barWidth/2)};
float grateAA=clamp(grateFootprint*.5,.001,grateHalf*.9);
float grateArc=max(grateRadius,.001)*6.28318530718/${gl(GRATE.spokes)};
float grateRing=abs(fract(grateRadius/${gl(GRATE.pitch)}+.5)-.5)*${gl(GRATE.pitch)};
float grateSpoke=abs(fract(atan(vGrateXZ.y,vGrateXZ.x)*${gl(GRATE.spokes)}/6.28318530718+.5)-.5)*grateArc;
float grateD=min(grateRing,grateSpoke);
float grateBorder=min(grateRadius-uGlassInner,uGlassOuter-grateRadius);
float grateFrame=1.-smoothstep(uGlassRim-grateAA,uGlassRim+grateAA,grateBorder);
float grateBars=1.-smoothstep(grateHalf-grateAA,grateHalf+grateAA,grateD);
float grateMetal=max(grateFrame,grateBars);
float grateEdge=(1.-grateFrame)*smoothstep(grateHalf*.35,grateHalf,grateD)*(1.-smoothstep(grateHalf,grateHalf+grateAA,grateD));
// When a cell becomes subpixel, converge to an area-weighted opaque
// representation instead of flickering cutouts at grazing distances.
float grateUnresolved=smoothstep(.035,.12,grateFootprint);
float grateCoverage=1.-(1.-clamp(${gl(GRATE.barWidth)}/${gl(GRATE.pitch)},0.,1.))*(1.-clamp(${gl(GRATE.barWidth)}/grateArc,0.,1.));
float grateFar=step(.5,grateUnresolved);
diffuseColor.a=mix(grateMetal,1.,grateFar);
float grateBevel=grateEdge*.11+grateFrame*.025;
vec3 grateSteel=vec3(.055,.068,.080)+vec3(grateBevel);
diffuseColor.rgb=mix(grateSteel,grateSteel*max(grateCoverage,.30),grateFar*(1.-grateFrame));
`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
vec3 grateLight=grateSignal(vGrateXZ);
float grateEnergy=.32+.68*smoothstep(0.,.6,grateLuma(grateLight));
float grateGlow=${gl(GRATE.glow)}*grateEnergy*(.22+.78*grateEdge)*(1.-grateFrame);
float grateFilteredOpening=grateFar*(1.-grateFrame)*(1.-grateCoverage);
totalEmissiveRadiance+=grateLight*(grateGlow+.54*grateFilteredOpening);
`);
 };
 const mesh=new T.Mesh(geometry,material);mesh.name='M05 raised radial metal grate';mesh.userData.triangleCategory='grate';mesh.rotation.x=-Math.PI/2;mesh.position.set(deck.position.x,deck.position.y+GRATE.height,deck.position.z);deck.parent.add(mesh);dynamic.add(mesh);
 // Reuse each source material's clone across all eligible meshes. Never touch
 // display materials, textures, existing custom shader materials, or game input.
 const receivers=[],clones=new Map();let receiverCompiled=0;
 function receiverMaterial(original){
  if(!original?.isMeshStandardMaterial||original.transparent||original.transmission>0||original.onBeforeCompile!==T.Material.prototype.onBeforeCompile)return original;
  if(clones.has(original))return clones.get(original);
  const m=original.clone();m.customProgramCacheKey=()=> 'm05-grate-cabinet-spill-v2';
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,shared);receiverCompiled++;
   shader.vertexShader='varying vec3 vGrateReceiver;\n'+inject(shader.vertexShader,'#include <begin_vertex>','#include <begin_vertex>\nvGrateReceiver=(modelMatrix*vec4(position,1.)).xyz;');
   shader.fragmentShader=signalHeader+'\nvarying vec3 vGrateReceiver;\n'+signalFunction+'\n'+inject(shader.fragmentShader,'#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float spillRadius=length(vGrateReceiver.xz);
float spillInside=smoothstep(uGlassInner+uGlassRim,uGlassInner+uGlassRim+.20,spillRadius)*(1.-smoothstep(uGlassOuter-uGlassRim-.20,uGlassOuter-uGlassRim,spillRadius));
float spillHeight=(1.-smoothstep(.03,${gl(GRATE.spillHeight)},vGrateReceiver.y))*step(-.02,vGrateReceiver.y);
if(spillInside*spillHeight*uFloorReady>.001){
 vec3 upInView=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
 float facingDown=clamp(.50-.50*dot(normal,upInView),0.,1.);
 vec3 spillRGB=grateSignal(vGrateReceiver.xz);
 float spillEnergy=.35+.65*smoothstep(0.,.6,grateLuma(spillRGB));
 // Approximate local upward diffuse bounce, not a global point light:
 // dark texels emit no light and the surface's base color affects the tint.
 totalEmissiveRadiance+=spillRGB*(.25+.75*diffuseColor.rgb)*(${gl(GRATE.spill)}*spillInside*spillHeight*spillEnergy*facingDown);
}
`);
  };
  clones.set(original,m);return m;
 }
 function attachReceivers(cabinetModels){
  if(disposed||receivers.length)return;
  const box=new T.Box3();
  for(const model of cabinetModels){
   model.cabinet.updateWorldMatrix(true,true);
   model.cabinet.traverse(o=>{
    if(!o.isMesh||o===model.display||o.isInstancedMesh||o.isSkinnedMesh)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    if(box.min.y>=GRATE.spillHeight||box.max.y<-.02)return;
    const original=o.material,replacement=Array.isArray(original)?original.map(receiverMaterial):receiverMaterial(original);
    if(Array.isArray(original)?replacement.every((m,i)=>m===original[i]):replacement===original)return;
    receivers.push({object:o,original});o.material=replacement;
   });
  }
 }
 return {attachReceivers,evidence:()=>({kind:'raised-radial-cutout',height:GRATE.height,pitch:GRATE.pitch,barWidth:GRATE.barWidth,spokes:GRATE.spokes,triangles:geometry.index.count/3,draws:1,transparent:false,alphaTest:material.alphaTest,glow:GRATE.glow,spill:GRATE.spill,spillHeight:GRATE.spillHeight,receiverMeshes:receivers.length,receiverMaterials:clones.size,grateCompiled,receiverCompiled,sharedFloorTextures:true,extraLights:0,extraPasses:0}),dispose(){if(disposed)return;disposed=true;for(const r of receivers)r.object.material=r.original;for(const m of clones.values())m.dispose();receivers.length=0;clones.clear();mesh.removeFromParent();geometry.dispose();material.dispose();}};
}
