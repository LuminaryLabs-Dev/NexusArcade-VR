// M05-04: deterministic, shared-corner irregular city blocks, in meters.
// Street axes are locally skewed, not independent random scatter.
export const DISTRICTS=Object.freeze([
 {id:0,minX:-120,maxX:128,minZ:-288,maxZ:-87,skew:.067},
 {id:1,minX:84,maxX:264,minZ:-64,maxZ:102,skew:-.084},
 {id:2,minX:-173,maxX:178,minZ:86,maxZ:280,skew:.051},
 {id:3,minX:-254,maxX:-84,minZ:-66,maxZ:99,skew:-.065}
].map(Object.freeze));
export function cityRandom(...keys){
 let h=2166136261;for(const k of keys){for(const c of String(k)){h=Math.imul(h^c.charCodeAt(0),16777619);}}
 h=Math.imul(h^(h>>>16),0x45d9f3b);h=Math.imul(h^(h>>>16),0x45d9f3b);return ((h^(h>>>16))>>>0)/4294967296;
}
const lerp=(a,b,t)=>a+(b-a)*t;
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export function pointSegmentDistance(p,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz,t=den?Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/den)):0;
 return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);
}
export function districtGrid(d){
 const cols=Math.max(2,Math.round((d.maxX-d.minX)/38)),rows=Math.max(2,Math.round((d.maxZ-d.minZ)/40)),nodes=[];
 const cx=(d.minX+d.maxX)/2,cz=(d.minZ+d.maxZ)/2;
 for(let j=0;j<=rows;j++){const row=[];for(let i=0;i<=cols;i++){
  const x=lerp(d.minX,d.maxX,i/cols),z=lerp(d.minZ,d.maxZ,j/rows);
  const jx=(cityRandom(d.id,i,j,'x')-.5)*5.6,jz=(cityRandom(d.id,i,j,'z')-.5)*5.6;
  row.push([x+d.skew*(z-cz)+jx,z+d.skew*.44*(x-cx)+jz]);
 }nodes.push(row);}
 const roads=[],cells=[];
 const edge=(a,b,i,j,axis)=>({a,b,width:5.8+2.1*cityRandom(d.id,i,j,axis,'width'),district:d.id,axis,key:[d.id,i,j,axis].join(':')});
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  if(i<cols)roads.push(edge(nodes[j][i],nodes[j][i+1],i,j,'east'));
  if(j<rows)roads.push(edge(nodes[j][i],nodes[j+1][i],i,j,'north'));
  if(i<cols&&j<rows)cells.push({id:[d.id,i,j].join(':'),a:nodes[j][i],b:nodes[j][i+1],c:nodes[j+1][i+1],d:nodes[j+1][i],district:d.id,i,j});
 }
 return {nodes,roads,cells,cols,rows};
}
export function cellPoint(cell,u,v){return [lerp(lerp(cell.a[0],cell.b[0],u),lerp(cell.d[0],cell.c[0],u),v),lerp(lerp(cell.a[1],cell.b[1],u),lerp(cell.d[1],cell.c[1],u),v)];}
export function planModernCity({landmarks=[],lots=[],avenue,compat=false}={}){
 if(typeof avenue!=='function')throw Error('City requires main avenue');
 const protectedLots=[...landmarks.map(p=>[p.x,p.z,Math.max(12,p.radius??12)]),...lots.map(([x,z,w,d])=>[x,z,Math.hypot(w,d)/2+3])];
 const grids=DISTRICTS.map(districtGrid),allRoads=grids.flatMap(g=>g.roads);
 const roadAllowed=r=>{
  if(Math.hypot(...r.a)>365&&Math.hypot(...r.b)>365)return false;
  if(protectedLots.some(([x,z,radius])=>pointSegmentDistance([x,z],r.a,r.b)<radius+r.width*.5+1))return false;
  return true;
 };
 const roads=allRoads.filter(roadAllowed),buildings=[],empty=[],accepted=[];
 const arterial=[[-64,24,35],[-99,40,25],[-143,36,56],[-192,56,39],[-241,30,70],[-283,37,61]].map(([z,l,r])=>({a:[avenue(z)-l-2,z],b:[avenue(z)+r+2,z],width:4.5}));
 const reserved=(x,z,r)=>protectedLots.some(([a,b,t])=>Math.hypot(x-a,z-b)<r+t)||accepted.some(p=>Math.hypot(x-p.x,z-p.z)<r+p.radius+.6)||(z<0&&Math.abs(x-avenue(z))<r+6.8);
 for(const grid of grids)for(const cell of grid.cells){
  const {id,district}=cell,angle=Math.atan2(cell.b[1]-cell.a[1],cell.b[0]-cell.a[0]),far=Math.hypot(...cellPoint(cell,.5,.5));
  const density=far<165?1:.85;
  // Every building aligns with its block's actual street edge. Leave pockets
  // for service yards and plazas, and avoid every street's clearance corridor.
  const slots=[[.32,.31],[.68,.31],[.32,.69],[.68,.69]];
  for(let n=0;n<slots.length;n++){
   const [u,v]=slots[n],r0=cityRandom(id,n,'type'),r1=cityRandom(id,n,'width'),r2=cityRandom(id,n,'depth');
   if(cityRandom(id,n,'occupancy')>.89*density)continue;
   const [x,z]=cellPoint(cell,u+(cityRandom(id,n,'jitterX')-.5)*.045,v+(cityRandom(id,n,'jitterZ')-.5)*.045);
   if(Math.hypot(x,z)<82||Math.hypot(x,z)>342)continue;
   const w=6.2+r1*2.4,d=6.0+r2*2.8,radius=Math.hypot(w,d)*.5;
   if(reserved(x,z,radius)||allRoads.concat(arterial).some(e=>pointSegmentDistance([x,z],e.a,e.b)<radius+e.width*.5+1.1))continue;
   const kind=r0<.38?0:r0<.68?1:2;
   const floors=Math.max(2,Math.min(7,Math.round((far<165?3:2)+cityRandom(id,n,'height')*(far<165?4:3))));
   const h=3.05*floors+.5+cityRandom(id,n,'roof')*.6;
   const p={id:id+':'+n,block:id,district,x,z,w,d,h,floors,kind,rot:-angle,radius,roof:cityRandom(id,n,'equipment')>.54,rank:cityRandom(id,n,'rank')};
   accepted.push(p);buildings.push(p);
  }
  if(cityRandom(id,'plaza')<.20){const [x,z]=cellPoint(cell,.5,.5);empty.push({x,z,w:4.5,d:4.5,district});}
 }
 // Retain all near blocks; only remove distant buildings for the web profile.
 const kept=compat?buildings.filter(p=>Math.hypot(p.x,p.z)<185||cityRandom(p.id,'web')<.72):buildings;
 return {roads,buildings:kept,empty,gridNodes:grids.reduce((n,g)=>n+g.nodes.flat().length,0),cells:grids.reduce((n,g)=>n+g.cells.length,0),roadWidth:[Math.min(...roads.map(r=>r.width)),Math.max(...roads.map(r=>r.width))]};
}
export function roadStrip(a,b,width){
 if(!(width>0)||distance(a,b)<.001)throw Error('Invalid street segment');
 const l=distance(a,b),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,nx=-dz*width*.5,nz=dx*width*.5;
 return [[a[0]+nx,a[1]+nz],[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz]];
}
export const MODERN_FACADE_FAMILIES=Object.freeze({
 glass:{wall:'#485662',glass:'#38576b',trim:'#81909a',window:'#d6c9ab',glazed:true},
 steel:{wall:'#717d86',glass:'#40586c',trim:'#a6afb5',window:'#d2d0b4',glazed:true},
 residential:{wall:'#8e8980',glass:'#43515d',trim:'#b7b2a7',window:'#e0bd91',glazed:false},
 stone:{wall:'#94918a',glass:'#4b5962',trim:'#c1bbb0',window:'#dbc29c',glazed:false},
 brick:{wall:'#81675d',glass:'#4d555d',trim:'#a99b8b',window:'#e3b992',glazed:false},
 deco:{wall:'#9e9586',glass:'#455665',trim:'#bdb6a5',window:'#d9c2a0',glazed:false},
 copper:{wall:'#777d7c',glass:'#425b64',trim:'#9ca9a4',window:'#e0bd96',glazed:false},
 theater:{wall:'#6e6564',glass:'#45505d',trim:'#a8a09a',window:'#e1ba8b',glazed:false}
});
export function facadeRecipe(id,type,datums){
 const [base,story,bays,height]=datums,family=MODERN_FACADE_FAMILIES[type]??MODERN_FACADE_FAMILIES.stone;
 const stories=Math.max(1,Math.floor((height-base)/story+.035)),windows=[];
 for(let floor=0;floor<stories;floor++)for(let bay=0;bay<bays;bay++){
  const occupancy=cityRandom(id,floor,bay,'occupancy'),group=cityRandom(id,floor,Math.floor(bay/2),'suite'),blind=cityRandom(id,floor,bay,'blind');
  const lit=occupancy<(type==='residential'?.29:.11+group*.15);
  windows.push({floor,bay,lit,blind:blind<.24?cityRandom(id,floor,bay,'blindheight')*.63+.12:0,tint:cityRandom(id,floor,bay,'tint'),warm:cityRandom(id,floor,bay,'warm')});
 }
 return {family,stories,bays,windows,litCount:windows.filter(w=>w.lit).length};
}
