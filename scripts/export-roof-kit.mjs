// Portable game-ready GLB catalog; generated from the same meter-scale runtime meshes.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {ROOF_KIT,ROOF_ATLAS_SIZE,roofAtlasPixels,roofAssetGeometry,roofAssetInfo} from '../Project/Scenes/m05-roof-kit.mjs';
const align=n=>(n+3)&~3;
const hash=b=>createHash('sha256').update(b).digest('hex');
function crc32(bytes){let c=0xffffffff;for(const v of bytes){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
function pngChunk(type,data){const label=Buffer.from(type,'ascii'),out=Buffer.alloc(data.length+12);out.writeUInt32BE(data.length,0);label.copy(out,4);data.copy(out,8);out.writeUInt32BE(crc32(Buffer.concat([label,data])),8+data.length);return out;}
export function encodeRoofAtlasPNG(){
 const n=ROOF_ATLAS_SIZE,rgba=roofAtlasPixels(),rows=Buffer.alloc((n*4+1)*n),header=Buffer.alloc(13);header.writeUInt32BE(n,0);header.writeUInt32BE(n,4);header[8]=8;header[9]=6;
 for(let y=0;y<n;y++)Buffer.from(rgba.buffer,rgba.byteOffset+(n-1-y)*n*4,n*4).copy(rows,y*(n*4+1)+1);
 return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),pngChunk('IHDR',header),pngChunk('IDAT',deflateSync(rows,{level:9})),pngChunk('IEND',Buffer.alloc(0))]);
}
export function encodeRoofKitGLB(){
 const j={asset:{version:'2.0',generator:'Luminary Labs M05-05B roof kit'},scene:0,scenes:[],nodes:[],meshes:[],materials:[{name:'Shared architectural equipment atlas',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:.2,roughnessFactor:.74}}],samplers:[{magFilter:9729,minFilter:9987,wrapS:33071,wrapT:33071}],textures:[{source:0,sampler:0}],images:[],buffers:[{byteLength:0}],bufferViews:[],accessors:[]};
 const chunks=[];let offset=0;
 const view=(bytes,target)=>{const i=j.bufferViews.length;j.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,...(target?{target}:{})});chunks.push(bytes);const padding=align(bytes.length)-bytes.length;if(padding)chunks.push(Buffer.alloc(padding));offset+=align(bytes.length);return i;};
 const attr=(values,type,position=false)=>{const b=Buffer.alloc(values.length*4);for(let i=0;i<values.length;i++)b.writeFloatLE(values[i],i*4);const n=type==='VEC2'?2:3,a={bufferView:view(b,34962),componentType:5126,count:values.length/n,type};if(position){a.min=Array.from({length:3},(_,k)=>Math.min(...values.filter((_,i)=>i%3===k)));a.max=Array.from({length:3},(_,k)=>Math.max(...values.filter((_,i)=>i%3===k)));}j.accessors.push(a);return j.accessors.length-1;};
 const index=values=>{const b=Buffer.alloc(values.length*2);values.forEach((v,i)=>b.writeUInt16LE(v,i*2));j.accessors.push({bufferView:view(b,34963),componentType:5123,count:values.length,type:'SCALAR',min:[Math.min(...values)],max:[Math.max(...values)]});return j.accessors.length-1;};
 const atlas=encodeRoofAtlasPNG();j.images.push({name:'Shared roof atlas',bufferView:view(atlas),mimeType:'image/png'});
 for(const tier of ['near','middle','far']){
  const nodes=[];j.scenes.push({name:tier.toUpperCase()+' equipment catalog',nodes});
  for(let i=0;i<ROOF_KIT.length;i++){
   const a=ROOF_KIT[i],[p,n,u,c,ix]=roofAssetGeometry(a.id,tier),uv=u.map((v,k)=>k%2?1-v:v);
   const mesh=j.meshes.length;j.meshes.push({name:a.id+'_'+tier,primitives:[{attributes:{POSITION:attr(p,'VEC3',true),NORMAL:attr(n,'VEC3'),TEXCOORD_0:attr(uv,'VEC2'),COLOR_0:attr(c,'VEC3')},indices:index(ix),material:0}]});
   nodes.push(j.nodes.length);j.nodes.push({name:a.id+'_'+tier,mesh,translation:[(i%4)*2.5,0,Math.floor(i/4)*2.5],extras:{family:a.id,lod:tier,dimensions:roofAssetInfo(a.id).size}});
  }
 }
 const bin=Buffer.concat(chunks);j.buffers[0].byteLength=bin.length;
 const raw=Buffer.from(JSON.stringify(j)),json=Buffer.alloc(align(raw.length),32);raw.copy(json);const header=Buffer.alloc(12),jh=Buffer.alloc(8),bh=Buffer.alloc(8);
 header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+bin.length,8);jh.writeUInt32LE(json.length,0);jh.writeUInt32LE(0x4e4f534a,4);bh.writeUInt32LE(bin.length,0);bh.writeUInt32LE(0x004e4942,4);
 const glb=Buffer.concat([header,jh,json,bh,bin]);
 return {glb,manifest:{schemaVersion:1,format:'glTF 2.0 GLB',units:'meters',source:'Project/Scenes/m05-roof-kit.mjs',sha256:hash(glb),bytes:glb.length,atlas:{width:ROOF_ATLAS_SIZE,height:ROOF_ATLAS_SIZE,sha256:hash(atlas),embedded:true},assets:ROOF_KIT.map(a=>({id:a.id,label:a.label,dimensions:roofAssetInfo(a.id).size,triangles:roofAssetInfo(a.id).triangles,lods:['near','middle','far']}))}};
}
export async function writeRoofKit(dist){
 const {glb,manifest}=encodeRoofKitGLB(),dir=join(dist,'assets','m05');await mkdir(dir,{recursive:true});await writeFile(join(dir,'roof-kit.glb'),glb);await writeFile(join(dir,'roof-kit.json'),JSON.stringify(manifest,null,2)+'\n');console.log('M05-05B ROOF KIT EXPORT',JSON.stringify({assets:manifest.assets.length,bytes:manifest.bytes,sha256:manifest.sha256}));
}
