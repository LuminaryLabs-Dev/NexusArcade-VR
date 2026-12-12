// M05-05D: preserve C's parcels, then connect and infill the awkward grid.
// Coordinates in meters; no random runtime scatter or physics simulation.
import {DISTRICTS,districtGrid,cellPoint,cityRandom,pointSegmentDistance} from './m05-modern-city.mjs';
export const D_LIMITS=Object.freeze({webInfill:280,fullInfill:380,webTrees:120,fullTrees:180,webCars:52,fullCars:80,streetTriangles:24000,detailTriangles:10000,infillTriangles:18000});
const corners=[
 {id:4,minX:-263,maxX:-139,minZ:-232,maxZ:-84,skew:.095},
 {id:5,minX:144,maxX:265,minZ:-233,maxZ:-78,skew:-.071},
 {id:6,minX:192,maxX:280,minZ:119,maxZ:242,skew:.082},
 {id:7,minX:-280,maxX:-188,minZ:116,maxZ:244,skew:-.088}
];
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
const keyOf=p=>p.map(x=>Math.round(x*1e5)/1e5).join(',');
export const arterialCrosses=Object.freeze([[-64,24,35],[-99,40,25],[-143,36,56],[-192,56,39],[-241,30,70],[-283,37,61]].map(Object.freeze));
export function primaryRoads(avenue){
 const zs=[-25,-64,-99,-143,-192,-241,-283,-310],r=[];
 for(let i=1;i<zs.length;i++)r.push({a:[avenue(zs[i-1]),zs[i-1]],b:[avenue(zs[i]),zs[i]],width:7.1,kind:'avenue',district:0,key:'avenue:'+i});
 for(const [z,l,rgt] of arterialCrosses){const x=avenue(z);r.push({a:[x-l-2,z],b:[x,z],width:4.5,kind:'collector',district:0,key:'cross:'+z+':w'},{a:[x,z],b:[x+rgt+2,z],width:4.5,kind:'collector',district:0,key:'cross:'+z+':e'});}
 return r;
}
function intersection(a,b){
 const p=a.a,q=b.a,r=sub(a.b,p),s=sub(b.b,q),d=cross(r,s);
 if(Math.abs(d)<1e-7)return null;
 const x=sub(q,p),t=cross(x,s)/d,u=cross(x,r)/d;
 if(t< -1e-7||t>1+1e-7||u< -1e-7||u>1+1e-7)return null;
 return {t:clamp(t,0,1),u:clamp(u,0,1),p:lerp(p,a.b,clamp(t,0,1))};
}
// Split crossings into shared graph nodes. Retain source-road identity for
// future traffic routing; snap only numerical noise, not block geometry.
export function splitStreetGraph(roads){
 const cuts=roads.map(()=>[0,1]);for(let i=0;i<roads.length;i++)for(let j=i+1;j<roads.length;j++){const x=intersection(roads[i],roads[j]);if(x){cuts[i].push(x.t);cuts[j].push(x.u);}}
 const nodes=new Map(),edges=[],seen=new Set(),get=p=>{const key=keyOf(p);if(!nodes.has(key))nodes.set(key,{id:key,p:key.split(',').map(Number),degree:0});return nodes.get(key);};
 for(let i=0;i<roads.length;i++){const r=roads[i],t=[...new Set(cuts[i].map(v=>Math.round(v*1e8)/1e8))].sort((a,b)=>a-b);
  for(let j=1;j<t.length;j++){const a=get(lerp(r.a,r.b,t[j-1])),b=get(lerp(r.a,r.b,t[j]));if(a===b||len(a.p,b.p)<.015)continue;const key=[a.id,b.id].sort().join('|');if(seen.has(key))continue;seen.add(key);a.degree++;b.degree++;edges.push({...r,a:a.p,b:b.p,from:a.id,to:b.id,source:r.key,key:r.key+':'+j});}
 }
 const active=[...nodes.values()].filter(n=>n.degree>0),adj=new Map(active.map(n=>[n.id,[]]));for(const e of edges){adj.get(e.from).push(e.to);adj.get(e.to).push(e.from);}
 const visited=new Set(),components=[];for(const n of active){if(visited.has(n.id))continue;const queue=[n.id];visited.add(n.id);for(let i=0;i<queue.length;i++)for(const k of adj.get(queue[i]))if(!visited.has(k)){visited.add(k);queue.push(k);}components.push(queue.length);}
 return {nodes:active,edges,components:components.sort((a,b)=>b-a)};
}
function classify(r){const i=Number(r.key.split(':')[1]);return {...r,kind:(i%3===1&&r.axis==='north')||(i%4===1&&r.axis==='east')?'collector':'local'};}
export function planUrbanD({base,full,landmarks,lots,avenue,compat=false}){
 const protectedSites=[...landmarks.map(p=>({x:p.x,z:p.z,r:Math.max(12,p.radius??12)})),...lots.map(([x,z,w,d])=>({x,z,r:Math.hypot(w,d)/2+3})),...full.buildings.map(p=>({x:p.x,z:p.z,r:p.radius}))];
 const principal=primaryRoads(avenue),original=base.roads.map(classify),extras=corners.map(districtGrid);
 const baseRoads=[...original,...principal],extraRoads=[];
 const roadClear=r=>!protectedSites.some(p=>pointSegmentDistance([p.x,p.z],r.a,r.b)<p.r+r.width*.5+1.1);
 const roadFar=r=>Math.max(Math.hypot(...r.a),Math.hypot(...r.b))<=365;
 for(const grid of extras)for(const r of grid.roads){
  const kind=cityRandom(r.key,'D hierarchy')<.28?'collector':'local',q={...r,kind,width:kind==='collector'?7.6+cityRandom(r.key,'width D')*.85:5.7+cityRandom(r.key,'width D')*1.2};
  if(roadFar(q)&&roadClear(q))extraRoads.push(q);
 }
 // Link outer corner grids to the existing graph, using clear, noncrossing
 // connectors on boundary nodes rather than floating detached street pieces.
 const endpoint=(roads)=>[...new Map(roads.flatMap(r=>[[keyOf(r.a),r.a],[keyOf(r.b),r.b]])).values()];
 const oldNodes=endpoint(baseRoads),connections=[];
 for(const d of corners){
  const nodes=endpoint(extraRoads.filter(r=>r.district===d.id)),candidates=[];
  for(const a of nodes)for(const b of oldNodes){const distance=len(a,b);if(distance>8&&distance<62)candidates.push({a,b,distance,width:6.2,kind:'connector',district:d.id,key:'connector:'+d.id+':'+keyOf(a)+':'+keyOf(b)});}
  candidates.sort((a,b)=>a.distance-b.distance||a.key.localeCompare(b.key));
  for(const r of candidates){if(connections.filter(x=>x.district===d.id).length>=3)break;if(!roadClear(r)||connections.some(x=>len(x.a,r.a)<22||len(x.b,r.b)<18))continue;
   // No links almost coincident with a running road; true crossings are split.
   if([...baseRoads,...extraRoads,...connections].some(e=>pointSegmentDistance(lerp(r.a,r.b,.5),e.a,e.b)<2.5))continue;connections.push(r);
  }
 }
 const allMain=[...baseRoads,...extraRoads,...connections],cells=[...DISTRICTS.map(districtGrid),...extras].flatMap(g=>g.cells),service=[];
 // Select genuinely vacant mid-block service alleys. They connect opposite
 // local roads only if the entire corridor clears all accepted C footprints.
 for(const c of cells){
  if(cityRandom(c.id,'D alley')>.33)continue;
  const a=cellPoint(c,.5,0),b=cellPoint(c,.5,1),r={a,b,width:3.2,kind:'service',district:c.district,key:'alley:'+c.id};
  if(!roadFar(r)||!roadClear(r)||!allMain.some(e=>pointSegmentDistance(a,e.a,e.b)<.1)||!allMain.some(e=>pointSegmentDistance(b,e.a,e.b)<.1))continue;
  if(service.some(e=>pointSegmentDistance(lerp(a,b,.5),e.a,e.b)<6))continue;
  service.push(r);
 }
 const roads=[...allMain,...service],graph=splitStreetGraph(roads),accepted=[...protectedSites],plazas=[],infill=[],driveways=[];
 const roadSpace=(x,z,r)=>roads.every(e=>pointSegmentDistance([x,z],e.a,e.b)>=r+e.width*.5+1.1);
 const vacant=(x,z,r)=>Math.hypot(x,z)>36&&Math.hypot(x,z)<355&&roadSpace(x,z,r)&&driveways.every(e=>pointSegmentDistance([x,z],e.a,e.b)>=r+e.width/2+.4)&&accepted.every(s=>Math.hypot(s.x-x,s.z-z)>=s.r+r+.65);
 const parkingAccess=p=>{
  const options=[];for(const e of graph.edges){if(e.kind==='service'||len(e.a,e.b)<9)continue;const dx=e.b[0]-e.a[0],dz=e.b[1]-e.a[1],l=Math.hypot(dx,dz),t=((p.x-e.a[0])*dx+(p.z-e.a[1])*dz)/(l*l);if(t*l<4||(1-t)*l<4)continue;const q=lerp(e.a,e.b,t),dist=len(q,[p.x,p.z]);if(dist>16||dist<e.width/2+p.d/2)continue;const ux=(p.x-q[0])/dist,uz=(p.z-q[1])/dist,a=[q[0]+ux*(e.width/2-.10),q[1]+uz*(e.width/2-.10)],b=[p.x-ux*(p.d/2-.28),p.z-uz*(p.d/2-.28)];
   if(len(a,b)<.2||accepted.some(s=>pointSegmentDistance([s.x,s.z],a,b)<s.r+1.75)||driveways.some(s=>pointSegmentDistance(lerp(a,b,.5),s.a,s.b)<3))continue;
   if(graph.edges.some(r=>r!==e&&pointSegmentDistance(lerp(a,b,.5),r.a,r.b)<r.width/2+1.5))continue;
   options.push({a,b,width:2.8,district:p.district,lot:p.id,rot:Math.atan2(ux,uz),dist,road:e.key});
  }return options.sort((a,b)=>a.dist-b.dist||a.road.localeCompare(b.road))[0]??null;
 };
 // Reserve public space before infill; prefer medium and inner blocks.
 const publicSlots=[[.5,.5],[.27,.5],[.73,.5],[.5,.27],[.5,.73],[.27,.27],[.73,.73],[.27,.73],[.73,.27]];
 const pocketCandidates=[];
 for(const c of cells){
  if(cityRandom(c.id,'D pocket')>.74)continue;
  for(let i=0;i<publicSlots.length;i++){
   const [u,v]=publicSlots[i],[x,z]=cellPoint(c,u,v),distance=Math.hypot(x,z),id='space:'+c.id+':'+i;
   if(distance>300)continue;
   const roll=cityRandom(id,'D place type'),kind=roll<.30?'parking':roll<.68?'garden':'plaza',r=kind==='parking'?5.2:kind==='garden'?3.8:4.3;
   pocketCandidates.push({id,block:c.id,x,z,r,w:r*1.34,d:r*1.34,kind,rot:-Math.atan2(c.b[1]-c.a[1],c.b[0]-c.a[0]),district:c.district,rank:distance*.38+cityRandom(id,'D place rank')*130});
  }
 }
 pocketCandidates.sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id));
 for(const p of pocketCandidates){
  if(plazas.length>=36)break;
  if(plazas.some(q=>q.block===p.block)||!vacant(p.x,p.z,p.r))continue;
  if(p.kind==='parking'){const access=parkingAccess(p);if(!access)continue;p.rot=access.rot;driveways.push(access);}
  plazas.push(p);accepted.push(p);
 }
 const slots=[[.23,.23],[.77,.23],[.23,.77],[.77,.77],[.5,.24],[.5,.76],[.23,.5],[.77,.5],[.5,.5],[.32,.31],[.68,.31],[.32,.69],[.68,.69]];
 const choices=[];
 for(const c of cells){
  const angle=-Math.atan2(c.b[1]-c.a[1],c.b[0]-c.a[0]);
  for(let i=0;i<slots.length;i++){
   const id='D:'+c.id+':'+i,[u,v]=slots[i],j=cityRandom(id,'j'),[x,z]=cellPoint(c,u+(j-.5)*.04,v+(cityRandom(id,'k')-.5)*.04);
   const distance=Math.hypot(x,z);if(distance<57||distance>350)continue;
   const zone=distance<175?'commercial':c.district===2||c.district>=6?'residential':'mixed',r0=cityRandom(id,'form');
   const w=4.3+cityRandom(id,'w')*3.5,d=4.6+cityRandom(id,'d')*3.4,r=Math.hypot(w,d)/2;
   const floors=distance<165?(r0<.30?3:r0<.77?6:9):distance<245?(r0<.60?3:r0<.94?6:9):(r0<.84?3:6);
   const kind=zone==='commercial'?(r0<.57?0:r0<.85?1:2):zone==='residential'?(r0<.57?2:r0<.88?1:0):Math.floor(cityRandom(id,'use')*3);
   const form=(kind===0?0:kind===1?2:4)+(cityRandom(id,'shape')>.44?1:0);
   choices.push({id,block:c.id,district:c.district,x,z,w,d,r,rot:angle,floors,h:3.12*floors+1.0,kind,form,zone,rank:distance*.55+cityRandom(id,'rank')*94});
  }
 }
 choices.sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id));
 // Produce one master infill list, then choose a deterministic web subset.
 for(const p of choices){if(infill.length>=D_LIMITS.fullInfill)break;if(!vacant(p.x,p.z,p.r))continue;infill.push(p);accepted.push(p);}
 const picked=compat?infill.filter((p,i)=>Math.hypot(p.x,p.z)<185||cityRandom(p.id,'D web')<.66).slice(0,D_LIMITS.webInfill):infill;
 const trees=[],cars=[],lamps=[],islands=[],benches=[];
 const used=[];
 const addTree=(p)=>{if(trees.length>=(compat?D_LIMITS.webTrees:D_LIMITS.fullTrees)||used.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<q.r+1.2))return;trees.push(p);used.push({...p,r:1.2});};
 const transform=(p,x,z)=>[p.x+Math.cos(p.rot)*x+Math.sin(p.rot)*z,p.z-Math.sin(p.rot)*x+Math.cos(p.rot)*z];
 for(const p of plazas){
  if(p.kind==='parking'){
   for(const [x,z] of [[-1.30,.95],[1.30,.95]]){if(cars.length>=(compat?D_LIMITS.webCars:D_LIMITS.fullCars))break;const [wx,wz]=transform(p,x,z);cars.push({x:wx,z:wz,yaw:p.rot,kind:Math.floor(cityRandom(p.id,x,'car')*5),lot:p.id});}
   const [x,z]=transform(p,0,p.d*.36);addTree({x,z,scale:.75+cityRandom(p.id,'tree')*.25,lot:p.id});
  }else{
   for(const [x,z] of [[-.32,-.32],[.32,-.32],[-.32,.32],[.32,.32]]){const [wx,wz]=transform(p,p.w*x,p.d*z);addTree({x:wx,z:wz,scale:.83+cityRandom(p.id,x,z)*.4,lot:p.id});}
   if(p.kind==='plaza'){const [x,z]=transform(p,0,p.d*.31);benches.push({x,z,yaw:p.rot,lot:p.id});}
  }
 }
 // Street furniture on sidewalk outer half, never within another road or
 // existing plot. Select by distance; no collision or runtime allocations.
 const details=graph.edges.slice().sort((a,b)=>len(lerp(a.a,a.b,.5),[0,0])-len(lerp(b.a,b.b,.5),[0,0])||a.key.localeCompare(b.key));
 for(const e of details){
  const l=len(e.a,e.b);if(e.kind==='service'||l<19||Math.hypot(...lerp(e.a,e.b,.5))>245)continue;
  const dx=(e.b[0]-e.a[0])/l,dz=(e.b[1]-e.a[1])/l,nx=-dz,nz=dx;
  for(const side of [-1,1]){
   const q=lerp(e.a,e.b,.5),offset=e.width*.5+.62,x=q[0]+nx*offset*side,z=q[1]+nz*offset*side;
   if(accepted.some(p=>Math.hypot(p.x-x,p.z-z)<p.r+.32)||graph.edges.some(r=>r!==e&&pointSegmentDistance([x,z],r.a,r.b)<r.width*.5+.38))continue;
   if(lamps.length<(compat?72:110)&&!used.some(p=>Math.hypot(p.x-x,p.z-z)<2.3)&&!driveways.some(p=>pointSegmentDistance([x,z],p.a,p.b)<p.width/2+.5)&&cityRandom(e.key,side,'lamp')<.62)lamps.push({x,z,yaw:Math.atan2(-nx*side,-nz*side),edge:e.key});
   if(e.kind==='collector'&&e.width>=7.7&&l>=28&&side===1&&islands.length<(compat?10:16)&&cityRandom(e.key,'median')<.42)islands.push({x:q[0],z:q[1],yaw:Math.atan2(dx,dz),w:.65,d:Math.min(8,l*.30),edge:e.key});
   if(l>=24&&cityRandom(e.key,side,'street tree')<.57){const t=lerp(e.a,e.b,side<0?.28:.72),tx=t[0]+nx*offset*side,tz=t[1]+nz*offset*side;
    if(!accepted.some(p=>Math.hypot(p.x-tx,p.z-tz)<p.r+1.0)&&!driveways.some(p=>pointSegmentDistance([tx,tz],p.a,p.b)<p.width/2+.6)&&!graph.edges.some(r=>r!==e&&pointSegmentDistance([tx,tz],r.a,r.b)<r.width*.5+1.0)&&!lamps.some(p=>Math.hypot(p.x-tx,p.z-tz)<2.4))addTree({x:tx,z:tz,scale:.80+cityRandom(e.key,side,'tree size')*.37,edge:e.key});
   }
  }
 }
 return {baseCount:base.buildings.length,sourceRoads:roads,graph,infill:picked,plazas,driveways,trees,cars,lamps,islands,benches,connections:connections.length,serviceAlleys:service.length,extensionRoads:extraRoads.length,fullInfill:infill.length};
}
