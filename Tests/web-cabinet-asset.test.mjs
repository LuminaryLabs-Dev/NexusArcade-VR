import test from 'node:test';
import assert from 'node:assert/strict';
import {readShowroomAsset} from '../scripts/showroom-source.mjs';
import {parseGLB,encodeGLB,cabinetCounts,simplifyCabinetIndices} from '../scripts/build-web-showroom.mjs';
import {validateWebModelSource,originalShowroomSource} from '../Project/Scenes/web-model-source.mjs';
test('source GLB cabinet inventory is measured from the actual packaged R07 geometry',()=>{
 const {source}=readShowroomAsset(),{doc,bin}=parseGLB(source),counts=cabinetCounts(doc);
 assert.equal(counts.length,15);assert(counts.every(c=>c.triangles>9500));assert.deepEqual(cabinetCounts(parseGLB(encodeGLB(doc,bin)).doc),counts);
 console.log('R07 cabinet inventory',JSON.stringify(counts));
});
test('simplifier retains valid original vertex indices and rejects empty output',()=>{
 const indices=new Uint32Array([0,1,2,0,2,3,0,3,1]),positions=new Float32Array([0,0,0,1,0,0,0,1,0,0,0,1]);
 const a=simplifyCabinetIndices({simplify:()=>[new Uint32Array([0,1,2]),.01],simplifySloppy:()=>[new Uint32Array(),0]},indices,positions,3);assert.equal(a.indices.length,3);assert.equal(a.method,'topology');
 const b=simplifyCabinetIndices({simplify:()=>[new Uint32Array(),0],simplifySloppy:()=>[new Uint32Array([0,1,2]),.05]},indices,positions,3);assert.equal(b.method,'geometric');
});
test('web source manifest must be tied to original asset, exact path and bounded cabinet counts',()=>{
 const m={schemaVersion:1,sourceSha256:originalShowroomSource.sha256,url:'./assets/showroom-web.glb.gz',sha256:'a'.repeat(64),compressedSha256:'b'.repeat(64),bytes:1,compressedBytes:1,cabinetLimit:9500,after:Array.from({length:15},()=>({triangles:9000}))};
 assert.equal(validateWebModelSource(m).url,m.url);assert.throws(()=>validateWebModelSource({...m,sourceSha256:'x'}));assert.throws(()=>validateWebModelSource({...m,url:'https://example.com/a'}));assert.throws(()=>validateWebModelSource({...m,after:[...m.after.slice(1),{triangles:9501}]}));
});
