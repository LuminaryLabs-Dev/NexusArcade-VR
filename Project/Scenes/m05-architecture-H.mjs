// H: authoritative metric spatial layout. Angles use Three.js Y-up yaw.
import {candidateCabinetRows} from './m04-policy.mjs';
import {roofRailRadius} from './rooftop-layout.mjs';
export const H=Object.freeze({cabinetRadius:9.45,cabinetPitch:1.18,railRadius:10.52,railHalfSpan:2.58,railHeight:1.12,railDepth:.09,archInnerHalf:1.18,archOuterHalf:1.40,archHeight:2.78,archClearHeight:2.56,archDepth:.22,terraceInner:15.25,terraceOuter:19.72,terraceWalkRadius:16.0,gardenInnerRadius:11.85,gardenOuterRadius:13.75,gardenBedWidth:2.4,gardenBedDepth:1.8,benchRadius:17.55,guardHeight:1.32,guardRadius:roofRailRadius});
export const H_AXES=Object.freeze([Math.PI/4,-3*Math.PI/4,3*Math.PI/4,-Math.PI/4]);
export const H_WALKS=Object.freeze([0,Math.PI/2,Math.PI,3*Math.PI/2]);
export const hPoint=(a,r,t=0)=>[Math.sin(a)*r+Math.cos(a)*t,Math.cos(a)*r-Math.sin(a)*t];
export function architectureHEnabled(search='',safe=false){return !safe&&new URLSearchParams(search).get('architecture')!=='0';}
export function layoutHCabinets(existing){
 // Retain canonical game/clone identities and group order from G.
 return candidateCabinetRows(existing).map((c,i)=>{
  const [x,,z]=c.position,a=Math.atan2(-Math.sin(c.rotation),-Math.cos(c.rotation)),t=(i%4-1.5)*H.cabinetPitch;
  const [px,pz]=hPoint(a,H.cabinetRadius,t),[ax,az]=hPoint(a,H.cabinetRadius-1.32,t);
  return {...c,position:[px,0,pz],anchor:[ax,0,az]};
 });
}
// The actual row outward axes are fixed by M04: SE, NW, NE, SW.
export function planArchitectureH(){
 const rails=H_AXES.map((a,i)=>({id:'H-rail-'+i,a,r:H.railRadius,half:H.railHalfSpan}));
 const arches=H_WALKS.flatMap((a,i)=>[11.95,14.5].map((r,j)=>({id:'H-arch-'+i+'-'+j,a,r})));
 // Leave a clear ring even with the conservative world-axis collision boxes
 // of the authored 2.4 x 1.8 m beds and the .22 m player collider.
 const beds=Array.from({length:8},(_,i)=>[H.gardenInnerRadius,H.gardenOuterRadius].map((r,j)=>({id:i+'-H-'+j,a:(i+.5)*Math.PI/4,r}))).flat();
 const bays=H_AXES.map((a,i)=>({id:'H-bay-'+i,a,bench:hPoint(a,H.benchRadius),fixtures:[-1.62,1.62].map((t,j)=>{const p=hPoint(a,18.35,t);return {id:'H-fixture-'+i+'-'+j,p,a,guardAngle:Math.atan2(p[0],p[1]),r:Math.hypot(...p)};})}));
 return {rails,arches,beds,bays,walks:H_WALKS.map((a,i)=>({id:'H-walk-'+i,a,inner:10.72,outer:15.40,width:2.36})),foliageInstances:beds.length*6+bays.length*2*3};
}
// Conservative AABB for a local rectangular solid, generated from the same
// yaw/radial/tangential coordinates as rendering. Never use a whole arch box.
export function hBoxBounds(a,r,t,width,depth,minY,maxY){
 const [x,z]=hPoint(a,r,t),hx=Math.abs(Math.cos(a))*width/2+Math.abs(Math.sin(a))*depth/2,hz=Math.abs(Math.sin(a))*width/2+Math.abs(Math.cos(a))*depth/2;
 return {min:[x-hx,minY,z-hz],max:[x+hx,maxY,z+hz]};
}
