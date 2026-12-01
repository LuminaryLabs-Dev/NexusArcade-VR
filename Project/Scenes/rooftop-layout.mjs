export const roofRadius=20;
export const roofRailRadius=19.84;
export const roofSpawn=Object.freeze([0,0,16.25]);
export const roofCabinetScale=1.085;
// Cluster positions are retained from the 150% layout; cabinets now stand 1.90 m tall.
export const cabinetSeam=.04;
const rear=.59025,halfWidth=.5115;
// The rear shell is asymmetric: its two furthest corners do not face one another.
const pairHalf=.607;
const center=3.858;
export const roofCenters=Object.freeze([[center,center],[-center,-center],[center,-center],[-center,center]].map(Object.freeze));
// Local U points out from the tank; V runs tangentially across the quadrants.
const slots=Object.freeze([
 {u:-pairHalf,v:0,fu:-1,fv:0,slot:'pair-inner'},
 {u:-.24,v:halfWidth+rear+cabinetSeam,fu:0,fv:1,slot:'side-right'},
 {u:pairHalf,v:0,fu:1,fv:0,slot:'pair-outer'},
 {u:.24,v:-halfWidth-rear-cabinetSeam,fu:0,fv:-1,slot:'side-left'},
].map(Object.freeze));
export function onRoof(x,z,margin=0){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.hypot(x,z)<roofRailRadius-.29-margin&&Math.hypot(x,z)>3.08+margin;
}
export function layoutRooftop(existing){
 if(existing.length!==15)throw Error('Rooftop requires the verified 15-game cabinet set');
 const clone={...existing[2],id:'NXA-000017',cabinetNode:'Cabinet_NXA-000017',title:'Shared library',copyFrom:existing[2].cabinetNode};
 return [...existing,clone].map((c,i)=>{
  const group=Math.floor(i/4), [cx,cz]=roofCenters[group], s=slots[i%4];
  const r=Math.hypot(cx,cz),ux=cx/r,uz=cz/r,vx=uz,vz=-ux;
  const x=cx+ux*s.u+vx*s.v,z=cz+uz*s.u+vz*s.v,fx=ux*s.fu+vx*s.fv,fz=uz*s.fu+vz*s.fv;
  return {...c,group,slot:s.slot,position:[x,0,z],anchor:[x+fx*1.32,0,z+fz*1.32],rotation:Math.atan2(fx,fz)};
 });
}
