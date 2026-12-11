import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
export const WEB_CABINET_ASSET_LIMIT=9500;
const hash=b=>createHash('sha256').update(b).digest('hex');
const align=n=>(n+3)&~3;
export function parseGLB(source){
 if(source.toString('ascii',0,4)!=='glTF'||source.readUInt32LE(4)!==2||source.readUInt32LE(8)!==source.length)throw Error('Invalid source GLB');
 const n=source.readUInt32LE(12),offset=20+n;
 if(source.readUInt32LE(16)!==0x4e4f534a||source.readUInt32LE(offset+4)!==0x004e4942)throw Error('Invalid GLB chunk layout');
 return {doc:JSON.parse(source.toString('utf8',20,offset)),bin:source.subarray(offset+8,offset+8+source.readUInt32LE(offset))};
}
export function encodeGLB(doc,bin){
 const json=Buffer.from(JSON.stringify(doc)),j=Buffer.alloc(align(json.length),32),b=Buffer.alloc(align(bin.length));json.copy(j);bin.copy(b);
 const h=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+j.length+b.length,8);
 jh.writeUInt32LE(j.length);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(b.length);bh.writeUInt32LE(0x004e4942,4);return Buffer.concat([h,jh,j,bh,b]);
}
function accessor(doc,bin,id,expected){
 const a=doc.accessors[id],v=doc.bufferViews[a.bufferView],sizes={5121:1,5123:2,5125:4,5126:4},methods={5121:'readUInt8',5123:'readUInt16LE',5125:'readUInt32LE',5126:'readFloatLE'};
 const size=sizes[a.componentType],n=expected==='VEC3'?3:1;
 if(!v||v.buffer!==0||a.sparse||a.type!==expected||!size||a.normalized||expected==='VEC3'&&a.componentType!==5126)throw Error('Unsupported cabinet accessor '+id);
 const out=expected==='VEC3'?new Float32Array(a.count*n):new Uint32Array(a.count);
 for(let i=0;i<a.count;i++)for(let k=0;k<n;k++)out[i*n+k]=bin[methods[a.componentType]]((v.byteOffset??0)+(a.byteOffset??0)+i*(v.byteStride??n*size)+k*size);
 return out;
}
const protect=/LiveScreen|MarqueeArtwork|SideArtwork|M015_display_screen|M016_marquee_panel/i;
const triangleCount=(doc,p)=>((p.indices==null?doc.accessors[p.attributes.POSITION].count:doc.accessors[p.indices].count)/3);
function visit(doc,id,fn,parents=[]){const node=doc.nodes[id],path=[...parents,node.name??''];fn(node,path);for(const c of node.children??[])visit(doc,c,fn,path);}
export function cabinetCounts(doc){
 const out=[];
 for(let i=0;i<doc.nodes.length;i++){const n=doc.nodes[i];if(!/^Cabinet_NXA-\d{6}$/.test(n.name??''))continue;
  let triangles=0,parts=0;visit(doc,i,node=>{if(node.mesh==null)return;parts++;for(const p of doc.meshes[node.mesh].primitives)triangles+=triangleCount(doc,p);});out.push({name:n.name,triangles,parts});
 }return out;
}
export function simplifyCabinetIndices(simplifier,indices,positions,target){
 if(indices.length<=target)return {indices,error:0,method:'original'};
 // Keep source topology wherever possible. For tightly faceted mechanical details,
 // allow the geometric fallback only when the regular simplifier cannot meet target.
 let best={indices,error:0,method:'original'};
 const consider=(result,method)=>{const [v,error]=result;if(v.length>=3&&v.length%3===0&&v.length<best.indices.length&&v.every(i=>i<positions.length/3))best={indices:v,error,method};};
 for(const e of [.01,.035,.10]){consider(simplifier.simplify(indices,positions,3,target,e,['Permissive']), 'topology');if(best.indices.length<=target)break;}
 if(best.indices.length>target)for(const e of [.035,.10,.25]){consider(simplifier.simplifySloppy(indices,positions,3,null,target,e),'geometric');if(best.indices.length<=target)break;}
 return best;
}
export function buildWebShowroom(source,simplifier){
 const {doc,bin}=parseGLB(source),before=cabinetCounts(doc),wanted=new Map(),outside=new Set(),cabinetNodes=new Set(),protectedPrimitives=new Set();
 if(before.length!==15||doc.buffers.length!==1)throw Error('Unexpected source cabinet count or buffers');
 for(let i=0;i<doc.nodes.length;i++)if(/^Cabinet_NXA-\d{6}$/.test(doc.nodes[i].name??''))visit(doc,i,(node,path)=>{
  cabinetNodes.add(node);if(node.mesh==null)return;
  for(let j=0;j<doc.meshes[node.mesh].primitives.length;j++){const p=doc.meshes[node.mesh].primitives[j],key=node.mesh+':'+j;
   if(path.some(n=>protect.test(n))||protect.test(doc.materials?.[p.material]?.name??'')||/\bscreen\b/i.test(doc.materials?.[p.material]?.name??''))protectedPrimitives.add(key);
   wanted.set(key,p);
  }
 });
 for(const node of doc.nodes)if(node.mesh!=null&&!cabinetNodes.has(node))outside.add(node.mesh);
 let offset=align(bin.length),chunks=[bin,Buffer.alloc(offset-bin.length)],changed=0,originalTriangles=0,reducedTriangles=0,geometric=0,maximumError=0;
 for(const [key,p] of wanted){
  const tri=triangleCount(doc,p);originalTriangles+=tri;reducedTriangles+=tri;
  if(protectedPrimitives.has(key)||outside.has(Number(key.split(':')[0]))||tri<=48||(p.mode??4)!==4)continue;
  const positions=accessor(doc,bin,p.attributes.POSITION,'VEC3'),indices=p.indices==null?Uint32Array.from({length:positions.length/3},(_,i)=>i):accessor(doc,bin,p.indices,'SCALAR');
  const target=3*Math.min(220,Math.max(12,Math.floor(tri*.25)));
  const reduced=simplifyCabinetIndices(simplifier,indices,positions,target);
  if(reduced.indices.length===indices.length)continue;
  const bytes=Buffer.alloc(reduced.indices.length*4);let min=Infinity,max=0;for(let i=0;i<reduced.indices.length;i++){const v=reduced.indices[i];bytes.writeUInt32LE(v,i*4);min=Math.min(min,v);max=Math.max(max,v);}
  const bv=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34963});
  const ai=doc.accessors.length;doc.accessors.push({bufferView:bv,componentType:5125,count:reduced.indices.length,type:'SCALAR',min:[min],max:[max]});
  p.indices=ai;chunks.push(bytes);offset+=bytes.length;changed++;reducedTriangles-=tri-reduced.indices.length/3;maximumError=Math.max(maximumError,reduced.error);if(reduced.method==='geometric')geometric++;
 }
 // A transparent coating preserves the glass appearance without rendering an
 // additional full-scene transmission buffer. Source material and Quest resolution are untouched.
 const glass=[];
 for(const m of doc.materials??[]){const ext=m.extensions??{};if(!ext.KHR_materials_transmission)continue;
  glass.push(m.name??'(unnamed)');delete ext.KHR_materials_transmission;delete ext.KHR_materials_volume;
  m.alphaMode='BLEND';m.doubleSided=false;
  const p=m.pbrMetallicRoughness??={};const color=p.baseColorFactor??[1,1,1,1];p.baseColorFactor=[color[0],color[1],color[2],.12];p.metallicFactor=0;p.roughnessFactor=.22;
 }
 for(const key of ['extensionsUsed','extensionsRequired'])if(doc[key])doc[key]=doc[key].filter(e=>!['KHR_materials_transmission','KHR_materials_volume'].includes(e));
 const after=cabinetCounts(doc);
 if(!changed||after.some((c,i)=>c.name!==before[i].name||c.parts!==before[i].parts||c.triangles>WEB_CABINET_ASSET_LIMIT))throw Error('Web cabinet asset budget failed '+JSON.stringify({before,after,changed}));
 const bytes=Buffer.concat(chunks);doc.buffers[0].byteLength=bytes.length;const glb=encodeGLB(doc,bytes),packed=gzipSync(glb,{level:9});
 const manifest={schemaVersion:1,sourceSha256:hash(source),url:'./assets/showroom-web.glb.gz',sha256:hash(glb),bytes:glb.length,compressedSha256:hash(packed),compressedBytes:packed.length,cabinetLimit:WEB_CABINET_ASSET_LIMIT,before,after,changed,geometric,maximumError,glass,originalTriangles,reducedTriangles};
 return {glb,packed,manifest};
}
