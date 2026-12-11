import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {bakeFoliageAtlas,IMPOSTOR_TRIANGLES,planFoliageTiers,foliageCell} from '../Project/Scenes/foliage-budget.mjs';
import {placement} from '../Providers/Browser/m03-plant-policy.mjs';
import {parseM04Stability} from '../Project/Scenes/m04-stability.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const manifest=JSON.parse(read('Assets/ProductionSource/M03/plant-manifest.json'));
test('four source views generate deterministic eight-triangle alpha-cutout cards',()=>{
 const p=[-1,0,-1,1,0,-1,1,1,-1,-1,1,-1,-1,0,1,1,0,1,1,1,1,-1,1,1],c=p.map((_,i)=>i%3===1?.6:.2),ix=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,3,2,6,3,6,7,0,3,7,0,7,4,1,5,6,1,6,2];
 const a=bakeFoliageAtlas(p,c,ix,32),b=bakeFoliageAtlas(p,c,ix,32);
 assert.equal(a.cards.length*2,IMPOSTOR_TRIANGLES);assert.equal(a.rgba.length,4*32*32*4);assert.deepEqual(a,b);
 assert(a.coverage.every(n=>n>32&&n<1024));assert(a.cards.every(c=>c.positions.length===12&&c.uv.length===8&&c.uv.every(u=>u>0&&u<1)));
 assert(a.rgba.some((v,i)=>i%4===3&&v===0));assert(a.rgba.some((v,i)=>i%4===3&&v===255));
});
function glb(file){
 const b=gunzipSync(read('Assets/Environment/M03/'+file)),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n)),bin=b.subarray(28+n);
 function acc(id){const a=j.accessors[id],v=j.bufferViews[a.bufferView],components={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[a.type],size={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4}[a.componentType],method={5120:'readInt8',5121:'readUInt8',5122:'readInt16LE',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'}[a.componentType],max={5120:127,5121:255,5122:32767,5123:65535,5125:4294967295}[a.componentType];
 const out=[];for(let i=0;i<a.count;i++)for(let k=0;k<components;k++){const n=bin[method]((v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??components*size)+k*size);out.push(a.normalized?Math.max(-1,n/max):n);}return {out,components,count:a.count};}
 return {j,acc};
}
test('real authored LOD1 botanical assets produce nonempty pigment atlas views',()=>{
 const seen=new Set();
 for(let i=0;i<4;i++){const {j,acc}=glb('botanical-'+i+'.glb.gz');for(const node of j.nodes??[]){const m=/^plant__(.+)__LOD1$/.exec(node.name??'');if(!m)continue;seen.add(m[1]);const mesh=j.meshes[node.mesh];for(const prim of mesh.primitives){const p=acc(prim.attributes.POSITION),colors=[];
 if(prim.attributes.COLOR_0==null){for(let v=0;v<p.count;v++)colors.push(.18,.34,.10);}else{const c=acc(prim.attributes.COLOR_0);for(let v=0;v<c.count;v++)colors.push(...c.out.slice(v*c.components,v*c.components+3));}
 const ix=prim.indices==null?Array.from({length:p.count},(_,i)=>i):acc(prim.indices).out;
 const a=bakeFoliageAtlas(p.out,colors,ix,128);assert(a.coverage.every(n=>n>=8),m[1]+': '+a.coverage);assert.equal(a.cards.length,4);}}}
 assert.equal(seen.size,20);
});
function plants(){
 const costs=new Map(manifest.map(m=>[m.id,m.lods[1].triangles])),items=[],turn=2*Math.PI;
 const add=(kind,id,x,z,yaw)=>{for(const p of placement(kind,id))items.push({x:x+Math.cos(yaw)*p.x+Math.sin(yaw)*p.z,z:z-Math.sin(yaw)*p.x+Math.cos(yaw)*p.z,tier:1,nearTriangles:costs.get(p.species)});};
 for(let sector=0;sector<8;sector++){const a=(sector+.5)*turn/8;for(let i=-1;i<=1;i++){const b=a+i*.178;add('bed',sector+'-outer-'+i,Math.sin(b)*14.7,Math.cos(b)*14.7,b);}for(const i of [-1,1]){const b=a+i*.10;add('bed',sector+'-inner-'+i,Math.sin(b)*12.25,Math.cos(b)*12.25,b);}}
 for(let i=0;i<80;i++){const a=(i+.5)*turn/80;if(Math.min(a,turn-a)>=.19)add('hedge',i,Math.sin(a)*19.05,Math.cos(a)*19.05,a);}
 for(const [x,z,a] of [[-6.1,-16.4,-.36],[6.1,-16.4,.36],[-16.4,4.8,1.86],[16.4,-4.8,1.86]]){const px=x+Math.cos(a)*1.85,pz=z-Math.sin(a)*1.85;add('planter',px+':'+pz,px,pz,a);}
 return items;
}
test('480 authored placements retain a representation under a strict global triangle ceiling',()=>{
 const items=plants();assert.equal(items.length,480);assert.equal(items.reduce((s,p)=>s+p.nearTriangles,0),832044);
 for(const mode of ['low','balanced','high']){const p=parseM04Stability('?quality='+mode);let max=0;
 for(let x=-19;x<=19;x+=2)for(let z=-19;z<=19;z+=2){const a=planFoliageTiers(items,p.plantBudget,x,z,p.plantNear,p.plantNear+.5);
 assert.equal(a.tiers.length,items.length);assert(a.triangles<=p.plantBudget);assert.equal(a.triangles,items.reduce((s,v,i)=>s+(a.tiers[i]===0?v.nearTriangles:IMPOSTOR_TRIANGLES),0));max=Math.max(max,a.triangles);}
 assert(max>IMPOSTOR_TRIANGLES*480);console.log(mode,'peak foliage budget sample',max);
 }
 assert(new Set(items.map(p=>foliageCell(p.x,p.z))).size>4);
});
test('near priority, hysteresis, and proxy floor',()=>{
 const items=[{x:1,z:0,tier:1,nearTriangles:200},{x:2,z:0,tier:1,nearTriangles:200},{x:4.7,z:0,tier:0,nearTriangles:200}];
 assert.deepEqual([...planFoliageTiers(items,408,0,0).tiers],[0,0,1]);assert.deepEqual([...planFoliageTiers(items,600,0,0).tiers],[0,0,0]);
 assert.throws(()=>planFoliageTiers(items,8,0,0));
});
test('runtime preserves M03 and re-enables culling with bounded instances',()=>{
 const src=read('Providers/Browser/m04-foliage.mjs').toString(),art=read('Providers/Browser/rooftop-art.mjs').toString(),main=read('Providers/Browser/showroom.mjs').toString();
 assert(src.includes('mesh.computeBoundingSphere()')&&src.includes('m.frustumCulled=true')&&src.includes('alphaTest:.30,transparent:false'));
 assert(art.includes('createBudgetedLandscape(g,environment,stability):createM03Landscape(g,environment)'));
 assert(main.includes('stability:m04Mode?stability:null')&&main.includes('categoryTriangles:debugLine?')&&main.includes('Math.floor(center.x/12)'));
});
