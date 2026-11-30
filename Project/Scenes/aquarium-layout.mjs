// Four radial circulation aisles, with two inward-facing rows offset per quadrant.
// Positions in the archive are Blender X/Y/Z; the browser consumes X/Z/-Y.
export const innerRadius=7.25, outerRadius=12.05, approachDepth=.95;
export const aisleAngles=Object.freeze([0,90,180,270]);
export const floorPositions=Object.freeze([
 ...aisleAngles.flatMap(a=>[a+24,a+66]).map(deg=>({ring:'inner',deg,r:innerRadius})),
 ...aisleAngles.flatMap((a,i)=>i===3?[a+42]:[a+42,a+77]).map(deg=>({ring:'outer',deg,r:outerRadius})),
].map(Object.freeze));
export function arrangeAquarium(layout,bindings){
 if(layout.cabinets?.length!==floorPositions.length)throw Error('Unexpected aquarium cabinet inventory');
 const cabinets=layout.cabinets.map((c,i)=>{
  const {ring,deg,r}=floorPositions[i],a=deg*Math.PI/180,s=Math.sin(a),v=Math.cos(a);
  return {...c,ring,position_m:[r*s,-r*v,0],interaction_anchor_m:[(r-approachDepth)*s,-(r-approachDepth)*v,0],rotation_z:Math.atan2(-s,-v)};
 });
 const byId=new Map(cabinets.map(c=>[c.id,c]));
 return {
  layout:{...layout,cabinets,cabinetCirculation:{aisleAngles,innerRadius,outerRadius}},
  bindings:{...bindings,cabinetBindings:bindings.cabinetBindings.map(b=>{
   const c=byId.get(b.gameId);
   if(!c)throw Error('Unknown aquarium cabinet binding '+b.gameId);
   return {...b,positionBlenderM:c.position_m,interactionAnchorBlenderM:c.interaction_anchor_m};
  })}
 };
}
