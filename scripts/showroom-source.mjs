import {arrangeAquarium} from '../Project/Scenes/aquarium-layout.mjs';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {dataArchiveHash,runtimeArchiveHash,compressedHash,compressedBytes,showroomHash,showroomBytes} from '../Project/Scenes/scene-contract.mjs';

export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
function archive(relativePath,hash){
 const path=fileURLToPath(new URL(relativePath,import.meta.url));
 if(sha(readFileSync(path))!==hash)throw Error('Wrong R07 archive bytes: '+relativePath);
 return name=>execFileSync('unzip',['-p',path,name],{maxBuffer:4*1024*1024});
}
export function readAuthoredShowroomData(){
 const extract=archive('../Assets/Showroom/Circular/Source/R07-showroom-data.zip',dataArchiveHash);
 return {layout:JSON.parse(extract('showroom-layout.json')),bindings:JSON.parse(extract('showroom-bindings.json'))};
}
export function readShowroomData(){
 const {layout,bindings}=readAuthoredShowroomData();return arrangeAquarium(layout,bindings);
}
export function readShowroomAsset(){
 const extract=archive('../Assets/Showroom/Circular/Exports/R07-showroom-runtime-asset.zip',runtimeArchiveHash);
 const packed=extract('showroom-circular-fishtank.glb.gz');
 if(packed.length!==compressedBytes||sha(packed)!==compressedHash)throw Error('Wrong compressed showroom bytes');
 const source=gunzipSync(packed,{maxOutputLength:showroomBytes});
 if(source.length!==showroomBytes||sha(source)!==showroomHash)throw Error('Wrong original GLB bytes');
 return {packed,source};
}
