// M05-05B: editable meter-scale roof kit; one palette and one reusable atlas.
// Shapes are deliberately architectural, not decorative sci-fi props.
export const ROOF_KIT_LIMIT=10000;
export const ROOF_ATLAS_SIZE=256;
const colors=['#969a96','#b1b8bb','#343e45','#48535b','#35566c','#648392','#6e7776','#b7a37a','#8a765c','#d2d3c9','#696e69','#916d49','#c7b68a','#404b53','#777e83','#515c61'];
export const ROOF_ROLES=Object.freeze({concrete:0,metal:1,dark:2,louver:3,solar:4,glass:5,walk:6,warning:7,copper:8,white:9,roof:10,bronze:11,stone:12,rail:13,duct:14,rubber:15});
const B=(x,y,z,w,h,d,role=1)=>({shape:'box',x,y,z,w,h,d,role});
const C=(x,y,z,r,h,role=1)=>({shape:'cylinder',x,y,z,w:r*2,h,d:r*2,role});
const W=(x,y,z,w,h,d,role=5)=>({shape:'wedge',x,y,z,w,h,d,role});
const D=(x,y,z,r,h,role=1)=>({shape:'dish',x,y,z,w:r*2,h,d:r*2,role});
const entry=(id,label,families,parts,options={})=>({id,label,families,parts,...options});
export const ROOF_KIT=Object.freeze([
 entry('hvac','Air-handling unit',['office','retail'],[B(0,0,0,1.40,.12,.92,10),B(0,.12,0,1.30,.73,.82,1),B(0,.25,.42,1.08,.46,.045,3),B(-.47,.87,0,.12,.09,.64,14),B(.47,.87,0,.12,.09,.64,14),C(0,.85,0,.31,.09,2)]),
 entry('cooling-tower','Cooling tower',['office','retail'],[B(0,0,0,1.36,.13,1.20,0),B(0,.13,0,1.18,1.26,1.02,1),B(0,.30,.52,1.06,.80,.04,3),B(0,1.39,0,1.28,.12,1.12,14),C(0,1.51,0,.40,.10,3)]),
 entry('elevator-overrun','Elevator overrun',['office','hotel','residential'],[B(0,0,0,1.42,.12,1.25,0),B(0,.12,0,1.28,1.40,1.10,0),B(0,.12,.56,.65,1.14,.045,2),B(0,1.52,0,1.43,.12,1.25,1),B(.38,.98,-.56,.34,.28,.04,3)]),
 entry('stair-bulkhead','Stairwell bulkhead',['hotel','residential','retail'],[B(0,0,0,1.08,.12,1.18,0),B(0,.12,0,.96,1.22,1.06,0),B(.04,.12,.54,.59,1.05,.045,2),W(0,1.34,0,1.12,.18,1.20,14)]),
 entry('access-hatch','Roof access hatch',['office','hotel','residential'],[B(0,0,0,.61,.10,.68,0),B(0,.10,0,.56,.14,.63,1),B(.18,.24,.04,.10,.07,.22,2),B(0,.24,-.22,.42,.045,.09,14)]),
 entry('skylight','Raised skylight',['hotel','residential','retail'],[B(0,0,0,1.32,.12,1.00,0),B(0,.12,0,1.24,.10,.92,2),W(0,.22,0,1.13,.28,.81,5),B(0,.23,-.42,1.20,.06,.06,1),B(0,.23,.42,1.20,.06,.06,1)]),
 entry('exhaust-vent','Exhaust stack',['office','hotel','residential','retail'],[B(0,0,0,.46,.08,.46,10),C(0,.08,0,.15,.57,14),C(0,.65,0,.22,.10,1),C(0,.75,0,.17,.045,2)]),
 entry('conduit','Utility conduit run',['office','retail'],[B(0,0,0,.64,.10,.40,10),B(-.22,.10,0,.09,.13,.32,14),B(.22,.10,0,.09,.13,.32,14),B(0,.23,-.08,.60,.10,.10,14),B(0,.23,.08,.60,.10,.10,8)]),
 entry('solar-panel','Tilted solar collector',['office','residential','hotel'],[B(-.45,0,0,.12,.16,.86,13),B(.45,0,0,.12,.16,.86,13),W(0,.16,0,1.10,.34,.88,4)]),
 entry('antenna','Telecom antenna',['office','hotel'],[B(0,0,0,.54,.10,.54,0),C(0,.10,0,.052,1.42,14),B(0,1.22,0,.48,.07,.08,13),B(-.18,1.26,0,.08,.23,.10,1),B(.18,1.26,0,.08,.23,.10,1),C(0,1.52,0,.09,.10,7)]),
 entry('satellite-dish','Satellite receiver',['office','hotel','retail'],[B(0,0,0,.64,.10,.64,0),C(0,.10,0,.07,.36,13),D(0,.46,0,.30,.20,9),C(0,.46,0,.045,.27,14),C(0,.73,0,.07,.06,2)]),
 entry('parapet','Low parapet return',['office','residential','hotel'],[B(0,0,0,1.34,.12,.23,0),B(0,.12,0,1.30,.53,.18,0),B(0,.65,0,1.36,.075,.26,1)],{edgeOnly:true}),
 entry('railing','Service safety railing',['hotel','residential','retail'],[B(-.53,0,0,.13,.08,.26,0),B(.53,0,0,.13,.08,.26,0),B(-.53,.08,0,.055,.84,.055,13),B(.53,.08,0,.055,.84,.055,13),B(0,.48,0,1.10,.05,.05,13),B(0,.89,0,1.16,.055,.06,13)],{edgeOnly:true}),
 entry('walkway','Raised maintenance walkway',['office','retail','hotel'],[B(-.42,0,0,.14,.10,.62,13),B(.42,0,0,.14,.10,.62,13),B(0,.10,0,1.18,.085,.70,6),B(0,.185,-.32,1.18,.035,.06,7),B(0,.185,.32,1.18,.035,.06,7)]),
 entry('water-tank','Roof water tank',['residential','hotel'],[B(0,0,0,1.12,.14,1.12,0),C(0,.14,0,.49,1.05,9),C(0,1.19,0,.52,.10,14),C(0,1.29,0,.12,.11,2),B(.50,.14,0,.06,.87,.09,8)]),
 entry('screen','Mechanical screen panel',['office','retail','hotel'],[B(-.52,0,0,.16,.09,.32,0),B(.52,0,0,.16,.09,.32,0),B(-.52,.09,0,.07,1.00,.09,13),B(.52,.09,0,.07,1.00,.09,13),B(0,.22,0,.96,.77,.06,3),B(0,1.04,0,1.14,.08,.11,1)])
]);
export const ROOF_KIT_BY_ID=Object.freeze(Object.fromEntries(ROOF_KIT.map(a=>[a.id,a])));
function rgb(hex){return [1,3,5].map(i=>{const c=parseInt(hex.slice(i,i+2),16)/255;return c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);});}
export function assetBounds(asset){
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(const p of asset.parts)for(const [i,min,max] of [[0,p.x-p.w/2,p.x+p.w/2],[1,p.y,p.y+p.h],[2,p.z-p.d/2,p.z+p.d/2]]){lo[i]=Math.min(lo[i],min);hi[i]=Math.max(hi[i],max);}
 return {min:lo,max:hi,size:hi.map((v,i)=>v-lo[i])};
}
export function roofAtlasPixels(){
 const n=ROOF_ATLAS_SIZE,cell=n/4,bytes=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const role=Math.floor(y/cell)*4+Math.floor(x/cell),u=x%cell,v=y%cell;
  let c=240;
  if(role===3)c=v%8<3?126:v%8===3?205:245;
  else if(role===4)c=u%16===0||v%16===0?174:228+Math.round(12*Math.sin(u*.09));
  else if(role===6)c=(u+v)%13<2?168:235;
  else if(role===5)c=224+Math.round(v/cell*26);
  else if(role===7)c=(u+v)%26<6?174:250;
  else if(role===14)c=u%20<2?198:241;
  else if(role===15)c=218;
  else c=237+Math.round(9*Math.sin(u*.14+role)*Math.cos(v*.12));
  const k=(y*n+x)*4;bytes[k]=bytes[k+1]=bytes[k+2]=c;bytes[k+3]=255;
 }
 return bytes;
}
function face(mesh,verts,role,shade=1){
 const [a,b,c]=verts,x=b.map((v,i)=>v-a[i]),y=c.map((v,i)=>v-a[i]),cross=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],length=Math.hypot(...cross);
 if(length<1e-8)throw Error('Degenerate roof kit face');
 const normal=cross.map(v=>v/length),off=mesh[0].length/3,col=rgb(colors[role]).map(v=>v*shade);
 const axes=Math.abs(normal[1])>.6?[0,2]:Math.abs(normal[0])>.6?[2,1]:[0,1];
 const mn=axes.map(k=>Math.min(...verts.map(v=>v[k]))),mx=axes.map(k=>Math.max(...verts.map(v=>v[k])));
 for(const v of verts){mesh[0].push(...v);mesh[1].push(...normal);mesh[2].push((role%4+.06+.88*(v[axes[0]]-mn[0])/Math.max(mx[0]-mn[0],.001))/4,(Math.floor(role/4)+.06+.88*(v[axes[1]]-mn[1])/Math.max(mx[1]-mn[1],.001))/4);mesh[3].push(...col);}
 for(let i=1;i<verts.length-1;i++)mesh[4].push(off,off+i,off+i+1);
}
function appendPrimitive(mesh,p,tier){
 const {x,y,z,w,h,d,role}=p;
 if(p.shape==='cylinder'||p.shape==='dish'){
  const n=tier==='near'?12:tier==='middle'?8:6,ring=(yy,r)=>Array.from({length:n},(_,i)=>[x+Math.cos(i*2*Math.PI/n)*w*.5*r,yy,z+Math.sin(i*2*Math.PI/n)*d*.5*r]);
  const low=ring(y,p.shape==='dish'?.32:1),high=ring(y+h,1);
  for(let i=0;i<n;i++){const j=(i+1)%n;face(mesh,[low[i],high[i],high[j],low[j]],role,.94);}
  face(mesh,low,role,.8);
  if(p.shape==='dish'){const center=[x,y+h*.32,z];for(let i=0;i<n;i++)face(mesh,[center,high[(i+1)%n],high[i]],role);}
  else face(mesh,high.slice().reverse(),role);
  return;
 }
 const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,top0=y+(p.shape==='wedge'?h*.28:h),top1=y+h;
 const a=[x0,y,z0],b=[x1,y,z0],c=[x1,y,z1],d0=[x0,y,z1],e=[x0,top0,z0],f=[x1,top0,z0],g=[x1,top1,z1],i=[x0,top1,z1];
 for(const [v,shade] of [[[a,e,f,b],.93],[[b,f,g,c],.90],[[c,g,i,d0],.93],[[d0,i,e,a],.90],[[e,i,g,f],1],[[a,b,c,d0],.80]])face(mesh,v,role,shade);
}
export function roofAssetGeometry(id,tier='near'){
 const a=ROOF_KIT_BY_ID[id];if(!a||!['near','middle','far'].includes(tier))throw Error('Unknown roof asset/tier');
 const mesh=[[],[],[],[],[]],bounds=assetBounds(a);
 let parts=a.parts;
 // Semantic LODs keep the real support, outline and functional parts.
 const middle={hvac:[0,1,2,5],'cooling-tower':[0,1,2,3,4],'elevator-overrun':[0,1,2,3],'stair-bulkhead':[0,1,2,3],'access-hatch':[0,1],'skylight':[0,1,2],'exhaust-vent':[0,1,2],conduit:[0,1,2,3,4],'solar-panel':[0,1,2],antenna:[0,1,2,3,4],'satellite-dish':[0,1,2,3],parapet:[0,1,2],railing:[0,1,2,3,5],walkway:[0,1,2],'water-tank':[0,1,2],screen:[0,1,2,3,4]};
 const far={hvac:[0,1],'cooling-tower':[0,1,3],'elevator-overrun':[0,1,3],'stair-bulkhead':[0,1,3],'access-hatch':[0,1],'skylight':[0,1,2],'exhaust-vent':[0,1,2],conduit:[0,1,2,3],'solar-panel':[0,1,2],antenna:[0,1,2],'satellite-dish':[0,1,2],parapet:[0,1,2],railing:[0,1,2,3,5],walkway:[0,1,2],'water-tank':[0,1,2],screen:[0,1,2,3,4]};
 if(tier!=='near')parts=(tier==='middle'?middle:far)[id].map(i=>a.parts[i]);
 for(const p of parts)appendPrimitive(mesh,p,tier);
 // Center on the authoring footprint so the support rectangle matches every LOD.
 const cx=(bounds.min[0]+bounds.max[0])/2,cz=(bounds.min[2]+bounds.max[2])/2;
 for(let i=0;i<mesh[0].length;i+=3){mesh[0][i]-=cx;mesh[0][i+2]-=cz;}
 return mesh;
}
export function roofTriangleCount(id,tier){return roofAssetGeometry(id,tier)[4].length/3;}
const assetInfo=Object.fromEntries(ROOF_KIT.map(a=>[a.id,{...assetBounds(a),triangles:Object.fromEntries(['near','middle','far'].map(t=>[t,roofTriangleCount(a.id,t)]))}]));
export function roofAssetInfo(id){return assetInfo[id];}
const families={office:['hvac','cooling-tower','elevator-overrun','screen','conduit','solar-panel','antenna','exhaust-vent','access-hatch','walkway','satellite-dish','parapet'],residential:['water-tank','solar-panel','stair-bulkhead','skylight','access-hatch','railing','exhaust-vent','parapet'],hotel:['stair-bulkhead','skylight','water-tank','elevator-overrun','satellite-dish','railing','screen','access-hatch'],retail:['cooling-tower','hvac','screen','walkway','conduit','exhaust-vent','skylight','access-hatch']};
const familyOf=h=>/residential|apartment|terraced|stone-piers/.test(h.family)?'residential':/hospitality/.test(h.family)?'hotel':/entertainment/.test(h.family)?'retail':'office';
const hash=s=>{let n=2166136261;for(const c of s)n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;};
function fit(pad,id,origin,scale=1,yaw=0){
 const a=assetInfo[id],w=(yaw===0?a.size[0]:a.size[2])*scale,d=(yaw===0?a.size[2]:a.size[0])*scale;
 const x=origin[0],z=origin[1];
 if(Math.abs(x-pad.x)+w/2+.055>pad.w/2||Math.abs(z-pad.z)+d/2+.055>pad.d/2)return null;
 return {id,x,y:pad.y,z,scale,yaw,w,d,h:a.size[1]*scale,socket:pad.name};
}
const overlaps=(a,b)=>Math.abs(a.y-b.y)<.02&&Math.abs(a.x-b.x)<(a.w+b.w)/2+.16&&Math.abs(a.z-b.z)<(a.d+b.d)/2+.16;
export function heroRoofPlan(hero){
 const family=familyOf(hero),list=families[family],out=[];
 const pads=[...hero.roofPads].sort((a,b)=>b.y-a.y||a.name.localeCompare(b.name));
 for(let i=0;i<pads.length;i++){
  const pad=pads[i],support=hero.parts.find(p=>p.name===pad.name&&Math.abs(p.y1-pad.y)<.0001);if(!support)throw Error('Missing roof support '+hero.id);
  const dx=support.w*support.taper/2-Math.abs(pad.x-support.x)-pad.w/2,dz=support.d*support.taper/2-Math.abs(pad.z-support.z)-pad.d/2,edge=Math.min(dx,dz)<.30,edgeYaw=dx<dz?Math.PI/2:0;
  const narrow=pad.w<1.15||pad.d<1.15,seed=hash(hero.id+'|'+pad.name);
  let desired=narrow?['access-hatch','exhaust-vent','conduit'].slice(seed%3).concat(['access-hatch','exhaust-vent','conduit'].slice(0,seed%3)):list.slice(seed%list.length).concat(list.slice(0,seed%list.length));
  if(edge&&!narrow&&i>0)desired=seed%2?['railing','parapet',...desired]:['parapet','railing',...desired];
  if(/mast|crown/.test(pad.name)&&narrow)desired=['exhaust-vent','conduit','access-hatch'];
  const signature={'stepped-office':'hvac','twin-residential':'water-tank','art-deco-apartments':'stair-bulkhead','diagonal-glass-tower':'antenna','lantern-tower':'cooling-tower','narrow-boutique-hotel':'satellite-dish','corner-theater':'screen','needle-apartments':'solar-panel','terraced-residences':'skylight','split-top-offices':'elevator-overrun','recessed-office-block':'walkway'}[hero.id];
  if(i===0&&!narrow&&signature)desired=[signature,...desired];
  const origins=pad.w>=2.6&&pad.d>=2.6?[[pad.x-pad.w*.23,pad.z],[pad.x+pad.w*.23,pad.z]]:[[pad.x,pad.z]];
  for(let j=0;j<origins.length;j++){
   const secondary=['access-hatch','exhaust-vent','conduit','walkway'],start=seed%secondary.length;
   const priority=j?[...secondary.slice(start),...secondary.slice(0,start),...desired]:desired;
   let found=null;
   for(const id of priority){if(ROOF_KIT_BY_ID[id].edgeOnly&&!edge)continue;
    const angles=ROOF_KIT_BY_ID[id].edgeOnly?[edgeYaw]:(seed%2?[0,Math.PI/2]:[Math.PI/2,0]);
    fitSearch:for(const yaw of angles)for(const scale of [1,.85,.75]){
     const q=fit(pad,id,origins[j],scale,yaw);
     if(q&&q.h<=1.9&&!out.some(p=>overlaps(p,q))){found=q;break fitSearch;}
    }
    if(found)break;
   }
   if(found)out.push({...found,building:hero.id,family,edge});
  }
 }
 return out;
}
// Verify a rectangular highest roof exists in the actual retained district envelope;
// returned dimensions are relative to the centered/scaled envelope, not the source box.
export function districtRoofRect(geometry,indexCount){
 const [pos,,,,ix]=geometry,indices=ix.slice(0,indexCount*3),min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(const i of indices)for(let k=0;k<3;k++){min[k]=Math.min(min[k],pos[i*3+k]);max[k]=Math.max(max[k],pos[i*3+k]);}
 const rect={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};let area=0;
 for(let j=0;j<indices.length;j+=3){const v=indices.slice(j,j+3).map(i=>pos.slice(i*3,i*3+3));if(!v.every(p=>Math.abs(p[1]-max[1])<1e-5))continue;
  for(const p of v){rect.minX=Math.min(rect.minX,p[0]);rect.maxX=Math.max(rect.maxX,p[0]);rect.minZ=Math.min(rect.minZ,p[2]);rect.maxZ=Math.max(rect.maxZ,p[2]);}
  area+=Math.abs((v[1][0]-v[0][0])*(v[2][2]-v[0][2])-(v[2][0]-v[0][0])*(v[1][2]-v[0][2]))*.5;
 }
 const w=rect.maxX-rect.minX,d=rect.maxZ-rect.minZ;
 if(!Number.isFinite(area)||w<=0||d<=0||Math.abs(area-w*d)>w*d*.005)return null;
 return {x:(rect.minX+rect.maxX-min[0]-max[0])*.5,z:(rect.minZ+rect.maxZ-min[2]-max[2])*.5,w,d,y:(max[1]-min[1])*.5};
}
export function districtRoofPlan({key,pose,rect,kind,sector,compat}){
 if(!rect)return null;
 const [x,y,z,sx,sy,sz,yaw]=pose,rx=rect.x*sx,rz=rect.z*sz,w=rect.w*sx,d=rect.d*sz;
 const choices=kind===2?['water-tank','solar-panel','exhaust-vent','access-hatch']:kind===1?['hvac','skylight','screen','exhaust-vent']:['hvac','cooling-tower','elevator-overrun','solar-panel','antenna'];
 const id=choices[hash(key)%choices.length],info=assetInfo[id],scale=Math.min(1,(w-.60)/info.size[0],(d-.60)/info.size[2]);if(scale<.75)return null;
 return {id,x:x+Math.cos(yaw)*rx+Math.sin(yaw)*rz,y:y+rect.y*sy,z:z-Math.sin(yaw)*rx+Math.cos(yaw)*rz,scale,yaw,sector,tier:Math.hypot(x,z)<(compat?155:190)?'middle':'far',w:info.size[0]*scale,d:info.size[2]*scale,h:info.size[1]*scale,socket:key,roofW:w,roofD:d};
}
export function roofPlanCost(heroes,district){
 const heroNear=heroes.reduce((n,p)=>n+assetInfo[p.id].triangles.near,0),heroMiddle=heroes.reduce((n,p)=>n+assetInfo[p.id].triangles.middle,0),heroFar=heroes.reduce((n,p)=>n+assetInfo[p.id].triangles.far,0),districtCost=district.reduce((n,p)=>n+assetInfo[p.id].triangles[p.tier],0);
 return {heroNear,heroMiddle,heroFar,district:districtCost,worst:heroNear+districtCost};
}
export function trimRoofDistrict(heroes,district){
 const out=[...district].sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)||a.socket.localeCompare(b.socket));
 // Distant assets retain a functional silhouette. Cull only the farthest
 // optional roof details if the complete all-visible budget demands it.
 while(out.length&&roofPlanCost(heroes,out).worst>ROOF_KIT_LIMIT)out.pop();
 if(roofPlanCost(heroes,out).worst>ROOF_KIT_LIMIT)throw Error('Required roof kit exceeds budget');
 return out;
}
export function batchRoofGeometry(placements,tier){
 const mesh=[[],[],[],[],[]];
 for(const p of placements){
  const a=roofAssetGeometry(p.id,tier),off=mesh[0].length/3,c=Math.cos(p.yaw),s=Math.sin(p.yaw);
  for(let i=0;i<a[0].length;i+=3){
   const [x,y,z]=a[0].slice(i,i+3),[nx,ny,nz]=a[1].slice(i,i+3);
   mesh[0].push(p.x+p.scale*(c*x+s*z),p.y+p.scale*y,p.z+p.scale*(-s*x+c*z));mesh[1].push(c*nx+s*nz,ny,-s*nx+c*nz);
  }
  mesh[2].push(...a[2]);mesh[3].push(...a[3]);for(const i of a[4])mesh[4].push(i+off);
 }
 return mesh;
}
