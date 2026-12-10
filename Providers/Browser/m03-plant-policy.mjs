// M03: deterministic species placement; units metres; yaw in Three.js Y-up space.
export const species = Object.freeze(['boxwood','japanese_holly','dwarf_juniper','dwarf_pittosporum','dwarf_yew','hosta','heuchera','bergenia','japanese_aralia','cast_iron_plant','lavender','salvia','hydrangea','geranium','chrysanthemum','japanese_forest_grass','blue_fescue','fountain_grass','sword_fern','maidenhair_fern']);
const palettes = Object.freeze([
 ['boxwood','hydrangea','hosta','lavender','japanese_forest_grass','heuchera'],
 ['japanese_holly','salvia','bergenia','blue_fescue','geranium','sword_fern'],
 ['dwarf_juniper','chrysanthemum','cast_iron_plant','lavender','fountain_grass','hosta'],
 ['dwarf_pittosporum','japanese_aralia','hydrangea','maidenhair_fern','heuchera','salvia'],
 ['dwarf_yew','bergenia','geranium','blue_fescue','cast_iron_plant','lavender'],
 ['boxwood','chrysanthemum','japanese_forest_grass','sword_fern','hosta','salvia'],
 ['japanese_holly','hydrangea','japanese_aralia','heuchera','fountain_grass','maidenhair_fern'],
 ['dwarf_juniper','dwarf_pittosporum','bergenia','geranium','blue_fescue','cast_iron_plant']
]);
const hedges=['boxwood','japanese_holly','dwarf_pittosporum','boxwood'];
export function hashSeed(id){let n=2166136261;for(const c of String(id))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function seeded(id){let n=hashSeed(id);return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
export function placement(kind,id){
 const rand=seeded(`${kind}:${id}`),result=[];
 const put=(species,x,z,width,height,yaw)=>result.push({species,x,z,width,height,yaw});
 if(kind==='bed'){
  const sector=Number(String(id).split('-')[0]);if(!Number.isInteger(sector)||sector<0||sector>7)throw Error('Invalid garden sector '+id);
  const palette=palettes[sector];
  for(let i=0;i<6;i++){
   const row=Math.floor(i/3),x=(i%3-1)*.72+(rand()-.5)*.065,z=row?.43:-.38;
   // Rear structural row and foreground flowers/groundcover. Preserve every plant's root origin.
   const s=palette[row?i-3:i+3];put(s,x,z+(rand()-.5)*.065,.60+rand()*.055,row?.78:.60,rand()*Math.PI*2);
  }
 }else if(kind==='hedge'){
  for(let i=0;i<3;i++){const s=hedges[(Math.floor(Number(id)/3)+i)%hedges.length];put(s,(i-1)*.46,(rand()-.5)*.025,.46+rand()*.025,.32+rand()*.055,rand()*Math.PI*2);}
 }else if(kind==='planter'){
  const group=['heuchera','hosta','maidenhair_fern','blue_fescue'];const n=hashSeed(id)%group.length;
  for(let i=0;i<3;i++)put(group[(n+i)%group.length],(i-1)*.41,0,.35,.45,rand()*Math.PI*2);
 }else throw Error('Unknown planting kind '+kind);
 return result;
}
// Compute a conservative radial footprint about the original root, shared across both LODs.
export function plantScale(bounds,width,height){
 const radius=Math.max(...bounds.map(b=>Math.hypot(Math.max(Math.abs(b.min[0]),Math.abs(b.max[0])),Math.max(Math.abs(b.min[2]),Math.abs(b.max[2])))));
 const top=Math.max(...bounds.map(b=>b.max[1]));
 if(!(radius>0&&top>0&&width>0&&height>0))throw Error('Invalid botanical scale bounds');
 return Math.min(width/(2*radius),height/top);
}
export function plantLOD(distance,previous,near=5.5,far=6.5){
 if(!Number.isFinite(distance)||distance<0)return 1;
 if(previous===0)return distance>far?1:0;
 return distance<near?0:1;
}
