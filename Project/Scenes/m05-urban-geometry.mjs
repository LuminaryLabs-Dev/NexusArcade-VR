// D: shared meter-scaled envelope and street geometry. Color values are sRGB
// integers, converted once by the renderer. No per-window geometry.
import {roadStrip,cityRandom} from './m05-modern-city.mjs';
export const INFILL_FORMS=Object.freeze(['chamfered-office','podium-glass','masonry-block','setback-mixed-use','apartment-slab','terraced-apartments']);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t;
const rgba=(n)=>[16,8,0].map(k=>{const v=((n>>>k)&255)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
const norm=(a,b,c)=>{const x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]),v=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...v);if(l<1e-9)throw Error('Degenerate D geometry');return v.map(k=>k/l);};
const ring=(x,z,w,d,ch)=>{const a=w/2,b=d/2,c=Math.min(w,d)*ch;return ch?[[x-a+c,z-b],[x+a-c,z-b],[x+a,z-b+c],[x+a,z+b-c],[x+a-c,z+b],[x-a+c,z+b],[x-a,z+b-c],[x-a,z-b+c]]:[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]];};
export function infillPrototype(form,floors){
 if(!Number.isInteger(form)||form<0||form>5||![3,6,9].includes(floors))throw Error('Invalid D building prototype');
 const h=3.12*floors+1,base=3.6,story=3.12,cut=n=>base+(Math.max(0,Math.min(floors-2,n)))*story;
 const parts=([
  [{w:1,d:1,y0:0,y1:h,ch:.11}],
  [{w:1,d:1,y0:0,y1:base,ch:.06},{w:.82,d:.84,y0:base,y1:h,ch:.13}],
  [{w:1,d:1,y0:0,y1:h-.46,ch:0},{w:.96,d:.96,y0:h-.46,y1:h,ch:0,role:1}],
  [{w:1,d:1,y0:0,y1:cut(floors-3),ch:0},{x:.10,z:.02,w:.76,d:.85,y0:cut(floors-3),y1:h-.52,ch:0},{x:.10,z:.02,w:.68,d:.77,y0:h-.52,y1:h,ch:0,role:1}],
  [{w:1,d:1,y0:0,y1:h-.38,ch:0},{w:.92,d:.94,y0:h-.38,y1:h,ch:0,role:1}],
  [{w:1,d:1,y0:0,y1:cut(Math.floor(floors*.42)),ch:0},{x:-.08,z:.06,w:.79,d:.82,y0:cut(Math.floor(floors*.42)),y1:cut(floors-2)+.52,ch:0},{x:-.13,z:.10,w:.63,d:.65,y0:cut(floors-2)+.52,y1:h,ch:0}]
 ])[form];
 const g=[[],[],[],[],[]],tile=[floors===6?.5:0,floors===9?.5:0];
 const map=(u,v)=>[(u*.5+tile[0]),(v*.5+tile[1])],role=(row,u,v)=>map((780+u*228)/1024,(row+.10+v*.78)/11);
 const face=(v,uv,shade)=>{const n=norm(v[0],v[1],v[2]),off=g[0].length/3;v.forEach((p,i)=>{g[0].push(p[0],p[1]/h,p[2]);g[1].push(...n);g[2].push(...uv[i]);g[3].push(shade,shade,shade);});for(let j=1;j<v.length-1;j++)g[4].push(off,off+j,off+j+1);};
 for(const p of parts){const x=p.x??0,z=p.z??0,pts=ring(x,z,p.w,p.d,p.ch),lo=p.y0,hi=p.y1;if(hi-lo<.001)continue;
  for(let i=0;i<pts.length;i++){const j=(i+1)%pts.length,a=[pts[i][0],lo,pts[i][1]],b=[pts[i][0],hi,pts[i][1]],c=[pts[j][0],hi,pts[j][1]],d=[pts[j][0],lo,pts[j][1]];
   const l=Math.hypot(d[0]-a[0],d[2]-a[2]),span=clamp(Math.round(l*3),1,3),offset=Math.floor(cityRandom(form,floors,i,'D face')*(4-span));
   const u0=(12+736*offset/3)/1024,u1=(12+736*(offset+span)/3)/1024,v0=(16+lo*990/h)/1024,v1=(16+hi*990/h)/1024;
   const tex=p.role?[[0,0],[0,1],[1,1],[1,0]].map(([u,v])=>role(p.role,u,v)):[[u0,v0],[u0,v1],[u1,v1],[u1,v0]].map(([u,v])=>map(u,v));
   face([a,b,c,d],tex,.78+.18*Math.max(0,Math.sin(i*Math.PI/2+.72)));
  }
  const top=pts.slice().reverse().map(([a,b])=>[a,hi,b]),bottom=pts.map(([a,b])=>[a,lo,b]);
  face(top,top.map(([a,,b])=>role(2,(a-x)/p.w+.5,(b-z)/p.d+.5)),.96);
  face(bottom,bottom.map(([a,,b])=>role(0,(a-x)/p.w+.5,(b-z)/p.d+.5)),.75);
 }
 return g;
}
export function infillCost(plan){return plan.infill.reduce((n,p)=>n+infillPrototype(p.form,p.floors)[4].length/3,0);}
const palette={avenue:0x3b434b,collector:0x41494d,local:0x454b50,connector:0x41484d,service:0x626563,sidewalk:0xb4b1a5,curb:0xd0c7b4,paint:0xcac8b1,yellow:0xc8a873,parking:0x4e5357,plaza:0xb4a894,garden:0x677d50,grass:0x658452,island:0xa6a89b};
const l=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]),pt=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const local=(p,x,z)=>[p.x+Math.cos(p.rot)*x+Math.sin(p.rot)*z,p.z-Math.sin(p.rot)*x+Math.cos(p.rot)*z];
export function urbanStreetGeometry(plan,groundY){
 const batches=new Map(),stats={segments:plan.graph.edges.length,junctions:0,crosswalks:0,dashCount:0,curbMeters:0,parkingLots:0,driveways:plan.driveways.length,publicSpaces:plan.plazas.length,triangles:0,draws:0,byKind:{}};
 const nodeMap=new Map(plan.graph.nodes.map(n=>[n.id,{...n,r:0,district:0}]));
 for(const e of plan.graph.edges)for(const id of [e.from,e.to]){const n=nodeMap.get(id);n.r=Math.max(n.r,e.width/2+.22);n.district=e.district;}
 const batch=k=>{if(!batches.has(k))batches.set(k,{p:[],c:[],i:[]});return batches.get(k);};
 const add=(k,points,indices,color,tint=1)=>{const g=batch(k),off=g.p.length/3,col=rgba(color).map(v=>v*tint);for(const p of points){g.p.push(...p);g.c.push(...col);}g.i.push(...indices.map(i=>i+off));};
 const surface=(k,v,y,color,tint=1)=>add(k,v.map(([x,z])=>[x,groundY(z)+y,z]),[0,1,2,0,2,3],color,tint);
 const strip=(k,a,b,w,y,c,t=1)=>surface(k,roadStrip(a,b,w),y,c,t);
 const islands=new Map(plan.islands.map(p=>[p.edge,p]));
 for(const e of plan.graph.edges){
  const k=e.district,len=l(e.a,e.b);if(len<.015)continue;const dx=(e.b[0]-e.a[0])/len,dz=(e.b[1]-e.a[1])/len,nx=-dz,nz=dx;
  const from=nodeMap.get(e.from),to=nodeMap.get(e.to),tint=.94+.10*cityRandom(e.source,'asphalt D');
  // Continuous asphalt. The slightly raised junction plate covers adjoining
  // ribbon seams without coplanar z-fighting at awkward crossings.
  strip(k,e.a,e.b,e.width,.174,palette[e.kind],tint);stats.byKind[e.kind]=(stats.byKind[e.kind]??0)+1;
  const off=(p,n)=>[p[0]+nx*n,p[1]+nz*n],at=x=>[e.a[0]+dx*x,e.a[1]+dz*x];
  const cut0=from.degree>1?from.r+1.05:.28,cut1=to.degree>1?to.r+1.05:.28;
  if(e.kind!=='service'&&len>cut0+cut1+.3){
   const half=e.width*.5,sw=.95;
   for(const side of [-1,1]){
    let intervals=[[cut0,len-cut1]];
    for(const driveway of plan.driveways.filter(r=>r.road===e.key)){
     const ox=driveway.a[0]-e.a[0],oz=driveway.a[1]-e.a[1];if(Math.sign(ox*nx+oz*nz)!==side)continue;
     const center=ox*dx+oz*dz,lo=center-driveway.width/2-.18,hi=center+driveway.width/2+.18;
     intervals=intervals.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.min(lo,b)],[Math.max(hi,a),b]].filter(([x,y])=>y-x>.15));
    }
    for(const [lo,hi] of intervals){const a=at(lo),b=at(hi);
    const aa=off(a,half*side),bb=off(b,half*side),cc=off(b,(half+sw)*side),dd=off(a,(half+sw)*side);
    surface(k,[aa,bb,cc,dd],.245,palette.sidewalk,.92+.12*cityRandom(e.source,side,'sidewalk'));
    add(k,[[aa[0],groundY(aa[1])+.174,aa[1]],[aa[0],groundY(aa[1])+.245,aa[1]],[bb[0],groundY(bb[1])+.245,bb[1]],[bb[0],groundY(bb[1])+.174,bb[1]]],[0,1,2,0,2,3],palette.curb);
    stats.curbMeters+=l(a,b);
    }
   }
  }
  if(e.kind!=='service'&&e.width>=5.7&&len>12){
   const start=Math.max(5,from.r+1.2),end=len-Math.max(5,to.r+1.2),island=islands.get(e.key);
   for(let t=start;t+1.5<end;t+=e.kind==='avenue'?6.5:7.7){
    if(island&&Math.abs(t+1-len/2)<island.d/2+1.2)continue;
    strip(k,at(t),at(Math.min(end,t+2.45)),.115,.204,e.kind==='avenue'?palette.yellow:palette.paint,.94);stats.dashCount++;
   }
   // Edge markings on avenues/collectors where lanes are wide enough.
   if((e.kind==='avenue'||e.kind==='collector')&&len>cut0+cut1+1&&e.width>=7.1)
    for(const side of [-1,1])strip(k,off(at(cut0),side*(e.width*.5-.33)),off(at(len-cut1),side*(e.width*.5-.33)),.10,.204,palette.paint,.67);
  }
  if(e.kind!=='service'&&len>19){
   for(const [node,t,sgn] of [[from,from.r+1.65,1],[to,len-to.r-1.65,-1]]){
    if(node.degree<3||t<2||t>len-2||cityRandom(e.key,node.id,'D crossing')>(e.kind==='local'?.37:.58))continue;
    const center=at(t),half=Math.min(3.1,e.width*.5-.4);
    for(let s=-half+.30;s<half-.20;s+=.76){const a=off(center,s);strip(k,[a[0]-dx*.68,a[1]-dz*.68],[a[0]+dx*.68,a[1]+dz*.68],.42,.208,palette.paint,.98);}
    stats.crosswalks++;
   }
  }
 }
 for(const n of nodeMap.values()){
  if(n.degree<2)continue;const points=[n.p];for(let i=0;i<12;i++){const a=i*Math.PI/6;points.push([n.p[0]+Math.cos(a)*n.r,n.p[1]+Math.sin(a)*n.r]);}const ix=[];for(let i=0;i<12;i++)ix.push(0,i+1,(i+1)%12+1);
  add(n.district,points.map(([x,z])=>[x,groundY(z)+.184,z]),ix,palette.local,1);stats.junctions++;
 }
 for(const e of plan.driveways)strip(e.district,e.a,e.b,e.width,.226,palette.parking,.98);
 for(const p of plan.plazas){
  const k=p.district,w=p.w/2,d=p.d/2,v=[local(p,-w,-d),local(p,w,-d),local(p,w,d),local(p,-w,d)],color=p.kind==='parking'?palette.parking:p.kind==='garden'?palette.garden:palette.plaza;
  surface(k,v,.225,color);if(p.kind==='parking'){
   stats.parkingLots++;
   for(const x of [-2.45,0,2.45])strip(k,local(p,x,-.85),local(p,x,2.85),.10,.238,palette.paint);
   strip(k,local(p,-2.45,2.85),local(p,2.45,2.85),.10,.238,palette.paint);
  }else{
   const width=p.kind==='garden'?.90:1.2;
   strip(k,local(p,-w+.20,0),local(p,w-.20,0),width,.235,palette.sidewalk);strip(k,local(p,0,-d+.20),local(p,0,d-.20),width,.237,palette.sidewalk);
   if(p.kind==='plaza')for(const x of [-w*.68,w*.68])strip(k,local(p,x,-d+.3),local(p,x,d-.3),.16,.237,palette.curb);
  }
 }
 stats.triangles=[...batches.values()].reduce((n,b)=>n+b.i.length/3,0);stats.draws=batches.size;stats.curbMeters=Math.round(stats.curbMeters);return {batches:[...batches].map(([district,g])=>({district,...g})),stats};
}
// Static low-poly kit. Surface colors carry material variation in one shared
// vertex-color mesh material; no new texture/light allocations for furniture.
function coloredSolid(g,x,y,z,w,h,d,c,ch=0,taper=1){
 const lo=ring(x,z,w,d,ch),hi=ring(x,z,w*taper,d*taper,ch);
 const face=(points,color)=>{const n=norm(points[0],points[1],points[2]),off=g[0].length/3;for(const p of points){g[0].push(...p);g[1].push(...n);g[2].push(...color);}for(let j=1;j<points.length-1;j++)g[3].push(off,off+j,off+j+1);};
 const col=rgba(c);for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;face([[lo[i][0],y,lo[i][1]],[hi[i][0],y+h,hi[i][1]],[hi[j][0],y+h,hi[j][1]],[lo[j][0],y,lo[j][1]]],col.map(v=>v*(.78+.16*Math.sin((i+1)*1.3)**2)));}
 face(hi.slice().reverse().map(([a,b])=>[a,y+h,b]),col);face(lo.map(([a,b])=>[a,y,b]),col.map(v=>v*.68));
}
function crown(g,color){const points=[[0,1.05,0],[0,3.9,0],[-1.03,2.25,0],[0,2.5,-1.04],[1.03,2.35,0],[0,2.20,1.04]],col=rgba(color);
 for(let j=0;j<4;j++){const a=2+j,b=2+(j+1)%4;for(const v of [[1,b,a],[0,a,b]]){const ps=v.map(i=>points[i]),n=norm(...ps),off=g[0].length/3;for(const p of ps){g[0].push(...p);g[1].push(...n);g[2].push(...col.map(x=>x*(.74+.065*j)));}g[3].push(off,off+1,off+2);}}
}
export const URBAN_DETAIL_IDS=Object.freeze(['tree','street-tree','lamp','car-0','car-1','car-2','car-3','car-4','bench','island']);
export function urbanDetailPrototype(id){
 const g=[[],[],[],[]],box=(...v)=>coloredSolid(g,...v);
 if(id==='tree'||id==='street-tree'){box(0,0,0,.18,1.6,.18,0x78634e);crown(g,0x668747);if(id==='street-tree')box(0,0,0,.63,.12,.63,0xa49b85);}
 else if(id==='lamp'){box(0,0,0,.14,4.6,.14,0x606d72);box(0,4.50,.37,.23,.16,.88,0xb1aaa0);}
 else if(id.startsWith('car-')){const n=Number(id.slice(4)),colors=[0x9da7ac,0x354c68,0xa88773,0x495759,0xe0ded6];if(!colors[n])throw Error('Unknown car');
  box(0,.16,0,1.62,.55,3.30,colors[n],.12);box(0,.71,-.18,1.38,.47,1.58,0x405863,0,.77);box(0,0,0,1.48,.19,2.62,0x2b3235);
 }
 else if(id==='bench'){box(0,.42,0,1.55,.12,.44,0x917b5b);box(-.56,0,0,.14,.42,.38,0x5f6867);box(.56,0,0,.14,.42,.38,0x5f6867);}
 else if(id==='island'){box(0,0,0,1,.18,1,0xb5b2a5,0,.90);box(0,.18,0,.72,.05,.82,0x758c56);}
 else throw Error('Unknown urban detail '+id);
 return g;
}
export function urbanDetailCost(plan){
 return plan.trees.reduce((n,p)=>n+urbanDetailPrototype(p.edge?'street-tree':'tree')[3].length/3,0)+plan.lamps.length*urbanDetailPrototype('lamp')[3].length/3+plan.cars.reduce((n,c)=>n+urbanDetailPrototype('car-'+c.kind)[3].length/3,0)+plan.benches.length*urbanDetailPrototype('bench')[3].length/3+plan.islands.length*urbanDetailPrototype('island')[3].length/3;
}
