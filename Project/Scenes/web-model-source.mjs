import {showroomHash,showroomBytes,compressedHash,compressedBytes} from './scene-contract.mjs';
export const originalShowroomSource=Object.freeze({url:'./assets/showroom-LOD1.glb.gz',sha256:showroomHash,bytes:showroomBytes,compressedSha256:compressedHash,compressedBytes});
export function validateWebModelSource(m){
 const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),size=x=>Number.isSafeInteger(x)&&x>0&&x<=32*1024*1024;
 if(m?.schemaVersion!==1||m.sourceSha256!==showroomHash||m.url!=='./assets/showroom-web.glb.gz'||!hex(m.sha256)||!hex(m.compressedSha256)||!size(m.bytes)||!size(m.compressedBytes)||m.cabinetLimit!==9500||m.after?.length!==15||m.after.some(c=>!Number.isSafeInteger(c.triangles)||c.triangles<=0||c.triangles>m.cabinetLimit))throw Error('Invalid derived showroom manifest');
 return Object.freeze({url:m.url,sha256:m.sha256,bytes:m.bytes,compressedSha256:m.compressedSha256,compressedBytes:m.compressedBytes});
}
